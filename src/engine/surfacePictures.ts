import { DataArrayTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping, RGBAFormat } from 'three';
import { CONFIG } from '../config';
import { PATTERNS, type Pattern } from './surfaces';

// Paints what materials feel like: how high every spot is, how dark, and how rough. They repeat without a seam.
const TAU = Math.PI * 2;
/** `high` and `tone` go from 0 to 1. A tone of 0.5 leaves the color as it is. */
interface Spot { high: number; tone: number; rough?: number }
type Paint = (u: number, v: number) => Spot;

const chance = (n: number): number => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
const GRID = Float32Array.from({ length: 4096 }, (_, i) => chance(i));
const mod = (a: number, n: number) => ((a % n) + n) % n;
const smooth = (t: number) => t * t * (3 - 2 * t);
const step = (a: number, b: number, v: number) => smooth(Math.max(0, Math.min(1, (v - a) / (b - a))));
/** Soft random hills, `nu` by `nv` of them before they repeat. */
export function hills(u: number, v: number, nu: number, nv: number, seed = 0): number {
  const x = u * nu, y = v * nv, i = Math.floor(x), j = Math.floor(y), a = smooth(x - i), b = smooth(y - j);
  // This runs millions of times, so it's written out.
  let p = i % nu, q = j % nv; if (p < 0) p += nu; if (q < 0) q += nv;
  const r = p + 1 === nu ? 0 : p + 1, t = q + 1 === nv ? 0 : q + 1, k = seed * 977, near = q * 131 + k, far = t * 131 + k, n0 = GRID[(p * 57 + near) & 4095], f0 = GRID[(p * 57 + far) & 4095];
  const low = n0 + (GRID[(r * 57 + near) & 4095] - n0) * a, high = f0 + (GRID[(r * 57 + far) & 4095] - f0) * a;
  return low + (high - low) * b;
}
const rough = (u: number, v: number, n: number, seed = 0) => hills(u, v, n, n, seed) * 0.5 + hills(u, v, n * 2, n * 2, seed + 1) * 0.3 + hills(u, v, n * 4, n * 4, seed + 2) * 0.2;

/** Leaves lying over each other, each a little different. They are laid one by one, so this one makes its own list. */
function leaves(size: number): Paint {
  const high = new Float32Array(size * size), tone = new Float32Array(size * size).fill(0.2), { count, long, wide } = CONFIG.rich.leaves;
  for (let i = 0; i < count; i++) {
    const cx = chance(i) * size, cy = chance(i + 500) * size, turn = chance(i + 900) * TAU, l = long * size * (0.8 + chance(i + 70) * 0.4), w = l * wide, c = Math.cos(turn), s = Math.sin(turn), own = 0.34 + (i / count) * 0.12 + chance(i + 33) * 0.16, base = (i / count) * 0.55, r = Math.ceil(l / 2);
    for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) {
      const a = (x * c + y * s) / (l / 2), b = (y * c - x * s) / (w / 2), edge = (1 - a * a) * (1 - 0.5 * a), inside = edge > 0 ? Math.abs(b) / edge : 2;
      if (inside >= 1) continue;
      const k = mod(Math.round(cy + y), size) * size + mod(Math.round(cx + x), size);
      high[k] = base + 0.42 * (1 - inside * inside) * (0.55 + 0.45 * edge) - 0.16 * Math.exp(-((b * 7) ** 2)); // rounded, with a vein down the middle
      tone[k] = own * (0.78 + 0.22 * (1 - inside ** 4)) + 0.05 * a;
    }
  }
  return (u, v) => { const k = Math.floor(v * size) * size + Math.floor(u * size); return { high: high[k], tone: tone[k] }; };
}

