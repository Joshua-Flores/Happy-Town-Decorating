import { pick, type Look, type Skin } from '../data/looks';
import { M4, V, type Vec3 } from '../engine/math';
import { MeshBuilder, type Rgb } from '../engine/meshBuilder';
import { like, LOOK, of, type Material } from '../engine/surfaces';
import { armPath, bend, face, hairCap, hand, head, HEAD, HEAD_SIZE, limb, MOUTH, SIDES, tuft, type Mood } from './body';
import { build, C, mixc, PI, rgb, shade } from './palette';

// Your own character, put together from a Look. Each style is one small function in the tables below.
type Draw<P extends keyof Look> = Record<Look[P], (g: MeshBuilder, color: Rgb) => void>;
const hy = HEAD, TAU = 6.2832, X: Vec3 = [1, 0, 0], Y: Vec3 = [0, 1, 0], Z: Vec3 = [0, 0, 1];
/** Lighter, without going past white. */
const light = (c: Rgb, k: number): Vec3 => like(c, shade(c, k).map((v) => Math.min(1, v)) as Vec3);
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
const TIE = of('cloth', C.red);
/** Three locks laid over each other, left and right in turn, with a band near the end. */
function braid(g: MeshBuilder, c: Rgb, s: number): void {
  const n = 13, at = (t: number): Vec3 => [s * (0.238 - t * 0.072), hy - 0.045 - t * 0.4, 0.035 + Math.min(1, t * 1.9) * 0.1];
  for (let i = 0; i < n; i++) {
    const [x, y, z] = at(i / (n - 1)), k = i % 2 ? 1 : -1, fat = 1 - (i / n) * 0.24;
    g.with(M4.of(M4.move(x + k * 0.018 * fat, y, z + 0.004), M4.rz(k * 0.72)), (q) => q.ball(0, 0, 0, 0.031 * fat, 0.05 * fat, 0.043 * fat, shade(c, i % 3 ? 1 : 0.92), 11, 9));
  }
  const [x, y, z] = at(1);
  for (const d of [0.034, 0.052]) g.with(M4.move(x, y - d, z), (q) => q.tube((t) => [Math.cos(t * TAU) * 0.021, 0, Math.sin(t * TAU) * 0.021], 0.0125, TIE, 14, 7));
  for (const [dx, dz, tilt] of [[0, 0.006, 0], [-0.014, -0.004, -0.28], [0.014, -0.004, 0.28]]) g.with(M4.of(M4.move(x + dx, y - 0.092, z + dz), M4.rz(tilt)), (q) => q.ball(0, 0, 0, 0.0165, 0.044, 0.018, c, 9, 8));
}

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
      if (LOOK.rich) { braid(g, c, s); continue; }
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
/** On the back of the dress. */
const bow = (g: MeshBuilder, c: Rgb) => { for (const s of SIDES) g.with(M4.of(M4.move(s * 0.045, 0.59, -0.195), M4.rz(s * 0.35)), (q) => q.ball(0, 0, 0, 0.05, 0.034, 0.02, contrast(c), 12, 8)); };
const straps = (g: MeshBuilder, c: Rgb) => { for (const s of SIDES) { limb(g, (t) => { const a = t * PI; return [s * 0.09, 0.72 + Math.sin(a) * 0.17, 0.165 * Math.cos(a)]; }, () => 0.02, [1, 0, 0], c, 16, 8); g.ball(s * 0.09, 0.71, 0.175, 0.02, 0.02, 0.012, C.gold, 10, 6); } };
const hips = (g: MeshBuilder, c: Rgb) => g.lathe([[0.001, 0.4], [0.12, 0.405], [0.172, 0.44], [0.18, 0.52], [0.172, 0.57]], c, 26);
/** One leg of shorts or pants: deep at the hip, round at the bottom. */
const trouser = (g: MeshBuilder, s: number, to: number, c: Rgb, hem = true) => {
  const deep = (y: number) => 0.092 + 0.08 * Math.max(0, (y - 0.24) / 0.24) ** 1.3;
  g.grid((u, v) => { const y = 0.48 - v * (0.48 - to), a = u * TAU; return [s * 0.094 + Math.cos(a) * 0.09, y, Math.sin(a) * deep(y)]; }, 20, 8, c);
  if (hem) g.grid((u, v) => { const y = to + 0.045 - v * 0.05, a = u * TAU; return [s * 0.094 + Math.cos(a) * 0.096, y, Math.sin(a) * (deep(y) + 0.006)]; }, 20, 1, light(c, 1.3));
};
/** A pocket with a stitched edge, sewn on `angle` around the body. `r` is how far out the cloth is there. */
const pocket = (g: MeshBuilder, angle: number, y: number, r: number, lean: number, c: Rgb, size = 1) => g.with(M4.of(M4.move(Math.sin(angle) * r, y, Math.cos(angle) * r), M4.ry(angle), M4.rx(-lean), M4.scale(size)), (q) => {
  const shape = [[-0.042, 0.04], [-0.042, -0.026], [0, -0.05], [0.042, -0.026], [0.042, 0.04]], thread = of('cloth', light(c, 1.55));
  q.add([...shape.map(([a, b]) => [a, b, 0.009]), ...shape.map(([a, b]) => [a * 1.06, b * 1.06, -0.004])], [[0, 1, 2], [0, 2, 3], [0, 3, 4], ...shape.flatMap((_, i) => { const j = (i + 1) % 5; return [[i, i + 5, j + 5], [i, j + 5, j]]; })], light(c, 1.07), true);
  q.box(0, 0.026, 0.0085, 0.082, 0.0035, 0.003, thread);
  for (let i = 0; i < 4; i++) { const [a, b] = [shape[i], shape[i + 1]], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy); for (let k = 0; k < Math.round(l / 0.012); k++) { const t = (k + 0.5) / Math.round(l / 0.012); q.with(M4.of(M4.move((a[0] + dx * t) * 0.86, (a[1] + dy * t) * 0.86, 0.0105), M4.rz(Math.atan2(dy, dx))), (p) => p.box(0, 0, 0, 0.0075, 0.0028, 0.002, thread)); } }
});
/** A row of stitches around the body. */
const stitches = (g: MeshBuilder, y: number, r: (a: number) => number, c: Rgb) => { const n = 60, thread = of('cloth', light(c, 1.5)); for (let i = 0; i < n; i++) { const a = (i / n) * TAU; g.with(M4.of(M4.move(Math.sin(a) * r(a), y, Math.cos(a) * r(a)), M4.ry(a)), (q) => q.box(0, 0, 0, 0.012, 0.003, 0.004, thread)); } };
/** What you walk on: flat, with a rounded edge. */
const sole = (g: MeshBuilder, x: number, c: Rgb = of('paint', rgb('#F4EADB')), high = 0.034) => g.with(M4.of(M4.move(x, 0, 0.034), M4.scale(0.091, 1, 0.14)), (q) => q.lathe([[0.001, 0], [0.96, 0], [1, high * 0.3], [1, high * 0.75], [0.94, high], [0.001, high]], c, 20));
const pleats = (n: number, deep: number) => (a: number, v: number) => 1 + Math.sin(a * n) * deep * (1 - v);

