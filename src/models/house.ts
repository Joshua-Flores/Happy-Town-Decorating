import type { FloorPiece, House, Inset, Room } from '../data/house';
import { M4 } from '../engine/math';
import type { MeshBuilder, Rgb } from '../engine/meshBuilder';
import { LOOK, of } from '../engine/surfaces';
import { richView } from './richView';
import { build, C, PI, rgb, shade } from './palette';

// The inside of the house: walls, floors, stairs, doors and windows. Everything you can move is in furniture.ts.
const TRIM = of('plaster', rgb('#FFF6EA')), CEILING = of('plaster', rgb('#FFF4E4')), STEP = of('wood', rgb('#E3B47C')), RISER = rgb('#FFF6EA'), RUNNER = of('velvet', rgb('#F08FA6')), DOOR = of('gloss', rgb('#2E9C7A'));
const DEEP = 0.09;

/** What the walls, floors and windows are drawn from. A shop has these too. */
export type Inside = Pick<House, 'rooms' | 'doorways' | 'windows' | 'exit' | 'glass' | 'front'>;

/** One side of a room, seen from inside. It runs from `from` to `to` along the other axis. */
export interface Face { room: Room; axis: 0 | 2; at: number; /** Which way is into the room. */ into: 1 | -1; turn: number; from: number; to: number; /** A railing, where nothing can hang. */ rail: boolean }
export const facesOf = (r: Room): Face[] => ([
  { room: r, axis: 0, at: r.x[0], into: 1, turn: PI / 2, from: r.z[0], to: r.z[1] }, { room: r, axis: 0, at: r.x[1], into: -1, turn: -PI / 2, from: r.z[0], to: r.z[1] },
  { room: r, axis: 2, at: r.z[0], into: 1, turn: 0, from: r.x[0], to: r.x[1] }, { room: r, axis: 2, at: r.z[1], into: -1, turn: PI, from: r.x[0], to: r.x[1] },
] as Omit<Face, 'rail'>[]).map((f) => ({ ...f, rail: !!r.outside?.rails.some((t) => Math.abs(t - f.turn) < 0.01) }));
/** The gaps in one side of a room: where they start and stop, and how high they are. */
export const gapsIn = (h: Inside, f: Face) => h.doorways.filter((d) => { const across = f.axis === 0 ? d.x : d.z; return across.some((v) => Math.abs(v - f.at) < 0.01) && d.y[0] >= f.room.y[0] && d.y[1] <= f.room.y[1] && Math.min(...(f.axis === 0 ? d.z : d.x)) < f.to && Math.max(...(f.axis === 0 ? d.z : d.x)) > f.from; }).map((d) => ({ span: f.axis === 0 ? d.z : d.x, y: d.y }));

/** The windows in one side of a room, measured the same way. */
const panesIn = (h: Inside, f: Face) => h.windows.flatMap(({ at, turn, wide, high }) => {
  const [across, along] = f.axis === 0 ? [at[0], at[2]] : [at[2], at[0]];
  return Math.abs(across - f.at) < 0.01 && Math.abs(turn - f.turn) < 0.01 && at[1] >= f.room.y[0] && at[1] < f.room.y[1] && along > f.from && along < f.to ? [{ span: [along - wide / 2, along + wide / 2] as [number, number], y: [at[1], at[1] + high] as [number, number] }] : [];
});

const point = (f: Face, u: number, y: number, out = 0) => (f.axis === 0 ? [f.at + f.into * out, y, u] : [u, y, f.at + f.into * out]);

