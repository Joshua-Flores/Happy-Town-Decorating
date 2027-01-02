import { M4 } from '../engine/math';
import type { MeshBuilder, Rgb } from '../engine/meshBuilder';
import { of } from '../engine/surfaces';
import { around, BULB, disc, flower, leaf, PALE, PINK, PLUM, rnd, SIDES, soft, STAR, badge, TAU, WHITE, WOOD, type Draw } from './bits';
import { C, lit, PI, rgb, shade } from './palette';

// What the furniture store sells. Same rules as in furniture.ts.
const BARK = of('wood', rgb('#8F6344')), CUT = of('wood', rgb('#EBC893')), FERN = rgb('#5FAE74'), GLASS = of('glass', rgb('#CFEAF5')), GLOW = lit(of('glass', rgb('#F4F59A')), 0.95), CREAM = rgb('#FBEBD3'), SAGE = rgb('#8FBF9A'), CLAY = of('clay', rgb('#E9A27E'));

/** A log lying down or standing up, with its rings showing at both ends. */
const log = (g: MeshBuilder, a: number[], b: number[], r: number, c: Rgb = BARK) => { g.tube((t) => a.map((v, k) => v + (b[k] - v) * t), (t) => r * (1 + Math.sin(t * 23) * 0.03), c, 10, 10); for (const [p, q] of [[a, b], [b, a]]) { const l = Math.hypot(...p.map((v, k) => v - q[k])); g.ball(...(p.map((v, k) => v + ((v - q[k]) / l) * 0.004) as [number, number, number]), r * 0.72, r * 0.72, r * 0.72, CUT, 10, 7); } };
/** A flat leaf standing up and leaning to one side, with a line down the middle. */
const blade = (g: MeshBuilder, x: number, y: number, z: number, lean: number, long: number, wide: number, c: Rgb) => g.with(M4.of(M4.move(x, y, z), M4.rz(lean)), (q) => {
  q.grid((u, v) => { const w = Math.sin(v * PI) ** 0.75 * (1 - v * 0.25) * wide * 0.62, s = u * 2 - 1; return [s * w, v * long, 0.03 - Math.abs(s) * 0.035 + Math.sin(v * PI) * 0.02]; }, 8, 14, c);
  q.tube((t) => [0, t * long * 0.93, 0.037 + Math.sin(t * PI) * 0.02], (t) => 0.011 * (1 - t * 0.6), shade(c, 0.76), 10, 6);
});
/** A soft shape that follows part of a circle around 0, `mid`, such as the back of a curved sofa. Angles are from the back, in radians. */
const bend = (g: MeshBuilder, mid: number, r: number, from: number, to: number, y: number, thick: number, high: number, c: Rgb, k = 3.2) => {
  const p = (v: number) => Math.sign(v) * Math.abs(v) ** (2 / k), end = Math.min(0.2, thick / 2 / (r * Math.abs(to - from)));
  const at = (u: number, v: number) => {
    const a = from + (to - from) * v, near = Math.min(v, 1 - v) / end, s = near < 1 ? Math.sqrt(Math.max(0, 1 - (1 - near) ** 2)) : 1, b = u * TAU, out = r + (p(Math.cos(b)) * thick * (0.35 + 0.65 * s)) / 2;
    return [Math.sin(a) * out, y + high / 2 + (p(Math.sin(b)) * high * (0.55 + 0.45 * s) * (near <= 0 ? 0.6 : 1)) / 2, mid - Math.cos(a) * out];
  };
  g.grid(at, 22, 40, c);
  // Both ends are closed.
  for (const v of [0, 1]) { const a = from + (to - from) * v; g.add([...Array.from({ length: 22 }, (_, i) => at(i / 22, v)), [Math.sin(a) * r, y + high / 2, mid - Math.cos(a) * r]], Array.from({ length: 22 }, (_, i) => [i, (i + 1) % 22, 22]), c); }
};
const bulbs = (g: MeshBuilder, points: number[][], r = 0.026) => points.forEach(([x, y, z]) => g.ball(x, y, z, r, r, r, BULB, 9, 7));
/** A tall arch, from its bottom left corner round to its bottom right one. `high` is where the round part starts. */
const archShape = (half: number, high: number): number[][] => [[-half, 0], ...Array.from({ length: 21 }, (_, i) => { const a = PI - (i / 20) * PI; return [Math.cos(a) * half, high + Math.sin(a) * half]; }), [half, 0]];
const slab = (g: MeshBuilder, shape: number[][], z: number, deep: number, c: Rgb) => { const n = shape.length, tris: number[][] = [], mid = [0, shape[1][1] * 0.6]; for (let i = 0; i < n; i++) { const j = (i + 1) % n; tris.push([i, j, 2 * n], [n + j, n + i, 2 * n + 1], [n + i, n + j, j], [n + i, j, i]); } g.add([...shape.map(([x, y]) => [x, y, z + deep]), ...shape.map(([x, y]) => [x, y, z]), [...mid, z + deep], [...mid, z]], tris, c, true); };

