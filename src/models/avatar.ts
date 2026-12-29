import { pick, type Look, type Skin } from '../data/looks';
import { M4, type Vec3 } from '../engine/math';
import type { MeshBuilder, Rgb } from '../engine/meshBuilder';
import { armPath, bend, face, hairCap, hand, head, HEAD, HEAD_SIZE, limb, MOUTH, SIDES, tuft, type Mood } from './body';
import { build, C, mixc, PI, rgb, shade } from './palette';

// Your own character, put together from a Look. Each style is one small function in the tables below.
type Draw<P extends keyof Look> = Record<Look[P], (g: MeshBuilder, color: Rgb) => void>;
const hy = HEAD, TAU = 6.2832, X: Vec3 = [1, 0, 0], Y: Vec3 = [0, 1, 0], Z: Vec3 = [0, 0, 1];
/** Lighter, without going past white. */
const light = (c: Rgb, k: number): Vec3 => shade(c, k).map((v) => Math.min(1, v)) as Vec3;
/** A color that shows up on top of another: white on most things, plum on white. */
const contrast = (c: Rgb): Rgb => (c[0] + c[1] + c[2] > 2.3 ? rgb('#F487B0') : C.cream);

// ---------- small shapes ----------
const HEART = Array.from({ length: 22 }, (_, i) => { const t = (i / 22) * TAU; return [(16 * Math.sin(t) ** 3) / 17, (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t) + 2) / 17]; });
const STAR = Array.from({ length: 10 }, (_, i) => { const a = PI / 2 + (i / 10) * TAU, r = i % 2 ? 0.48 : 1.05; return [Math.cos(a) * r, Math.sin(a) * r]; });
const CIRCLE = Array.from({ length: 24 }, (_, i) => [Math.cos((i / 24) * TAU), Math.sin((i / 24) * TAU)]);
const SQUARE = Array.from({ length: 24 }, (_, i) => { const a = (i / 24) * TAU, c = Math.cos(a), s = Math.sin(a), k = (Math.abs(c) ** 5 + Math.abs(s) ** 5) ** -0.2; return [c * k, s * k * 0.86]; });

/** A flat badge in the shape of an outline, facing +z. */
function plate(g: MeshBuilder, shape: number[][], size: number, depth: number, color: Rgb): void {
  const n = shape.length, ring = (z: number) => shape.map(([x, y]) => [x * size, y * size, z]), tris: number[][] = [];
  for (let i = 0; i < n; i++) { const a = i, b = (i + 1) % n; tris.push([a, b, 2 * n], [n + b, n + a, 2 * n + 1], [n + a, n + b, b], [n + a, b, a]); }
  g.add([...ring(depth), ...ring(0), [0, 0, depth * 1.5], [0, 0, 0]], tris, color, true);
}
/** A wire bent into the shape of an outline. */
function wire(g: MeshBuilder, shape: number[][], size: number, thick: number, color: Rgb): void {
  const n = shape.length;
  limb(g, (t) => { const f = (t % 1) * n, i = Math.floor(f) % n, k = f - Math.floor(f), a = shape[i], b = shape[(i + 1) % n]; return [(a[0] + (b[0] - a[0]) * k) * size, (a[1] + (b[1] - a[1]) * k) * size, 0]; }, () => thick, Z, color, n * 2, 8);
}
/** Draws on the skin of the face, `x` and `y` from the middle of the head. */
function onFace(g: MeshBuilder, x: number, y: number, fn: (q: MeshBuilder) => void): void {
  const [a, b, c] = HEAD_SIZE, z = c * Math.sqrt(Math.max(0, 1 - (x / a) ** 2 - (y / b) ** 2)), nx = x / a ** 2, ny = y / b ** 2, nz = z / c ** 2, l = Math.hypot(nx, ny, nz);
  g.with(M4.of(M4.move(x, hy + y, z), M4.ry(Math.atan2(nx, nz)), M4.rx(-Math.asin(ny / l))), fn);
}
/** A ball of curls: small balls spread evenly over a bigger one. `keep` leaves some out, such as the ones over the face. */
function curls(g: MeshBuilder, at: Vec3, r: number, size: number, count: number, color: Rgb, keep: (p: Vec3) => boolean = () => true): void {
  g.ball(...at, r, r, r, color, 16, 10);
  for (let i = 0; i < count; i++) {
    const y = 1 - ((i + 0.5) / count) * 2, q = Math.sqrt(1 - y * y), a = i * 2.399963, p: Vec3 = [at[0] + Math.cos(a) * q * r, at[1] + y * r, at[2] + Math.sin(a) * q * r], s = size * (0.9 + 0.2 * Math.abs(Math.sin(i * 7.3)));
    if (keep(p)) g.ball(...p, s, s, s, color, 9, 6);
  }
}
/** A tail of hair along a path, fat in the middle and pointed at the end. */
const tail = (g: MeshBuilder, path: (t: number) => number[], fat: number, side: Vec3, color: Rgb) => limb(g, path, (t) => fat * (0.45 + 0.75 * Math.sin(Math.min(1, t * 1.25 + 0.12) * PI * 0.62)) * (t > 0.7 ? 1 - ((t - 0.7) / 0.3) ** 2 * 0.94 : 1), side, color, 18, 12);
const TIE = C.red;