/** Walls of one room. Texture positions are in meters, so any wallpaper fits. */
export const roomWalls = (h: Inside, r: Room): MeshBuilder => build((g) => {
  for (const f of facesOf(r).filter((o) => !o.rail)) {
    const quad = (a: number, b: number, y0: number, y1: number) => { if (b - a > 0.001 && y1 - y0 > 0.001) g.add([point(f, a, y0), point(f, b, y0), point(f, b, y1), point(f, a, y1)], [[0, 1, 2], [0, 2, 3]], C.white, true, [[a, -y0], [b, -y0], [b, -y1], [a, -y1]]); };
    // One strip for each stretch of wall, with the wall under, between and over its gaps. Next to stairs there can be two over each other.
    const gaps = [...gapsIn(h, f), ...(h.glass ? panesIn(h, f) : [])], edges = [...new Set([f.from, f.to, ...gaps.flatMap((k) => k.span)])].sort((a, b) => a - b);
    for (let i = 0; i + 1 < edges.length; i++) {
      const [a, b] = [edges[i], edges[i + 1]];
      let low = r.y[0];
      for (const { y } of gaps.filter((k) => k.span[0] < b - 0.001 && k.span[1] > a + 0.001).sort((p, q) => p.y[0] - q.y[0])) { quad(a, b, low, y[0]); low = y[1]; }
      quad(a, b, low, r.y[1]);
    }
  }
});
const flat = (g: MeshBuilder, { x, z }: Pick<FloorPiece, 'x' | 'z'>, y: number, color: readonly number[] = C.white) => g.add([[x[0], y, z[0]], [x[1], y, z[0]], [x[1], y, z[1]], [x[0], y, z[1]]], [[0, 2, 1], [0, 3, 2]], color, true, [[x[0], z[0]], [x[1], z[0]], [x[1], z[1]], [x[0], z[1]]]);
export const roomFloors = (h: Inside, r: Room): MeshBuilder => build((g) => {
  r.floors.forEach((p) => flat(g, p, p.y));
  if (r.id === 'hall') for (const d of h.doorways) if (!d.rail) flat(g, d, d.y[0]); // the doorways carry on the hall's floor
});

export const ceilings = (h: Inside): MeshBuilder => build((g) => h.rooms.forEach((r) => { if (!r.outside) flat(g, r, r.y[1], h.glass ? of('plaster', C.white) : CEILING); }));

export const woodwork = (h: Inside): MeshBuilder => build((g) => {
  // Boards along the bottom of the walls, and a thin one along the top.
  for (const r of h.rooms) for (const f of facesOf(r)) for (const { y, x, z } of r.floors) {
    const along = f.axis === 0 ? z : x, across = f.axis === 0 ? x : z;
    if (f.rail || !across.some((v) => Math.abs(v - f.at) < 0.01)) continue;
    let from = along[0];
    const board = (a: number, b: number, low: number, high: number, deep: number) => { if (b - a < 0.01) return; const [px, , pz] = point(f, (a + b) / 2, 0, deep / 2); g.box(px, low, pz, f.axis === 0 ? deep : b - a, high, f.axis === 0 ? b - a : deep, TRIM); };
    /** A strip with a slope on it, from one corner of its shape to the next: how far out of the wall, and how high. */
    const strip = (a: number, b: number, shape: [number, number][]) => { if (b - a > 0.01) for (let i = 0; i + 1 < shape.length; i++) { const [[o, l], [q, h]] = [shape[i], shape[i + 1]], tris = [[0, 1, 2], [0, 2, 3]]; g.add([point(f, a, l, o), point(f, b, l, o), point(f, b, h, q), point(f, a, h, q)], tris, TRIM, true); } };
    const foot = (a: number, b: number, low: number) => { if (LOOK.rich) strip(a, b, [[0.025, low + 0.13], [0, low + 0.165]]); };
    for (const gap of gapsIn(h, f).filter((k) => k.y[0] === y).sort((a, b) => a.span[0] - b.span[0])) { board(from, gap.span[0] - DEEP, y, 0.13, 0.025); foot(from, gap.span[0] - DEEP, y); from = gap.span[1] + DEEP; }
    board(from, along[1], y, 0.13, 0.025); foot(from, along[1], y);
    if (LOOK.rich) { const top = r.y[1]; strip(along[0], along[1], [[0, top - 0.13], [0.022, top - 0.12], [0.03, top - 0.085], [0.085, top - 0.02], [0.085, top]]); } else board(along[0], along[1], r.y[1] - 0.07, 0.07, 0.035);
  }
  // Frames around the doorways.
  for (const { x, z, y, rail } of h.doorways) {
    const mx = (x[0] + x[1]) / 2, wide = x[1] - x[0] + 0.07, high = y[1] - y[0];
    if (z[1] - z[0] < x[1] - x[0]) { // you walk through this one north and south
      const mz = (z[0] + z[1]) / 2, deep = z[1] - z[0] + 0.07;
      for (const [edge, s] of [[x[0], -1], [x[1], 1]]) g.box(edge + (s * DEEP) / 2, y[0], mz, DEEP + 0.004, high + DEEP, deep, TRIM);
      g.box(mx, y[1], mz, x[1] - x[0], DEEP, deep, TRIM);
      continue;
    }
    if (rail) g.box(mx, y[0] - (h.glass ? 0.05 : 0.02), (z[0] + z[1]) / 2, wide + 0.06, 0.07, z[1] - z[0], h.glass ? TRIM : STEP);
    for (const [edge, s] of [[z[0], -1], [z[1], 1]]) g.box(mx, y[0], edge + (s * DEEP) / 2, wide, high + DEEP, DEEP + 0.004, TRIM);
    g.box(mx, y[1], (z[0] + z[1]) / 2, wide, DEEP, z[1] - z[0], TRIM);
  }
});

