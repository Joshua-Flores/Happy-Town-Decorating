import { CONFIG } from '../config';
import { FURNITURE, HOUSE_HINTS, type FlooringId, type FurnitureId, type WallpaperId } from '../data/furniture';
import type { FloorPiece, House, Inset, Room } from '../data/house';
import { clamp, M4, V, type Mat4, type Vec3 } from '../engine/math';
import type { View } from '../engine/renderer';
import { facesOf, gapsIn, type Face } from '../models/house';
import type { Item } from './aiming';
import type { Site } from './decorator';

export type Papers = Record<string, { wall: WallpaperId; floor: FlooringId }>;
export interface SavedHouse { items: Pick<Item<FurnitureId>, 'id' | 'kind' | 'spot' | 'rot'>[]; papers: Papers }

const QUARTER = Math.PI / 2;
const nearest = (a: number) => Math.round(a / QUARTER) * QUARTER;
const within = (v: number, [a, b]: readonly [number, number], slack = 0) => v >= a - slack && v <= b + slack;
/** How far `v` is outside a span. */
const off = (v: number, [a, b]: readonly [number, number]) => Math.max(a - v, v - b, 0);
interface WallHit { face: Face; t: number; /** Along the wall, and up. */ u: number; y: number }

/** Your house: what stands where, where things can go, and what you are pointing at. */
export class HouseSite implements Site {
  items: Item<FurnitureId>[];
  papers: Papers;
  readonly turnStep = CONFIG.home.turnStep;
  private readonly faces: Face[];

  constructor(readonly house: House, saved: SavedHouse | null) {
    this.faces = house.rooms.flatMap(facesOf);
    this.items = saved ? saved.items.map((i) => ({ ...i, born: -9 })) : house.items.map(({ kind, at, rot }, i) => ({ id: i + 1, kind, spot: { at }, rot, born: -9 }));
    this.papers = Object.fromEntries(house.rooms.map((r) => [r.id, saved?.papers[r.id] ?? { wall: r.wallpaper, floor: r.flooring }]));
  }

  get saved(): SavedHouse { return { items: this.items.map(({ id, kind, spot, rot }) => ({ id, kind, spot, rot })), papers: this.papers }; }

  name(kind: FurnitureId): string { return FURNITURE[kind].name; }
  hint(kind: FurnitureId): string { return HOUSE_HINTS[FURNITURE[kind].zone]; }
  canTurn(kind: FurnitureId): boolean { return FURNITURE[kind].zone !== 'wall'; }

  // ---------- where things are ----------
  matrix(i: Pick<Item<FurnitureId>, 'spot' | 'rot'>): Mat4 {
    if (!('at' in i.spot)) return M4.id();
    const own = M4.of(M4.move(...i.spot.at), M4.ry(i.rot)), parent = 'on' in i.spot ? this.under(i.spot.on) : null;
    return parent ? M4.of(this.matrix(parent), own) : own;
  }
  private under(id: number): Item<FurnitureId> | null { return this.items.find((i) => i.id === id) ?? null; }
  /** Which way something faces in the house, also when it stands on something else. */
  private worldTurn(i: Item<FurnitureId>): number { return i.rot + ('on' in i.spot ? this.under(i.spot.on)?.rot ?? 0 : 0); }

  /** The boxes you can click, from low corner to high corner, around the thing itself. The back of a sofa is its own box, so that you can still click a teddy on the seat. */
  private boxes(kind: FurnitureId): [Vec3, Vec3][] {
    const { zone, size: [w, h, d], top } = FURNITURE[kind], x = w / 2, z = d / 2;
    if (zone === 'wall') return [[[-x, -h / 2, 0], [x, h / 2, Math.max(d, 0.08)]]];
    if (zone === 'ceiling') return [[[-x, -h, -z], [x, 0, z]]];
    if (!top || top[0] > h - 0.05) return [[[-x, 0, -z], [x, Math.max(h, 0.05), z]]];
    return [[[-x, 0, -z], [x, top[0], z]], [[-x, top[0], -z], [x, h, -z + d * 0.25]]];
  }
  /** Points at the top and bottom of something, for the buttons that float next to it. */
  ends(i: Item<FurnitureId>): [Vec3, Vec3] {
    const { zone, size: [, h] } = FURNITURE[i.kind], m = this.matrix(i), low = zone === 'wall' ? -h / 2 : zone === 'ceiling' ? -h : 0;
    return [M4.pt(m, [0, low + h, 0]), M4.pt(m, [0, low, 0])];
  }
  roomOf(p: Vec3): Room { return [...this.house.rooms].sort((a, b) => this.outside(a, p) - this.outside(b, p))[0]; }
  private outside(r: Room, p: Vec3): number { return off(p[0], r.x) + off(p[2], r.z) + off(p[1], r.y); }