// ---------- hair ----------
const HAIR: Draw<'hair'> = {
  buns: (g, c) => {
    for (const s of SIDES) {
      tuft(g, c, s * 0.225, hy - 0.06, 0.07, s * 0.08, 0.035, 0.17);
      g.ball(s * 0.2, hy + 0.24, -0.04, 0.115, 0.11, 0.11, c, 16, 10);
      g.with(M4.of(M4.move(s * 0.27, hy + 0.32, -0.04), M4.rz(s * -0.8)), (q) => q.cyl(0, 0, 0, 0.035, 0.12, c, 0.003, 7));
      g.with(M4.of(M4.move(s * 0.3, hy + 0.2, -0.04), M4.rz(s * -1.7)), (q) => q.cyl(0, 0, 0, 0.035, 0.1, c, 0.003, 7));
    }
  },
  topknot: (g, c) => {
    g.ball(0, hy + 0.335, -0.04, 0.125, 0.11, 0.125, c, 18, 12);
    g.tube((t) => [Math.cos(t * TAU) * 0.09, hy + 0.262, -0.04 + Math.sin(t * TAU) * 0.09], 0.022, TIE, 18, 7);
    for (const s of SIDES) g.with(M4.of(M4.move(s * 0.05, hy + 0.41, -0.04), M4.rz(s * -0.5)), (q) => q.cyl(0, 0, 0, 0.03, 0.1, c, 0.003, 7));
  },
  pigtails: (g, c) => {
    for (const s of SIDES) {
      g.ball(s * 0.255, hy + 0.05, -0.06, 0.045, 0.045, 0.045, TIE, 12, 8);
      tail(g, (t) => [s * (0.27 + Math.sin(t * PI * 0.8) * 0.1), hy + 0.06 - t * 0.42, -0.06 + t * 0.04], 0.082, Z, c);
    }
  },
  braids: (g, c) => {
    for (const s of SIDES) {
      for (let i = 0; i < 6; i++) g.ball(s * (0.235 - i * 0.012), hy - 0.07 - i * 0.068, 0.04 + Math.min(i, 3) * 0.032, 0.056 - i * 0.003, 0.05, 0.054 - i * 0.003, i % 2 ? shade(c, 0.93) : c, 12, 8);
      g.ball(s * 0.168, hy - 0.47, 0.136, 0.032, 0.022, 0.032, TIE, 10, 7);
      g.ball(s * 0.166, hy - 0.52, 0.136, 0.032, 0.045, 0.032, c, 10, 7);
    }
  },
  ponytail: (g, c) => {
    g.ball(0, hy + 0.2, -0.22, 0.06, 0.06, 0.05, TIE, 12, 8);
    tail(g, (t) => [Math.sin(t * PI) * 0.03, hy + 0.21 + Math.sin(t * PI * 0.9) * 0.09 - t * t * 0.5, -0.22 - Math.sin(t * PI * 0.62) * 0.2], 0.1, X, c);
  },
  long: (g, c) => {
    g.ball(0, hy - 0.16, -0.1, 0.25, 0.36, 0.13, c, 24, 14);
    for (const s of SIDES) { tuft(g, c, s * 0.225, hy - 0.12, 0.06, s * 0.05, 0.042, 0.25); g.ball(s * 0.12, hy - 0.42, -0.1, 0.1, 0.13, 0.08, c, 14, 9); }
    g.ball(0, hy - 0.45, -0.11, 0.09, 0.13, 0.08, c, 14, 9);
  },
  bob: (g, c) => {
    g.ball(0, hy - 0.05, -0.07, 0.275, 0.2, 0.19, c, 24, 14);
    for (const s of SIDES) { g.ball(s * 0.225, hy - 0.06, 0.03, 0.06, 0.17, 0.095, c, 14, 10); tuft(g, c, s * 0.2, hy - 0.16, 0.09, s * 0.5, 0.045, 0.075); }
  },
  short: (g, c) => {
    for (const [x, y, z, r, l] of [[0, 0.28, -0.02, 0.1, 0.09], [0.1, 0.25, -0.05, -0.5, 0.09], [-0.1, 0.25, -0.04, 0.6, 0.09], [0.18, 0.17, -0.09, -1.0, 0.08], [-0.18, 0.17, -0.08, 1.05, 0.08], [0.03, 0.24, -0.14, -0.2, 0.09]]) g.with(M4.of(M4.move(x, hy + y - 0.03, z), M4.rz(r), M4.rx(-0.25)), (q) => q.cyl(0, 0, 0, 0.06, l + 0.03, c, 0.004, 8));
    for (const s of SIDES) tuft(g, c, s * 0.226, hy + 0.03, 0.05, s * 0.05, 0.026, 0.08);
  },
  curls: (g, c) => {
    curls(g, [0, hy - 0.03, -0.14], 0.22, 0.075, 60, c);
    for (const s of SIDES) for (let i = 0; i < 5; i++) g.ball(s * (0.238 + (i % 2) * 0.025), hy + 0.1 - i * 0.085, 0.03 + (i % 2) * 0.02, 0.058, 0.058, 0.058, c, 10, 7);
  },
  puffs: (g, c) => {
    for (const s of SIDES) {
      curls(g, [s * 0.235, hy + 0.22, -0.05], 0.12, 0.05, 34, c);
      g.with(M4.of(M4.move(s * 0.165, hy + 0.155, -0.04), M4.rz(s * -0.85)), (q) => q.tube((t) => [Math.cos(t * TAU) * 0.075, 0, Math.sin(t * TAU) * 0.075], 0.02, TIE, 16, 7));
    }
  },
  afro: (g, c) => curls(g, [0, hy + 0.14, -0.13], 0.29, 0.078, 90, c, ([, y, z]) => y > hy + 0.24 || z < 0.02),
};

