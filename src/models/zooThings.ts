import { CONFIG } from '../config';
import type { Solid } from '../data/types';
import { M4, type Vec3 } from '../engine/math';
import type { MeshBuilder, Rgb } from '../engine/meshBuilder';
import { LOOK, of } from '../engine/surfaces';
import { C as COLORS, GREENS, lit, PI, rgb, shade } from './palette';
import type { TownModelId } from './town';

/** Green things have real leaves. */
const C = { ...COLORS, leaf: GREENS.leaf, moss: GREENS.moss, wood: of('wood', COLORS.wood), red: of('gloss', COLORS.red), gold: of('metal', COLORS.gold) };
// Everything that stands in the zoo, apart from the animals. Fronts face +z, the ground is at y = 0.
const TAU = PI * 2, SIDES = [-1, 1];
const ICE = of('gloss', rgb('#F2FAFF')), COLD = of('gloss', rgb('#BFE0F2')), BARK = of('wood', rgb('#8A5E40')), STONE = of('stone', rgb('#B9A9A0')), WATER = of('glass', rgb('#5DB9CC')), POST = of('wood', rgb('#6E4630')), WHITE = of('paint', rgb('#FFF6EA'));
const rnd = (n: number) => { const v = Math.sin(n * 91.3 + 4.1) * 43758.5; return v - Math.floor(v); };

/** A chunk with flat sides, for ice and rock. */
const chunk = (g: MeshBuilder, x: number, z: number, w: number, h: number, d: number, turn: number, c: Rgb, sides = 6) => g.with(M4.of(M4.move(x, 0, z), M4.ry(turn), M4.scale(w, 1, d)), (q) => { q.cyl(0, -0.05, 0, 1, h * 0.62, shade(c, 0.94), 0.86, sides); q.cyl(0, h * 0.56, 0, 0.86, h * 0.44, c, 0.45, sides); });
const trunk = (g: MeshBuilder, x: number, z: number, r: number, h: number, c: Rgb = BARK) => { g.cyl(x, -0.02, z, r * 1.5, 0.16, shade(c, 0.86), r * 1.05, 12); g.cyl(x, 0, z, r * 1.1, h, c, r * 0.86, 12); };
/** Something long lying between two points. */
const beam = (g: MeshBuilder, from: Vec3, to: Vec3, r: number, c: Rgb, r2 = r) => g.tube((t) => [0, 1, 2].map((k) => from[k] + (to[k] - from[k]) * t), (t) => r + (r2 - r) * t, c, 10, 12);
const frond = (g: MeshBuilder, x: number, y: number, z: number, turn: number, long: number, wide: number, droop: number, c: Rgb) => g.with(M4.of(M4.move(x, y, z), M4.ry(turn)), (q) => q.grid((u, v) => { const w = Math.sin(Math.min(1, v * 1.02) * PI) ** 0.7 * wide * (u - 0.5); return [w, Math.sin(v * PI * 0.55) * long * 0.3 - v * v * droop - Math.abs(u - 0.5) * 0.12 * wide, v * long]; }, 4, 12, c));