  // ---------- what you point at ----------
  /** The first wall in that direction, looking through doorways. */
  private wall(p: Vec3, d: Vec3): WallHit {
    let best: WallHit | null = null, spare: WallHit | null = null;
    for (const face of this.faces) {
      if (!within(p[1], face.room.y) || face.into * d[face.axis] > -1e-5) continue;
      const other = face.axis === 0 ? 2 : 0, t = (face.at - p[face.axis]) / d[face.axis], u = p[other] + d[other] * t, y = p[1] + d[1] * t;
      if (t < -0.01 || !within(u, [face.from, face.to], 0.02)) continue;
      const hit = { face, t, u, y }, open = gapsIn(this.house, face).some((g) => within(u, g.span) && within(Math.max(y, face.room.y[0]), g.y));
      if (open) { if (!spare || t > spare.t) spare = hit; } else if (!best || t < best.t) best = hit;
    }
    return best ?? spare ?? { face: this.faces[0], t: 0, u: 0, y: p[1] };
  }
  private floor(p: Vec3, d: Vec3, before: number): { room: Room; piece: FloorPiece; at: Vec3; t: number } | null {
    if (d[1] > -0.01) return null;
    for (const room of this.house.rooms) for (const piece of room.floors) {
      const t = (piece.y - p[1]) / d[1], x = p[0] + d[0] * t, z = p[2] + d[2] * t;
      if (t > 0 && t < before + 0.01 && within(x, piece.x) && within(z, piece.z)) return { room, piece, at: [x, piece.y, z], t };
    }
    return null;
  }
  /** The spot on a floor you point at. Pointing at a wall gives the floor in front of it. */
  private ground(p: Vec3, d: Vec3): { room: Room; piece: FloorPiece; at: Vec3 } {
    const wall = this.wall(p, d), floor = this.floor(p, d, wall.t);
    if (floor) return floor;
    const { room } = wall.face, x = p[0] + d[0] * wall.t, z = p[2] + d[2] * wall.t, feet = p[1] - CONFIG.eye;
    const away = (f: FloorPiece) => off(x, f.x) + off(z, f.z) + Math.abs(f.y - feet) * 0.5, piece = [...room.floors].sort((a, b) => away(a) - away(b))[0];
    return { room, piece, at: [clamp(x, ...piece.x), piece.y, clamp(z, ...piece.z)] };
  }
  /** Where a ray enters a box, measured around the thing itself. */
  private enter(p: Vec3, d: Vec3, [low, high]: [Vec3, Vec3]): number | null {
    let near = -Infinity, far = Infinity;
    for (let k = 0; k < 3; k++) {
      if (Math.abs(d[k]) < 1e-7) { if (p[k] < low[k] || p[k] > high[k]) return null; continue; }
      const a = (low[k] - p[k]) / d[k], b = (high[k] - p[k]) / d[k];
      near = Math.max(near, Math.min(a, b)); far = Math.min(far, Math.max(a, b));
    }
    return far > Math.max(near, 0.05) && near > 0 ? near : null;
  }
  private around(i: Item<FurnitureId>, p: Vec3, d: Vec3): [Vec3, Vec3] {
    const m = this.matrix(i), back = M4.ry(-this.worldTurn(i));
    return [M4.pt(back, V.sub(p, [m[12], m[13], m[14]])), M4.pt(back, d)];
  }

  hit({ pos: p }: View, d: Vec3): Item<FurnitureId> | 'door' | null {
    const wall = this.wall(p, d);
    let best: { t: number; i: Item<FurnitureId> } | null = null;
    for (const i of this.items) {
      const [q, e] = this.around(i, p, d);
      for (const box of this.boxes(i.kind)) { const t = this.enter(q, e, box); if (t !== null && t < wall.t + 0.02 && (!best || t < best.t)) best = { t, i }; }
    }
    if (best) return best.i;
    const { exit } = this.house;
    return wall.face.turn === exit.turn && Math.abs(wall.face.at - exit.at[2]) < 0.01 && Math.abs(wall.u - exit.at[0]) < exit.wide / 2 && within(wall.y, [exit.at[1], exit.at[1] + exit.high]) ? 'door' : null;
  }