const FRINGE: Draw<'fringe'> = {
  spiky: (g, c) => [[-0.15, 0.14, 0.13, -0.5, 0.055, 0.1], [-0.07, 0.125, 0.185, -0.2, 0.055, 0.1], [0.02, 0.125, 0.2, 0.12, 0.055, 0.095], [0.1, 0.13, 0.175, 0.35, 0.055, 0.1], [0.17, 0.13, 0.11, 0.6, 0.05, 0.1]].forEach(([x, y, z, r, a, b]) => tuft(g, c, x, hy + y, z, r, a, b)),
  straight: (g, c) => { for (let i = -4; i <= 4; i++) g.ball(i * 0.044, hy + 0.12 - Math.abs(i) * 0.002, 0.203 - (i / 4) ** 2 * 0.1, 0.037, 0.082, 0.034, c, 12, 9); },
  swept: (g, c) => [[-0.175, 0.12, 0.105, -0.1, 0.05, 0.1], [-0.125, 0.14, 0.15, 0.45, 0.05, 0.1], [-0.06, 0.15, 0.185, 0.75, 0.05, 0.115], [0.01, 0.15, 0.195, 0.85, 0.052, 0.12], [0.1, 0.14, 0.175, 0.9, 0.05, 0.12], [0.175, 0.105, 0.115, 0.5, 0.045, 0.11]].forEach(([x, y, z, r, a, b]) => tuft(g, c, x, hy + y, z, r, a, b)),
  parted: (g, c) => { for (const s of SIDES) { tuft(g, c, s * 0.075, hy + 0.17, 0.168, s * 1.02, 0.058, 0.125); tuft(g, c, s * 0.15, hy + 0.115, 0.14, s * 0.62, 0.055, 0.12); tuft(g, c, s * 0.205, hy + 0.05, 0.09, s * 0.22, 0.045, 0.12); } },
  none: () => {},
};