/** Trouser legs, which swing when she walks. */
const LEG: Partial<Record<Look['bottom'], (g: MeshBuilder, s: number, color: Rgb) => void>> = {
  shorts: (g, s, c) => trouser(g, s, 0.31, c),
  pants: (g, s, c) => trouser(g, s, 0.13, c),
};

const BOTTOM: Draw<'bottom'> = {
  overalls: (g, c) => {
    g.lathe([[0.2, 0.33], [0.195, 0.45], [0.18, 0.6], [0.175, 0.72], [0.14, 0.73]], (_u, v) => (v < 0.24 ? light(c, 1.35) : c), 28);
    if (!LOOK.rich) g.box(0, 0.54, 0.178, 0.13, 0.1, 0.02, shade(c, 0.88));
    else { for (const s of SIDES) pocket(g, PI + s * 0.42, 0.45, 0.197, 0.06, c); stitches(g, 0.395, () => 0.199, c); pocket(g, 0, 0.585, 0.184, 0.08, c, 1.35); }
  },
  pinafore: (g, c) => {
    g.lathe([[0.275, 0.33], [0.27, 0.36], [0.235, 0.46], [0.182, 0.59], [0.175, 0.72], [0.14, 0.73]], (_u, v) => (v < 0.25 ? light(c, 1.3) : c), 48, LOOK.rich ? undefined : pleats(10, 0.05));
    if (LOOK.rich) { for (const s of SIDES) { pocket(g, PI + s * 0.46, 0.475, 0.23, 0.36, c); pocket(g, s * 0.5, 0.475, 0.23, 0.36, c); } stitches(g, 0.372, () => 0.268, c); g.lathe([[0.183, 0.575], [0.189, 0.583], [0.189, 0.607], [0.183, 0.615]], light(c, 1.06), 28); }
  },
  dress: (g, c) => {
    g.lathe([[0.295, 0.31], [0.28, 0.36], [0.235, 0.46], [0.178, 0.58], [0.18, 0.68], [0.179, 0.78], [0.157, 0.835]], c, 48, (a, v) => 1 + Math.sin(a * 8) * 0.07 * Math.max(0, 1 - v * 2));
    g.tube((t) => [Math.cos(t * TAU) * 0.178, 0.585, Math.sin(t * TAU) * 0.178], 0.02, contrast(c), 28, 7);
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

/** A sole, and the seam where the top of the shoe is sewn on. */
const soled = (g: MeshBuilder, s: number, c: Rgb): void => { if (!LOOK.rich) return; sole(g, s * 0.095); g.with(M4.of(M4.move(s * 0.095, 0.042, 0.034), M4.scale(0.088, 1, 0.136)), (q) => q.tube((t) => [Math.cos(t * TAU) * 0.96, 0, Math.sin(t * TAU) * 0.96], 0.006, shade(c, 0.72), 24, 5)); };
/** One shoe. */
const SHOES: Record<Look['shoes'], (g: MeshBuilder, s: number, color: Rgb) => void> = {
  boots: (g, s, c) => { soled(g, s, c); g.cyl(s * 0.095, 0.14, 0, 0.062, 0.1, C.white, 0.062, 12); g.ball(s * 0.095, 0.06, 0.035, 0.085, 0.07, 0.13, c, 14, 9); g.cyl(s * 0.095, 0.07, -0.01, 0.075, 0.1, c, 0.075, 12); },
  sneakers: (g, s, c) => { g.cyl(s * 0.095, 0.09, -0.005, 0.06, 0.09, C.white, 0.058, 12); g.ball(s * 0.095, 0.062, 0.032, 0.08, 0.062, 0.128, c, 16, 10); g.ball(s * 0.095, 0.026, 0.034, 0.088, 0.026, 0.138, C.white, 16, 7); g.ball(s * 0.095, 0.055, 0.125, 0.058, 0.04, 0.045, C.white, 12, 8); for (let i = 0; i < 3; i++) g.ball(s * 0.095, 0.122 - i * 0.012, 0.045 + i * 0.026, 0.042, 0.007, 0.008, C.white, 8, 5); },
  straps: (g, s, c) => { soled(g, s, c); g.cyl(s * 0.095, 0.08, 0, 0.058, 0.13, C.white, 0.057, 12); g.ball(s * 0.095, 0.045, 0.034, 0.078, 0.05, 0.122, c, 16, 10); limb(g, (t) => { const a = PI * t; return [s * 0.095 + Math.cos(a) * 0.066, 0.07 + Math.sin(a) * 0.05, 0.05]; }, () => 0.014, Z, c, 12, 8); g.ball(s * (0.095 + 0.066), 0.085, 0.037, 0.013, 0.013, 0.013, C.gold, 8, 6); },
  rain: (g, s, c) => { g.ball(s * 0.095, 0.058, 0.035, 0.088, 0.066, 0.132, c, 16, 10); g.cyl(s * 0.095, 0.06, -0.005, 0.078, 0.2, c, 0.085, 14); g.cyl(s * 0.095, 0.25, -0.005, 0.09, 0.028, light(c, 1.25), 0.09, 14); g.ball(s * 0.095, 0.018, 0.035, 0.092, 0.018, 0.138, shade(c, 0.72), 16, 6); },
  highTops: (g, s, c) => {
    const x = s * 0.095;
    g.cyl(x, 0.05, -0.008, 0.07, 0.19, c, 0.069, 14); g.cyl(x, 0.225, -0.008, 0.075, 0.026, light(c, 1.25), 0.075, 14); g.ball(x, 0.066, 0.032, 0.081, 0.064, 0.128, c, 16, 10);
    g.ball(x, 0.024, 0.034, 0.09, 0.028, 0.14, C.white, 16, 7); g.ball(x, 0.056, 0.122, 0.06, 0.042, 0.05, C.white, 12, 8);
    for (let i = 0; i < 4; i++) g.ball(x, 0.13 + i * 0.026, 0.072 - i * 0.004, 0.036, 0.007, 0.01, C.white, 8, 5);
    g.with(M4.of(M4.move(x + s * 0.068, 0.165, -0.008), M4.ry((s * PI) / 2)), (q) => { q.ball(0, 0, 0, 0.032, 0.032, 0.008, C.white, 14, 8); plate(q, STAR, 0.022, 0.012, c); });
  },
  bunny: (g, s, c) => { g.ball(s * 0.098, 0.062, 0.035, 0.09, 0.066, 0.135, c, 16, 10); for (const e of SIDES) { g.with(M4.of(M4.move(s * 0.098 + e * 0.034, 0.12, 0.055), M4.rz(e * -0.28), M4.rx(-0.35)), (q) => { q.ball(0, 0.045, 0, 0.022, 0.062, 0.014, c, 10, 8); q.ball(0, 0.045, 0.01, 0.012, 0.042, 0.008, C.pink, 8, 6); }); g.ball(s * 0.098 + e * 0.028, 0.085, 0.142, 0.009, 0.011, 0.007, C.ink, 8, 6); } g.ball(s * 0.098, 0.064, 0.17, 0.013, 0.01, 0.01, C.pink, 8, 6); },
};

// ---------- special clothes, from the shop ----------
/** Smooth all the way through every point. */
const through = (pts: number[][]) => (t: number): number[] => {
  const n = pts.length - 1, i = Math.min(n - 1, Math.floor(t * n)), f = t * n - i, [a, b, c, d] = [pts[Math.max(0, i - 1)], pts[i], pts[i + 1], pts[Math.min(n, i + 2)]];
  return b.map((v, k) => 0.5 * (2 * v + (c[k] - a[k]) * f + (2 * a[k] - 5 * v + 4 * c[k] - d[k]) * f * f + (3 * v - a[k] - 3 * c[k] + d[k]) * f ** 3));
};
/** A box with soft corners. */
const soft = (g: MeshBuilder, x: number, y: number, z: number, rx: number, ry: number, rz: number, c: Rgb) => {
  const p = (v: number) => Math.sign(v) * Math.abs(v) ** 0.45;
  g.grid((u, v) => { const a = u * TAU, b = v * PI, s = p(Math.sin(b)); return [x + rx * s * p(Math.cos(a)), y + ry * p(Math.cos(b)), z + rz * s * p(Math.sin(a))]; }, 28, 16, c);
};

/** How far from the middle a jacket is, going up. */
const COAT = [[0.214, 0.53], [0.212, 0.6], [0.204, 0.7], [0.198, 0.78], [0.15, 0.862], [0.1, 0.895]];
const coatAt = (y: number): number => { const i = Math.max(0, Math.min(COAT.length - 2, COAT.findIndex((_, n) => n + 1 < COAT.length && y <= COAT[n + 1][1]))), [r0, y0] = COAT[i], [r1, y1] = COAT[i + 1]; return r0 + ((r1 - r0) * (y - y0)) / (y1 - y0); };
const OPEN = 0.42; // half of the opening at the front, in radians
/** Around the body from one side of the opening to the other. */
const around = (y: number, r: number, t: number): number[] => { const a = PI / 2 + OPEN + t * (TAU - OPEN * 2); return [Math.cos(a) * r, y, Math.sin(a) * r]; };
const hem = (g: MeshBuilder, y: number, thick: number, c: Rgb) => limb(g, (t) => around(y, coatAt(y), t), () => thick, Y, c, 34, 8);
const shell = (g: MeshBuilder, c: Rgb) => g.grid((u, v) => { const y = 0.53 + v * 0.365; return around(y, coatAt(y), u); }, 36, 10, c);
/** The two edges at the front. */
const edges = (g: MeshBuilder, thick: number, c: Rgb) => { for (const t of [0, 1]) limb(g, (v) => { const y = 0.53 + v * 0.34; return around(y, coatAt(y) + 0.002, t); }, () => thick, X, c, 10, 8); };
const onCoat = (g: MeshBuilder, angle: number, y: number, fn: (q: MeshBuilder) => void) => { const r = coatAt(y); g.with(M4.of(M4.move(Math.sin(angle) * r, y, Math.cos(angle) * r), M4.ry(angle)), fn); };

/** `sleeve` is the color of the sleeves, and `cuff` of the ends of them. */
interface Jacket { body: (g: MeshBuilder, c: Rgb) => void; sleeve: (c: Rgb) => Rgb; cuff: (c: Rgb) => Rgb }
const JACKET: Record<Exclude<Look['jacket'], 'none'>, Jacket> = {
  denim: {
    sleeve: (c) => c, cuff: (c) => shade(c, 0.82),
    body: (g, c) => {
      const stitch = rgb('#F2C879'), dark = shade(c, 0.82);
      shell(g, c); hem(g, 0.545, 0.02, dark); edges(g, 0.013, dark);
      for (const s of SIDES) {
        onCoat(g, s * 0.82, 0.715, (q) => { q.box(0, -0.045, 0.004, 0.085, 0.09, 0.014, dark); q.box(0, 0.018, 0.01, 0.092, 0.03, 0.016, light(c, 1.12)); q.ball(0, 0.03, 0.02, 0.008, 0.008, 0.005, C.gold, 8, 6); });
        g.with(M4.of(M4.move(s * 0.082, 0.862, 0.098), M4.ry(s * 0.7), M4.rz(s * 0.5), M4.rx(0.55)), (q) => q.box(0, -0.05, 0, 0.075, 0.1, 0.016, dark));
      }
      for (let i = 0; i < 4; i++) { const [x, y, z] = around(0.58 + i * 0.075, coatAt(0.58 + i * 0.075) + 0.014, 1); g.ball(x, y, z, 0.011, 0.011, 0.009, C.gold, 8, 6); }
      limb(g, (t) => around(0.785, coatAt(0.785) + 0.003, t), () => 0.0045, Y, stitch, 34, 6);
      limb(g, (t) => { const a = PI * (1.12 + t * 0.76), y = 0.875; return [Math.cos(a) * 0.115, y, Math.sin(a) * 0.115]; }, () => 0.03, Y, dark, 18, 8);
    },
  },
  varsity: {
    sleeve: () => C.cream, cuff: (c) => c,
    body: (g, c) => {
      const mark = contrast(c) === C.cream ? C.cream : rgb('#F487B0');
      shell(g, c); hem(g, 0.55, 0.024, c); hem(g, 0.55, 0.0255, C.cream); hem(g, 0.533, 0.022, c); hem(g, 0.57, 0.02, c); edges(g, 0.011, shade(c, 0.8));
      limb(g, (t) => around(0.882, 0.112, t), () => 0.024, Y, shade(c, 0.85), 26, 8);
      limb(g, (t) => around(0.893, 0.108, t), () => 0.016, Y, C.cream, 26, 8);
      onCoat(g, 0.78, 0.7, (q) => { for (const s of SIDES) q.box(s * 0.026, -0.04, 0.008, 0.02, 0.08, 0.016, mark); q.box(0, -0.01, 0.008, 0.04, 0.02, 0.016, mark); });
      for (let i = 0; i < 4; i++) { const y = 0.6 + i * 0.07, [x, , z] = around(y, coatAt(y) + 0.013, 1); g.ball(x, y, z, 0.012, 0.012, 0.009, C.cream, 8, 6); }
    },
  },
  starJacket: {
    sleeve: (c) => c, cuff: (c) => shade(c, 0.7),
    body: (g, c) => {
      const dark = shade(c, 0.7), star = c[0] > 0.85 && c[1] > 0.65 ? rgb('#F487B0') : C.yolk;
      shell(g, c); hem(g, 0.55, 0.03, dark); edges(g, 0.01, C.gold);
      limb(g, (t) => around(0.885, 0.112, t), () => 0.027, Y, dark, 26, 8);
      g.with(M4.of(M4.move(0, 0.692, -coatAt(0.692) + 0.002), M4.ry(PI)), (q) => { plate(q, STAR, 0.112, 0.012, C.cream); q.with(M4.move(0, 0, 0.011), (r) => plate(r, STAR, 0.09, 0.01, star)); });
      for (const [a, y, s] of [[0.8, 0.74, 0.034], [-0.85, 0.64, 0.026], [1.15, 0.62, 0.022]]) onCoat(g, a, y, (q) => plate(q, STAR, s, 0.012, star));
    },
  },
};

/** Big hair needs a bigger hat: how much higher, further forward and larger it is. */
const FIT: Partial<Record<Look['hair'], [number, number, number]>> = { afro: [0.17, -0.09, 1.36], curls: [0.05, 0.005, 1.11], bob: [0.01, 0.01, 1.08], puffs: [0.012, 0.012, 1.06] };
const crown = (g: MeshBuilder, tilt: number, fn: (q: MeshBuilder) => void) => g.with(M4.of(M4.move(0, hy + 0.03, -0.02), M4.rx(-tilt)), fn);
const HAT: Draw<'hat'> = {
  none: () => {},
  beanie: (g, c) => crown(g, 0.36, (q) => {
    q.grid((u, v) => { const a = u * TAU, b = v * PI * 0.53, rib = 1 + Math.sin(a * 22) * 0.012 * Math.sin(b); return [0.288 * Math.sin(b) * Math.cos(a) * rib, 0.305 * Math.cos(b), 0.28 * Math.sin(b) * Math.sin(a) * rib]; }, 88, 14, c);
    q.grid((u, v) => { const a = u * TAU, b = v * TAU, r = 1 + Math.sin(a * 22) * 0.012, k = 0.292 + Math.cos(b) * 0.022; return [k * Math.cos(a) * r, 0.012 + Math.sin(b) * 0.046, (k - 0.007) * Math.sin(a) * r]; }, 88, 10, light(c, 1.18));
  }),
  cap: (g, c) => crown(g, 0.3, (q) => {
    q.grid((u, v) => { const a = u * TAU, b = v * PI * 0.5; return [0.287 * Math.sin(b) * Math.cos(a), 0.285 * Math.cos(b), 0.28 * Math.sin(b) * Math.sin(a)]; }, 40, 14, c);
    q.ball(0, 0.288, 0, 0.024, 0.014, 0.024, shade(c, 0.8), 12, 7);
    for (let i = 0; i < 3; i++) { const a = PI / 6 + (i * PI) / 3; limb(q, (t) => { const b = (t - 0.5) * PI; return [Math.cos(a) * Math.sin(b) * 0.289, 0.287 * Math.cos(b), Math.sin(a) * Math.sin(b) * 0.282]; }, () => 0.004, [-Math.sin(a), 0, Math.cos(a)], shade(c, 0.8), 24, 6); }
    // The peak, a little rounded.
    for (const low of [0, 0.014]) q.grid((u, v) => { const a = PI * (0.17 + u * 0.66), out = v * 0.17 * Math.sin(u * PI) ** 0.6; return [Math.cos(a) * (0.284 + out * 0.5), 0.012 - low - Math.cos(a) ** 2 * 0.05 - v * 0.012, Math.sin(a) * 0.277 + out]; }, 24, 6, low ? shade(c, 0.66) : shade(c, 0.86));
    onHat(q, (r) => plate(r, STAR, 0.05, 0.012, contrast(c)));
  }),
  headphones: (g, c) => {
    limb(g, (t) => { const a = PI * t; return [Math.cos(a) * 0.288, hy + 0.02 + Math.sin(a) * 0.287, -0.01]; }, () => 0.021, Z, c, 30, 10);
    limb(g, (t) => { const a = PI * (0.28 + t * 0.44); return [Math.cos(a) * 0.276, hy + 0.02 + Math.sin(a) * 0.272, -0.01]; }, () => 0.024, Z, C.cream, 18, 10);
    for (const s of SIDES) { g.ball(s * 0.262, hy - 0.02, 0, 0.032, 0.088, 0.084, C.cream, 18, 12); g.ball(s * 0.293, hy - 0.02, 0, 0.034, 0.078, 0.074, c, 18, 12); g.ball(s * 0.32, hy - 0.02, 0, 0.014, 0.036, 0.034, light(c, 1.3), 14, 9); }
  },
};
const onHat = (g: MeshBuilder, fn: (q: MeshBuilder) => void) => g.with(M4.of(M4.move(0, 0.118, 0.255), M4.rx(-0.42)), fn);

/** `r` is how far from the middle the body or the jacket is. Without it there are no straps, for on a shelf. */
const BACK: Record<Exclude<Look['back'], 'none'>, (g: MeshBuilder, c: Rgb, r: number | null) => void> = {
  sling: (g, c, r) => {
    const k = r ?? 0.17, wide = (y: number) => (y < 0.78 ? k + 0.006 : k + 0.006 - (y - 0.78) * 0.55);
    g.tube((t) => { const a = t * TAU, y = 0.69 + Math.cos(a) * 0.145; return [Math.cos(a) * wide(y), y, Math.sin(a) * wide(y)]; }, 0.015, shade(c, 0.6), 40, 7);
    g.with(M4.of(M4.move(-0.02, 0.685, k + 0.03), M4.rz(0.62)), (q) => {
      soft(q, 0, 0, 0, 0.115, 0.062, 0.04, c); soft(q, 0.01, -0.012, 0.032, 0.07, 0.036, 0.018, light(c, 1.16));
      q.tube((t) => [-0.085 + t * 0.17, 0.036, 0.04], 0.006, C.cream, 8, 6); q.ball(0.075, 0.026, 0.045, 0.01, 0.017, 0.007, C.gold, 8, 6);
    });
  },
  backpack: (g, c, r) => {
    const z = -(r ?? 0.17) - 0.075, dark = shade(c, 0.78);
    soft(g, 0, 0.68, z, 0.155, 0.195, 0.085, c); soft(g, 0, 0.6, z - 0.085, 0.118, 0.085, 0.034, light(c, 1.14));
    for (const s of SIDES) soft(g, s * 0.158, 0.59, z, 0.026, 0.07, 0.05, dark);
    g.tube((t) => { const a = PI * t; return [Math.cos(a) * 0.135, 0.725 + Math.sin(a) * 0.11, z - 0.074]; }, 0.007, C.cream, 18, 6); g.ball(0.135, 0.705, z - 0.078, 0.011, 0.022, 0.008, C.gold, 8, 6);
    g.tube((t) => [-0.09 + t * 0.18, 0.645, z - 0.117], 0.006, C.cream, 8, 6);
    limb(g, (t) => { const a = PI * t; return [Math.cos(a) * 0.045, 0.865 + Math.sin(a) * 0.045, z + 0.02]; }, () => 0.011, Z, dark, 12, 7);
    if (r) for (const s of SIDES) { const front = Math.sqrt(r * r - 0.0132) + 0.004; limb(g, through([[s * 0.1, 0.8, -r + 0.01], [s * 0.107, 0.895, -0.05], [s * 0.112, 0.86, front * 0.72], [s * 0.115, 0.74, front], [s * 0.155, 0.61, front * 0.74], [s * (r + 0.004), 0.56, -0.05]]), () => 0.021, X, dark, 26, 8); }
  },
};

/** Something from the shop on its own: on a dummy, on a head, or just standing there. Its bottom is at 0 and it faces +z. */
export const onShow = (part: 'jacket' | 'hat' | 'back' | 'shoes', id: string, paint: Rgb): MeshBuilder => build((g) => {
  const color = of(madeOf(part === 'shoes' ? 'shoeColor' : `${part}Color`, id), [...paint]), dummy = rgb('#F6E3CF');
  if (part === 'shoes') { g.with(M4.ry(0.5), (q) => { for (const s of SIDES) SHOES[id as Look['shoes']](q, s, color); }); return; }
  if (part === 'back') { const pack = id === 'backpack'; g.with(pack ? M4.of(M4.ry(PI), M4.move(0, -0.485, 0.25)) : M4.move(0, -0.52, 0), (q) => { if (!pack) q.lathe([[0.1, 0.52], [0.165, 0.53], [0.17, 0.78], [0.12, 0.88], [0.001, 0.9]], dummy, 24); BACK[id as 'sling'](q, color, pack ? null : 0.17); }); return; }
  g.cyl(0, 0, 0, 0.15, 0.025, C.wood, 0.14, 20);
  if (part === 'hat') { g.cyl(0, 0.02, 0, 0.03, 0.12, C.wood, 0.03, 12); g.with(M4.move(0, 0.34 - hy, 0), (q) => { q.ball(0, hy, 0, ...HEAD_SIZE, dummy, 26, 18); q.with(M4.of(M4.move(0, hy, 0), M4.rx(id === 'headphones' ? 0 : 0.3), M4.move(0, -hy, 0)), (h) => HAT[id as Look['hat']](h, color)); }); return; }
  g.cyl(0, 0.02, 0, 0.022, 0.3, C.wood, 0.022, 12);
  g.with(M4.move(0, -0.22, 0), (q) => {
    const { body, sleeve, cuff } = JACKET[id as 'denim'];
    q.lathe([[0.001, 0.5], [0.16, 0.51], [0.17, 0.78], [0.12, 0.88], [0.055, 0.9], [0.05, 0.96], [0.001, 0.975]], dummy, 26);
    body(q, color);
    for (const s of SIDES) sleeves(q, bend([[s * SHOULDER[0], SHOULDER[1], 0], [s * 0.25, 0.63, 0.02], [s * 0.26, 0.46, 0.05]]), sleeve(color), cuff(color));
  });
}, 'cloth');
const sleeves = (g: MeshBuilder, p: (t: number) => number[], c: Rgb, cuff: Rgb) => { limb(g, (t) => p(t * 0.88), (t) => 0.079 * (t > 0.99 ? 0.62 : t < 0.01 ? 0.7 : 1), Z, c, 14); limb(g, (t) => p(0.82 + t * 0.09), () => 0.071, Z, cuff, 3); };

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

interface Freckle { x: number; y: number; size: number; /** How much it stands out from the skin, from 0 to 1. */ strong: number; seed: number }
/** Scattered like real ones: most over the nose and the tops of the cheeks, fewer further out, all a bit different, and not the same left and right. */
const FRECKLES = ((): Freckle[] => {
  let n = 0;
  const random = () => { const v = Math.sin(++n * 127.1) * 43758.5453; return v - Math.floor(v); }, all: Freckle[] = [];
  for (let tries = 0; tries < 4000 && all.length < 54; tries++) {
    const x = (random() * 2 - 1) * 0.185, y = -0.028 - random() * 0.09, side = Math.abs(x), size = 0.0022 + 0.0034 * random() ** 2.2;
    const likely = Math.exp(-(((side - 0.085) / 0.065) ** 2) - ((y + 0.078) / 0.026) ** 2) + 0.55 * Math.exp(-((side / 0.035) ** 2) - ((y + 0.05) / 0.018) ** 2);
    const inEye = ((side - 0.092) / 0.05) ** 2 + ((y + 0.015) / 0.066) ** 2 < 1, onNose = (x / 0.018) ** 2 + ((y + 0.062) / 0.015) ** 2 < 1, byMouth = side < 0.066 && y < -0.088;
    if (random() > likely || inEye || onNose || byMouth || all.some((f) => Math.hypot(f.x - x, f.y - y) < (f.size + size) * 1.25)) continue;
    all.push({ x, y, size, strong: 0.35 + 0.5 * random(), seed: random() * TAU });
  }
  return all;
})();
/** A spot of darker skin that lies flat on the face and fades out at its edge. It has no thickness, so it gets no outline. */
function freckle(g: MeshBuilder, { x, y, size, strong, seed }: Freckle, skin: Rgb): void {
  const [a, b, c] = HEAD_SIZE, n = 10, color = mixc(skin, [skin[0] * 0.64, skin[1] * 0.52, skin[2] * 0.42], strong), pts: Vec3[] = [], tris: number[][] = [];
  const on = (px: number, py: number, out: number): Vec3 => [px, hy + py, c * Math.sqrt(1 - (px / a) ** 2 - (py / b) ** 2) + out];
  for (const k of [0.5, 1]) for (let i = 0; i < n; i++) { const t = (i / n) * TAU, r = size * k * (1 + 0.16 * Math.sin(2 * t + seed) + 0.09 * Math.sin(3 * t + seed * 2.3)); pts.push(on(x + Math.cos(t) * r, y + Math.sin(t) * r, k < 1 ? 0.0006 : 0.0004)); }
  pts.push(on(x, y, 0.0006));
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; tris.push([2 * n, i, j], [i, n + i, n + j], [i, n + j, j]); }
  g.add(pts, tris, (i) => (i >= n && i < 2 * n ? skin : color));
}

const PAINT: Record<Look['paint'], (g: MeshBuilder, skin: Rgb) => void> = {
  none: () => {},
  freckles: (g, skin) => FRECKLES.forEach((f) => freckle(g, f, skin)),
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
const HIP = [0.095, 0.45] as const, SHOULDER = [0.17, 0.8] as const;

const PART_OF = { jacketColor: 'jacket', hatColor: 'hat', backColor: 'back', hairColor: 'hair', eyeColor: 'eyes', topColor: 'top', bottomColor: 'bottom', shoeColor: 'shoes', glassesColor: 'glasses', earringColor: 'earrings' } as const;
type Painted = 'jacketColor' | 'hatColor' | 'backColor' | 'hairColor' | 'eyeColor' | 'topColor' | 'bottomColor' | 'shoeColor' | 'glassesColor' | 'earringColor';
const MADE_OF: Record<Painted, Material> = { jacketColor: 'denim', hatColor: 'cloth', backColor: 'cloth', hairColor: 'hair', eyeColor: 'gloss', topColor: 'cloth', bottomColor: 'denim', shoeColor: 'leather', glassesColor: 'gloss', earringColor: 'metal' };
/** Some choices are made of something else than the rest. */
const MADE: Partial<Record<string, Material>> = {
  'top/long': 'knit', 'bottom/dress': 'cloth', 'bottom/skirt': 'cloth', 'bottom/tutu': 'cloth', 'jacket/varsity': 'velvet', 'jacket/starJacket': 'gloss', 'hat/beanie': 'knit', 'hat/headphones': 'gloss',
  'shoes/sneakers': 'cloth', 'shoes/highTops': 'cloth', 'shoes/rain': 'gloss', 'shoes/bunny': 'fur', 'earrings/studs': 'gloss', 'earrings/stars': 'gloss', 'earrings/hearts': 'gloss',
};
const madeOf = (part: Painted, id: string): Material => MADE[`${part.replace('Color', '')}/${id}`] ?? MADE_OF[part];
const paintOf = (look: Look, part: Painted) => of(madeOf(part, look[PART_OF[part]]), rgb(pick(look, part).color));
const skinColor = (look: Look) => of('skin', rgb(skinOf(look).color));
const skinOf = (look: Look): Skin => pick(look, 'skin');

function arm(g: MeshBuilder, look: Look, mood: Mood, s: number): void {
  const { sleeve, cuff } = TOP[look.top], skin = skinColor(look), top = paintOf(look, 'topColor'), bare = Math.max(0, sleeve.to - 0.07);
  const p = armPath(s, mood, [[s * SHOULDER[0], SHOULDER[1], 0], [s * 0.25, 0.63, 0.02], [s * 0.26, 0.46, 0.05]], bend);
  if (look.jacket !== 'none') {
    const { sleeve: color, cuff: end } = JACKET[look.jacket], c = paintOf(look, 'jacketColor');
    sleeves(g, p, color(c), end(c)); if (LOOK.rich) { const [x, y, z] = p(0.03); g.ball(x - s * 0.01, y - 0.004, z, 0.077, 0.077, 0.077, color(c), 14, 10); } limb(g, (t) => p(0.8 + t * 0.2), () => 0.04, Z, skin, 4); hand(g, p(1), skin);
    return;
  }
  // The sleeve closes in at its end, around the arm coming out of it.
  if (LOOK.rich && sleeve.to) { const [x, y, z] = p(0.03); g.ball(x - s * 0.008, y - 0.004, z, sleeve.thick * 0.98, sleeve.thick * 0.98, sleeve.thick * 0.98, top, 14, 10); }
  if (sleeve.to) limb(g, (t) => p(t * sleeve.to), (t) => sleeve.thick * (t > 0.99 ? 0.62 : t < 0.01 ? 0.7 : 1), Z, top, 12);
  if (sleeve.to < 0.8) limb(g, (t) => p(bare + t * (1 - bare)), () => 0.04, Z, skin, 12);
  hand(g, p(1), skin);
  if (LOOK.rich && sleeve.to && sleeve.to < 0.6 && !cuff) limb(g, (t) => p(sleeve.to - 0.06 + t * 0.05), () => sleeve.thick + 0.0035, Z, shade(top, 0.93), 2, 14);
  cuff?.(g, top, p);
}

function leg(g: MeshBuilder, look: Look, s: number): void {
  g.tube((t) => [s * HIP[0], 0.1 + t * 0.35, 0], 0.052, skinColor(look), 4, 10);
  LEG[look.bottom]?.(g, s, paintOf(look, 'bottomColor'));
  SHOES[look.shoes](g, s, paintOf(look, 'shoeColor'));
}

/** Everything but the arms and legs. */
function trunk(g: MeshBuilder, look: Look, mood: Mood): void {
  const tone = skinOf(look), skin = skinColor(look), hair = paintOf(look, 'hairColor'), top = paintOf(look, 'topColor'), bottom = paintOf(look, 'bottomColor');
  const { more, badge } = TOP[look.top], bib = BIB.includes(look.bottom);
  if (bib) g.lathe([[0.15, 0.6], [0.17, 0.78], [0.12, 0.88], [0.001, 0.9]], top, 24);
  else g.lathe([[0.186, 0.5], [0.184, 0.53], [0.171, 0.62], [0.17, 0.78], [0.12, 0.88], [0.001, 0.9]], top, 28);
  if (LOOK.rich && look.jacket === 'none' && ['tee', 'stripes', 'heart', 'star'].includes(look.top)) g.tube((t) => [Math.cos(t * TAU) * 0.082, 0.884, Math.sin(t * TAU) * 0.078], 0.012, shade(top, 0.93), 24, 7);
  more?.(g, top);
  if (badge) g.with(M4.move(0, look.bottom === 'dress' ? 0.7 : bib ? 0.63 : 0.7, look.bottom === 'overalls' ? 0.186 : bib ? 0.18 : 0.168), (q) => plate(q, badge, 0.062, 0.014, contrast(bib ? bottom : top)));
  BOTTOM[look.bottom](g, bottom);
  if (look.jacket === 'none') { if (look.bottom === 'dress') bow(g, bottom); else if (bib) straps(g, bottom); } // a jacket hides these
  if (look.jacket !== 'none') JACKET[look.jacket].body(g, paintOf(look, 'jacketColor'));
  if (look.back !== 'none') BACK[look.back](g, paintOf(look, 'backColor'), look.jacket !== 'none' ? 0.21 : bib ? 0.186 : 0.176);

  head(g, skin);
  hairCap(g, hair);
  g.ball(0, hy - 0.03, -0.06, 0.238, 0.18, 0.19, hair, 24, 14); // down to the neck at the back
  if (look.hair === 'short' && (look.hat === 'cap' || look.hat === 'beanie')) for (const s of SIDES) tuft(g, hair, s * 0.226, hy + 0.03, 0.05, s * 0.05, 0.026, 0.08); // the spikes on top are under it
  else HAIR[look.hair](g, hair);
  const [up, ahead, big] = FIT[look.hair] ?? (look.hat === 'headphones' ? [0, 0, 1] : [0.018, 0.014, 1.08]);
  g.with(M4.of(M4.move(0, hy + up, ahead), M4.scale(big), M4.move(0, -hy, 0)), (q) => HAT[look.hat](q, paintOf(look, 'hatColor')));
  FRINGE[look.fringe](g, hair);
  face(g, { mood, eye: paintOf(look, 'eyeColor'), brow: shade(hair, 0.6), mouth: tone.mouth ? rgb(tone.mouth) : MOUTH, nose: shade(skin, 0.88), shape: look.eyes });
  PAINT[look.paint](g, skin);
  GLASSES[look.glasses](g, paintOf(look, 'glassesColor'));
  if (look.glasses !== 'none') frames(g, paintOf(look, 'glassesColor'));
  EARRINGS[look.earrings](g, paintOf(look, 'earringColor'));
}

/** All of her in one piece, standing still. */
export const avatar = (look: Look, mood: Mood, grown = false, more?: (g: MeshBuilder) => void): MeshBuilder => (grown ? growUp : (g: MeshBuilder) => g)(build((g) => {
  for (const s of SIDES) { leg(g, look, s); arm(g, look, mood, s); }
  trunk(g, look, mood);
  more?.(g);
}, 'cloth'));

/** Grown-ups have the same head on a longer, slightly wider body. Shoes keep their height. */
const GROWN = { ankle: 0.14, neck: 0.9, long: 1.36, wide: 1.1 };
const tall = (y: number): number => { const { ankle, neck, long } = GROWN; return y < ankle ? y : ankle + (Math.min(y, neck) - ankle) * long + Math.max(0, y - neck); };
const wide = (y: number): number => 1 + (GROWN.wide - 1) * Math.max(0, Math.min(1, (GROWN.neck - y) / 0.08));
function growUp(g: MeshBuilder): MeshBuilder {
  for (const data of [g.data, g.far]) for (let i = 0; i < data.length; i += MeshBuilder.STRIDE) {
    const y = data[i + 1], w = wide(y), long = y < GROWN.ankle || y > GROWN.neck ? 1 : GROWN.long;
    data[i] *= w; data[i + 1] = tall(y); data[i + 2] *= w;
    for (const n of [i + 3, i + 6]) [data[n], data[n + 1], data[n + 2]] = V.norm([data[n] / w, data[n + 1] / long, data[n + 2] / w]);
  }
  return g;
}

/** Where arms and legs turn, and how tall they are up to the top of the head. */
export interface Joints { hip: readonly [number, number]; shoulder: readonly [number, number]; high: number }
const TOP_OF_HEAD = 1.4;
export const KID: Joints = { hip: HIP, shoulder: SHOULDER, high: TOP_OF_HEAD };
export const GROWN_UP: Joints = { hip: [HIP[0] * wide(HIP[1]), tall(HIP[1])], shoulder: [SHOULDER[0] * wide(SHOULDER[1]), tall(SHOULDER[1])], high: tall(TOP_OF_HEAD) };

/** Someone in five pieces, for walking. Arms and legs are in the order of SIDES. */
export const avatarParts = (look: Look, grown = false, more?: (g: MeshBuilder) => void): { trunk: MeshBuilder; legs: MeshBuilder[]; arms: MeshBuilder[] } => {
  const piece = (fn: (g: MeshBuilder) => void) => (grown ? growUp(build(fn, 'cloth')) : build(fn, 'cloth'));
  return { trunk: piece((g) => { trunk(g, look, 'calm'); more?.(g); }), legs: SIDES.map((s) => piece((g) => leg(g, look, s))), arms: SIDES.map((s) => piece((g) => arm(g, look, 'calm', s))) };
};

/** Where she bends on the ice: hips and shoulders out from the middle and up, and how high her knees and ankles are. `blade` is the bottom edge of a skate, and where it touches from the back to the front. */
export const ICE_JOINTS = { hip: HIP, shoulder: SHOULDER, knee: 0.25, ankle: 0.1, blade: { y: -0.045, z: [-0.07, 0.12] } };
/** The same girl for the ice: with knees and ankles, in white skates. */
export const iceParts = (look: Look): Record<'trunk' | 'arms' | 'thighs' | 'shins' | 'feet', MeshBuilder[]> => {
  const { knee, ankle } = ICE_JOINTS, skin = skinColor(look), cloth = paintOf(look, 'bottomColor'), long = look.bottom === 'pants', each = (fn: (g: MeshBuilder, x: number, s: number) => void) => SIDES.map((s) => build((g) => fn(g, s * HIP[0], s)));
  return {
    trunk: [build((g) => trunk(g, look, 'calm'), 'cloth')],
    arms: SIDES.map((s) => build((g) => arm(g, look, 'calm', s), 'cloth')),
    thighs: each((g, x, s) => { g.tube((t) => [x, knee + t * (HIP[1] - knee), 0], 0.054, skin, 4, 10); if (long) trouser(g, s, knee, cloth, false); else LEG[look.bottom]?.(g, s, cloth); }),
    shins: each((g, x) => {
      g.ball(x, knee, 0, 0.055, 0.055, 0.055, skin, 12, 8); g.cyl(x, 0.2, 0, 0.05, knee - 0.2, skin, 0.054, 12);
      g.cyl(x, ankle - 0.01, 0, 0.064, 0.12, C.white, 0.068, 14); g.cyl(x, 0.205, 0, 0.074, 0.024, shade(C.white, 0.94), 0.074, 14);
      for (let i = 0; i < 3; i++) g.ball(x, 0.125 + i * 0.03, 0.064, 0.03, 0.006, 0.01, shade(C.white, 0.72), 8, 5);
      if (long) { g.ball(x, knee, 0, 0.09, 0.08, 0.094, cloth, 16, 10); g.cyl(x, 0.14, 0, 0.09, knee - 0.14, cloth, 0.09, 18); }
    }),
    feet: each((g, x, s) => { g.ball(x, ankle - 0.005, 0, 0.066, 0.06, 0.066, C.white, 14, 9); g.ball(x, 0.052, 0.035, 0.072, 0.056, 0.122, C.white, 16, 10); g.box(x, 0, 0.03, 0.09, 0.022, 0.21, shade(C.white, 0.8)); skateBlade(g, s); }),
  };
};
/** The blade under one ice skate, with the little teeth at its front. */
const skateBlade = (g: MeshBuilder, s: number): void => { const x = s * HIP[0]; g.box(x, -0.045, 0.025, 0.014, 0.03, 0.25, C.silver); g.tube((t) => [x, -0.03 + t * 0.03, 0.15 + Math.sin(t * PI) * 0.018], 0.009, C.silver, 5, 6); for (const z of [-0.06, 0.09]) g.box(x, -0.02, z, 0.02, 0.03, 0.03, C.silver); };

/** Her right forearm, seen by herself: her hand is in the middle, holding something on its left, and her arm comes up from below. */
export const eatingArm = (look: Look): MeshBuilder => build((g) => {
  const { sleeve } = TOP[look.top], skin = skinColor(look), p = (t: number) => [0.01 + t * 0.1, -0.02 - t * 0.3, 0.005 + t * 0.1], jacket = look.jacket === 'none' ? null : paintOf(look, 'jacketColor');
  g.ball(0, 0, 0, 0.036, 0.034, 0.038, skin, 18, 12);
  g.with(M4.of(M4.move(-0.026, 0.012, 0.012), M4.rz(0.35)), (q) => q.ball(0, 0, 0, 0.028, 0.0125, 0.0135, skin, 12, 8)); // her thumb on top, and her fingers under it
  for (const [z, y] of [[-0.02, -0.014], [0, -0.018], [0.02, -0.018]]) g.ball(-0.022, y, z, 0.03, 0.0115, 0.0115, skin, 12, 8);
  limb(g, p, (t) => 0.026 + t * 0.006, Z, skin, 10);
  if (jacket || sleeve.to > 0.8) limb(g, (t) => p(0.16 + t * 0.84), (t) => (t < 0.01 ? 0.032 : 0.041), Z, jacket ? JACKET[look.jacket as Exclude<Look['jacket'], 'none'>].sleeve(jacket) : paintOf(look, 'topColor'), 10);
});