  // ---------- where things can go ----------
  aim(kind: FurnitureId, spin: number, { pos: p, yaw }: View, d: Vec3): Pick<Item<FurnitureId>, 'spot' | 'rot'> {
    const { zone, size: [w, h, deep] } = FURNITURE[kind], { room, piece, at } = this.ground(p, d);
    if (zone === 'wall') {
      const { face, u, y } = this.wall(p, d), [along, up] = this.clear(face, u, y, w, h);
      return { spot: { at: face.axis === 0 ? [face.at, up, along] : [along, up, face.at] }, rot: face.turn };
    }
    if (zone === 'ceiling') {
      const wall = this.wall(p, d), t = d[1] > 0.01 ? (wall.face.room.y[1] - p[1]) / d[1] : Infinity, over = t < wall.t ? wall.face.room : room;
      const [x, z] = t < wall.t ? [p[0] + d[0] * t, p[2] + d[2] * t] : [at[0], at[2]], r = Math.max(w, deep) / 2 + 0.05;
      return { spot: { at: [clamp(x, over.x[0] + r, over.x[1] - r), over.y[1], clamp(z, over.z[0] + r, over.z[1] - r)] }, rot: nearest(yaw) + spin };
    }
    const top = zone === 'small' ? this.surface(kind, p, d) : null;
    if (top) return { spot: { on: top.i.id, at: top.at }, rot: nearest(yaw - this.worldTurn(top.i)) + spin };
    // Not on your own toes.
    let [x, , z] = at;
    const flat = V.norm([d[0], 0, d[2]]), keep = deep / 2 + CONFIG.home.keepOff, far = Math.hypot(x - p[0], z - p[2]);
    if (far < keep) { x = p[0] + flat[0] * keep; z = p[2] + flat[2] * keep; }
    const rot = (zone === 'floor' ? this.backTo(room, piece, x, z, deep) : null) ?? nearest(yaw);
    return { spot: { at: this.fit(piece, kind, rot + spin, x, z) }, rot: rot + spin };
  }
  /** Close to a wall, furniture turns its back to it. */
  private backTo(room: Room, piece: FloorPiece, x: number, z: number, deep: number): number | null {
    const sides: [number, number][] = [];
    if (piece.x[0] === room.x[0]) sides.push([x - piece.x[0], QUARTER]);
    if (piece.x[1] === room.x[1]) sides.push([piece.x[1] - x, -QUARTER]);
    if (piece.z[0] === room.z[0]) sides.push([z - piece.z[0], 0]);
    if (piece.z[1] === room.z[1]) sides.push([piece.z[1] - z, Math.PI]);
    const [away, turn] = sides.sort((a, b) => a[0] - b[0])[0];
    return away < deep / 2 + CONFIG.home.wallPull ? turn : null;
  }
  /** Keeps all of something inside the walls. */
  private fit(piece: FloorPiece, kind: FurnitureId, rot: number, x: number, z: number): Vec3 {
    const { size: [w, , d] } = FURNITURE[kind], c = Math.abs(Math.cos(rot)), s = Math.abs(Math.sin(rot)), hold = (v: number, [a, b]: [number, number], half: number) => (b - a < half * 2 ? (a + b) / 2 : clamp(v, a + half, b - half));
    return [hold(x, piece.x, (w * c + d * s) / 2 + 0.02), piece.y, hold(z, piece.z, (w * s + d * c) / 2 + 0.02)];
  }
  /** Slides something along a wall, or up and down it, until it is clear of doors and windows. */
  private clear(f: Face, u: number, y: number, w: number, h: number): [number, number] {
    const edge = 0.1, blocks = gapsIn(this.house, f).map((g) => ({ span: g.span, y: g.y }));
    for (const i of [...this.house.windows, this.house.exit] as Inset[]) {
      const [across, along] = f.axis === 0 ? [i.at[0], i.at[2]] : [i.at[2], i.at[0]];
      if (Math.abs(across - f.at) < 0.01 && i.turn === f.turn) blocks.push({ span: [along - i.wide / 2, along + i.wide / 2], y: [i.at[1], i.at[1] + i.high] });
    }
    const across: [number, number] = [f.from + w / 2 + 0.03, f.to - w / 2 - 0.03], up: [number, number] = [f.room.y[0] + h / 2 + 0.16, f.room.y[1] - h / 2 - 0.07];
    const shut = blocks.map((b) => ({ u: [b.span[0] - w / 2 - edge, b.span[1] + w / 2 + edge] as const, y: [b.y[0] - h / 2 - edge, b.y[1] + h / 2 + edge] as const }));
    const wish: [number, number] = [across[0] > across[1] ? (f.from + f.to) / 2 : clamp(u, ...across), clamp(y, ...up)], inside = (v: number, [a, b]: readonly [number, number]) => v > a + 1e-6 && v < b - 1e-6;
    const us = [wish[0], ...shut.flatMap((b) => b.u).filter((v) => within(v, across))], ys = [wish[1], ...shut.flatMap((b) => b.y).filter((v) => within(v, up))];
    const away = ([a, b]: [number, number]) => Math.hypot(a - u, b - y);
    return us.flatMap((a) => ys.map((b): [number, number] => [a, b])).filter(([a, b]) => !shut.some((k) => inside(a, k.u) && inside(b, k.y))).sort((a, b) => away(a) - away(b))[0] ?? wish;
  }
  /** The top of the furniture you point at, if small things can stand there. Pointing at its front counts too. */
  private surface(kind: FurnitureId, p: Vec3, d: Vec3): { i: Item<FurnitureId>; at: Vec3 } | null {
    const { size: [w, , deep] } = FURNITURE[kind], wall = this.wall(p, d).t;
    let best: { t: number; i: Item<FurnitureId>; at: Vec3 } | null = null;
    for (const i of this.items) {
      const { top } = FURNITURE[i.kind];
      if (!top) continue;
      const [q, e] = this.around(i, p, d), [high, x, z, forward = 0] = top;
      for (const box of this.boxes(i.kind)) {
        const t = this.enter(q, e, box);
        if (t === null || t > wall + 0.02 || (best && t >= best.t)) continue;
        const hold = (v: number, size: number, own: number) => { const room = Math.max(0, (size - own) / 2); return clamp(v, -room, room); };
        best = { t, i, at: [hold(q[0] + e[0] * t, x, w), high, forward + hold(q[2] + e[2] * t - forward, z, deep)] };
      }
    }
    return best;
  }