const PAINT: Record<Exclude<Pattern, 'leaves'>, Paint> = {
  soft: (u, v) => { const n = rough(u, v, 12); return { high: n, tone: 0.5 + (n - 0.5) * 0.5 }; },
  // The grain runs along v.
  grain: (u, v) => {
    const bend = u + (hills(u, v, 3, 3, 5) - 0.5) * 0.09, fine = hills(bend, v, 90, 5, 1), wide = hills(bend, v, 22, 2, 2), ring = Math.abs(Math.sin((bend * 7 + hills(u, v, 4, 2, 8) * 1.4) * Math.PI)) ** 0.5;
    return { high: fine * 0.45 + wide * 0.25 + ring * 0.3, tone: 0.2 + fine * 0.2 + wide * 0.18 + ring * 0.2, rough: 0.4 + fine * 0.3 };
  },
  // Four boards on top of each other. Each one hangs a little over the one below it.
  boards: (u, v) => {
    const row = Math.floor(v * 4), f = v * 4 - row, grain = hills(u + row * 0.37, v, 5, 120, 3), lip = step(0, 0.035, f), under = step(0.9, 1, f);
    return { high: lip * (1 - f * 0.62) + grain * 0.05, tone: 0.5 + (GRID[row + 9] - 0.5) * 0.07 + (grain - 0.5) * 0.08 - under * 0.17 - (1 - lip) * 0.3 };
  },
  // Four round roof tiles next to each other. v goes down the roof.
  tiles: (u, v) => {
    const i = Math.floor(u * 4), x = (u * 4 - i) * 2 - 1, round = Math.sqrt(Math.max(0, 1 - (x * 0.94) ** 2)), low = step(0.86, 1, v), top = 1 - step(0, 0.2, v), n = rough(u, v, 10, 4);
    return { high: round * (1 - low * 0.4) + n * 0.05, tone: 0.3 + round * 0.24 + (GRID[i + 40] - 0.5) * 0.14 + (n - 0.5) * 0.14 - top * 0.14 - low * 0.05 };
  },
  pitted: (u, v) => { const n = rough(u, v, 8, 6), fine = hills(u, v, 120, 120, 9), pit = step(0.7, 0.86, hills(u, v, 26, 26, 12)); return { high: n * 0.6 + fine * 0.18 - pit * 0.4 + 0.3, tone: 0.5 + (n - 0.5) * 0.34 + (fine - 0.5) * 0.12 - pit * 0.14 }; },
  // Threads over and under each other.
  weave: (u, v) => { const n = 32, a = Math.sin(u * n * TAU), b = Math.sin(v * n * TAU), over = (Math.floor(u * n * 2) + Math.floor(v * n * 2)) % 2, h = over ? Math.abs(a) : Math.abs(b); return { high: h, tone: 0.36 + h * 0.2 + (hills(u, v, 10, 10, 15) - 0.5) * 0.1 }; },
  // Short hairs that run along v, each lying over the next.
  fur: (u, v) => {
    const wave = u + (hills(u, v, 5, 4, 31) - 0.5) * 0.07, tuft = hills(wave, v, 26, 9, 32), hair = hills(wave, v, 120, 14, 33), fine = hills(wave, v, 200, 22, 34);
    return { high: tuft * 0.45 + hair * 0.35 + fine * 0.2, tone: 0.3 + tuft * 0.2 + hair * 0.14 + fine * 0.06 };
  },
  // Rows of stitches like little Vs.
  knit: (u, v) => {
    const n = 12, x = u * n, f = (x - Math.floor(x)) * 2, side = f < 1 ? f : 2 - f, row = v * n * 1.5 + side * 0.55, g = row - Math.floor(row), round = Math.sin(side * Math.PI) ** 0.6 * Math.sin(g * Math.PI) ** 0.5;
    return { high: round, tone: 0.3 + round * 0.24 + (hills(u, v, 8, 8, 35) - 0.5) * 0.08 };
  },
  // Eight rows of bricks, with light lines between them.
  brick: (u, v) => {
    const row = Math.floor(v * 8), x = u * 4 + (row % 2) * 0.5, i = mod(Math.floor(x), 4), a = x - Math.floor(x), b = v * 8 - row, in_ = step(0.015, 0.05, Math.min(a, 1 - a)) * step(0.04, 0.13, Math.min(b, 1 - b)), n = rough(u, v, 14, 36);
    return { high: in_ * 0.8 + n * 0.2, tone: in_ > 0.5 ? 0.38 + (GRID[row * 5 + i + 70] - 0.5) * 0.3 + n * 0.22 : 0.86, rough: 0.5 };
  },
  // Four rows of two large stones.
  ashlar: (u, v) => {
    const row = Math.floor(v * 4), x = u * 2 + (row % 2) * 0.5, i = mod(Math.floor(x), 2), a = (x - Math.floor(x)) * 2.9, b = v * 4 - row, near = Math.min(a, 2.9 - a, b, 1 - b), in_ = step(0.012, 0.03, near), rim = step(0.02, 0.09, near), n = rough(u, v, 9, 76), fine = hills(u, v, 110, 110, 77);
    return { high: in_ * 0.4 + rim * 0.4 + n * 0.14 + fine * 0.05, tone: 0.5 + in_ * 0.02 - (1 - in_) * 0.26 + (GRID[row * 3 + i + 140] - 0.5) * 0.12 + (n - 0.5) * 0.16 + (fine - 0.5) * 0.07 };
  },
  // Six floor boards next to each other, each from another tree.
  planks: (u, v) => {
    const i = Math.floor(u * 6), f = u * 6 - i, along = v + GRID[i + 90], cut = mod(along * 2, 1), j = mod(Math.floor(along * 2), 2), gap = step(0, 0.025, Math.min(f, 1 - f)) * step(0, 0.007, Math.min(cut, 1 - cut)), fine = hills(u, v, 160, 6, 37 + i), ring = Math.abs(Math.sin((u * 9 + hills(u, v, 6, 3, 50 + i) * 2.2) * Math.PI)) ** 0.5;
    return { high: gap * 0.8 + fine * 0.15, tone: gap * (0.3 + GRID[i * 3 + j + 120] * 0.18 + fine * 0.08 + ring * 0.12) + (1 - gap) * 0.06, rough: 0.35 + fine * 0.25 };
  },
  // Thin gray veins.
  marble: (u, v) => {
    const n = rough(u, v, 5, 60), vein = 1 - step(0, 0.055, Math.abs(rough(u, v, 4, 64) - 0.5)), thin = 1 - step(0, 0.022, Math.abs(rough(u, v, 7, 68) - 0.48));
    return { high: 0.5, tone: 0.5 + (n - 0.5) * 0.1 - vein * 0.1 - thin * 0.07 };
  },
  // Locks that run along v, with hairs in them.
  strands: (u, v) => {
    const bend = u + (hills(u, v, 4, 2, 21) - 0.5) * 0.05, lock = Math.abs(Math.sin((bend * 9 + hills(u, v, 5, 1, 22) * 0.6) * Math.PI)) ** 0.6, fine = hills(bend, v, 110, 3, 23), mid = hills(bend, v, 34, 2, 24);
    return { high: lock * 0.6 + mid * 0.25 + fine * 0.15, tone: 0.2 + lock * 0.18 + mid * 0.14 + fine * 0.14, rough: 0.35 + fine * 0.3 };
  },
};