export const staircase = (h: Pick<House, 'stairs'>): MeshBuilder => build((g) => {
  if (!h.stairs.steps) return;
  const { x, z, y, steps } = h.stairs, run = (z[1] - z[0]) / steps, rise = (y[1] - y[0]) / steps, mx = (x[0] + x[1]) / 2, wide = x[1] - x[0];
  for (let i = 0; i < steps; i++) {
    const front = z[1] - i * run, top = y[0] + (i + 1) * rise, last = i === steps - 1;
    g.box(mx, top - rise, front - run / 2, wide, rise - 0.035, run, RISER);
    if (!last) g.box(mx, top - 0.035, front - run / 2 + 0.012, wide, 0.035, run + 0.024, STEP);
    else g.box(mx, top - 0.036, front - run / 2 + 0.012, wide, 0.035, run + 0.024, STEP);
    g.box(mx, top - rise, front + 0.004, 0.95, rise - 0.036, 0.02, shade(RUNNER, 0.9));
    if (!last) g.box(mx, top - 0.01, front - run / 2 + 0.014, 0.95, 0.018, run + 0.03, RUNNER);
  }
  for (const s of [-1, 1]) {
    const px = mx + s * (wide / 2 - 0.07);
    g.tube((t) => [px, y[0] + 0.88 + t * (y[1] - y[0]), z[1] - t * (z[1] - z[0])], 0.028, STEP, 10, 8);
    for (const t of [0.04, 0.35, 0.65, 0.96]) g.box(px + s * 0.035, y[0] + 0.84 + t * (y[1] - y[0]), z[1] - t * (z[1] - z[0]), 0.07, 0.03, 0.03, C.gold);
  }
});

/** Closes off what is under the stairs, on the side where a wall is open. */
export const stairSide = ({ x, z, y }: House['stairs'], side: 0 | 1, color: Rgb): MeshBuilder => build((g) => { const at = x[side] + (side ? -0.012 : 0.012); g.add([[at, y[0], z[1]], [at, y[0], z[0]], [at, y[1] - 0.02, z[0]]], [[0, 1, 2]], color, true); });

const inset = (g: MeshBuilder, { at, turn }: Inset, fn: (g: MeshBuilder) => void) => g.with(M4.of(M4.move(...at), M4.ry(turn)), fn);