  spun(i: Item<FurnitureId>, { yaw }: View): number {
    if (FURNITURE[i.kind].zone === 'wall' || !('at' in i.spot)) return 0;
    if ('on' in i.spot) return i.rot - nearest(yaw - (this.under(i.spot.on)?.rot ?? 0));
    const { at } = i.spot, room = this.roomOf(at), piece = room.floors.find((f) => f.y === at[1]);
    const back = piece && FURNITURE[i.kind].zone === 'floor' ? this.backTo(room, piece, at[0], at[2], FURNITURE[i.kind].size[2]) : null;
    return i.rot - (back ?? nearest(yaw));
  }
  settle(i: Item<FurnitureId>): void {
    if ('on' in i.spot || !('at' in i.spot)) return;
    const { at } = i.spot, piece = this.roomOf(at).floors.find((f) => f.y === at[1]), { zone } = FURNITURE[i.kind];
    if (piece && (zone === 'floor' || zone === 'small')) i.spot = { at: this.fit(piece, i.kind, i.rot, at[0], at[2]) };
  }
  setDown(i: Item<FurnitureId>): void {
    const m = this.matrix(i), rot = this.worldTurn(i), room = this.roomOf([m[12], m[13], m[14]]);
    const piece = room.floors.filter((f) => f.y <= m[13] + 0.1).sort((a, b) => b.y - a.y || off(m[14], a.z) - off(m[14], b.z))[0] ?? room.floors[0];
    i.rot = rot;
    i.spot = { at: this.fit(piece, i.kind, rot, m[12], m[14]) };
  }

  // ---------- wallpaper and floors ----------
  /** The rooms' papers, with the one you are about to put up already showing. */
  papersWith(kind: FurnitureId, { pos }: View, d: Vec3): Papers {
    const { zone } = FURNITURE[kind];
    if (zone !== 'wallpaper' && zone !== 'flooring') return this.papers;
    const wall = this.wall(pos, d), { id } = (this.floor(pos, d, wall.t)?.room ?? wall.face.room);
    return { ...this.papers, [id]: { ...this.papers[id], [zone === 'wallpaper' ? 'wall' : 'floor']: kind } };
  }
  use(kind: FurnitureId, view: View, d: Vec3): boolean {
    const { zone } = FURNITURE[kind];
    if (zone !== 'wallpaper' && zone !== 'flooring') return false;
    this.papers = this.papersWith(kind, view, d);
    return true;
  }

