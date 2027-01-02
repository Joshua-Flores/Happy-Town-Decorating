import { M4, V, type Vec3 } from '../engine/math';
import type { MeshBuilder, Rgb } from '../engine/meshBuilder';
import { of } from '../engine/surfaces';
import { C, GREENS, lit, PI, rgb, shade } from './palette';
import { blossom } from './wildflowers';

// Parts of buildings and things in the street, in full detail.
const SIDES = [-1, 1], TAU = PI * 2;
const rnd = (n: number) => { const v = Math.sin(n * 127.1 + 11.7) * 43758.5; return v - Math.floor(v); };
export const IRON = of('metal', rgb('#403A40')), BEAM = of('wood', rgb('#7A4B36')), TERRACOTTA = of('clay', rgb('#CF7643')), SLAT = of('wood', rgb('#B0703F'));
const GLOW = lit(of('glass', rgb('#FFE3A0')), 0.62), GOLD = of('metal', C.gold), RED = of('gloss', rgb('#D93A2C')), SOIL = rgb('#5A4032');

/** A straight piece of wood or iron between two points. */
export const stick = (g: MeshBuilder, from: Vec3, to: Vec3, r: number, c: Rgb, sides = 6): void => { g.tube((t) => V.add(from, V.mul(V.sub(to, from), t)), r, c, 4, sides); };
/** A bent one, through all of these points. */
function bent(g: MeshBuilder, points: readonly Vec3[], r: number, c: Rgb): void {
  const last = points.length - 1, at = (i: number) => points[Math.max(0, Math.min(last, i))];
  g.tube((t) => {
    const s = Math.min(t * last, last - 1e-6), i = Math.floor(s), f = s - i, [a, b, d, e] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    return [0, 1, 2].map((k) => 0.5 * (2 * b[k] + (d[k] - a[k]) * f + (2 * a[k] - 5 * b[k] + 4 * d[k] - e[k]) * f * f + (3 * b[k] - a[k] - 3 * d[k] + e[k]) * f * f * f));
  }, r, c, last * 5, 7);
}

/** Round clay tiles in rows that lie over each other, from z = 0 down to `long`. From far away they are flat rows. */
export function tiles(g: MeshBuilder, w: number, long: number, color: Rgb, seed = 0): void {
  const cols = Math.max(2, Math.round(w / 0.32)), rows = Math.max(1, Math.round(long / 0.38)), step = long / rows, clay = of('clay', color), flat = of('tile', color);
  const hump = (u: number) => Math.abs(Math.sin(u * PI * cols)) ** 0.75;
  g.either((q) => {
    for (let r = 0; r < rows; r++) q.grid((u, v) => [(u - 0.5) * w, hump(u) * 0.06 + (v ? 0.05 : 0) - (v === 1 ? 0.055 : 0), r * step + (v ? step + 0.035 : 0)], cols * 4, 2, (u, v) => shade(clay, (0.84 + rnd(Math.floor(u * cols + 1e-6) * 3.1 + r * 7.7 + seed) * 0.26) * (0.66 + hump(u) * 0.34) * (v === 1 ? 0.72 : 1)));
  }, (q) => { for (let r = 0; r < rows; r++) q.box(0, 0.01 + (r % 2) * 0.012, (r + 0.5) * step, w, 0.06, step * 0.95, shade(flat, 0.9 + (r % 3) * 0.05)); });
}
/** A pointed roof of clay tiles with boards along its edges. The ridge runs left to right, `y` is where the walls end. */
export function tiledGable(g: MeshBuilder, w: number, d: number, y: number, rise: number, color: Rgb): void {
  const a = Math.atan2(rise, d / 2), long = Math.hypot(rise, d / 2) + 0.42, wide = w + 0.72;
  for (const s of SIDES) g.with(M4.of(M4.move(0, y + rise + 0.06, 0), M4.ry(s < 0 ? PI : 0), M4.rx(a)), (q) => {
    q.box(0, -0.04, long / 2, w + 0.66, 0.1, long, BEAM);
    for (const k of SIDES) q.box((k * wide) / 2, -0.12, long / 2, 0.09, 0.22, long + 0.03, shade(BEAM, 1.12));
    q.box(0, -0.1, long, wide, 0.13, 0.07, shade(BEAM, 1.12));
    q.with(M4.move(0, 0.07, 0), (p) => tiles(p, wide + 0.06, long + 0.05, color, s));
  });
  const n = Math.round(wide / 0.4), ridge = of('clay', color);
  for (let i = 0; i < n; i++) g.with(M4.of(M4.move(-wide / 2 + (i * wide) / n - 0.03, y + rise + 0.09, 0), M4.rz(-PI / 2)), (q) => q.cyl(0, 0, 0, 0.145, wide / n + 0.06, shade(ridge, 0.84 + rnd(i) * 0.18), 0.125, 10));
}
/** A little roof over a door, held up by two beams. It sticks out 0.9 m. */
export function porchRoof(g: MeshBuilder, x: number, y: number, z: number, w: number, color: Rgb): void {
  g.with(M4.of(M4.move(x, y, z), M4.rx(0.42)), (q) => { q.box(0, 0, 0.44, w, 0.07, 0.94, BEAM); q.with(M4.move(0, 0.085, -0.02), (p) => tiles(p, w + 0.1, 0.98, color, 5)); });
  for (const s of SIDES) { stick(g, [x + s * (w / 2 - 0.2), y - 0.62, z + 0.03], [x + s * (w / 2 - 0.2), y - 0.27, z + 0.66], 0.045, BEAM); g.box(x + s * (w / 2 - 0.2), y - 0.72, z + 0.04, 0.09, 0.68, 0.08, BEAM); }
}