const BUILD = {
  /** A hill of ice with a slide down the front. The top is 1.4 m high, and the slide ends 2.5 m in front of it. */
  iceHill: (g) => {
    chunk(g, 0, -0.35, 1.15, 1.36, 1.05, 0.3, ICE, 9); chunk(g, -0.95, -0.7, 0.6, 0.9, 0.6, 1, ICE); chunk(g, 0.95, -0.6, 0.55, 0.7, 0.6, 2, COLD);
    const on = (v: number): [number, number] => [1.38 * (1 - v) ** 1.35 + 0.02, 0.02 + v * 2.55];
    g.grid((u, v) => { const [y, z] = on(v), x = (u - 0.5) * 1.05; return [x, y + (Math.abs(u - 0.5) * 2) ** 4 * 0.13, z]; }, 10, 14, (u) => (Math.abs(u - 0.5) > 0.36 ? ICE : COLD));
    for (const s of SIDES) g.grid((u, v) => { const [y, z] = on(v); return [s * (0.525 + u * 0.12), (y + 0.13) * (1 - u) - 0.03 * u, z]; }, 1, 14, ICE);
  },
  iceBlocks: (g) => { chunk(g, 0, 0, 0.95, 1.3, 0.75, 0.2, ICE); chunk(g, 1.0, 0.25, 0.6, 0.75, 0.55, 0.9, COLD); chunk(g, -0.85, 0.35, 0.5, 0.5, 0.5, 1.7, ICE); },
  rocks: (g) => { chunk(g, 0, 0, 0.95, 0.85, 0.75, 0.3, STONE, 7); chunk(g, 0.95, 0.3, 0.55, 0.45, 0.5, 1.2, shade(STONE, 0.88), 7); chunk(g, -0.8, 0.4, 0.45, 0.32, 0.4, 2, shade(STONE, 1.08), 7); },
  reeds: (g) => { for (let i = 0; i < 11; i++) { const x = (rnd(i) - 0.5) * 0.9, z = (rnd(i + 20) - 0.5) * 0.5, h = 0.8 + rnd(i + 40) * 0.6; g.tube((t) => [x + t * t * (rnd(i + 60) - 0.5) * 0.3, t * h, z], 0.02, C.moss, 6, 5); if (i % 2) g.ball(x + (rnd(i + 60) - 0.5) * 0.3, h, z, 0.05, 0.14, 0.05, BARK, 8, 8); } },
  /** A tree to climb, with a wooden floor at 1.4 m to nap on. */
  climbingTree: (g) => {
    trunk(g, 0, 0, 0.2, 3.1);
    beam(g, [0, 2.1, 0], [1.25, 2.75, -0.3], 0.1, BARK, 0.06); beam(g, [0, 2.5, 0], [-1.0, 3.2, -0.35], 0.09, BARK, 0.05);
    for (const [x, y, z, r] of [[0, 3.6, -0.1, 0.95], [1.3, 3.05, -0.35, 0.66], [-1.1, 3.4, -0.4, 0.62], [0.35, 3.3, 0.55, 0.58]]) g.ball(x, y, z, r, r * 0.8, r, r > 0.65 ? C.leaf : C.moss, 14, 10);
    g.with(M4.move(-0.4, 1.3, 0.45), (q) => { q.cyl(0, 0, 0, 0.78, 0.1, C.wood, 0.78, 22); q.cyl(0, 0.09, 0, 0.7, 0.025, C.yolk, 0.7, 22); });
    for (const x of [-0.85, 0.05]) beam(g, [x, 1.32, 0.75], [x * 0.3, 0.7, 0.05], 0.045, BARK);
    // A ramp up to it.
    g.with(M4.of(M4.move(-1.75, 0.65, 0.35), M4.rz(0.78)), (q) => { q.box(0, 0, 0, 1.9, 0.07, 0.34, C.wood); for (let i = 0; i < 6; i++) q.box(-0.8 + i * 0.32, 0.06, 0, 0.05, 0.03, 0.34, shade(C.wood, 0.78)); });
  },
  logBench: (g) => { g.with(M4.of(M4.move(-1.1, 0.24, 0), M4.rz(-PI / 2)), (q) => { q.cyl(0, 0, 0, 0.23, 2.2, BARK, 0.21, 16); q.cyl(0, -0.012, 0, 0.18, 0.02, C.cream, 0.18, 16); q.cyl(0, 2.195, 0, 0.17, 0.02, C.cream, 0.17, 16); }); for (const x of [-0.6, 0.5]) g.ball(x, 0.42, 0.06, 0.24, 0.06, 0.16, C.lime, 12, 7); },
  ferns: (g) => { for (let i = 0; i < 9; i++) frond(g, 0, 0.04, 0, (i / 9) * TAU, 0.62 + rnd(i) * 0.2, 0.2, 0.2, i % 2 ? C.leaf : C.lime); },
  /** A little hill with a round doorway. */
  den: (g) => {
    const grass = rgb('#7FA84F'), earth = rgb('#8A6244');
    g.ball(0, 0, -0.25, 1.55, 1.15, 1.25, grass, 24, 16);
    g.with(M4.of(M4.move(0, 0.4, 0.82), M4.rx(PI / 2 - 0.3)), (q) => { q.cyl(0, 0, 0, 0.56, 0.16, earth, 0.52, 24); q.cyl(0, 0.13, 0, 0.42, 0.05, rgb('#3B2733'), 0.42, 24); });
    for (let i = 0; i < 7; i++) { const a = PI * (0.05 + (i / 6) * 0.9); g.ball(Math.cos(a) * 0.58, 0.4 + Math.sin(a) * 0.52, 0.94 - Math.sin(a) * 0.14, 0.13, 0.12, 0.12, i % 2 ? STONE : shade(STONE, 0.88), 9, 7); }
    for (let i = 0; i < 5; i++) { const a = i * 2.2; g.ball(Math.cos(a) * 0.7, 0.92, -0.3 + Math.sin(a) * 0.5, 0.09, 0.06, 0.09, i % 2 ? C.yolk : C.white, 8, 5); }
  },
  stump: (g) => { g.lathe([[0.62, 0], [0.5, 0.1], [0.46, 0.3], [0.48, 0.47], [0.001, 0.5]], BARK, 18, (a) => 1 + Math.sin(a * 5) * 0.05); g.cyl(0, 0.485, 0, 0.4, 0.02, C.cream, 0.4, 20); for (const r of [0.14, 0.27]) g.lathe([[r, 0.505], [r + 0.02, 0.51], [r + 0.04, 0.505]], shade(C.wood, 1.15), 20); },
  mushrooms: (g) => { for (const [x, z, s] of [[0, 0, 1], [0.24, 0.12, 0.7], [-0.18, 0.18, 0.55]]) g.with(M4.of(M4.move(x, 0, z), M4.scale(s)), (q) => { q.cyl(0, 0, 0, 0.055, 0.2, WHITE, 0.045, 10); q.lathe([[0.17, 0.17], [0.175, 0.2], [0.13, 0.28], [0.001, 0.32]], C.red, 18); for (let i = 0; i < 5; i++) { const a = i * 1.26; q.ball(Math.cos(a) * 0.11, 0.275, Math.sin(a) * 0.11, 0.022, 0.014, 0.022, C.white, 7, 5); } }); },
  /** Two trees with a branch between them to swing from, 2.05 m high. */
  swingFrame: (g) => {
    const wood = of('wood', rgb('#9A6B45'));
    for (const s of SIDES) { trunk(g, s * 2.5, 0, 0.15, 2.5, wood); for (const [x, y, z, r] of [[0, 2.9, 0, 0.62], [0.4 * s, 2.6, 0.3, 0.42], [-0.1 * s, 2.65, -0.4, 0.46]]) g.ball(s * 2.5 + x, y, z, r, r * 0.8, r, r > 0.5 ? C.leaf : C.lime, 13, 9); }
    g.tube((t) => [-2.5 + t * 5, 2.05 + Math.sin(t * PI) * 0.02, 0], 0.045, wood, 24, 10);
    for (const x of [-1.9, 0.15, 1.95]) { g.tube((t) => [x + Math.sin(t * 9) * 0.03, 2.05 - t * 1.25, 0], 0.02, C.moss, 14, 6); for (const y of [0.4, 0.75, 1.05]) g.ball(x + 0.05, 2.05 - y, 0, 0.07, 0.05, 0.03, C.lime, 8, 5); }
  },
  jungleRock: (g) => { chunk(g, 0, 0, 0.8, 0.76, 0.72, 0.3, STONE, 8); chunk(g, 0.75, 0.3, 0.42, 0.36, 0.4, 1, shade(STONE, 0.9), 7); g.ball(-0.45, 0.1, 0.5, 0.3, 0.2, 0.24, C.moss, 10, 7); },
  jungleBush: (g) => { for (let i = 0; i < 11; i++) frond(g, 0, 0.05, 0, (i / 11) * TAU, 0.85 + rnd(i) * 0.35, 0.42, 0.28 + rnd(i + 9) * 0.2, i % 3 ? C.leaf : C.moss); for (const [x, y, z] of [[0.2, 0.55, 0.3], [-0.3, 0.5, 0.2], [0, 0.7, -0.1]]) { g.ball(x, y, z, 0.11, 0.08, 0.11, rgb('#F2668C'), 9, 6); g.ball(x, y + 0.06, z, 0.04, 0.05, 0.04, C.yolk, 7, 5); } },
  palm: (g) => { const at = (t: number): Vec3 => [t * t * 0.5, t * 3.3, 0], top = at(1); g.tube(at, (t) => 0.17 - t * 0.06, (_, v) => (Math.floor(v * 22) % 2 ? rgb('#A67C52') : rgb('#8F6741')), 44, 12); for (let i = 0; i < 10; i++) frond(g, top[0], top[1], top[2], (i / 10) * TAU, 1.5 + rnd(i) * 0.3, 0.5, 0.95 + rnd(i + 5) * 0.4, i % 2 ? C.leaf : C.moss); for (let i = 0; i < 3; i++) g.ball(top[0] + Math.cos(i * 2.1) * 0.15, top[1] - 0.12, Math.sin(i * 2.1) * 0.15, 0.1, 0.11, 0.1, BARK, 10, 8); },
  /** Two trunks with a long branch between them, 2 m high, for hanging upside down. */
  slothTree: (g) => {
    for (const s of SIDES) { trunk(g, s * 3.3, 0, 0.17, 2.9); for (const [x, y, z, r] of [[0, 3.2, -0.1, 0.8], [-0.55 * s, 2.95, 0.15, 0.5], [0.45 * s, 2.8, -0.3, 0.55]]) g.ball(s * 3.3 + x, y, z, r, r * 0.72, r, r > 0.6 ? C.leaf : C.moss, 13, 9); }
    g.tube((t) => [-3.3 + t * 6.6, 2.02 + Math.sin(t * PI * 2) * 0.015, 0], 0.06, BARK, 24, 10);
    for (const [x, s] of [[-0.2, 1], [3.0, 1], [-3.0, -1]]) for (let i = 0; i < 3; i++) frond(g, x, 2.06, 0, s * (0.6 + i * 1.3), 0.36, 0.16, 0.16, i % 2 ? C.lime : C.leaf);
  },
  /** A wide rock to lie on, 0.5 m high. */
  flatRock: (g) => { chunk(g, 0, 0, 1.15, 0.5, 0.9, 0.25, STONE, 9); g.cyl(0, 0.44, 0, 0.72, 0.06, shade(STONE, 1.1), 0.68, 16); chunk(g, 1.1, 0.35, 0.36, 0.24, 0.32, 1, shade(STONE, 0.9), 7); chunk(g, -0.95, -0.45, 0.4, 0.3, 0.34, 2, shade(STONE, 0.88), 7); },
  /** An old tree with a hole in it, and two bare branches to sit on: at [1.15, 1.95, 0.35] and [-1, 1.5, 0.3]. */
  owlTree: (g) => {
    trunk(g, 0, 0, 0.26, 3.1);
    beam(g, [0, 1.6, 0], [1.4, 1.95, 0.42], 0.1, BARK, 0.045); beam(g, [0, 1.2, 0], [-1.25, 1.52, 0.38], 0.09, BARK, 0.04);
    for (const [x, y, z, r] of [[0, 3.85, -0.1, 1.0], [0.8, 3.5, -0.3, 0.68], [-0.8, 3.6, -0.2, 0.7], [0.1, 3.5, 0.6, 0.6]]) g.ball(x, y, z, r, r * 0.78, r, r > 0.69 ? C.moss : C.leaf, 14, 10);
    g.with(M4.of(M4.move(0, 2.35, 0.2), M4.rx(PI / 2)), (q) => { q.cyl(0, 0, 0, 0.17, 0.08, shade(BARK, 0.8), 0.16, 18); q.cyl(0, 0.075, 0, 0.12, 0.02, rgb('#3B2733'), 0.12, 18); });
  },
  /** A little tower of mud with an egg on top. */
  mudNest: (g) => { const mud = rgb('#A67B62'); g.lathe([[0.34, 0], [0.27, 0.14], [0.24, 0.27], [0.2, 0.3], [0.15, 0.25], [0.001, 0.24]], mud, 18, (a) => 1 + Math.sin(a * 6) * 0.03); g.ball(0, 0.3, 0, 0.07, 0.095, 0.07, WHITE, 14, 10); },
  /** A pole with a bar to sit on, 1.35 m high, and a bowl of fruit. */
  perch: (g) => { trunk(g, 0, 0, 0.055, 1.33); g.with(M4.of(M4.move(-0.55, 1.33, 0), M4.rz(-PI / 2)), (q) => q.cyl(0, 0, 0, 0.032, 1.1, C.wood, 0.032, 10)); for (const x of [0.21, 0.43]) g.cyl(x, 1.0, 0, 0.008, 0.33, POST, 0.008, 6); g.with(M4.move(0.32, 0, 0), (q) => { q.lathe([[0.001, 0.9], [0.09, 0.93], [0.13, 1.01], [0.11, 1.0], [0.001, 0.95]], C.red, 16); for (const [x, z, c] of [[-0.04, 0.02, C.yolk], [0.045, 0.03, C.lime], [0, -0.045, C.pink]] as const) q.ball(x, 1.01, z, 0.042, 0.042, 0.042, c, 9, 7); }); },
} satisfies Record<string, (g: MeshBuilder) => void>;
export type ZooThingId = keyof typeof BUILD;
/** Trees, benches and flowers come from the town. */
export type ZooBuild = ZooThingId | TownModelId;
export const ZOO_THINGS: Record<ZooThingId, (g: MeshBuilder) => void> = BUILD;
export const isZooThing = (id: ZooBuild): id is ZooThingId => id in BUILD;