// ---------- clothes ----------
/** Bottoms with a bib cover the front of the top, so the top's picture moves onto the bib. */
const BIB: readonly Look['bottom'][] = ['overalls', 'pinafore', 'dress'];
const straps = (g: MeshBuilder, c: Rgb) => { for (const s of SIDES) { limb(g, (t) => { const a = t * PI; return [s * 0.09, 0.72 + Math.sin(a) * 0.17, 0.165 * Math.cos(a)]; }, () => 0.02, [1, 0, 0], c, 16, 8); g.ball(s * 0.09, 0.71, 0.175, 0.02, 0.02, 0.012, C.gold, 10, 6); } };
const hips = (g: MeshBuilder, c: Rgb) => g.lathe([[0.001, 0.4], [0.12, 0.405], [0.172, 0.44], [0.18, 0.52], [0.172, 0.57]], c, 26);
/** One leg of shorts or pants: deep at the hip, round at the bottom. */
const trouser = (g: MeshBuilder, s: number, to: number, c: Rgb) => {
  const deep = (y: number) => 0.092 + 0.08 * Math.max(0, (y - 0.24) / 0.24) ** 1.3;
  g.grid((u, v) => { const y = 0.48 - v * (0.48 - to), a = u * TAU; return [s * 0.094 + Math.cos(a) * 0.09, y, Math.sin(a) * deep(y)]; }, 20, 8, c);
  g.grid((u, v) => { const y = to + 0.045 - v * 0.05, a = u * TAU; return [s * 0.094 + Math.cos(a) * 0.096, y, Math.sin(a) * (deep(y) + 0.006)]; }, 20, 1, light(c, 1.3));
};
const pleats = (n: number, deep: number) => (a: number, v: number) => 1 + Math.sin(a * n) * deep * (1 - v);

/** Trouser legs, which swing when she walks. */
const LEG: Partial<Record<Look['bottom'], (g: MeshBuilder, s: number, color: Rgb) => void>> = {
  shorts: (g, s, c) => trouser(g, s, 0.31, c),
  pants: (g, s, c) => trouser(g, s, 0.13, c),
};

const BOTTOM: Draw<'bottom'> = {
  overalls: (g, c) => {
    g.lathe([[0.2, 0.33], [0.195, 0.45], [0.18, 0.6], [0.175, 0.72], [0.14, 0.73]], (_u, v) => (v < 0.24 ? light(c, 1.35) : c), 28);
    straps(g, c); g.box(0, 0.54, 0.178, 0.13, 0.1, 0.02, shade(c, 0.88));
  },
  pinafore: (g, c) => {
    g.lathe([[0.275, 0.33], [0.27, 0.36], [0.235, 0.46], [0.182, 0.59], [0.175, 0.72], [0.14, 0.73]], (_u, v) => (v < 0.25 ? light(c, 1.3) : c), 48, pleats(10, 0.05));
    straps(g, c);
  },
  dress: (g, c) => {
    g.lathe([[0.295, 0.31], [0.28, 0.36], [0.235, 0.46], [0.178, 0.58], [0.18, 0.68], [0.179, 0.78], [0.157, 0.835]], c, 48, (a, v) => 1 + Math.sin(a * 8) * 0.07 * Math.max(0, 1 - v * 2));
    g.tube((t) => [Math.cos(t * TAU) * 0.178, 0.585, Math.sin(t * TAU) * 0.178], 0.02, contrast(c), 28, 7);
    for (const s of SIDES) g.with(M4.of(M4.move(s * 0.045, 0.59, -0.195), M4.rz(s * 0.35)), (q) => q.ball(0, 0, 0, 0.05, 0.034, 0.02, contrast(c), 12, 8));
  },
  skirt: (g, c) => { g.lathe([[0.27, 0.34], [0.24, 0.42], [0.19, 0.54], [0.178, 0.59]], c, 60, pleats(14, 0.06)); g.tube((t) => [Math.cos(t * TAU) * 0.176, 0.585, Math.sin(t * TAU) * 0.176], 0.018, shade(c, 0.86), 28, 7); },
  tutu: (g, c) => {
    hips(g, c);
    for (let i = 0; i < 3; i++) g.lathe([[0.31 - i * 0.025, 0.42 + i * 0.045], [0.24, 0.475 + i * 0.035], [0.165, 0.53 + i * 0.022]], light(mixc(c, C.white, 0.18 + i * 0.12), 1), 72, (a, v) => 1 + Math.sin(a * 18 + i) * 0.045 * (1 - v));
    g.tube((t) => [Math.cos(t * TAU) * 0.172, 0.585, Math.sin(t * TAU) * 0.172], 0.02, c, 28, 7);
  },
  shorts: (g, c) => { g.with(M4.scale(1, 1, 0.8), (q) => hips(q, c)); },
  pants: (g, c) => { g.with(M4.scale(1, 1, 0.8), (q) => hips(q, c)); },
};

