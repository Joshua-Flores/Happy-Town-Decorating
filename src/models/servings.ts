import type { FurnitureId } from '../data/furniture';
import { M4, type Vec3 } from '../engine/math';
import { MeshBuilder, type Rgb } from '../engine/meshBuilder';
import { of as madeOf } from '../engine/surfaces';
import { around, candle, disc, LILAC, METAL, MINT, PINK, rnd, SIDES, SKY, soft, TAU, WHITE, WOOD } from './bits';
import { BREAD, cherry, cupcake, donut, glass, macaron, maki, nigiri, plateOf, straw, swirl, taco } from './food';
import { C, PI, rgb, shade } from './palette';

// What is left on the table while she eats something, and the piece of it in her hand.
// A piece lies around the middle, with its top up, and she bites into the side at +z.
const CHOCO = madeOf('gloss', rgb('#7A4A30')), CREAM = rgb('#FFF3DE'), CHEESE = rgb('#FFD978'), SPONGE = rgb('#F7DDA6'), SYRUP = rgb('#C97A2B'), TEA = rgb('#C98A4B');
const MACARONS: Rgb[] = [C.red, SKY, C.yolk, MINT, LILAC];

interface Serving {
  /** What you see when `n` servings are left, from none to one less than all of them. `away` is while she holds the glass or the cup, so it isn't on the table. */
  left(g: MeshBuilder, n: number, c: Rgb | undefined, away: boolean): void;
  /** What she holds, or one mouthful of it. `n` counts from 0, and number 0 is eaten last. `full` is how much is in the glass. */
  piece(g: MeshBuilder, n: number, c: Rgb | undefined, full: number): void;
  /** What it is like inside. Without it you see the layers it is made of. */
  inside?: Rgb;
}

