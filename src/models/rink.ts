import { CONFIG } from '../config';
import type { Solid } from '../data/types';
import { M4, type Vec3 } from '../engine/math';
import type { MeshBuilder, Rgb } from '../engine/meshBuilder';
import { of } from '../engine/surfaces';
import { C, lit, mixc, PI, rgb, shade } from './palette';
import { around, lengthOf, outOf } from './rinkShape';
import type { TownModel } from './town';

// The big rink in the park, its stands, and the people in them. The long side runs along x, and the gate is in the middle of the north side.
const TAU = PI * 2, SIDES = [-1, 1], WHITE = rgb('#FFF8EE'), BLUE = rgb('#3F78C9'), RED = rgb('#D8434F'), DARK = of('metal', rgb('#3B3650')), GOLD = of('metal', rgb('#E2B04A')), BULB = lit(of('glass', rgb('#FFF3CF')), 0.35), BULBS = ['#FFC83D', '#E8536A', '#6CB9EC', '#8CCB5E'].map(rgb);

/** As big as a real ice hockey rink: 61 meters long and 26 meters wide. All of these are in meters, from the middle. */
export const RINK = { half: [30.5, 13] as [number, number], corner: 13, gate: 2.2, blue: 7.6, goal: 27.1, circle: 4.57, spots: [21, 6.7] as const, near: 6.1 };
const EDGE = around(RINK), LONG = lengthOf(RINK), GATE = RINK.gate / 2 / LONG;
/** The wide gate for the Zamboni, in the middle of the north east corner: how far around it is, and half of how wide it is. */
const DOOR = { at: (RINK.half[0] - RINK.corner + (PI / 4) * RINK.corner) / LONG, half: CONFIG.city.zamboni.gate.wide / 2 / LONG };

/** Boxes and circles that fill it exactly, so that people walk smoothly around it. */
const filled = (off: number, high: number): Solid[] => {
  const a = RINK.half[0] + off, b = RINK.half[1] + off, r = RINK.corner + off, u = a - r, v = b - r;
  return [{ at: [0, 0], half: [u, b], high }, ...(v > 0.1 ? [{ at: [0, 0] as [number, number], half: [a, v] as [number, number], high }] : []), ...SIDES.flatMap((x) => (v > 0.1 ? SIDES : [0]).map((z): Solid => ({ at: [x * u, z * v], r, high })))];
};

export const rink: TownModel = {
  solid: filled(0.3, 0.95),
  build: (g) => {
    const steps = 132, ice = of('ice', rgb('#DDF3FC')), blue = rgb('#4F92D6');
    const slab = (off: number, y: number, c: Rgb) => g.grid((u, v) => { const [x, z] = EDGE(u, off), k = v === 0 ? 0 : 1; return [x * k, v === 1 ? 0 : y, z * k]; }, steps, 2, c, true);
    /** Something that goes all around, except for the two gates: from `a` to `b` outside the ice, and from `y` up to `to`. */
    const ring = (a: number, b: number, y: number, to: number, c: Rgb) => { const side = [[a, y], [b, y], [b, to], [a, to], [a, y]]; for (const [p, q] of [[GATE, DOOR.at - DOOR.half], [DOOR.at + DOOR.half, 1 - GATE]]) g.grid((u, v) => { const [off, high] = side[Math.round(v * 4)], [x, z] = EDGE(p + u * (q - p), off); return [x, high, z]; }, Math.ceil(steps * (q - p)), 4, c, true); };
    slab(0.3, 0.08, C.white); slab(0, 0.1, ice);
    ring(0.13, 0.27, 0, 0.84, WHITE); ring(0.115, 0.13, 0.1, 0.24, C.yolk); ring(0.27, 0.285, 0.1, 0.24, C.yolk); ring(0.09, 0.31, 0.84, 0.94, blue);
    const z = -RINK.half[1] - 0.2;
    for (const s of SIDES) { g.box((s * RINK.gate) / 2, 0, z, 0.26, 1.2, 0.26, blue); g.ball((s * RINK.gate) / 2, 1.3, z, 0.16, 0.16, 0.16, GOLD, 12, 8); }
    g.box(0, 0.12, z, RINK.gate - 0.3, 0.68, 0.08, C.yolk); g.box(0, 0.4, z - 0.05, RINK.gate - 0.3, 0.12, 0.02, WHITE);
    for (const s of SIDES) { const [x, y] = EDGE(DOOR.at + s * (DOOR.half + 0.1 / LONG), 0.2); g.box(x, 0, y, 0.26, 1.2, 0.26, blue); g.ball(x, 1.3, y, 0.16, 0.16, 0.16, GOLD, 12, 8); }
    // Lamps all around, with strings of lights from one to the next.
    const n = 22, posts = Array.from({ length: n }, (_, i) => EDGE((i + 0.5) / n, 0.46));
    posts.forEach(([x, y], i) => {
      const [x2, y2] = posts[(i + 1) % n], hang = (t: number, low = 0): Vec3 => [x + (x2 - x) * t, 4.35 - Math.sin(t * PI) * 0.6 - low, y + (y2 - y) * t];
      g.cyl(x, 0, y, 0.07, 4.3, DARK, 0.055, 8); g.ball(x, 4.42, y, 0.2, 0.2, 0.2, BULB, 12, 8); g.tube((t) => hang(t), 0.014, DARK, 10, 4);
      for (let k = 1; k < 10; k++) g.ball(...hang(k / 10, 0.05), 0.065, 0.08, 0.065, lit(BULBS[(i * 9 + k) % BULBS.length], 0.4), 6, 5);
    });
  },
};