interface Sleeve { to: number; thick: number }
const NO_SLEEVE: Sleeve = { to: 0, thick: 0 };
/** `cuff` is drawn on each arm, along its path, so it moves with the arm. */
interface Top { sleeve: Sleeve; more?: (g: MeshBuilder, c: Rgb) => void; cuff?: (g: MeshBuilder, c: Rgb, arm: (t: number) => number[]) => void; badge?: number[][] }
const TEE: Sleeve = { to: 0.42, thick: 0.068 }, LONG: Sleeve = { to: 0.94, thick: 0.062 };
const chest = (y: number) => (y < 0.78 ? 0.171 : 0.17 - (y - 0.78) * 0.5);
const TOP: Record<Look['top'], Top> = {
  tee: { sleeve: TEE },
  stripes: {
    sleeve: TEE,
    more: (g, c) => { for (const y of [0.54, 0.62, 0.7, 0.78]) g.lathe([[chest(y) + 0.002, y], [chest(y) + 0.007, y + 0.018], [chest(y + 0.036) + 0.002, y + 0.036]], contrast(c), 28); },
    cuff: (g, c, p) => limb(g, (t) => p(0.2 + t * 0.1), () => 0.072, Z, contrast(c), 3),
  },
  heart: { sleeve: TEE, badge: HEART },
  star: { sleeve: TEE, badge: STAR },
  puff: {
    sleeve: NO_SLEEVE,
    cuff: (g, c, p) => { const [x, y, z] = p(0.17); g.ball(x, y + 0.005, z, 0.088, 0.085, 0.085, c, 16, 11); limb(g, (t) => p(0.33 + t * 0.07), () => 0.054, Z, light(c, 1.15), 3); },
    more: (g, c) => { g.tube((t) => [Math.cos(t * TAU) * 0.085, 0.885, Math.sin(t * TAU) * 0.08], 0.017, light(c, 1.15), 22, 6); },
  },
  long: { sleeve: LONG, more: (g, c) => { g.cyl(0, 0.85, 0, 0.076, 0.055, c, 0.07, 16); } },
  hoodie: {
    sleeve: { to: 0.86, thick: 0.072 },
    cuff: (g, c, p) => limb(g, (t) => p(0.83 + t * 0.09), () => 0.062, Z, shade(c, 0.85), 3),
    more: (g, c) => {
      for (const s of SIDES) { g.tube((t) => [s * (0.045 + t * 0.012), 0.845 - t * 0.13, 0.145 + t * 0.04], 0.008, C.cream, 4, 6); g.ball(s * 0.057, 0.71, 0.186, 0.012, 0.014, 0.012, C.cream, 8, 6); }
      limb(g, (t) => { const a = PI * (0.62 + t * 1.76); return [Math.cos(a) * 0.12, 0.872 + Math.sin(a) * -0.012, Math.sin(a) * 0.115 - 0.012]; }, (t) => 0.03 + Math.sin(t * PI) * 0.03, Y, shade(c, 0.93), 28, 10);
      g.ball(0, 0.825, -0.14, 0.15, 0.1, 0.066, shade(c, 0.93), 22, 14);
    },
  },
  tank: { sleeve: NO_SLEEVE },
};