/** Part of a round cake: `n` of its `of` slices are still there. The first one is taken from the front. */
const slices = (g: MeshBuilder, r: number, y: number, h: number, n: number, of: number, c: Rgb, inside: Rgb = c) => {
  if (!n) return;
  const span = (n / of) * TAU, steps = Math.max(4, Math.round((36 * n) / of)), at = (i: number, up: number): Vec3 => { const a = PI / 2 + (span * i) / steps; return [Math.cos(a) * r, y + up, Math.sin(a) * r]; };
  g.grid((u, v) => at(u * steps, v * h), steps, 1, c);
  g.add([[0, y + h, 0], ...Array.from({ length: steps + 1 }, (_, i) => at(i, h))], Array.from({ length: steps }, (_, i) => [0, i + 2, i + 1]), c, true);
  for (const i of [0, steps]) g.add([[0, y, 0], at(i, 0), at(i, h), [0, y + h, 0]], [[0, 1, 2], [0, 2, 3]], inside, true);
};
/** Whether something at this angle is on a slice that is still there. */
const there = (a: number, n: number, of: number) => (((a - PI / 2) % TAU) + TAU) % TAU < (n / of) * TAU - 0.08 && (((a - PI / 2) % TAU) + TAU) % TAU > 0.08;
/** One slice, with its point towards her. */
const slice = (g: MeshBuilder, r: number, of: number, fn: (q: MeshBuilder) => void) => g.with(M4.of(M4.move(0, 0, r * 0.55), M4.ry(PI + PI / of)), fn);
/** A bit of cake on a fork. */
const crumbly = (g: MeshBuilder, c: Rgb, filling: Rgb) => { soft(g, 0, -0.024, 0, 0.05, 0.022, 0.046, SPONGE, 7); soft(g, 0, -0.004, 0, 0.052, 0.008, 0.048, filling, 7); soft(g, 0, 0.002, 0, 0.05, 0.02, 0.046, SPONGE, 7); soft(g, 0, 0.018, 0, 0.056, 0.014, 0.052, c, 6); };
const fruits: Rgb[] = [C.red, C.orange, C.lime, C.red, rgb('#F2C14A')];
const wedge = (q: MeshBuilder) => { const side = (s: number, k: Rgb, d: number) => q.add([[-0.1 * s, 0.05 * (1 - s), -d], [0, 0.16 - (1 - s) * 0.05, -d], [0.1 * s, 0.05 * (1 - s), -d], [-0.1 * s, 0.05 * (1 - s), d], [0, 0.16 - (1 - s) * 0.05, d], [0.1 * s, 0.05 * (1 - s), d]], [[0, 1, 2], [3, 5, 4], [0, 3, 4], [0, 4, 1], [1, 4, 5], [1, 5, 2], [0, 2, 5], [0, 5, 3]], k, true); side(1, rgb('#4F9C57'), 0.014); side(0.84, C.red, 0.017); for (const [a, b] of [[-0.03, 0.05], [0.03, 0.05], [0, 0.085]]) for (const s of SIDES) q.ball(a, b, 0.018 * s, 0.006, 0.01, 0.004, C.ink, 7, 5); };
const cocoaCup = (g: MeshBuilder, c: Rgb, full: number) => { g.lathe([[0.001, 0], [0.06, 0], [0.068, 0.02], [0.068, 0.12], [0.06, 0.12], [0.056, 0.012], [0.001, 0.012]], c, 24); g.tube((t) => { const a = PI * (0.5 - t); return [0.064 + Math.cos(a) * 0.036, 0.062 + Math.sin(a) * 0.036, 0]; }, 0.01, c, 10, 7); if (full) { g.cyl(0, 0.014, 0, 0.056, 0.092 * full, CHOCO, 0.058, 20); for (const [x, z, k] of [[-0.022, 0.012, C.white], [0.022, 0.018, PINK], [0, -0.025, C.white]] as [number, number, Rgb][]) soft(g, x, 0.008 + 0.092 * full, z, 0.036, 0.03, 0.036, k, 5); } };
const teacup = (q: MeshBuilder, c: Rgb, full: number) => { q.lathe([[0.001, 0.008], [0.022, 0.008], [0.038, 0.055], [0.034, 0.055], [0.019, 0.013], [0.001, 0.013]], c, 18); if (full) q.cyl(0, 0.013, 0, 0.019, 0.034 * full, TEA, 0.019 + 0.013 * full, 16); };
const tea = (g: MeshBuilder, c: Rgb, full: number) => { glass(g, 0.065, 0.2, c, 0.92 * full + 0.02); if (full > 0.5) for (let i = 0; i < 15; i++) { const a = i * 2.4; g.ball(Math.cos(a) * 0.05, 0.017 + (i % 3) * 0.02, Math.sin(a) * 0.05, 0.0125, 0.0125, 0.0125, C.ink, 7, 5); } g.with(M4.of(M4.move(0.005, 0.1, 0), M4.rz(-0.12)), (q) => q.cyl(0, 0, 0, 0.013, 0.24, PINK, 0.013, 10)); };
const shake = (g: MeshBuilder, c: Rgb, full: number) => { const pale = rgb('#D9EEF6'); g.cyl(0, 0, 0, 0.05, 0.012, pale, 0.05, 18); g.cyl(0, 0.012, 0, 0.014, 0.025, pale, 0.014, 9); g.with(M4.move(0, 0.035, 0), (q) => glass(q, 0.06, 0.18, c, 0.96 * full + 0.02)); if (full > 0.9) { g.with(M4.move(0, 0.21, 0), (q) => swirl(q, 0.055, 0.01, C.white, 2)); cherry(g, 0, 0.315, 0, 0.018); } g.with(M4.move(0.01, 0.14, 0), (q) => straw(q, 0.22, C.red)); };
const noodle = (g: MeshBuilder, many: number) => { for (let i = 0; i < many; i++) g.tube((t) => { const a = t * 4 + i * 0.7, r = 0.03 + (i % 4) * 0.022; return [Math.cos(a) * r, 0.112 + Math.sin(t * PI) * 0.012, Math.sin(a) * r]; }, 0.007, C.noodle, 12, 6); };
const PINK_TEA = rgb('#F7C6D2'), BLUE = rgb('#BFE3F5');