/** The lines of an ice hockey rink, painted in the ice: the red line, two blue lines, two goal lines, five circles, and the spots. */
export function hockeyLines(g: MeshBuilder): void {
  const y = 0.106, up = [0, 0, 0] as const, flat = (pts: [number, number][], c: Rgb) => g.add(pts.map(([x, z]) => [x, y, z]), [[0, 2, 1], [0, 3, 2]], c, true, pts.map(() => [...up])), soft = (c: Rgb) => mixc(c, WHITE, 0.16), red = soft(RED), blue = soft(BLUE);
  /** How far the ice goes at `x`. */
  const wide = (x: number) => { let z = RINK.half[1]; while (z > 0 && outOf({ at: [0, 0], ...RINK }, [x, z]).far > 0) z -= 0.02; return z; };
  const line = (x: number, thick: number, c: Rgb) => { const z = wide(Math.abs(x) + thick / 2); flat([[x - thick / 2, -z], [x + thick / 2, -z], [x + thick / 2, z], [x - thick / 2, z]], c); };
  const ring = (x: number, z: number, r: number, thick: number, c: Rgb, from = 0, to = TAU) => { const n = Math.ceil(((to - from) / TAU) * 48); for (let i = 0; i < n; i++) { const [a, b] = [i, i + 1].map((k) => from + ((to - from) * k) / n), at = (t: number, q: number): [number, number] => [x + Math.cos(t) * q, z + Math.sin(t) * q]; flat([at(a, r), at(b, r), at(b, r - thick), at(a, r - thick)], c); } };
  const spot = (x: number, z: number, r: number, c: Rgb) => ring(x, z, r, r, c);
  line(0, 0.3, red); for (const s of SIDES) { line(s * RINK.blue, 0.3, blue); line(s * RINK.goal, 0.09, red); }
  for (let i = -19; i <= 19; i++) if (i % 2) g.add([[-0.06, 0], [0.06, 0], [0.06, 0.34], [-0.06, 0.34]].map(([a, b]) => [a, y + 0.002, i * 0.64 + b - 0.17]), [[0, 2, 1], [0, 3, 2]], WHITE, true, [up, up, up, up]); // the red line is dashed
  ring(0, 0, RINK.circle, 0.09, blue); spot(0, 0, 0.2, blue); ring(0, RINK.half[1], 3.05, 0.09, red, PI, TAU);
  for (const s of SIDES) for (const t of SIDES) {
    const [x, z] = [s * RINK.spots[0], t * RINK.spots[1]];
    ring(x, z, RINK.circle, 0.09, red); spot(x, z, 0.32, red); spot(s * RINK.near, z, 0.32, red);
    for (const a of SIDES) for (const b of SIDES) { flat([[x + a * 0.6, z + b * 0.4], [x + a * 1.7, z + b * 0.4], [x + a * 1.7, z + b * 0.48], [x + a * 0.6, z + b * 0.48]], red); flat([[x + a * 0.6, z + b * 0.4], [x + a * 0.68, z + b * 0.4], [x + a * 0.68, z + b * 1.2], [x + a * 0.6, z + b * 1.2]], red); }
  }
  // In front of each goal, a light blue half circle with a red edge.
  for (const s of SIDES) { const from = s > 0 ? PI / 2 : -PI / 2, x = s * RINK.goal; ring(x, 0, 1.83, 1.83, soft(rgb('#8CCBF0')), from, from + PI); ring(x, 0, 1.88, 0.09, red, from, from + PI); }
}