/** One shoe. */
const SHOES: Record<Look['shoes'], (g: MeshBuilder, s: number, color: Rgb) => void> = {
  boots: (g, s, c) => { g.cyl(s * 0.095, 0.14, 0, 0.062, 0.1, C.white, 0.062, 12); g.ball(s * 0.095, 0.06, 0.035, 0.085, 0.07, 0.13, c, 14, 9); g.cyl(s * 0.095, 0.07, -0.01, 0.075, 0.1, c, 0.075, 12); },
  sneakers: (g, s, c) => { g.cyl(s * 0.095, 0.09, -0.005, 0.06, 0.09, C.white, 0.058, 12); g.ball(s * 0.095, 0.062, 0.032, 0.08, 0.062, 0.128, c, 16, 10); g.ball(s * 0.095, 0.026, 0.034, 0.088, 0.026, 0.138, C.white, 16, 7); g.ball(s * 0.095, 0.055, 0.125, 0.058, 0.04, 0.045, C.white, 12, 8); for (let i = 0; i < 3; i++) g.ball(s * 0.095, 0.122 - i * 0.012, 0.045 + i * 0.026, 0.042, 0.007, 0.008, C.white, 8, 5); },
  straps: (g, s, c) => { g.cyl(s * 0.095, 0.08, 0, 0.058, 0.13, C.white, 0.057, 12); g.ball(s * 0.095, 0.045, 0.034, 0.078, 0.05, 0.122, c, 16, 10); limb(g, (t) => { const a = PI * t; return [s * 0.095 + Math.cos(a) * 0.066, 0.07 + Math.sin(a) * 0.05, 0.05]; }, () => 0.014, Z, c, 12, 8); g.ball(s * (0.095 + 0.066), 0.085, 0.037, 0.013, 0.013, 0.013, C.gold, 8, 6); },
  rain: (g, s, c) => { g.ball(s * 0.095, 0.058, 0.035, 0.088, 0.066, 0.132, c, 16, 10); g.cyl(s * 0.095, 0.06, -0.005, 0.078, 0.2, c, 0.085, 14); g.cyl(s * 0.095, 0.25, -0.005, 0.09, 0.028, light(c, 1.25), 0.09, 14); g.ball(s * 0.095, 0.018, 0.035, 0.092, 0.018, 0.138, shade(c, 0.72), 16, 6); },
  bunny: (g, s, c) => { g.ball(s * 0.098, 0.062, 0.035, 0.09, 0.066, 0.135, c, 16, 10); for (const e of SIDES) { g.with(M4.of(M4.move(s * 0.098 + e * 0.034, 0.12, 0.055), M4.rz(e * -0.28), M4.rx(-0.35)), (q) => { q.ball(0, 0.045, 0, 0.022, 0.062, 0.014, c, 10, 8); q.ball(0, 0.045, 0.01, 0.012, 0.042, 0.008, C.pink, 8, 6); }); g.ball(s * 0.098 + e * 0.028, 0.085, 0.142, 0.009, 0.011, 0.007, C.ink, 8, 6); } g.ball(s * 0.098, 0.064, 0.17, 0.013, 0.01, 0.01, C.pink, 8, 6); },
};

// ---------- extras ----------
const lens = (g: MeshBuilder, shape: number[][], size: number, c: Rgb) => { for (const s of SIDES) g.with(M4.move(s * 0.095, hy - 0.015, 0.226), (q) => wire(q, shape, size, 0.009, c)); };
const GLASSES: Draw<'glasses'> = {
  none: () => {},
  round: (g, c) => lens(g, CIRCLE, 0.066, c),
  square: (g, c) => lens(g, SQUARE, 0.068, c),
  hearts: (g, c) => lens(g, HEART, 0.08, c),
  stars: (g, c) => lens(g, STAR, 0.092, c),
  shades: (g, c) => { for (const s of SIDES) { g.ball(s * 0.093, hy - 0.015, 0.222, 0.072, 0.058, 0.014, rgb('#3A2D4C'), 18, 10); g.with(M4.move(s * 0.093, hy - 0.015, 0.228), (q) => wire(q, SQUARE, 0.071, 0.01, c)); g.with(M4.of(M4.move(s * 0.093 - 0.02, hy + 0.008, 0.236), M4.rz(-0.6)), (q) => q.ball(0, 0, 0, 0.02, 0.006, 0.004, C.white, 8, 5)); } },
};
const frames = (g: MeshBuilder, c: Rgb) => { g.tube((t) => [-0.028 + t * 0.056, hy + Math.sin(t * PI) * 0.006, 0.228], 0.008, c, 5, 6); for (const s of SIDES) g.tube((t) => [s * (0.16 + Math.sin(t * PI * 0.5) * 0.085), hy, 0.21 - t * 0.19], 0.008, c, 8, 6); };