  // ---------- walking ----------
  /** The spots to walk through to get to where you clicked, or null if it isn't somewhere to walk. */
  path({ pos: p }: View, d: Vec3): [number, number][] | null {
    const { stairs, ways } = this.house, wall = this.wall(p, d), floor = this.floor(p, d, wall.t), feet = p[1] - CONFIG.eye, up = feet > (stairs.y[0] + stairs.y[1]) / 2;
    const name = (room: Room, high: boolean) => (room.id === 'hall' && high ? 'landing' : room.id), from = ways[name(this.roomOf(p), up)];
    let to: [number, number][], target: [number, number] | null = null;
    if (floor) { to = ways[name(floor.room, floor.at[1] > 0.1)]; target = [floor.at[0], floor.at[2]]; }
    else if (this.stairsHit(p, d, wall.t)) { to = up ? [] : ways.landing; if (up) target = ways.landing[0]; }
    else return null;
    let same = 0;
    while (same < from.length && same < to.length && from[same][0] === to[same][0] && from[same][1] === to[same][1]) same++;
    const onStairs = within(p[2], stairs.z) && within(p[0], stairs.x), back = onStairs ? [] : from.slice(same).reverse();
    return [...back, ...to.slice(same), ...(target ? [target] : [])];
  }
  private stairsHit(p: Vec3, d: Vec3, before: number): boolean {
    const { x, z, y } = this.house.stairs, slope = (y[1] - y[0]) / (z[1] - z[0]), t = (y[0] + (z[1] - p[2]) * slope - p[1]) / (d[1] + d[2] * slope);
    return t > 0 && t < before + 0.05 && within(p[0] + d[0] * t, x) && within(p[2] + d[2] * t, z);
  }

  /** One step across the floors and stairs, around the furniture. `from` is where your feet are. */
  step(from: Vec3, [x, z]: [number, number]): Vec3 {
    const solid = this.solids(from[1]).filter((s) => !this.inside(s, from[0], from[2]));
    const ok = (a: number, b: number): Vec3 | null => { const y = this.height(a, b, from[1]); return y === null || solid.some((s) => this.inside(s, a, b)) ? null : [a, y, b]; };
    let [a, b] = [x, z];
    for (const s of solid) if (this.inside(s, a, b)) [a, b] = this.pushOut(s, a, b);
    return ok(a, b) ?? ok(x, from[2]) ?? ok(from[0], z) ?? from;
  }
  /** How high the floor is, or null where you can't stand. */
  private height(x: number, z: number, now: number): number | null {
    const { body } = CONFIG.home, { stairs: s, rooms, doorways } = this.house, near = (y: number) => Math.abs(y - now) < 0.5;
    for (const r of rooms) for (const f of r.floors) if (near(f.y) && within(x, f.x, -body) && within(z, f.z, -body)) return f.y;
    for (const o of doorways) if (near(o.y[0]) && within(x, o.x, body + 0.02) && within(z, o.z, -body)) return o.y[0];
    if (!within(x, s.x, -body) || !within(z, s.z, body + 0.02)) return null;
    const y = s.y[0] + clamp((s.z[1] - z) / (s.z[1] - s.z[0]), 0, 1) * (s.y[1] - s.y[0]);
    return near(y) ? y : null;
  }
  private solids(feet: number): { at: Vec3; turn: number; half: [number, number] }[] {
    const { body } = CONFIG.home;
    return this.items.flatMap((i) => {
      const { zone, size: [w, h, d] } = FURNITURE[i.kind];
      return zone === 'floor' && h > 0.15 && 'at' in i.spot && Math.abs(i.spot.at[1] - feet) < 1.2 ? [{ at: i.spot.at, turn: i.rot, half: [w / 2 + body * 0.8, d / 2 + body * 0.8] as [number, number] }] : [];
    });
  }
  private local(s: { at: Vec3; turn: number }, x: number, z: number): Vec3 { return M4.pt(M4.ry(-s.turn), [x - s.at[0], 0, z - s.at[2]]); }
  private inside(s: { at: Vec3; turn: number; half: [number, number] }, x: number, z: number): boolean { const [a, , b] = this.local(s, x, z); return Math.abs(a) < s.half[0] - 1e-6 && Math.abs(b) < s.half[1] - 1e-6; }
  private pushOut(s: { at: Vec3; turn: number; half: [number, number] }, x: number, z: number): [number, number] {
    const q = this.local(s, x, z), [w, d] = s.half;
    if (w - Math.abs(q[0]) < d - Math.abs(q[2])) q[0] = Math.sign(q[0]) * w; else q[2] = Math.sign(q[2]) * d;
    const [a, , b] = M4.pt(M4.ry(s.turn), q);
    return [s.at[0] + a, s.at[2] + b];
  }
}