// ---------- the stands ----------
const TIER = { up: 0.4, first: 0.42, deep: 0.85, seat: 0.72, rows: 4 };
const stand = (long: number): TownModel => ({
  solid: [{ at: [0, 0], half: [long / 2 + 0.1, (TIER.rows * TIER.deep) / 2 + 0.1], high: 1.9 }],
  build: (g) => {
    const deep = TIER.rows * TIER.deep;
    for (let r = 0; r < TIER.rows; r++) {
      const high = TIER.first + r * TIER.up, z = deep / 2 - (r + 0.5) * TIER.deep;
      g.box(0, 0, z, long, high - 0.07, TIER.deep, r % 2 ? rgb('#3E6FB5') : rgb('#4F86CB'));
      g.box(0, high - 0.07, z - 0.12, long + 0.06, 0.07, 0.5, of('wood', rgb('#E7B274'))); g.box(0, high - 0.09, z + 0.27, long + 0.02, 0.03, 0.28, rgb('#C7D6EA'));
    }
    for (const s of SIDES) { g.box((s * long) / 2, 0, -deep / 2, 0.12, 2.6, 0.12, DARK); g.ball((s * long) / 2, 2.68, -deep / 2, 0.11, 0.11, 0.11, GOLD, 10, 7); }
    g.box(0, 2.42, -deep / 2, long, 0.09, 0.07, DARK); g.box(0, 2.0, -deep / 2, long, 0.05, 0.05, DARK);
    // Little flags along the railing.
    for (let i = 0, n = Math.floor(long / 0.8); i < n; i++) { const x = -long / 2 + (i + 0.5) * (long / n); g.add([[x - 0.2, 2.42, -deep / 2 + 0.05], [x + 0.2, 2.42, -deep / 2 + 0.05], [x, 2.08, -deep / 2 + 0.06], [x - 0.2, 2.42, -deep / 2 + 0.03], [x + 0.2, 2.42, -deep / 2 + 0.03], [x, 2.08, -deep / 2 + 0.02]], [[0, 2, 1], [3, 4, 5]], BULBS[i % 4], true); }
  },
});
export const STANDS = { standLong: 42, standShort: 17 } as const;
export const standLong = stand(STANDS.standLong), standShort = stand(STANDS.standShort);
/** Every seat in a stand: across, up and back. */
export const seatsOf = (long: number): Vec3[] => Array.from({ length: TIER.rows }, (_, r) => { const n = Math.floor((long - 0.6) / TIER.seat); return Array.from({ length: n }, (_, i): Vec3 => [(i - (n - 1) / 2) * TIER.seat, TIER.first + r * TIER.up, (TIER.rows * TIER.deep) / 2 - (r + 0.5) * TIER.deep - 0.1]); }).flat();