const ear = (g: MeshBuilder, s: number, fn: (q: MeshBuilder) => void) => g.with(M4.of(M4.move(s * 0.262, hy - 0.07, 0.05), M4.ry(s * 0.6)), fn);
const EARRINGS: Draw<'earrings'> = {
  none: () => {},
  studs: (g, c) => { for (const s of SIDES) ear(g, s, (q) => q.ball(0, 0.012, 0.008, 0.028, 0.028, 0.026, c, 12, 8)); },
  hoops: (g, c) => { for (const s of SIDES) ear(g, s, (q) => q.with(M4.move(0, -0.05, 0), (r) => wire(r, CIRCLE, 0.055, 0.01, c))); },
  stars: (g, c) => { for (const s of SIDES) ear(g, s, (q) => { q.ball(0, 0.012, 0, 0.013, 0.013, 0.013, c, 8, 6); q.with(M4.move(0, -0.045, 0), (r) => plate(r, STAR, 0.05, 0.016, c)); }); },
  hearts: (g, c) => { for (const s of SIDES) ear(g, s, (q) => { q.ball(0, 0.012, 0, 0.013, 0.013, 0.013, c, 8, 6); q.with(M4.move(0, -0.045, 0), (r) => plate(r, HEART, 0.045, 0.016, c)); }); },
};

const PAINT: Record<Look['paint'], (g: MeshBuilder, skin: Rgb) => void> = {
  none: () => {},
  freckles: (g, skin) => { for (const s of SIDES) for (const [x, y] of [[0.036, -0.052], [0.06, -0.072], [0.088, -0.086], [0.1, -0.112], [0.186, -0.05], [0.188, -0.092]]) onFace(g, s * x, y, (q) => q.ball(0, 0, 0.001, 0.0105, 0.0105, 0.006, shade(skin, 0.7), 8, 6)); },
  hearts: (g) => { for (const s of SIDES) onFace(g, s * 0.138, -0.085, (q) => q.with(M4.move(0, 0, 0.018), (r) => plate(r, HEART, 0.046, 0.01, rgb('#E8436A')))); },
  star: (g) => onFace(g, -0.134, -0.082, (q) => q.with(M4.move(0, 0, 0.018), (r) => plate(r, STAR, 0.058, 0.01, C.yolk))),
  whiskers: (g, skin) => {
    const ink = mixc(skin, C.ink, 0.8);
    for (const s of SIDES) for (let i = -1; i <= 1; i++) g.tube((t) => { const x = 0.085 + t * 0.105, y = -0.088 + i * 0.026 + i * t * 0.012, [a, b, c] = HEAD_SIZE; return [s * x, hy + y, c * Math.sqrt(1 - (x / a) ** 2 - (y / b) ** 2) + 0.012]; }, 0.0055, ink, 6, 6);
    g.ball(0, hy - 0.06, 0.217, 0.02, 0.014, 0.012, rgb('#E8839A'), 10, 7);
  },
  rainbow: (g) => onFace(g, -0.132, -0.105, (q) => q.with(M4.move(0, 0, 0.022), (r) => ['#E8436A', '#FFC83D', '#57B8E8'].forEach((c, i) => limb(r, (t) => { const a = PI * t; return [Math.cos(a) * (0.058 - i * 0.0155), Math.sin(a) * (0.058 - i * 0.0155), 0]; }, () => 0.0085, Z, rgb(c), 14, 8)))),
};

/** Where a leg and an arm turn when she walks: out from the middle, and up from the ground. */
export const HIP = [0.095, 0.45] as const, SHOULDER = [0.17, 0.8] as const;