/** Four panes with light behind them, in an iron frame. It stands on `y` and is 0.72 m high with its roof. */
export function lantern(g: MeshBuilder, x: number, y: number, z: number, size = 1): void {
  g.with(M4.of(M4.move(x, y, z), M4.ry(PI / 4), M4.scale(size)), (q) => {
    q.cyl(0, 0, 0, 0.1, 0.06, IRON, 0.18, 4);
    q.cyl(0, 0.06, 0, 0.155, 0.38, GLOW, 0.235, 4);
    for (let i = 0; i < 4; i++) { const c = Math.cos((i * TAU) / 4), s = Math.sin((i * TAU) / 4); stick(q, [c * 0.16, 0.05, s * 0.16], [c * 0.245, 0.45, s * 0.245], 0.02, IRON, 5); }
    q.cyl(0, 0.43, 0, 0.31, 0.04, IRON, 0.31, 4); q.cyl(0, 0.47, 0, 0.29, 0.17, IRON, 0.07, 4);
    q.cyl(0, 0.63, 0, 0.05, 0.04, IRON, 0.05, 8); q.ball(0, 0.71, 0, 0.042, 0.05, 0.042, GOLD, 9, 7);
  });
}
export function streetLamp(g: MeshBuilder): void {
  g.lathe([[0.2, 0], [0.2, 0.07], [0.16, 0.1], [0.155, 0.2], [0.12, 0.25], [0.1, 0.42], [0.065, 0.5], [0.055, 0.56]], IRON, 14);
  g.cyl(0, 0.5, 0, 0.052, 2.05, IRON, 0.042, 10);
  for (const [y, r] of [[0.95, 0.072], [2.2, 0.065], [2.5, 0.085]]) g.lathe([[0.045, y - 0.04], [r, y - 0.015], [r, y + 0.015], [0.045, y + 0.04]], IRON, 12);
  lantern(g, 0, 2.53, 0);
}

/** Wooden slats on curled iron legs. The seat is 0.51 m high. */
export function parkBench(g: MeshBuilder): void {
  for (const s of SIDES) {
    const x = s * 0.76;
    bent(g, [[x, 0, 0.3], [x, 0.1, 0.25], [x, 0.3, 0.2], [x, 0.43, 0.24]], 0.03, IRON);
    bent(g, [[x, 0, -0.34], [x, 0.14, -0.26], [x, 0.42, -0.2], [x, 0.7, -0.26], [x, 1.0, -0.36]], 0.03, IRON);
    bent(g, [[x, 0.68, -0.25], [x, 0.72, -0.05], [x, 0.7, 0.18], [x, 0.6, 0.27], [x, 0.5, 0.22], [x, 0.44, 0.2]], 0.026, IRON);
    g.box(x, 0.4, 0, 0.055, 0.045, 0.46, IRON);
    for (const z of [0.3, -0.34]) g.cyl(x, 0, z, 0.055, 0.03, IRON, 0.045, 9);
  }
  for (let i = 0; i < 4; i++) { const z = -0.155 + i * 0.125; g.box(0, 0.445, z, 1.84, 0.055, 0.105, shade(SLAT, 0.94 + rnd(i) * 0.14)); g.box(0, 0.497, z, 1.82, 0.014, 0.085, shade(SLAT, 1.04 + rnd(i) * 0.1)); }
  for (let i = 0; i < 3; i++) g.with(M4.of(M4.move(0, 0.6 + i * 0.135, -0.205 - i * 0.042), M4.rx(-0.3)), (q) => { q.box(0, 0, 0, 1.84, 0.112, 0.045, shade(SLAT, 0.96 + rnd(i + 7) * 0.14)); });
}

/** A pot of baked clay with a thick rim. Its top is at `y + h`. */
export function pot(g: MeshBuilder, x: number, y: number, z: number, r: number, h: number): void {
  g.with(M4.move(x, y, z), (q) => q.lathe([[0.001, 0], [r * 0.72, 0], [r * 0.9, h * 0.72], [r * 1.02, h * 0.74], [r * 1.05, h * 0.97], [r * 0.99, h], [r * 0.86, h], [r * 0.84, h * 0.9]], TERRACOTTA, 20).cyl(0, h * 0.86, 0, r * 0.86, h * 0.05, SOIL, r * 0.86, 14));
}