export const SERVINGS = {
  cake: {
    left: (g, n, c = PINK) => {
      g.cyl(0, 0, 0, 0.09, 0.02, WHITE, 0.03, 18); g.cyl(0, 0.02, 0, 0.03, 0.04, WHITE, 0.03, 12); g.cyl(0, 0.055, 0, 0.19, 0.016, WHITE, 0.19, 28);
      slices(g, 0.15, 0.071, 0.099, n, 6, c, SPONGE); slices(g, 0.1, 0.17, 0.08, n, 6, CREAM, SPONGE);
      around(12, (x, z, _, a) => { if (!there(a, n, 6)) return; g.ball(x * 0.145, 0.165, z * 0.145, 0.03, 0.024, 0.03, WHITE, 8, 6); g.ball(x * 0.15, 0.08, z * 0.15, 0.022, 0.018, 0.022, WHITE, 7, 5); });
      around(6, (_x, _z, _, a) => { if (there(a + 0.3, n, 6)) g.ball(Math.cos(a + 0.3) * 0.072, 0.262, Math.sin(a + 0.3) * 0.072, 0.02, 0.024, 0.02, C.red, 8, 6); });
    },
    piece: (g, _, c = PINK) => { crumbly(g, c, CREAM); g.ball(0, 0.04, 0, 0.012, 0.014, 0.012, C.red, 8, 6); },
  },
  bigCake: {
    left: (g, n, c = BLUE) => {
      g.cyl(0, 0, 0, 0.27, 0.02, C.gold, 0.27, 34);
      ([[0.23, 0.021, 0.149, c], [0.17, 0.17, 0.13, CREAM], [0.11, 0.3, 0.12, c]] as [number, number, number, Rgb][]).forEach(([r, y, h, k], t) => { slices(g, r, y, h, n, 6, k, SPONGE); around(Math.round(r * 62), (x, z, _, a) => { if (there(a, n, 6)) g.ball(x * r, y + h, z * r, 0.022, 0.02, 0.022, t % 2 ? PINK : C.white, 8, 6); }); });
      if (n > 3) g.with(M4.of(M4.move(-0.05, 0.42, 0), M4.scale(0.5, 1, 0.5)), (q) => candle(q, 0, 0, 0.09, PINK));
    },
    piece: (g, _, c = BLUE) => { crumbly(g, c, PINK); g.ball(0, 0.036, 0, 0.014, 0.012, 0.014, C.white, 8, 6); },
  },
  berryPie: {
    left: (g, n, c = rgb('#C93F56')) => {
      g.lathe([[0.001, 0], [0.13, 0], [0.18, 0.05], [0.172, 0.05], [0.125, 0.008], [0.001, 0.008]], METAL, 30);
      slices(g, 0.15, 0.01, 0.045, n, 6, BREAD, c); slices(g, 0.16, 0.054, 0.008, n, 6, c);
      around(24, (x, z, _, a) => { if (there(a, n, 6)) g.ball(x * 0.16, 0.06, z * 0.16, 0.024, 0.018, 0.024, BREAD, 8, 6); });
      for (let i = 0; i < n; i++) { const a = PI / 2 + ((i + 0.5) / 6) * TAU; g.tube((t) => [Math.cos(a) * 0.15 * t, 0.067, Math.sin(a) * 0.15 * t], 0.01, shade(BREAD, 1.06), 4, 6); }
    },
    piece: (g, _, c = rgb('#C93F56')) => { soft(g, 0, -0.024, 0, 0.055, 0.014, 0.046, BREAD, 7); soft(g, 0, -0.012, 0, 0.052, 0.026, 0.043, c, 5); g.box(0, 0.012, 0, 0.055, 0.009, 0.016, BREAD); g.box(0, 0.016, 0, 0.016, 0.009, 0.047, shade(BREAD, 1.06)); },
  },
  cupcakes: {
    left: (g, n, c = PINK) => { plateOf(g, 0.2); ([[-0.09, 0.03, c], [0.09, 0.03, MINT], [0, -0.09, C.yolk], [0, 0.11, LILAC]] as [number, number, Rgb][]).slice(0, n).forEach(([x, z, k], i) => g.with(M4.move(x, 0.012, z), (q) => cupcake(q, k, i))); },
    piece: (g, n, c = PINK) => g.with(M4.move(0, -0.08, 0), (q) => cupcake(q, [c, MINT, C.yolk, LILAC][n], n)),
    inside: SPONGE,
  },
  donuts: {
    left: (g, n, c = PINK) => { plateOf(g, 0.2); ([[-0.08, 0.035, 0.04, c], [0.09, 0.035, 0.03, CHOCO], [0, 0.035, -0.09, MINT], [0, 0.09, 0, C.yolk]] as [number, number, number, Rgb][]).slice(0, n).forEach(([x, y, z, k], i) => g.with(M4.move(x, y, z), (q) => donut(q, k, i))); },
    piece: (g, n, c = PINK) => donut(g, [c, CHOCO, MINT, C.yolk][n], n),
    inside: rgb('#FBE3B0'),
  },
  macarons: {
    left: (g, n) => {
      g.lathe([[0.001, 0], [0.11, 0], [0.03, 0.02], [0.03, 0.045], [0.001, 0.045]], WHITE, 24); g.with(M4.move(0, 0.045, 0), (q) => plateOf(q, 0.15, WHITE));
      around(5, (x, z, i) => { if (i < n) macaron(g, x * 0.082, 0.06, z * 0.082, MACARONS[i]); }); around(3, (x, z, i) => { if (i + 5 < n) macaron(g, x * 0.046, 0.105, z * 0.046, [PINK, C.yolk, SKY][i]); });
    },
    piece: (g, n) => macaron(g, 0, -0.02, 0, [...MACARONS, PINK, C.yolk, SKY, LILAC][n]),
    inside: CREAM,
  },
  cookieJar: {
    left: (g, n, c = SKY) => {
      g.lathe([[0.001, 0], [0.11, 0], [0.13, 0.05], [0.13, 0.17], [0.1, 0.22], [0.09, 0.22], [0.11, 0.02], [0.001, 0.02]], c, 26);
      g.with(M4.of(M4.move(0.19, 0.1, -0.02), M4.rz(-1.25)), (q) => { q.lathe([[0.108, 0], [0.11, 0.02], [0.06, 0.055], [0.001, 0.06]], shade(c, 0.86), 26); q.ball(0, 0.075, 0, 0.024, 0.024, 0.024, C.red, 10, 7); });
      for (let i = 0; i < n; i++) g.with(M4.of(M4.move((i - 1) * 0.045, 0.17, (i % 2) * 0.05 - 0.02), M4.ry(i), M4.rx(-0.25)), cookie);
    },
    piece: (g) => g.with(M4.rx(-PI / 2), cookie),
    inside: rgb('#F0C383'),
  },
  sundae: {
    left: (g, n, c = PINK) => {
      g.lathe([[0.001, 0], [0.055, 0], [0.02, 0.02], [0.018, 0.07], [0.075, 0.14], [0.085, 0.19], [0.078, 0.19], [0.066, 0.145], [0.001, 0.085]], rgb('#D3EEF6'), 24);
      if (n) g.cyl(0, 0.1, 0, 0.03, 0.07, CREAM, 0.07, 18);
      if (n > 0) g.ball(-0.03, 0.205, 0.01, 0.05, 0.05, 0.05, c, 13, 9); if (n > 1) g.ball(0.036, 0.205, 0.01, 0.05, 0.05, 0.05, MINT, 13, 9);
    },
    piece: (g, n, c = PINK) => { g.ball(0, 0.008, 0, 0.032, 0.026, 0.028, [c, MINT, CREAM][n], 13, 9); if (n === 2) g.ball(0, 0.024, 0, 0.024, 0.012, 0.021, CHOCO, 11, 7); },
  },
  // ---------- meals ----------
  pizza: {
    left: (g, n) => {
      g.cyl(0, 0, 0, 0.23, 0.014, WOOD, 0.23, 32); g.box(0.27, 0, 0, 0.12, 0.014, 0.06, WOOD);
      slices(g, 0.19, 0.0145, 0.014, n, 6, BREAD); slices(g, 0.175, 0.028, 0.006, n, 6, C.red); slices(g, 0.16, 0.033, 0.006, n, 6, CHEESE);
      if (n) g.tube((t) => { const a = PI / 2 + (n / 6) * TAU * t; return [Math.cos(a) * 0.19, 0.03, Math.sin(a) * 0.19]; }, 0.019, BREAD, 6 * n, 7);
      for (let i = 0; i < n; i++) { const a = PI / 2 + ((i + 0.5) / 6) * TAU; for (const [r, by] of [[0.115, 0.18], [0.07, -0.12]]) g.cyl(Math.cos(a + by) * r, 0.038, Math.sin(a + by) * r, 0.026, 0.007, rgb('#D9483B'), 0.026, 14); }
    },
    piece: (g) => slice(g, 0.19, 6, (q) => {
      const a = PI / 2 + PI / 6; slices(q, 0.19, 0, 0.014, 1, 6, BREAD); slices(q, 0.175, 0.0135, 0.006, 1, 6, C.red); slices(q, 0.16, 0.0185, 0.006, 1, 6, CHEESE);
      q.tube((t) => { const b = PI / 2 + (t * TAU) / 6; return [Math.cos(b) * 0.19, 0.015, Math.sin(b) * 0.19]; }, 0.019, BREAD, 10, 7);
      for (const [r, by] of [[0.125, 0.2], [0.075, -0.1]]) q.cyl(Math.cos(a + by) * r, 0.024, Math.sin(a + by) * r, 0.026, 0.007, rgb('#D9483B'), 0.026, 14);
      q.ball(Math.cos(a - 0.25) * 0.135, 0.028, Math.sin(a - 0.25) * 0.135, 0.013, 0.005, 0.008, C.leaf, 8, 5);
    }),
    inside: rgb('#FFE9B8'),
  },
  burger: {
    left: (g, n) => { plateOf(g, 0.21); if (n) fries(g); },
    piece: (g, n) => {
      if (!n) { for (let i = 0; i < 5; i++) g.with(M4.of(M4.move((i - 2) * 0.014, (i % 2) * 0.012, 0), M4.ry((rnd(i) - 0.5) * 0.3)), (q) => q.box(0, 0, 0, 0.014, 0.014, 0.1, C.yolk)); return; }
      g.with(M4.move(0, -0.08, 0), (q) => { q.cyl(0, 0, 0, 0.088, 0.03, BREAD, 0.092, 24); q.cyl(0, 0.03, 0, 0.095, 0.03, CHOCO, 0.095, 24); q.box(0, 0.06, 0, 0.17, 0.007, 0.17, C.yolk); q.lathe([[0.001, 0.067], [0.1, 0.067], [0.11, 0.076], [0.001, 0.08]], C.lime, 28, (a) => 1 + Math.sin(a * 9) * 0.05); q.cyl(0, 0.08, 0, 0.088, 0.016, C.red, 0.088, 22); q.lathe([[0.001, 0.096], [0.093, 0.096], [0.095, 0.115], [0.07, 0.15], [0.03, 0.165], [0.001, 0.167]], BREAD, 24); for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 0.018 * Math.sqrt(i); q.ball(Math.cos(a) * r, 0.167 - r * r * 5, Math.sin(a) * r, 0.007, 0.004, 0.005, CREAM, 6, 4); } });
    },
  },
  sushi: {
    left: (g, n) => {
      g.box(0, 0.025, 0, 0.42, 0.018, 0.22, WOOD); for (const s of SIDES) g.box(s * 0.15, 0, 0, 0.03, 0.026, 0.2, shade(WOOD, 0.8));
      for (let i = 0; i < Math.min(n, 4); i++) g.with(M4.move(-0.14 + i * 0.075, 0.043, 0.055), (q) => maki(q, i)); for (let i = 4; i < n; i++) g.with(M4.move(-0.14 + (i - 4) * 0.09, 0.043, -0.045), (q) => nigiri(q, NIGIRI[i - 4]));
      g.ball(0.15, 0.06, -0.04, 0.026, 0.02, 0.026, C.lime, 10, 7); g.cyl(0.155, 0.043, 0.05, 0.03, 0.022, C.white, 0.036, 16); g.cyl(0.155, 0.061, 0.05, 0.029, 0.003, CHOCO, 0.029, 16);
    },
    piece: (g, n) => g.with(M4.move(0, -0.026, 0), (q) => (n < 4 ? maki(q, n) : nigiri(q, NIGIRI[n - 4]))),
  },
  pancakes: {
    left: (g, n) => {
      plateOf(g, 0.18, SKY); for (let i = 0; i < n; i++) g.with(M4.move((rnd(i) - 0.5) * 0.016, 0.014 + i * 0.024, 0), (q) => { q.cyl(0, 0, 0, 0.11, 0.022, BREAD, 0.11, 28); q.cyl(0, 0.0215, 0, 0.1, 0.0015, shade(BREAD, 0.82), 0.1, 26); });
      if (n) g.cyl(0, 0.016 + n * 0.024, 0, 0.075, 0.006, SYRUP, 0.075, 22); for (const [x, z] of [[0.13, 0.04], [0.125, -0.03], [-0.135, 0.05]]) g.ball(x, 0.035, z, 0.02, 0.024, 0.02, C.red, 9, 7);
    },
    piece: (g) => { for (let i = 0; i < 2; i++) { soft(g, 0, -0.02 + i * 0.02, 0, 0.058, 0.019, 0.05, BREAD, 6); soft(g, 0, -0.003 + i * 0.02, 0, 0.05, 0.004, 0.043, shade(BREAD, 0.82), 6); } soft(g, 0.003, 0.018, 0, 0.044, 0.01, 0.038, SYRUP, 4); },
  },
  noodles: {
    left: (g, n, c = C.red) => {
      g.lathe([[0.001, 0], [0.07, 0], [0.075, 0.02], [0.15, 0.1], [0.155, 0.12], [0.145, 0.12], [0.07, 0.03], [0.001, 0.03]], c, 30);
      if (!n) { g.cyl(0, 0.03, 0, 0.068, 0.012, C.broth, 0.082, 22); return; }
      const low = (4 - n) * 0.012; g.cyl(0, 0.05, 0, 0.09, 0.056 - low, C.broth, 0.137 - low, 28);
      g.with(M4.of(M4.move(0, -low, 0), M4.scale(1 - low * 3, 1, 1 - low * 3)), (q) => { noodle(q, n * 2 + 1); if (n > 1) q.with(M4.of(M4.move(0.06, 0.128, 0.03), M4.rx(-0.15)), (p) => { p.ball(0, 0, 0, 0.036, 0.016, 0.028, C.white, 14, 8); p.ball(0, 0.009, 0, 0.018, 0.011, 0.017, C.yolk, 11, 7); }); if (n > 2) q.cyl(-0.05, 0.12, 0.05, 0.032, 0.009, PINK, 0.032, 16); });
    },
    piece: (g) => { for (let i = 0; i < 7; i++) { const x = (i - 3) * 0.0085, long = 0.15 + rnd(i) * 0.06; g.tube((t) => [x + Math.sin(t * 9 + i) * 0.007 * t, 0.006 - t * long, Math.cos(t * 7 + i * 2) * 0.01], 0.0062, C.noodle, 18, 6); } },
  },
  tacos: {
    left: (g, n) => { soft(g, 0, 0, 0, 0.38, 0.03, 0.19, SKY, 6); for (let i = 0; i < n; i++) g.with(M4.move(-0.11 + i * 0.11, 0.025, 0), (q) => taco(q, i)); },
    piece: (g, n) => g.with(M4.move(0, -0.05, 0), (q) => taco(q, n)),
    inside: rgb('#C9824A'),
  },
  // ---------- drinks and fruit ----------
  lemonade: {
    left: (g, n, c = rgb('#FFE27A'), away) => {
      g.with(M4.move(-0.07, 0, 0), (q) => { const full = 0.2 + n * 0.25; glass(q, 0.075, 0.24, c, full); q.tube((t) => { const a = PI * (0.5 - t); return [0.07 + Math.cos(a) * 0.05, 0.13 + Math.sin(a) * 0.065, 0]; }, 0.01, rgb('#D9EEF6'), 10, 7); q.cyl(-0.02, 0.24 * full, 0.02, 0.027, 0.008, C.yolk, 0.027, 14); });
      ([[0.09, 0.05], [0.14, -0.05]]).forEach(([x, z], i) => { if (i !== n || !away) g.with(M4.move(x, 0, z), (q) => { glass(q, 0.036, 0.1, c, i < n ? 0.75 : 0.03); straw(q, 0.15, C.red); }); });
    },
    piece: (g, _, c = rgb('#FFE27A'), full) => g.with(M4.move(0, -0.06, 0), (q) => { glass(q, 0.036, 0.1, c, 0.75 * full + 0.03); straw(q, 0.15, C.red); }),
  },
  teapot: {
    left: (g, n, c = PINK_TEA, away) => {
      g.with(M4.scale(1, 1, 0.66), (q) => q.cyl(0, 0, 0, 0.22, 0.014, WOOD, 0.23, 28));
      g.with(M4.move(-0.06, 0.014, 0), (q) => { q.ball(0, 0.085, 0, 0.095, 0.085, 0.095, c, 18, 12); q.ball(0, 0.165, 0, 0.05, 0.018, 0.05, WHITE, 14, 7); q.ball(0, 0.19, 0, 0.016, 0.016, 0.016, C.gold, 8, 6); q.tube((t) => [-0.08 - t * 0.08, 0.07 + t * t * 0.09, 0], (t) => 0.024 - t * 0.01, c, 8, 8); q.tube((t) => { const a = PI * (0.5 - t); return [0.085 + Math.cos(a) * 0.045, 0.09 + Math.sin(a) * 0.05, 0]; }, 0.011, c, 12, 7); });
      [-0.055, 0.06].forEach((z, i) => g.with(M4.move(0.13, 0.014, z), (q) => { q.cyl(0, 0, 0, 0.05, 0.008, WHITE, 0.052, 16); if (i !== n || !away) teacup(q, c, i < n ? 1 : 0); }));
    },
    piece: (g, _, c = PINK_TEA, full) => g.with(M4.of(M4.move(0, -0.045, 0), M4.scale(1.3)), (q) => teacup(q, c, full)),
  },
  bubbleTea: { left: (g, _, c = rgb('#D9A877'), away) => { if (!away) tea(g, c, 0); }, piece: (g, _, c = rgb('#D9A877'), full) => g.with(M4.move(0, -0.13, 0), (q) => tea(q, c, full)) },
  cocoa: { left: (g, _, c = C.red, away) => { if (!away) cocoaCup(g, c, 0); }, piece: (g, _, c = C.red, full) => g.with(M4.move(0, -0.07, 0), (q) => cocoaCup(q, c, full)) },
  milkshake: { left: (g, _, c = rgb('#F79DB8'), away) => { if (!away) shake(g, c, 0); }, piece: (g, _, c = rgb('#F79DB8'), full) => g.with(M4.move(0, -0.13, 0), (q) => shake(q, c, full)) },
  fruit: {
    left: (g, n, c = SKY) => {
      g.lathe([[0.001, 0], [0.08, 0], [0.09, 0.02], [0.17, 0.1], [0.19, 0.12], [0.175, 0.12], [0.085, 0.035], [0.001, 0.035]], c, 26);
      ([[-0.08, 0.13, 0.04], [0.07, 0.13, 0.05], [0, 0.13, -0.08], [0.1, 0.13, -0.05], [0.01, 0.2, 0.01]] as Vec3[]).slice(0, n).forEach(([x, y, z], i) => { const drop = n < 4 ? 0.03 : 0; g.ball(x, y - drop, z, 0.06, 0.056, 0.06, fruits[[0, 1, 2, 4, 3][i]], 12, 9); g.cyl(x, y + 0.05 - drop, z, 0.005, 0.025, C.dark, 0.005, 5); });
    },
    piece: (g, n) => { g.ball(0, 0, 0, 0.06, 0.056, 0.06, fruits[[0, 1, 2, 4, 3][n]], 20, 14); g.cyl(0, 0.05, 0, 0.005, 0.025, C.dark, 0.005, 5); },
    inside: rgb('#FFF0C9'),
  },
  watermelon: {
    left: (g, n) => { const rind = rgb('#4F9C57'); g.ball(-0.07, 0.13, -0.03, 0.15, 0.13, 0.13, (u) => (Math.floor(u * 16) % 2 ? rind : shade(rind, 1.35)), 32, 14); [[0.13, 0.05, 0.3], [0.06, 0.13, -0.2]].slice(0, n).forEach(([x, z, r]) => g.with(M4.of(M4.move(x, 0, z), M4.ry(r)), wedge)); },
    piece: (g) => g.with(M4.of(M4.rx(PI / 2), M4.move(0, -0.08, 0)), wedge), // it lies flat, with its point towards her
    inside: shade(C.red, 1.12),
  },
} satisfies Partial<Record<FurnitureId, Serving>>;
const NIGIRI: Rgb[] = [C.orange, rgb('#FF8F7A'), C.yolk];
function cookie(q: MeshBuilder): void { disc(q, 0, 0, 0, 0.06, 0.018, BREAD, 24); for (const [x, y] of [[-0.022, 0.015], [0.024, 0.022], [0.005, -0.026], [-0.03, -0.018], [0.034, -0.012], [-0.002, 0.04]]) q.ball(x, y, 0.019, 0.008, 0.008, 0.005, CHOCO, 7, 5); }
function fries(g: MeshBuilder): void { for (let i = 0; i < 9; i++) g.with(M4.of(M4.move(0.11 + (i % 3) * 0.018, 0.015 + Math.floor(i / 3) * 0.015, -0.03 + (i % 3) * 0.025), M4.ry(rnd(i) * 1.6)), (q) => q.box(0, 0, 0, 0.014, 0.014, 0.1, C.yolk)); }
export type FoodId = keyof typeof SERVINGS;
const of = (id: FoodId): Serving => SERVINGS[id];