const STEEL = of('metal', rgb('#3B3650')), BRASS = of('metal', rgb('#D9AE5C'));
/** Thin dark frames with a bar about every meter and a half, for windows as tall as the room. */
const tallFrame = (q: MeshBuilder, { wide, high }: Inset): void => {
  const bars = Math.max(1, Math.round(wide / 1.4)), t = 0.05;
  for (let i = 0; i <= bars; i++) q.box(-wide / 2 + (i * wide) / bars, 0, 0, t, high, 0.09, STEEL);
  for (const y of [0, high - t]) q.box(0, y, 0, wide + t, t, 0.09, STEEL);
};
/** Two doors that meet in the middle, a gold frame, and the arrow for up. */
const elevator = (g: MeshBuilder, exit: Inset): void => {
  inset(g, exit, (q) => {
    const { wide, high } = exit, t = 0.12;
    for (const s of [-1, 1]) { q.box((s * (wide + t)) / 2, 0, 0.03, t, high + t, 0.1, BRASS); q.box((s * wide) / 4, 0, 0.012, wide / 2 - 0.012, high, 0.03, of('steel', s < 0 ? rgb('#CFCBDA') : rgb('#D9D6E3'))); q.box(s * (wide / 2 - 0.16), 0.12, 0.03, 0.03, high - 0.24, 0.012, C.white); }
    q.box(0, high, 0.03, wide, t, 0.1, BRASS); q.box(0, 0, 0.02, 0.014, high, 0.03, STEEL);
    q.box(0, high + 0.22, 0.02, 0.5, 0.2, 0.05, STEEL); q.add([[-0.07, high + 0.27, 0.05], [0.07, high + 0.27, 0.05], [0, high + 0.38, 0.05]], [[0, 1, 2]], [...C.yolk, 0.6], true);
    q.box(wide / 2 + 0.36, 0.98, 0.012, 0.13, 0.26, 0.025, BRASS); for (const y of [1.05, 1.15]) q.ball(wide / 2 + 0.36, y, 0.04, 0.028, 0.028, 0.012, [...C.white, 0.3], 10, 7);
  });
  const [x, y, z] = exit.at;
  g.box(x, y, z - 0.62, 1.5, 0.02, 0.8, of('turf', rgb('#8E2F4A'))); g.box(x, y + 0.002, z - 0.62, 1.34, 0.021, 0.64, of('turf', rgb('#B9425F')));
};
/** The railings of a terrace: brass on dark posts. The glass between them is in `panes`. */
export const terraces = (h: Inside): MeshBuilder => build((g) => {
  for (const r of h.rooms.filter((o) => o.outside)) {
    const [x0, x1] = r.x, [z0, z1] = r.z, top = r.y[1], y = r.y[0], rails = facesOf(r).filter((f) => f.rail);
    for (const f of rails) {
      const long = f.to - f.from, n = Math.round(long / 1.2), bar = (low: number, high: number, deep: number, color: Rgb) => { const [px, , pz] = point(f, (f.from + f.to) / 2, 0); g.box(px, y + low, pz, f.axis === 0 ? deep : long, high, f.axis === 0 ? long : deep, color); };
      bar(-0.3, 0.38, 0.16, rgb('#EFEAF2')); bar(RAIL - 0.05, 0.06, 0.09, BRASS);
      for (let i = 0; i <= n; i++) { const [px, , pz] = point(f, f.from + (i * long) / n, 0); g.box(px, y + 0.06, pz, 0.045, RAIL - 0.1, 0.045, STEEL); }
    }
    // White beams overhead, on posts in the corners that have no wall.
    for (const [px, pz] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1]]) if (rails.some((f) => Math.abs((f.axis === 0 ? px : pz) - f.at) < 0.01)) g.box(px + Math.sign((x0 + x1) / 2 - px) * 0.07, y, pz + Math.sign((z0 + z1) / 2 - pz) * 0.07, 0.13, top - y, 0.13, TRIM);
    for (const pz of [z0 + 0.07, z1 - 0.07]) g.box((x0 + x1) / 2, top, pz, x1 - x0, 0.16, 0.13, TRIM);
    const n = Math.round((x1 - x0) / 0.8);
    for (let i = 0; i <= n; i++) g.box(x0 + 0.07 + (i * (x1 - x0 - 0.14)) / n, top + 0.1, (z0 + z1) / 2, 0.08, 0.13, z1 - z0 + 0.3, TRIM);
  }
});
/** How high a railing is. */
const RAIL = 1.06;
/** All the glass in it. It is drawn see-through. */
export const panes = (h: Inside): MeshBuilder => build((g) => {
  const tint = rgb('#CFEAF7');
  for (const w of h.windows) inset(g, w, (q) => q.panel(w.wide, w.high, 0, false, tint));
  for (const { x, z, y, rail } of h.doorways) if (rail) g.with(M4.of(M4.move((x[0] + x[1]) / 2, y[0], (z[0] + z[1]) / 2), M4.ry(PI / 2)), (q) => q.panel(z[1] - z[0], y[1] - y[0], 0, false, tint));
  for (const r of h.rooms) for (const f of facesOf(r).filter((o) => o.rail)) { const [px, , pz] = point(f, (f.from + f.to) / 2, 0); g.with(M4.of(M4.move(px, r.y[0] + 0.08, pz), M4.ry(f.turn)), (q) => q.panel(f.to - f.from, RAIL - 0.14, 0, false, tint)); }
});