/** A red mailbox with a round top, on a post with flowers around it. It opens towards +z. */
export function mailbox(g: MeshBuilder, x: number, z: number): void {
  g.with(M4.move(x, 0, z), (q) => {
    const round = (from: number, long: number, r: number, c: Rgb) => q.with(M4.of(M4.move(0, 1.2, from), M4.rx(PI / 2)), (p) => p.cyl(0, 0, 0, r, long, c, r, 22));
    q.box(0, 0, 0, 0.115, 0.98, 0.115, BEAM); q.box(0, 0.93, 0, 0.26, 0.06, 0.42, BEAM);
    q.box(0, 0.99, 0, 0.36, 0.22, 0.56, RED); round(-0.28, 0.56, 0.18, RED);
    q.box(0, 0.98, 0.285, 0.395, 0.23, 0.03, shade(RED, 0.86)); round(0.27, 0.03, 0.197, shade(RED, 0.86));
    q.ball(0, 1.27, 0.315, 0.024, 0.024, 0.024, GOLD, 9, 7);
    // The flag is up: there is mail.
    for (const s of [1]) { q.cyl(s * 0.18, 1.17, 0.12, 0.03, 0.06, GOLD, 0.03, 8); q.box(s * 0.2, 1.18, 0.12, 0.022, 0.38, 0.035, RED); q.box(s * 0.2, 1.46, 0.07, 0.024, 0.1, 0.14, RED); }
    const colors = ['#E8536A', '#C98BE0', '#FFFFFF', '#FFC83D'].map((c) => of('petal', rgb(c)));
    for (let i = 0; i < 4; i++) { const a = 0.5 + i * 1.57, px = Math.cos(a) * 0.19, pz = Math.sin(a) * 0.19; q.ball(px, 0.06, pz, 0.13, 0.11, 0.13, i % 2 ? GREENS.leaf : GREENS.lime, 8, 6); blossom(q, px * 1.15, 0.2 + rnd(i) * 0.05, pz * 1.15, i * 7, colors[i], 0.095); }
  });
}

/** The stone part of the fountain: blocks around the pool, and two bowls with wavy edges. The pool is 0.64 m high. */
export function fountainStone(g: MeshBuilder, stone: Rgb): void {
  g.lathe([[2.62, 0], [2.6, 0.12], [2.42, 0.16], [2.4, 0.5], [2.16, 0.5], [2.14, 0.2]], shade(stone, 0.96), 44);
  const n = 22;
  for (let i = 0; i < n; i++) g.with(M4.of(M4.ry((i / n) * TAU), M4.move(0, 0.49, 2.32)), (q) => { q.box(0, 0, 0, 0.645, 0.13, 0.42, shade(stone, 0.96 + rnd(i) * 0.14)); q.box(0, 0.128, 0, 0.6, 0.022, 0.36, shade(stone, 1.06 + rnd(i) * 0.1)); });
  const wavy = (from: number, much: number, waves: number) => (a: number, v: number) => (v > from ? 1 + Math.abs(Math.sin((a * waves) / 2)) * much : 1);
  g.lathe([[0.72, 0.3], [0.7, 0.5], [0.58, 0.56], [0.5, 0.66], [0.28, 0.76], [0.2, 0.95], [0.19, 1.14], [0.27, 1.22], [0.27, 1.28], [0.36, 1.36]], shade(stone, 1.06), 30);
  g.lathe([[0.3, 1.34], [0.62, 1.42], [0.94, 1.55], [1.05, 1.68], [1.0, 1.73], [0.9, 1.66], [0.02, 1.62]], shade(stone, 1.08), 64, (a, v) => (v > 0.1 && v < 0.9 ? wavy(0, 0.07, 16)(a, v) : 1));
  g.lathe([[0.22, 1.6], [0.16, 1.7], [0.11, 1.82], [0.11, 2.0], [0.17, 2.08]], shade(stone, 1.06), 20);
  g.lathe([[0.12, 2.06], [0.28, 2.16], [0.36, 2.28], [0.33, 2.31], [0.02, 2.24]], shade(stone, 1.08), 40, (a, v) => (v > 0.1 && v < 0.9 ? wavy(0, 0.08, 10)(a, v) : 1));
}

/** Little blocks in a row under the edge of a roof, along x. */
export function blocks(g: MeshBuilder, y: number, z: number, w: number, c: Rgb): void { const n = Math.round(w / 0.42); for (let i = 0; i < n; i++) g.box(-w / 2 + ((i + 0.5) * w) / n, y, z, 0.17, 0.17, 0.2, c); }

/** Light that slides over a window: two slanted stripes on a pane. */
export function shine(g: MeshBuilder, x: number, y: number, z: number, w: number, h: number, c: Rgb): void {
  const lean = Math.min(w * 0.45, h * 0.5);
  for (const [at, wide] of [[0.1, 0.2], [0.38, 0.08]]) { const a = x - w / 2 + at * w; g.add([[a, y, z], [a + wide * w, y, z], [a + wide * w + lean, y + h, z], [a + lean, y + h, z]], [[0, 1, 2], [0, 2, 3]], c, true); }
}