/** The food on the table, when `n` servings are left. */
export const leftovers = (id: FoodId, n: number, c: Rgb | undefined, away: boolean): MeshBuilder => { const g = new MeshBuilder(); of(id).left(g, n, c, away); return g; };
/** The piece in her hand. `eaten` is how much of it is gone, from 0 to 1: a glass gets emptier, and something she bites into gets a bite out of it. */
export function pieceOf(id: FoodId, n: number, c: Rgb | undefined, eaten: number, drink: boolean): MeshBuilder {
  const g = new MeshBuilder();
  of(id).piece(g, n, c, drink ? 1 - eaten : 1);
  if (eaten && !drink) bite(g, eaten, of(id).inside);
  return g;
}

/** Takes the front off a model, up to a hollow edge with tooth marks. What was in front is pressed flat against that edge, which closes it. */
function bite(g: MeshBuilder, eaten: number, inside?: Rgb): void {
  const S = MeshBuilder.STRIDE, { data } = g, out: number[] = [], small = 0.007, round = 0.05;
  let low = Infinity, high = -Infinity, wide = 0;
  for (let o = 0; o < data.length; o += S) { low = Math.min(low, data[o + 2]); high = Math.max(high, data[o + 2]); wide = Math.max(wide, Math.abs(data[o])); }
  const edge = high - (high - low) * eaten, hollow = Math.min(0.03, wide * 0.4), curve = (x: number) => edge + Math.min(2, (x / Math.min(round, wide)) ** 2) * hollow, cut = (x: number) => curve(x) - Math.abs(Math.cos((x * PI) / 0.017)) * 0.003;
  const over = (v: number[]) => v[2] - cut(v[0]), apart = (a: number[], b: number[]) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), middle = (a: number[], b: number[]) => a.map((v, i) => (v + b[i]) / 2);
  const press = (v: number[]) => { const slope = (curve(v[0] + 0.004) - curve(v[0] - 0.004)) / 0.008, l = Math.hypot(slope, 1), n = [-slope / l, 0, 1 / l]; return [v[0], v[1], cut(v[0]), ...n, ...n, ...(inside ?? v.slice(9, 12)), ...v.slice(12)]; };
  const put = (a: number[], b: number[], c: number[], deep: number): void => {
    const o = [a, b, c].map(over);
    if (Math.max(...o) <= 0) { out.push(...a, ...b, ...c); return; }
    const sides = [apart(a, b), apart(b, c), apart(c, a)], long = Math.max(...sides);
    if (long > small && deep < 16) {
      if (long === sides[0]) { const m = middle(a, b); put(a, m, c, deep + 1); put(m, b, c, deep + 1); } else if (long === sides[1]) { const m = middle(b, c); put(a, b, m, deep + 1); put(a, m, c, deep + 1); } else { const m = middle(c, a); put(a, b, m, deep + 1); put(m, b, c, deep + 1); }
      return;
    }
    const gone = o[0] + o[1] + o[2] > 0;
    if (gone && (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) <= 0) return; // the back of something, which would shine through
    for (const v of [a, b, c]) out.push(...(gone ? press(v) : over(v) > 0 ? [v[0], v[1], cut(v[0]), ...v.slice(3)] : v));
  };
  const at = (o: number) => Array.from(data.subarray(o, o + S));
  for (let o = 0; o < data.length; o += S * 3) put(at(o), at(o + S), at(o + 2 * S), 0);
  g.data = g.far = out;
}