const SKINS = ['#FBD9C2', '#F0BE98', '#D69B6D', '#A86F48', '#7A4B32', '#57352A'].map((c) => of('skin', rgb(c))), HAIRS = ['#3A2A26', '#5B3A28', '#8A5A34', '#D9A45B', '#C4623A', '#C9C6CE'].map(rgb), COATS = ['#E8536A', '#F2994A', '#F2C84B', '#63B36C', '#3F9FA3', '#5B8FDB', '#8A63C7', '#EE86AE', '#FFF3E3', '#3E4668'].map((c) => of('knit', rgb(c)));
/** Somebody in winter clothes who sits and watches, made of few triangles because there are so many. `n` says who. With `joy` their arms are up. */
export function fan(g: MeshBuilder, n: number, joy: boolean): void {
  const pick = <T>(list: readonly T[], k: number): T => { const v = Math.sin(n * 127.1 + k * 311.7) * 43758.5; return list[Math.floor((v - Math.floor(v)) * list.length)]; };
  const skin = pick(SKINS, 1), hair = pick(HAIRS, 2), coat = pick(COATS, 3), warm = pick(COATS, 4), legs = pick(COATS.slice(5), 5), kind = pick([0, 0, 1, 2, 3], 6), size = pick([0.86, 0.92, 1, 1.06, 1.12], 7), look = pick([-0.5, -0.2, 0, 0.2, 0.5], 8);
  const limb = (a: Vec3, b: Vec3, r: number, c: Rgb) => g.tube((t) => a.map((v, i) => v + (b[i] - v) * t), r, c, 1, 5), blob = (x: number, y: number, z: number, a: number, b: number, d: number, c: Rgb, nu = 7, nv = 4) => g.grid((u, v) => { const t = u * TAU, q = v * PI, s = Math.sin(q); return [x + a * s * Math.cos(t), y + b * Math.cos(q), z + d * s * Math.sin(t)]; }, nu, nv, c);
  g.with(M4.scale(size), () => {
    for (const s of SIDES) { limb([s * 0.09, 0.08, 0], [s * 0.1, 0.09, 0.36], 0.075, legs); limb([s * 0.1, 0.09, 0.36], [s * 0.1, -0.22, 0.4], 0.06, legs); blob(s * 0.1, -0.25, 0.45, 0.075, 0.06, 0.12, DARK, 6, 3); }
    g.grid((u, v) => { const a = u * TAU, r = [0.19, 0.2, 0.17, 0.08][Math.round(v * 3)]; return [Math.cos(a) * r, [0, 0.14, 0.38, 0.5][Math.round(v * 3)], Math.sin(a) * r * 0.9]; }, 9, 3, coat);
    for (const s of SIDES) { const elbow: Vec3 = joy ? [s * 0.33, 0.52, 0.04] : [s * 0.24, 0.2, 0.08], end: Vec3 = joy ? [s * 0.36, 0.84, 0.06] : [s * 0.1, 0.16, 0.26]; limb([s * 0.16, 0.42, 0], elbow, 0.055, coat); limb(elbow, end, 0.048, coat); blob(...end, 0.06, 0.06, 0.06, warm, 5, 3); }
    g.with(M4.of(M4.move(0, 0.7, 0), M4.ry(look), M4.rx(joy ? -0.12 : 0.1)), () => {
      blob(0, 0, 0, 0.225, 0.215, 0.205, skin, 9, 6); blob(0, 0.035, -0.035, 0.24, 0.225, 0.215, hair, 9, 5);
      blob(0, -0.03, 0.05, 0.19, 0.17, 0.165, skin, 9, 5);
      for (const s of SIDES) { blob(s * 0.078, -0.005, 0.2, 0.026, joy ? 0.012 : 0.04, 0.016, C.ink, 5, 3); blob(s * 0.12, -0.075, 0.178, 0.03, 0.02, 0.012, mixc(skin, C.red, 0.35), 5, 2); }
      if (joy) blob(0, -0.095, 0.2, 0.05, 0.042, 0.02, rgb('#7A1D2C'), 6, 3); else g.tube((t) => { const a = PI * (1.15 + t * 0.7); return [Math.cos(a) * 0.05, -0.06 + Math.sin(a) * 0.03, 0.212]; }, 0.009, rgb('#7A2638'), 3, 3);
      if (kind === 1) for (const s of SIDES) blob(s * 0.25, -0.03, -0.05, 0.08, 0.13, 0.08, hair); else if (kind === 2) blob(0, -0.14, -0.13, 0.21, 0.22, 0.11, hair); else if (kind === 3) blob(0, 0.28, -0.06, 0.1, 0.09, 0.1, hair);
      if (kind !== 3) { g.grid((u, v) => { const a = u * TAU, q = v * PI * 0.42; return [Math.sin(q) * 0.262 * Math.cos(a), 0.06 + Math.cos(q) * 0.225, -0.025 + Math.sin(q) * 0.245 * Math.sin(a)]; }, 9, 3, warm); g.tube((t) => [Math.cos(t * TAU) * 0.25, 0.11, -0.025 + Math.sin(t * TAU) * 0.234], 0.035, shade(warm, 0.86), 9, 4); blob(0, 0.31, -0.03, 0.065, 0.06, 0.065, WHITE, 5, 3); }
    });
    g.tube((t) => [Math.cos(t * TAU) * 0.12, 0.485, Math.sin(t * TAU) * 0.12], 0.05, warm, 7, 4);
  });
}

/** Five little stars that go around the head of somebody who has just fallen. */
export function dizzyStars(g: MeshBuilder): void {
  const star = Array.from({ length: 10 }, (_, i) => { const a = PI / 2 + (i / 10) * TAU, r = i % 2 ? 0.032 : 0.075; return [Math.cos(a) * r, Math.sin(a) * r]; }), n = star.length, c = lit(C.yolk, 0.5);
  for (let k = 0; k < 5; k++) g.with(M4.of(M4.ry((k / 5) * TAU), M4.move(0, k % 2 ? 0.05 : 0, 0.33)), (q) => q.add([...[1, -1].flatMap((s) => [[0, 0, s * 0.03], ...star.map(([x, y]) => [x, y, s * 0.012])])], [...star.flatMap((_, i) => { const a = i + 1, b = ((i + 1) % n) + 1, o = n + 1; return [[0, a, b], [o, o + b, o + a], [a, o + a, o + b], [a, o + b, b]]; })], c, true));
}