export const windowFrames = (h: Inside): MeshBuilder => build((g) => {
  for (const w of h.windows) inset(g, w, (q) => {
    if (h.glass) { tallFrame(q, w); return; }
    const { wide, high } = w, t = 0.075;
    for (const s of [-1, 1]) q.box((s * (wide + t)) / 2, -t, 0.025, t, high + t * 2, 0.07, TRIM);
    q.box(0, high, 0.025, wide, t, 0.07, TRIM);
    q.box(0, -t, 0.06, wide + t * 3.4, t, 0.14, TRIM);
    q.box(0, 0, 0.02, 0.045, high, 0.04, TRIM); q.box(0, high * 0.6, 0.02, wide, 0.045, 0.04, TRIM);
  });
  if (h.front === 'elevator') { elevator(g, h.exit); return; }
  inset(g, h.exit, (q) => {
    const { wide, high } = h.exit, t = 0.09;
    for (const s of [-1, 1]) q.box((s * (wide + t)) / 2, 0, 0.03, t, high + t, 0.08, TRIM);
    q.box(0, high, 0.03, wide, t, 0.08, TRIM); q.box(0, 0, 0.012, wide, high, 0.03, DOOR);
    for (const y of [0.18, 0.82, 1.46]) q.box(0, y, 0.025, wide - 0.3, 0.48, 0.025, shade(DOOR, 1.16));
    q.ball(wide / 2 - 0.12, 0.98, 0.075, 0.042, 0.042, 0.042, C.gold, 14, 10); q.ball(0, 1.68, 0.045, 0.03, 0.03, 0.015, C.gold, 10, 7);
  });
  // A doormat.
  const [x, y, z] = h.exit.at;
  g.box(x, y, z - 0.5, 1.0, 0.02, 0.55, of('turf', rgb('#C98F5A'))); g.box(x, y + 0.002, z - 0.5, 0.86, 0.021, 0.41, of('turf', rgb('#F0D0A4')));
});
/** What you see through the windows, one picture each. */
/** `out` is how far in front of the wall, in meters. */
export const windowViews = (h: Inside, out = 0.008): MeshBuilder => build((g) => h.windows.forEach((w, i) => inset(g, w, (q) => {
  const { wide, high } = w, x = wide / 2, across = wide / 4, u = (i * 0.37) % 1, v = high / 2;
  q.add([[-x, 0, out], [x, 0, out], [x, high, out], [-x, high, out]], [[0, 1, 2], [0, 2, 3]], C.white, true, [[u, 0.98], [u + across, 0.98], [u + across, Math.max(0, 0.98 - v)], [u, Math.max(0, 0.98 - v)]]);
})));

/** Trees and hills in the evening sun, or in the morning. It repeats sideways. */
export function paintView(morning = false): HTMLCanvasElement {
  const canvas = document.createElement('canvas'), W = (canvas.width = 1024), H = (canvas.height = 512), x = canvas.getContext('2d')!;
  const sky = x.createLinearGradient(0, 0, 0, H);
  for (const [t, c] of morning ? ([[0, '#6DB6F2'], [0.5, '#A9D8F8'], [0.8, '#E3F3FC'], [1, '#FFF3DC']] as const) : ([[0, '#A9B4EC'], [0.4, '#F6C3C4'], [0.75, '#FFDCA4'], [1, '#FFE6B8']] as const)) sky.addColorStop(t, c);
  x.fillStyle = sky; x.fillRect(0, 0, W, H);
  if (LOOK.rich) return richView(canvas, morning);
  const again = (fn: (dx: number) => void) => { for (const dx of [-W, 0, W]) fn(dx); };
  const ball = (c: string, a: number, b: number, rx: number, ry = rx) => again((dx) => { x.fillStyle = c; x.beginPath(); x.ellipse(a + dx, b, rx, ry, 0, 0, 7); x.fill(); });
  for (const [a, b, s] of [[170, 110, 1], [560, 70, 0.8], [860, 150, 1.2]]) for (const [dx, dy, r] of [[-38, 8, 24], [0, -8, 36], [40, 6, 26]]) ball('rgba(255,250,240,.85)', a + dx * s, b + dy * s, r * s, r * s * 0.72);
  for (const [a, r] of [[120, 260], [480, 300], [860, 270]]) ball('#A9C98C', a, 470, r, 130);
  for (const [a, b, r, c] of [[70, 340, 62, '#5FA269'], [240, 370, 46, '#77B56E'], [400, 330, 70, '#4F955F'], [610, 366, 50, '#77B56E'], [760, 336, 66, '#5FA269'], [940, 372, 44, '#4F955F']] as const) {
    again((dx) => { x.fillStyle = '#8C5936'; x.fillRect(a + dx - 7, b, 14, 100); });
    ball(c, a, b, r); ball('rgba(255,240,170,.28)', a - r * 0.28, b - r * 0.3, r * 0.55);
  }
  x.fillStyle = '#86B863'; x.fillRect(0, 430, W, H);
  for (let i = 0; i < 40; i++) ball(['#F59DB6', '#FFD45C', '#FFFFFF'][i % 3], (i * 167) % W, 448 + ((i * 53) % 50), 5);
  return canvas;
}