/** Turns heights into slopes, and packs everything into four bytes a spot: slope across, slope down, tone and roughness. */
export function relief(size: number, paint: Paint, steep: number, out = new Uint8Array(size * size * 4), from = 0): Uint8Array {
  const high = new Float32Array(size * size), at = (x: number, y: number) => high[mod(y, size) * size + mod(x, size)], byte = (v: number) => Math.max(0, Math.min(255, Math.round(v * 255)));
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const k = y * size + x, s = paint(x / size, y / size); high[k] = s.high; out[from + k * 4 + 2] = byte(s.tone); out[from + k * 4 + 3] = byte(s.rough ?? 0.5); }
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const a = (at(x - 1, y) - at(x + 1, y)) * steep, b = (at(x, y - 1) - at(x, y + 1)) * steep, l = Math.hypot(a, b, 1), k = from + (y * size + x) * 4;
    out[k] = byte(0.5 + (a / l) * 0.5); out[k + 1] = byte(0.5 + (b / l) * 0.5);
  }
  return out;
}

let stack: DataArrayTexture | null = null;
/** All patterns in one texture, so a model with many materials is still drawn in one go. */
export function surfacePictures(): DataArrayTexture {
  if (stack) return stack;
  const { size, steep } = CONFIG.rich.pictures, data = new Uint8Array(size * size * 4 * PATTERNS.length);
  PATTERNS.forEach((p, i) => relief(size, p === 'leaves' ? leaves(size) : PAINT[p], steep[p], data, size * size * 4 * i));
  stack = new DataArrayTexture(data, size, size, PATTERNS.length);
  stack.format = RGBAFormat;
  stack.wrapS = stack.wrapT = RepeatWrapping;
  stack.minFilter = LinearMipmapLinearFilter; stack.magFilter = LinearFilter;
  stack.generateMipmaps = true;
  stack.anisotropy = 8;
  stack.needsUpdate = true;
  return stack;
}