// ---------- the homes ----------
const oval = ([w, d]: readonly [number, number], y: number, n = 56, wobble = 0): Vec3[] => Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU, k = 1 + Math.sin(a * 3) * wobble; return [Math.cos(a) * w * k, y, Math.sin(a) * d * k]; });
const filled = (g: MeshBuilder, edge: Vec3[], y: number, c: Rgb) => { const n = edge.length; g.add([...edge, [0, y, 0]], edge.map((_, i) => [(i + 1) % n, i, n]), c, true); };

export function homeFloor(g: MeshBuilder, half: readonly [number, number], color: string, pool?: { at: [number, number]; half: [number, number] }): void {
  const plain = rgb(color), green = plain[1] > plain[0] * 1.02 && plain[1] > plain[2] * 1.2, c = of(green ? 'turf' : Math.min(...plain) > 0.85 ? 'velvet' : 'stone', plain); // snow is soft
  filled(g, oval(half, 0.012), 0.012, c);
  if (green && LOOK.rich) { // blades of grass, in little clumps
    const { perMeter, blades, long } = CONFIG.rich.turf, many = Math.round(Math.PI * half[0] * half[1] * perMeter), blade = of('foliage', shade(plain, 1.12));
    for (let i = 0; i < many; i++) {
      const r = Math.sqrt((i + 0.5) / many) * 0.97, a = i * 2.399963, x = Math.cos(a) * half[0] * r, z = Math.sin(a) * half[1] * r;
      if (pool && Math.hypot((x - pool.at[0]) / pool.half[0], (z - pool.at[1]) / pool.half[1]) < 1.08) continue;
      for (let k = 0; k < blades; k++) { const t = rnd(i * 3.1 + k) * TAU, lean = 0.35 + rnd(i + k * 7.7) * 0.5; g.leaf([x + Math.cos(t) * 0.03, 0.01, z + Math.sin(t) * 0.03], [-Math.cos(t) * 0.2, 1, -Math.sin(t) * 0.2], [Math.cos(t) * lean, 1, Math.sin(t) * lean], long * (0.6 + rnd(i + k * 3.3) * 0.7), long * 0.22, blade, 0.85 + rnd(i * 1.7 + k) * 0.3, false, false, true); }
    }
  }
  for (let i = 0; i < 9; i++) { const a = i * 2.4, k = 0.25 + rnd(i) * 0.5, x = Math.cos(a) * half[0] * k, z = Math.sin(a) * half[1] * k; if (!pool || Math.hypot((x - pool.at[0]) / pool.half[0], (z - pool.at[1]) / pool.half[1]) > 1.3) g.with(M4.move(x, 0, z), (q) => filled(q, oval([0.7 + rnd(i + 5) * 0.5, 0.45 + rnd(i + 8) * 0.3], 0.018, 20), 0.018, shade(c, i % 2 ? 0.94 : 1.05))); }
  if (pool) g.with(M4.move(pool.at[0], 0, pool.at[1]), (q) => { ([[1, 0.024, 1], [0.82, 0.03, 0.93], [0.55, 0.036, 0.86]] as const).forEach(([k, y, dark]) => filled(q, oval([pool.half[0] * k, pool.half[1] * k], y, 48, 0.02), y, of('glass', shade(WATER, dark)))); });
}
/** What lies around the water. */
export function poolEdge(g: MeshBuilder, half: readonly [number, number], color: string): void { oval([half[0] * 1.03, half[1] * 1.03], 0.03, Math.round((half[0] + half[1]) * 5), 0.02).forEach(([x, y, z], i) => { const s = 0.17 + rnd(i) * 0.09; g.ball(x, y, z, s, s * 0.5, s, shade(of('stone', rgb(color)), 0.86 + rnd(i + 7) * 0.2), 9, 6); }); }
/** A low fence all around, that even the smallest visitor can look over. */
export function fence(g: MeshBuilder, half: readonly [number, number], color: string): void {
  const brown = rgb(color), c = of(brown[0] > brown[1] * 1.3 ? 'wood' : 'paint', brown), n = 48, on = (t: number, y: number): Vec3 => [Math.cos(t * TAU) * half[0], y, Math.sin(t * TAU) * half[1]];
  for (const [y, r] of [[0.28, 0.024], [0.52, 0.024], [0.78, 0.036]]) g.grid((u, v) => { const p = on(v, y), a = u * TAU, out = [Math.cos(v * TAU) * half[1], Math.sin(v * TAU) * half[0]], l = Math.hypot(...out); return [p[0] + (out[0] / l) * Math.cos(a) * r, y + Math.sin(a) * r, p[2] + (out[1] / l) * Math.cos(a) * r]; }, 8, 96, y > 0.7 ? WHITE : c);
  for (let i = 0; i < n; i++) { const [x, , z] = on(i / n, 0); g.cyl(x, 0, z, 0.042, 0.81, c, 0.038, 8); g.ball(x, 0.83, z, 0.052, 0.05, 0.052, WHITE, 9, 6); }
}