/** What she eats with. Its tip is in the middle, and its other end at `END`, in her hand. */
export const END: Vec3 = [0.15, -0.035, 0.03];
const along = (t: number, by = 0): Vec3 => [END[0] * 1.12 * t, END[1] * 1.12 * t + Math.sin(t * PI) * 0.012, END[2] * t + by];
export const TOOLS = {
  fork: (g) => { g.tube((t) => along(0.22 + t * 0.78), 0.006, METAL, 10, 7); for (const k of [-1, 0, 1]) g.tube((t) => along(t * 0.24, k * 0.0085 * Math.min(1, (1 - t) * 3)), 0.0034, METAL, 7, 6); },
  spoon: (g) => { g.tube((t) => along(0.2 + t * 0.8), 0.006, METAL, 10, 7); g.ball(0, -0.008, 0, 0.04, 0.012, 0.03, METAL, 16, 8); },
  chopsticks: (g) => { for (const s of SIDES) g.tube((t) => { const [x, y, z] = along(t * 1.15 - 0.12); return [x, y + 0.012, z + s * (0.012 + t * 0.008)]; }, (t) => 0.0042 + t * 0.002, C.red, 8, 7); },
} satisfies Record<string, (g: MeshBuilder) => void>;
export type ToolId = keyof typeof TOOLS;