const FISH: [Rgb, Rgb][] = [[C.orange, C.white], [rgb('#F27FA6'), rgb('#FFD9E2')], [C.yolk, rgb('#5B82CF')], [rgb('#5B82CF'), C.yolk], [rgb('#9A66D0'), rgb('#F7A9D0')], [rgb('#2FA3A0'), rgb('#D8F3F2')]];
export const FISH_KINDS = FISH.length;
/** One fish, swimming to +x, with its middle at 0. */
export const fish = (g: MeshBuilder, kind: number): void => {
  const [c, stripe] = FISH[kind % FISH.length], tall = kind % 3 === 2 ? 0.095 : 0.062;
  g.ball(0, 0, 0, 0.11, tall, 0.036, c, 18, 11); g.ball(0.006, 0, 0, 0.022, tall * 0.98, 0.0385, stripe, 10, 9); g.ball(-0.055, 0, 0, 0.012, tall * 0.8, 0.034, stripe, 9, 8);
  g.add([[-0.085, 0, 0.004], [-0.165, 0.062, 0], [-0.145, 0, 0], [-0.165, -0.062, 0], [-0.085, 0, -0.004]], [[0, 1, 2], [0, 2, 3], [4, 2, 1], [4, 3, 2]], shade(c, 0.86), true);
  g.add([[0.03, tall * 0.85, 0], [-0.05, tall * 1.45, 0], [-0.06, tall * 0.7, 0]], [[0, 1, 2]], shade(c, 0.86), true);
  for (const s of SIDES) { g.ball(0.068, 0.014, s * 0.026, 0.015, 0.017, 0.009, C.white, 8, 6); g.ball(0.072, 0.014, s * 0.033, 0.008, 0.01, 0.005, C.ink, 7, 5); }
};
/** Inside the giant aquarium: the middle of the water and half its size, for the fish. */
export const WATER = { at: [0, 1.3, 0.03], half: [1.1, 0.5, 0.14] } as const;
/** Fish that don't move, for pictures and shop windows. */
export const fishAtRest = (g: MeshBuilder): void => { [[-0.85, 0.35, 1], [-0.3, 0.05, -1], [0.25, 0.42, 1], [0.8, 0.1, -1], [-0.7, -0.2, 1], [0.35, -0.12, 1], [0.95, 0.44, -1]].forEach(([x, y, way], i) => g.with(M4.of(M4.move(x, WATER.at[1] + y, 0.1), M4.ry(way > 0 ? 0.2 : PI - 0.2), M4.scale(1.25)), (q) => fish(q, i))); };