const paintOf = (look: Look, part: 'hairColor' | 'eyeColor' | 'topColor' | 'bottomColor' | 'shoeColor' | 'glassesColor' | 'earringColor') => rgb(pick(look, part).color);
const skinOf = (look: Look): Skin => pick(look, 'skin');

function arm(g: MeshBuilder, look: Look, mood: Mood, s: number): void {
  const { sleeve, cuff } = TOP[look.top], skin = rgb(skinOf(look).color), top = paintOf(look, 'topColor'), bare = Math.max(0, sleeve.to - 0.07);
  const p = armPath(s, mood, [[s * SHOULDER[0], SHOULDER[1], 0], [s * 0.25, 0.63, 0.02], [s * 0.26, 0.46, 0.05]], bend);
  // The sleeve closes in at its end, around the arm coming out of it.
  if (sleeve.to) limb(g, (t) => p(t * sleeve.to), (t) => sleeve.thick * (t > 0.99 ? 0.62 : t < 0.01 ? 0.7 : 1), Z, top, 12);
  if (sleeve.to < 0.8) limb(g, (t) => p(bare + t * (1 - bare)), () => 0.04, Z, skin, 12);
  hand(g, p(1), skin);
  cuff?.(g, top, p);
}

function leg(g: MeshBuilder, look: Look, s: number): void {
  g.tube((t) => [s * HIP[0], 0.1 + t * 0.35, 0], 0.052, rgb(skinOf(look).color), 4, 10);
  LEG[look.bottom]?.(g, s, paintOf(look, 'bottomColor'));
  SHOES[look.shoes](g, s, paintOf(look, 'shoeColor'));
}

/** Everything but the arms and legs. */
function trunk(g: MeshBuilder, look: Look, mood: Mood): void {
  const tone = skinOf(look), skin = rgb(tone.color), hair = paintOf(look, 'hairColor'), top = paintOf(look, 'topColor'), bottom = paintOf(look, 'bottomColor');
  const { more, badge } = TOP[look.top], bib = BIB.includes(look.bottom);
  if (bib) g.lathe([[0.15, 0.6], [0.17, 0.78], [0.12, 0.88], [0.001, 0.9]], top, 24);
  else g.lathe([[0.186, 0.5], [0.184, 0.53], [0.171, 0.62], [0.17, 0.78], [0.12, 0.88], [0.001, 0.9]], top, 28);
  more?.(g, top);
  if (badge) g.with(M4.move(0, look.bottom === 'dress' ? 0.7 : bib ? 0.63 : 0.7, look.bottom === 'overalls' ? 0.186 : bib ? 0.18 : 0.168), (q) => plate(q, badge, 0.062, 0.014, contrast(bib ? bottom : top)));
  BOTTOM[look.bottom](g, bottom);

  head(g, skin);
  hairCap(g, hair);
  g.ball(0, hy - 0.03, -0.06, 0.238, 0.18, 0.19, hair, 24, 14); // down to the neck at the back
  HAIR[look.hair](g, hair);
  FRINGE[look.fringe](g, hair);
  face(g, { mood, eye: paintOf(look, 'eyeColor'), brow: shade(hair, 0.6), blush: rgb(tone.blush), mouth: tone.mouth ? rgb(tone.mouth) : MOUTH, nose: shade(skin, 0.88), shape: look.eyes });
  PAINT[look.paint](g, skin);
  GLASSES[look.glasses](g, paintOf(look, 'glassesColor'));
  if (look.glasses !== 'none') frames(g, paintOf(look, 'glassesColor'));
  EARRINGS[look.earrings](g, paintOf(look, 'earringColor'));
}

/** All of her in one piece, standing still. */
export const avatar = (look: Look, mood: Mood): MeshBuilder => build((g) => {
  for (const s of SIDES) { leg(g, look, s); arm(g, look, mood, s); }
  trunk(g, look, mood);
});

/** The same girl in five pieces, for walking. Arms and legs are in the order of SIDES. */
export const avatarParts = (look: Look): { trunk: MeshBuilder; legs: MeshBuilder[]; arms: MeshBuilder[] } => ({
  trunk: build((g) => trunk(g, look, 'calm')),
  legs: SIDES.map((s) => build((g) => leg(g, look, s))),
  arms: SIDES.map((s) => build((g) => arm(g, look, 'calm', s))),
});