export const HOME_SIGN = { wide: 1.5, high: 0.4, at: 1.02, tilt: -0.42 };
/** A slanted board on two legs. The painted part is separate. */
export function homeSign(g: MeshBuilder, color: string): void {
  const { wide, high, at, tilt } = HOME_SIGN;
  for (const s of SIDES) g.cyl(s * wide * 0.36, 0, -0.03, 0.045, at + 0.1, POST, 0.04, 9);
  g.with(M4.of(M4.move(0, at, 0), M4.rx(tilt)), (q) => q.box(0, -0.06, -0.03, wide + 0.14, high + 0.12, 0.06, of('wood', rgb(color))));
}

// ---------- the way in ----------
export const GATE = { half: 1.7, sign: 3.12 };
/** An arch with two round ears. `shut` is what you see from town: a wall and closed doors. */
export function zooGate(g: MeshBuilder, shut: boolean): void {
  const green = of('paint', rgb('#3F9B7A')), wood = of('wood', LOOK.rich ? rgb('#AE6A42') : rgb('#C08552')), { half } = GATE;
  for (const s of SIDES) {
    g.box(s * (half + 0.35), 0, 0, 0.8, 0.45, 0.8, STONE); g.box(s * (half + 0.35), 0.4, 0, 0.6, 2.7, 0.6, WHITE); g.box(s * (half + 0.35), 3.05, 0, 0.78, 0.16, 0.78, green);
    g.ball(s * (half + 0.35), 3.42, 0, 0.24, 0.24, 0.24, lit(rgb('#FFE7A0'), 0.5), 14, 10);
    g.with(M4.move(s * 1.12, 3.85, 0), (q) => { q.with(M4.rx(PI / 2), (p) => { p.cyl(0, -0.12, 0, 0.42, 0.24, green, 0.42, 26); p.cyl(0, 0.11, 0, 0.25, 0.03, C.pink, 0.25, 22); p.cyl(0, -0.14, 0, 0.25, 0.03, C.pink, 0.25, 22); }); });
  }
  g.box(0, 2.98, 0, half * 2 + 0.1, 0.92, 0.26, green);
  if (!shut) return;
  for (const s of SIDES) {
    g.box((s * half) / 2, 0.05, -0.1, half - 0.05, 2.55, 0.12, wood);
    for (let i = 0; i < 5; i++) g.box(s * (0.2 + i * 0.33), 0.05, -0.03, 0.05, 2.55, 0.04, shade(wood, 0.8));
    for (const y of [0.45, 1.95]) g.box((s * half) / 2, y, -0.02, half - 0.1, 0.14, 0.05, shade(wood, 0.72));
    // A paw print on each door.
    g.with(M4.of(M4.move(s * 0.86, 1.3, 0.02), M4.rx(PI / 2)), (q) => { q.cyl(0, 0, 0.06, 0.2, 0.05, WHITE, 0.2, 20); for (const [x, z] of [[-0.22, -0.13], [-0.08, -0.25], [0.08, -0.25], [0.22, -0.13]]) q.cyl(x, 0, z, 0.075, 0.05, WHITE, 0.075, 14); });
    // The wall on both sides, with leaves over it.
    g.box(s * 3.35, 0, 0, 1.95, 2.1, 0.4, of('siding', rgb('#F3D9A8'))); g.box(s * 3.35, 2.06, 0, 2.05, 0.14, 0.56, green);
    for (let i = 0; i < 5; i++) g.ball(s * (2.65 + i * 0.36), 2.3 + rnd(i) * 0.12, -0.05, 0.3, 0.26, 0.3, i % 2 ? C.leaf : C.moss, 11, 8);
  }
}
/** Where the zookeeper sells the tickets. */
export function ticketStand(g: MeshBuilder): void {
  const green = rgb('#3F9B7A');
  g.box(0, 0, 0, 1.3, 0.85, 0.6, WHITE); g.box(0, 0.85, 0, 1.46, 0.08, 0.74, green);
  for (let i = 0; i < 5; i++) g.box(-0.52 + i * 0.26, 0.04, 0.31, 0.13, 0.78, 0.02, i % 2 ? C.yolk : green);
  g.with(M4.move(0.42, 0.93, 0.05), (q) => { q.cyl(0, 0, 0, 0.1, 0.1, C.red, 0.1, 16); q.cyl(0, 0.03, 0, 0.115, 0.04, C.cream, 0.115, 16); });
}
export const GATE_SOLIDS: Solid[] = [{ at: [0, 0], half: [4.4, 0.45], high: 3.9 }];
export const STAND_SOLIDS: Solid[] = [{ at: [0, 0], half: [0.75, 0.4], high: 0.9 }];