export const STORE_THINGS = {
  // ---------- the forest set ----------
  leafBed: (g, c = FERN) => {
    for (const x of SIDES) { log(g, [x * 0.68, 0, 0.98], [x * 0.68, 0.52, 0.98], 0.07); log(g, [x * 0.68, 0, -0.96], [x * 0.68, 0.74, -0.96], 0.075); log(g, [x * 0.68, 0.24, -0.9], [x * 0.68, 0.24, 0.92], 0.06); }
    log(g, [-0.62, 0.3, 0.98], [0.62, 0.3, 0.98], 0.055); log(g, [-0.62, 0.34, -0.96], [0.62, 0.34, -0.96], 0.055); g.box(0, 0.2, 0, 1.26, 0.08, 1.84, WOOD);
    [[-0.52, 0.78, 0.5], [0.52, -0.78, 0.5], [-0.34, 0.5, 0.66], [0.34, -0.5, 0.66], [-0.17, 0.24, 0.8], [0.17, -0.24, 0.8], [0, 0, 0.92]].forEach(([x, lean, long], i) => blade(g, x, 0.36, -0.95 + i * 0.012, lean, long, 0.42, i % 2 ? shade(C.leaf, 1.12) : i === 6 ? C.lime : C.leaf));
    soft(g, 0, 0.27, 0.02, 1.24, 0.24, 1.8, CREAM, 7); soft(g, 0, 0.31, 0.3, 1.34, 0.26, 1.28, c, 7); soft(g, 0, 0.36, -0.31, 1.32, 0.23, 0.26, shade(c, 1.22), 6);
    for (const s of SIDES) g.with(M4.of(M4.move(s * 0.3, 0.49, -0.64), M4.rx(-0.35)), (q) => soft(q, 0, 0, 0, 0.52, 0.16, 0.34, CREAM, 3.2));
    for (const [x, z, turn] of [[-0.35, 0.1, 0.5], [0.3, 0.35, -0.7], [-0.2, 0.62, 2.2], [0.42, 0.02, 1.4]]) g.with(M4.of(M4.move(x, 0.565, z), M4.ry(turn), M4.rx(PI / 2)), (q) => blade(q, 0, 0, -0.028, 0, 0.24, 0.16, shade(c, 0.8)));
  },
  branchDesk: (g, c = WOOD) => {
    soft(g, 0, 0.7, 0, 1.34, 0.075, 0.62, c, 7); soft(g, 0, 0.69, 0, 1.36, 0.05, 0.64, shade(c, 0.62), 7);
    for (const x of SIDES) for (const z of SIDES) g.tube((t) => [x * (0.44 + 0.13 * Math.sin(t * PI) - t * 0.02), 0.7 * (1 - t), z * (0.17 + t * 0.08)], (t) => 0.034 - t * 0.008, BARK, 14, 9);
    for (const x of SIDES) { g.tube((t) => [x * (0.55 - t * 0.02), 0.26, (t * 2 - 1) * 0.22], 0.022, BARK, 8, 8); g.tube((t) => [x * (0.56 + t * 0.09), 0.36 + t * 0.2, 0.24 + t * 0.03], (t) => 0.018 - t * 0.008, BARK, 8, 7); for (let i = 0; i < 3; i++) leaf(g, x * (0.6 + i * 0.03), 0.46 + i * 0.05, 0.27, i * 2 + x, 0.9, 0.12, 0.065, i % 2 ? C.lime : C.leaf); }
    g.tube((t) => [(t * 2 - 1) * 0.54, 0.26 + Math.sin(t * PI) * 0.05, 0], 0.024, BARK, 14, 8);
    g.box(0.24, 0.55, 0.05, 0.5, 0.14, 0.44, shade(c, 0.86)); g.box(0.24, 0.565, 0.275, 0.45, 0.11, 0.02, shade(c, 1.12)); g.ball(0.24, 0.62, 0.3, 0.026, 0.026, 0.02, C.red, 11, 8);
    g.with(M4.move(-0.46, 0.77, -0.14), (q) => { q.cyl(0, 0, 0, 0.05, 0.11, BARK, 0.05, 14); q.cyl(0, 0.105, 0, 0.042, 0.008, CUT, 0.042, 14); [C.red, C.yolk, rgb('#5B82CF')].forEach((k, i) => q.with(M4.of(M4.move(0.012 * (i - 1), 0.08, 0), M4.rz((i - 1) * -0.2)), (r) => { r.cyl(0, 0, 0, 0.008, 0.13, k, 0.008, 6); r.cyl(0, 0.13, 0, 0.008, 0.025, CUT, 0.001, 6); })); });
  },
  acornChair: (g, c = rgb('#D9A05F')) => {
    around(3, (x, z) => g.tube((t) => [x * (0.09 + t * 0.15), 0.42 * (1 - t), z * (0.09 + t * 0.15)], (t) => 0.03 - t * 0.006, BARK, 9, 9));
    g.lathe([[0.001, 0.36], [0.2, 0.37], [0.255, 0.42], [0.25, 0.47], [0.001, 0.48]], BARK, 26); soft(g, 0, 0.45, 0.01, 0.42, 0.09, 0.4, FERN, 3);
    // The back is an acorn with its cap on.
    g.with(M4.of(M4.move(0, 0.48, -0.2), M4.rx(-0.1)), (q) => {
      q.ball(0, 0.21, 0, 0.215, 0.235, 0.06, c, 26, 16); q.ball(-0.08, 0.27, 0.036, 0.03, 0.075, 0.03, shade(c, 1.25), 10, 8);
      q.ball(0, 0.375, 0, 0.245, 0.11, 0.075, BARK, 26, 12); for (let r = 0; r < 3; r++) for (let i = 0; i < 9 - r * 2; i++) q.ball((i - (8 - r * 2) / 2) * 0.052, 0.335 + r * 0.048, 0.07 - r * 0.014 - Math.abs(i - (8 - r * 2) / 2) * 0.008, 0.026, 0.02, 0.012, shade(BARK, 1.2), 8, 6);
      q.tube((t) => [t * 0.03, 0.47 + t * 0.07, 0], 0.017, shade(BARK, 0.8), 6, 8);
    });
  },
  fireflyLamp: (g, c = WOOD) => {
    g.lathe([[0.001, 0], [0.14, 0], [0.13, 0.045], [0.001, 0.045]], BARK, 24); g.cyl(0, 0.045, 0, 0.118, 0.012, CUT, 0.118, 24);
    around(7, (x, z, i) => g.ball(x * 0.1, 0.06, z * 0.1, 0.035, 0.022, 0.035, i % 2 ? C.leaf : C.lime, 8, 6));
    around(6, (x, z) => g.tube((t) => [x * (0.115 + Math.sin(t * PI) * 0.012), 0.05 + t * 0.25, z * (0.115 + Math.sin(t * PI) * 0.012)], 0.008, BARK, 8, 6));
    g.lathe([[0.135, 0.29], [0.14, 0.31], [0.1, 0.345], [0.03, 0.37], [0.001, 0.372]], c, 24); g.tube((t) => { const a = PI * t; return [Math.cos(a) * 0.05, 0.365 + Math.sin(a) * 0.06, 0]; }, 0.008, C.gold, 14, 7);
    g.ball(0, 0.17, 0, 0.055, 0.08, 0.055, lit(rgb('#EFF0A0'), 0.35), 14, 10);
    [[0.05, 0.12, 0.05], [-0.06, 0.2, 0.04], [0.02, 0.25, 0.06], [0.06, 0.19, -0.04], [-0.04, 0.1, -0.05], [-0.02, 0.15, 0.085]].forEach(([x, y, z]) => { g.ball(x, y, z, 0.013, 0.012, 0.012, GLOW, 8, 6); for (const s of SIDES) g.ball(x + s * 0.012, y + 0.012, z, 0.012, 0.004, 0.007, C.white, 6, 4); });
  },
  mossRug: (g, c = rgb('#7DB864')) => {
    for (let i = 0; i < 190; i++) { const r = Math.sqrt(i / 190), a = i * 2.39996, edge = 0.88 + Math.sin(a * 3) * 0.07 + Math.sin(a * 5 + 1) * 0.05; g.ball(Math.cos(a) * r * edge * 0.98, 0.028, Math.sin(a) * r * edge * 0.7, 0.095, 0.03 + rnd(i) * 0.012, 0.09, shade(c, 0.86 + rnd(i + 9) * 0.3), 7, 5); }
    for (let i = 0; i < 15; i++) { const a = i * 2.2, r = 0.2 + rnd(i) * 0.55; flower(g, Math.cos(a) * r, 0.072, Math.sin(a) * r * 0.7, [C.white, PINK, C.yolk][i % 3], 0.85); }
  },
  // ---------- cool and stylish ----------
  curvySofa: (g, c = SAGE) => {
    bend(g, 0.94, 1.02, -0.93, 0.93, 0.12, 0.62, 0.32, c); bend(g, 0.94, 1.24, -1.02, 1.02, 0.14, 0.27, 0.66, shade(c, 0.93)); bend(g, 0.94, 0.98, -0.86, 0.86, 0.36, 0.54, 0.13, shade(c, 1.1));
    for (const a of [-0.8, -0.28, 0.28, 0.8]) for (const r of [0.82, 1.24]) g.cyl(Math.sin(a) * r, 0, 0.94 - Math.cos(a) * r, 0.028, 0.15, C.gold, 0.034, 10);
    for (const [a, k] of [[-0.6, CLAY], [0.52, CREAM]] as [number, Rgb][]) g.with(M4.of(M4.move(Math.sin(a) * 1.02, 0.46, 0.94 - Math.cos(a) * 1.02), M4.ry(-a), M4.rx(-0.28)), (q) => soft(q, 0, 0, 0, 0.38, 0.36, 0.14, k, 3));
  },
  loungeChair: (g, c = CLAY) => {
    g.cyl(0, 0, 0, 0.27, 0.03, C.gold, 0.25, 30); g.cyl(0, 0.03, 0, 0.035, 0.18, C.gold, 0.035, 12);
    g.with(M4.move(0, 0.18, 0), (q) => { q.lathe([[0.001, 0], [0.3, 0.01], [0.36, 0.08], [0.36, 0.17], [0.001, 0.18]], c, 34); q.lathe([[0.001, 0.17], [0.27, 0.17], [0.29, 0.215], [0.24, 0.26], [0.001, 0.27]], shade(c, 1.13), 30); });
    bend(g, 0, 0.35, -1.95, 1.95, 0.26, 0.14, 0.36, c, 2.6); bend(g, 0, 0.35, -0.95, 0.95, 0.45, 0.15, 0.3, c, 2.4);
  },
  glassTable: (g, c = CLAY) => {
    g.with(M4.move(0, 0.37, 0), (q) => { q.with(M4.scale(1, 1, 0.68), (r) => { r.cyl(0, 0, 0, 0.52, 0.028, GLASS, 0.52, 44); r.lathe([[0.5, 0.0285], [0.36, 0.0295]], C.white, 44); r.lathe([[0.3, 0.0287], [0.27, 0.0292]], C.white, 44); }); });
    for (const [x, s] of [[-0.19, 1], [0.19, -1]]) g.grid((u, v) => { const a = -1.25 + v * 2.5, b = u * TAU, r = 0.2 + Math.cos(b) * 0.036; return [x + s * (0.1 - Math.cos(a) * r), 0.186 + Math.sin(b) * 0.186, Math.sin(a) * r * 1.15]; }, 14, 22, c);
  },
  globeLamp: (g, c = CREAM) => {
    g.cyl(0, 0, 0, 0.18, 0.035, PLUM, 0.17, 28); g.tube((t) => [Math.sin(t * 5.2) * 0.055, 0.03 + t * 1.42, 0], 0.014, C.gold, 30, 8);
    [[-0.13, 0.86, 0.115], [0.14, 1.16, 0.1], [0.0, 1.53, 0.125]].forEach(([x, y, r], i) => { if (i < 2) g.tube((t) => [x * t * 0.55, y - 0.02, 0], 0.011, C.gold, 5, 7); g.ball(x, y, 0, r, r, r, lit(c, 0.5), 20, 14); g.ball(x - Math.sign(x) * r * 0.95, y - (i > 1 ? r * 0.95 : 0.02), 0, 0.026, 0.026, 0.026, C.gold, 10, 7); });
  },
  lightMirror: (g, c = CREAM) => {
    for (const s of SIDES) g.box(s * 0.33, 0, 0, 0.09, 0.05, 0.4, c);
    g.with(M4.of(M4.move(0, 0.05, 0.03), M4.rx(-0.07)), (q) => {
      slab(q, archShape(0.45, 1.3), -0.035, 0.06, c); q.with(M4.move(0, 0.12, 0), (r) => slab(r, archShape(0.31, 1.19), 0.02, 0.014, GLASS));
      bulbs(q, [...[0.16, 0.38, 0.6, 0.82, 1.04, 1.26].flatMap((y) => SIDES.map((s) => [s * 0.38, y, 0.045])), ...[0.35, 0.68, 1, 1.32, 1.65].map((k) => { const a = (k * PI) / 2; return [Math.cos(a) * 0.38, 1.3 + Math.sin(a) * 0.38, 0.045]; })], 0.031);
      for (const [x, l] of [[-0.09, 0.5], [0.01, 0.7]]) q.with(M4.of(M4.move(x, 0.95, 0.036), M4.rz(-0.5)), (r) => r.box(0, -l / 2, 0, 0.03, l, 0.002, C.white));
    });
  },
  archShelf: (g, c = rgb('#7FA9B8')) => {
    slab(g, archShape(0.47, 1.36), -0.16, 0.03, shade(c, 0.78));
    // The outside is one smooth band with a flat edge at the front and the back.
    const outer = archShape(0.47, 1.36), inner = archShape(0.426, 1.36), n = outer.length, loops: [number[][], number][] = [[outer, 0.17], [inner, 0.17], [inner, -0.17], [outer, -0.17]], sides: number[][] = [];
    for (let k = 0; k < 4; k++) for (let i = 0; i + 1 < n; i++) { const a = k * n + i, b = ((k + 1) % 4) * n + i; sides.push([a, a + 1, b + 1], [a, b + 1, b]); }
    for (const e of [0, n - 1]) { const [a, b, c2, d] = [0, 1, 2, 3].map((k) => k * n + e); sides.push(...(e ? [[a, c2, b], [a, d, c2]] : [[a, b, c2], [a, c2, d]])); }
    g.add(loops.flatMap(([shape, z]) => shape.map(([x, y]) => [x, y, z])), sides, c, true);
    const boards = [0.03, 0.46, 0.89, 1.32]; for (const y of boards) g.box(0, y, 0.0, 0.92, 0.035, 0.31, shade(c, 1.12));
    // A few pretty things on it.
    const y = (i: number) => boards[i] + 0.035;
    for (let i = 0; i < 6; i++) g.box(-0.36 + i * 0.058, y(1), 0, 0.048, 0.24 + rnd(i) * 0.09, 0.19, [CLAY, CREAM, SAGE, C.yolk, PINK, PLUM][i]);
    g.with(M4.move(0.24, y(1), 0.02), (q) => q.lathe([[0.001, 0], [0.06, 0], [0.095, 0.09], [0.04, 0.18], [0.05, 0.22], [0.03, 0.21]], CLAY, 22));
    g.with(M4.move(-0.24, y(2), 0.02), (q) => { q.lathe([[0.001, 0], [0.06, 0], [0.08, 0.1], [0.065, 0.1], [0.001, 0.09]], CREAM, 20); for (let i = 0; i < 7; i++) leaf(q, 0, 0.09, 0, i * 0.9, 0.35 + (i % 2) * 0.3, 0.2, 0.06, i % 2 ? C.leaf : C.lime); });
    g.ball(0.2, y(2) + 0.085, 0.02, 0.085, 0.085, 0.085, C.yolk, 18, 12); g.with(M4.move(0.04, y(3), 0.02), (q) => { disc(q, 0, 0.13, -0.01, 0.12, 0.025, CREAM); disc(q, 0, 0.13, 0.012, 0.08, 0.012, PINK); });
    for (const [x, k] of [[-0.24, CREAM], [0.2, CLAY]] as [number, Rgb][]) { g.box(x, y(0), 0.0, 0.36, 0.26, 0.28, k); g.box(x, y(0) + 0.15, 0.142, 0.1, 0.035, 0.012, shade(k, 0.7)); }
  },
  twistCandles: (g, c = PINK) => {
    soft(g, 0, 0, 0, 0.34, 0.03, 0.15, C.gold, 5);
    ([[-0.105, 0.2, CREAM], [0, 0.27, c], [0.105, 0.16, C.yolk]] as [number, number, Rgb][]).forEach(([x, h, k]) => { g.cyl(x, 0.02, 0, 0.034, 0.025, C.gold, 0.03, 14); g.grid((u, v) => { const a = u * TAU, r = 0.021 + Math.cos(a * 2 - v * h * 62) * 0.0065; return [x + Math.cos(a) * r, 0.04 + v * h, Math.sin(a) * r]; }, 18, 26, k); g.cyl(x, 0.04 + h, 0, 0.018, 0.004, k, 0.006, 10); g.ball(x, 0.07 + h, 0, 0.012, 0.026, 0.012, lit(rgb('#FFC95C'), 0.9), 8, 6); });
  },
  // ---------- to save up for ----------
  treehouseBed: (g, c = rgb('#F2B45C')) => {
    const top = 1.2, posts: [number, number][] = [[-0.93, 0.93], [0.93, 0.93], [0.93, -0.93]];
    // The trunk goes up through the back corner, and spreads its roots and branches.
    g.tube((t) => [-0.62 + Math.sin(t * 3) * 0.05, t * 2.2, -0.66], (t) => 0.27 - t * 0.12, BARK, 22, 14); around(6, (x, z) => g.tube((t) => [-0.62 + x * (0.12 + t * 0.22), 0.13 * (1 - t) ** 2 + 0.02, -0.66 + z * (0.12 + t * 0.22)], (t) => 0.09 - t * 0.06, BARK, 8, 8));
    for (const [x, z, y] of [[0.55, 0.05, 0.42], [-0.25, 0.75, 0.3], [0.95, -0.12, 0.2]]) g.tube((t) => [-0.62 + x * t, 1.75 + Math.sin(t * 1.4) * y, -0.66 + z * t], (t) => 0.09 - t * 0.05, BARK, 12, 9);
    for (const [x, z] of posts) log(g, [x, 0, z], [x, x > 0 && z < 0 ? top + 0.5 : top + 0.42, z], 0.06);
    for (let i = 0; i < 9; i++) g.box(0, top - 0.06, -0.92 + i * 0.23, 2.02, 0.055, 0.215, i % 2 ? WOOD : shade(WOOD, 1.1)); for (const x of SIDES) g.box(x * 0.93, top - 0.14, 0, 0.09, 0.09, 1.95, BARK); g.box(0, top - 0.14, 0.93, 1.9, 0.09, 0.09, BARK);
    // The bed.
    soft(g, 0.2, top, -0.02, 1.2, 0.2, 1.72, CREAM, 7); soft(g, 0.2, top + 0.03, 0.26, 1.27, 0.22, 1.18, c, 7); soft(g, 0.2, top + 0.075, -0.29, 1.25, 0.19, 0.24, shade(c, 1.2), 6);
    g.with(M4.of(M4.move(0.2, top + 0.19, -0.62), M4.rx(-0.35)), (q) => soft(q, 0, 0, 0, 0.62, 0.15, 0.34, WHITE, 3.2)); g.with(M4.of(M4.move(0.2, top + 0.255, 0.35), M4.rx(-PI / 2)), (q) => badge(q, STAR, 0, 0, 0, 0.2, CREAM, 0.012));
    // Rope rails, with little lights, and a gap for the ladder.
    const rail = (a: number[], b: number[], y: number) => g.tube((t) => [a[0] + (b[0] - a[0]) * t, y - Math.sin(t * PI) * 0.03, a[1] + (b[1] - a[1]) * t], 0.017, CUT, 14, 7);
    log(g, [-0.3, top, 0.93], [-0.3, top + 0.42, 0.93], 0.045); for (const y of [0.2, 0.37]) { rail([-0.3, 0.93], [0.93, 0.93], top + y); rail([0.93, 0.93], [0.93, -0.93], top + y); rail([-0.93, 0.93], [-0.93, -0.5], top + y); }
    for (let i = 0; i < 7; i++) bulbs(g, [[-0.2 + i * 0.18, top + 0.32 - Math.sin(((i + 0.5) / 7) * PI) * 0.03, 0.96]], 0.024); for (let i = 0; i < 6; i++) bulbs(g, [[0.96, top + 0.32, 0.75 - i * 0.28]], 0.024);
    // The ladder.
    for (const x of [-0.82, -0.42]) g.tube((t) => [x, t * (top + 0.3), 1.03 - t * 0.09], 0.028, WOOD, 8, 8); for (let i = 1; i < 6; i++) g.tube((t) => [-0.82 + t * 0.4, i * 0.22, 1.03 - i * 0.014], 0.022, CUT, 5, 8);
    // A cozy spot underneath.
    for (let i = 0; i < 40; i++) { const r = Math.sqrt(i / 40) * 0.55, a = i * 2.4; g.ball(0.3 + Math.cos(a) * r, 0.022, 0.05 + Math.sin(a) * r, 0.09, 0.026, 0.09, i % 3 ? CREAM : shade(CREAM, 0.95), 7, 5); }
    soft(g, 0.38, 0.03, -0.25, 0.6, 0.2, 0.5, rgb('#8CC4EA'), 3); soft(g, 0.72, 0.03, 0.2, 0.36, 0.32, 0.34, PINK, 2.8); g.cyl(0.3, 0.82, 0.2, 0.006, 0.26, PLUM, 0.006, 6); g.ball(0.3, 0.76, 0.2, 0.085, 0.1, 0.085, lit(rgb('#FFD98A'), 0.7), 16, 11); g.cyl(0.3, 0.84, 0.2, 0.05, 0.02, C.gold, 0.04, 12);
    // The leaves.
    ([[-0.62, 2.22, -0.62, 0.36], [-0.12, 2.28, -0.62, 0.32], [0.34, 2.2, -0.68, 0.29], [-0.72, 2.12, -0.12, 0.29], [-0.3, 2.3, -0.24, 0.28], [-0.74, 2.02, 0.22, 0.22], [0.66, 2.12, -0.76, 0.22], [-0.42, 2.4, -0.52, 0.19]] as number[][]).forEach(([x, y, z, r], i) => g.ball(x, y, z, r, r * 0.78, r, [C.leaf, C.lime, C.moss][i % 3], 16, 11));
    for (let i = 0; i < 9; i++) flower(g, -0.8 + rnd(i) * 1.4, 2.42 + rnd(i + 5) * 0.08 - Math.abs(i - 3) * 0.012, -0.42 + rnd(i + 9) * 0.2, PINK, 1.2);
  },
  giantAquarium: (g, c = WHITE) => {
    const w = 2.7, d = 0.62, low = 0.5, high = 2.02, back = -d / 2 + 0.03;
    g.box(0, 0.05, 0, w, low - 0.08, d, c); g.box(0, 0, -0.02, w - 0.1, 0.06, d - 0.08, shade(c, 0.6)); for (let i = 0; i < 4; i++) { const x = -w / 2 + (i + 0.5) * (w / 4); g.box(x, 0.1, d / 2, w / 4 - 0.05, low - 0.18, 0.02, shade(c, 1.05)); g.ball(x + (i % 2 ? -1 : 1) * 0.24, 0.32, d / 2 + 0.032, 0.022, 0.022, 0.018, C.gold, 9, 7); }
    g.box(0, low - 0.04, 0, w + 0.06, 0.05, d + 0.06, PLUM); g.box(0, high, 0, w + 0.06, 0.13, d + 0.06, c); g.box(0, high - 0.02, 0, w + 0.07, 0.035, d + 0.07, PLUM);
    for (const x of SIDES) for (const z of SIDES) g.box((x * (w - 0.03)) / 2, low, (z * (d - 0.03)) / 2, 0.035, high - low, 0.035, PLUM);
    // Water: brighter near the top, with sunbeams.
    const h = high - low, deep = rgb('#3E93C9'), light = rgb('#9BE3F2'), blue = (v: number): Rgb => [...deep.map((k, i) => k + (light[i] - k) * v), 0.4];
    g.grid((u, v) => [(u - 0.5) * (w - 0.06), low + v * h, back], 1, 12, (_u, v) => blue(v)); for (const s of SIDES) g.grid((u, v) => [(s * (w - 0.07)) / 2, low + v * h, back + u * (d - 0.08)], 1, 12, (_u, v) => blue(v * 0.9));
    for (const [x, k] of [[-0.8, 0.13], [-0.1, 0.2], [0.7, 0.15]]) g.add([[x - k, high - 0.03, back + 0.008], [x + k, high - 0.03, back + 0.008], [x + k * 2 - 0.3, low + 0.3, back + 0.008], [x - k - 0.3, low + 0.3, back + 0.008]], [[0, 2, 1], [0, 3, 2]], lit(rgb('#A9E8F4'), 0.42), true);
    // Sand, stones, corals and plants.
    g.grid((u, v) => [(u - 0.5) * (w - 0.08), low + 0.07 + Math.sin(u * 9) * 0.02 + (1 - v) * 0.05, back + 0.01 + v * (d - 0.09)], 26, 4, PALE); g.box(0, low, d / 2 - 0.045, w - 0.08, 0.075, 0.02, shade(PALE, 0.94));
    const floor = low + 0.08;
    g.tube((t) => { const a = PI * t; return [0.12 + Math.cos(a) * 0.3, floor + Math.sin(a) * 0.32, -0.06]; }, (t) => 0.1 + Math.sin(t * 19) * 0.014, rgb('#9C8FB4'), 22, 11);
    ([[-0.95, rgb('#F27FA6'), 0.4], [0.78, rgb('#FF9A5A'), 0.34], [-0.42, rgb('#B79BE0'), 0.26]] as [number, Rgb, number][]).forEach(([x, k, s], n) => { for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.34 + n * 0.1; g.tube((t) => [x + Math.sin(a) * t * s, floor + Math.cos(a) * t * s, -0.08 + Math.sin(i * 2) * 0.05 * t], (t) => 0.034 - t * 0.012, k, 8, 8); g.ball(x + Math.sin(a) * s, floor + Math.cos(a) * s, -0.08 + Math.sin(i * 2) * 0.05, 0.036, 0.036, 0.036, shade(k, 1.18), 9, 7); } });
    for (const [x, n, l] of [[-1.22, 3, 0.95], [1.2, 3, 1.05], [0.5, 2, 0.62], [-0.68, 2, 0.7]]) for (let i = 0; i < n; i++) g.tube((t) => [x + (i - 1) * 0.055 + Math.sin(t * 6 + i * 2) * 0.03, floor + t * l * (1 - i * 0.16), -0.14 + i * 0.04], (t) => 0.024 * (1 - t * 0.7), i % 2 ? C.lime : C.leaf, 16, 7);
    g.with(M4.of(M4.move(-0.18, floor + 0.02, 0.16), M4.rx(-1.1)), (q) => badge(q, STAR, 0, 0, 0, 0.085, C.orange, 0.024)); g.with(M4.move(0.92, floor, 0.12), (q) => { q.box(0, 0, 0, 0.22, 0.1, 0.14, C.wood); q.box(0, 0.1, -0.02, 0.23, 0.05, 0.15, shade(C.wood, 0.8)); q.box(0, 0.07, 0.072, 0.04, 0.05, 0.012, C.gold); for (let i = 0; i < 5; i++) q.ball(-0.08 + i * 0.04, 0.105, 0.05, 0.02, 0.014, 0.02, C.yolk, 8, 6); });
    for (const [x, y, r] of [[0.92, 0.32, 0.02], [0.95, 0.5, 0.026], [0.9, 0.72, 0.02], [0.94, 0.96, 0.03], [-0.42, 0.52, 0.018], [-0.45, 0.8, 0.024], [-0.4, 1.08, 0.028]]) g.ball(x, floor + y, 0.02, r, r, r, lit(rgb('#E6FBFF'), 0.45), 9, 7);
  },
} satisfies Record<string, Draw>;
