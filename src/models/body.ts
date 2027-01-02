import { M4, V, type Vec3 } from '../engine/math';
import type { MeshBuilder, Rgb } from '../engine/meshBuilder';
import { LOOK } from '../engine/surfaces';
import { C, lit, PI, rgb } from './palette';

// What everyone in Happy Town has in common. Measured in meters, feet at y = 0, facing +z.
/** 'calm' is a smile with both arms down. 'happy' waves. */
export type Mood = 'worried' | 'calm' | 'happy' | 'joy';
/** The middle of the head. */
export const HEAD = 1.12;
export const HEAD_SIZE: Vec3 = [0.235, 0.225, 0.215];
export const SIDES = [-1, 1];

export const curve = (pts: number[][]) => (t: number) => { const n = pts.length - 1, i = Math.min(n - 1, Math.floor(t * n)), f = t * n - i; return pts[i].map((v, k) => v + (pts[i + 1][k] - v) * f); };

/** An arm that is up when they are happy, and otherwise wherever `rest` puts it. */
export const armPath = (s: number, mood: Mood, rest: number[][], through: typeof curve = curve) => through(mood === 'joy' || (mood === 'happy' && s === 1) ? [[s * 0.17, 0.8, 0], [s * 0.32, 0.86, 0.02], [s * 0.37, 1.12, 0.05]] : rest);

/** Bends smoothly through the middle point instead of turning a corner there. */
export const bend = ([a, b, c]: number[][]) => (t: number) => a.map((v, k) => { const pull = 2 * b[k] - (v + c[k]) / 2; return (1 - t) ** 2 * v + 2 * t * (1 - t) * pull + t * t * c[k]; });

/** A tube that never twists, as long as its path stays away from the direction `side` points. */
export function limb(g: MeshBuilder, path: (t: number) => readonly number[], radius: (t: number) => number, side: Vec3, color: Rgb, nv = 10, nu = 12): void {
  const e = 0.01;
  g.grid((u, v) => {
    const p = path(v), t = V.norm(V.sub(path(Math.min(1, v + e)), path(Math.max(0, v - e)))), n = V.norm(V.cross(side, t)), s = V.cross(t, n), a = u * PI * 2, r = radius(v);
    return V.add(p, V.add(V.mul(n, Math.cos(a) * r), V.mul(s, Math.sin(a) * r)));
  }, nu, nv, color);
}

export function hand(g: MeshBuilder, p: readonly number[], skin: Rgb): void {
  const [x, y, z] = p;
  g.ball(x, y, z, 0.052, 0.058, 0.052, skin, 12, 8);
  if (!LOOK.rich) return;
  // Fingers that are closed a little, and a thumb at the front.
  for (let i = 0; i < 4; i++) g.ball(x, y - 0.034 - Math.abs(i - 1.3) * -0.006, z + 0.033 - i * 0.022, 0.034, 0.026, 0.0135, skin, 8, 6);
  const s = Math.sign(x) || 1; g.with(M4.of(M4.move(x - s * 0.018, y - 0.004, z + 0.045), M4.rx(0.35)), (q) => q.ball(0, 0, 0, 0.0165, 0.032, 0.017, skin, 9, 7));
}

export function head(g: MeshBuilder, skin: Rgb): void {
  g.cyl(0, 0.84, 0, 0.055, 0.1, skin, 0.055, 12);
  g.ball(0, HEAD, 0, ...HEAD_SIZE, skin, 26, 18);
  for (const s of SIDES) g.ball(s * 0.235, HEAD - 0.02, 0, 0.032, 0.05, 0.035, skin, 10, 7);
}

/** The hair everyone starts from: a cap pushed back from the forehead. */
export function hairCap(g: MeshBuilder, hair: Rgb): void {
  g.grid((u, v) => { const a = u * 6.2832, b = v * PI * 0.62, s = Math.sin(b), front = Math.max(0, Math.sin(a)), low = v * front * 0.17; return [0.258 * s * Math.cos(a), HEAD + 0.03 + 0.24 * Math.cos(b) + low, -0.02 + 0.243 * s * Math.sin(a)]; }, 32, 14, hair);
}

/** One flat lock of hair, tilted by `r`. */
export function tuft(g: MeshBuilder, hair: Rgb, x: number, y: number, z: number, r: number, rx: number, ry: number): void {
  g.with(M4.of(M4.move(x, y, z), M4.rz(r)), (q) => q.ball(0, 0, 0, rx, ry, 0.035, hair, 10, 8));
}

export type EyeShape = 'round' | 'lashes' | 'sparkle' | 'smiley';
export interface Face { mood: Mood; eye: Rgb; brow: Rgb; mouth: Rgb; nose: Rgb; shape?: EyeShape }

export function face(g: MeshBuilder, { mood, eye, brow, mouth, nose, shape = 'round' }: Face): void {
  const joy = mood === 'joy', closed = joy || shape === 'smiley', hy = HEAD, z = 0.2, big = shape === 'sparkle' ? 1.14 : 1;
  for (const s of SIDES) {
    const x = s * 0.092;
    if (closed) g.tube((t) => { const a = PI * (0.1 + t * 0.8); return [x + Math.cos(a) * 0.045, hy - 0.035 + Math.sin(a) * 0.04, z + 0.006]; }, 0.011, C.ink, 10, 6);
    else g.using('gloss', () => {
      g.ball(x, hy - 0.015, z - 0.012, 0.04 * big, 0.056 * big, 0.022, C.white, 14, 10);
      g.ball(x, hy - 0.018, z - 0.001, 0.031 * big, 0.047 * big, 0.017, eye, 14, 10);
      g.ball(x, hy - 0.012, z + 0.009, 0.018 * big, 0.028 * big, 0.009, C.ink, 10, 8);
      if (shape === 'sparkle') { g.ball(x - 0.013, hy + 0.012, z + 0.017, 0.013, 0.017, 0.005, lit(C.white, 1), 8, 6); g.ball(x + 0.014, hy - 0.034, z + 0.014, 0.008, 0.009, 0.005, lit(C.white, 1), 8, 6); }
      else g.ball(x - 0.012, hy + 0.008, z + 0.016, 0.01, 0.013, 0.005, lit(C.white, 1), 8, 6);
      g.tube((t) => { const a = PI * (0.08 + t * 0.84); return [x + Math.cos(a) * 0.043 * big, hy + Math.sin(a) * 0.042 * big, z + 0.002]; }, 0.0085, C.ink, 10, 6);
    });
    if (shape === 'lashes') for (const [a, l] of joy ? [[0.1, 0.03], [0.24, 0.03]] : [[0.1, 0.032], [0.22, 0.034], [0.34, 0.03]]) {
      const dx = Math.cos(a * PI) * s, dy = Math.sin(a * PI), y = joy ? hy - 0.035 : hy;
      g.tube((t) => [x + dx * (0.04 + t * l), y + dy * (0.04 + t * l) + (joy ? 0 : t * 0.006), z - 0.002 - t * 0.008], (t) => 0.0075 * (1 - t * 0.6), C.ink, 3, 6);
    }
    g.with(M4.of(M4.move(x, hy + 0.082, z - 0.004), M4.rz(mood === 'worried' ? -s * 0.35 : s * 0.12)), (q) => q.ball(0, 0, 0, 0.04, 0.009, 0.012, brow, 10, 6));
  }
  g.ball(0, hy - 0.062, 0.213, 0.013, 0.01, 0.01, nose, 8, 6);
  if (joy) { g.ball(0, hy - 0.118, 0.178, 0.055, 0.044, 0.024, rgb('#7A1D2C'), 16, 10); g.ball(0, hy - 0.138, 0.19, 0.034, 0.02, 0.017, C.pink, 12, 7); }
  else g.tube((t) => { const a = mood === 'worried' ? PI * (0.2 + t * 0.6) : PI * (1.15 + t * 0.7); return [Math.cos(a) * 0.05, hy - (mood === 'worried' ? 0.145 : 0.092) + Math.sin(a) * 0.032, 0.187]; }, 0.009, mouth, 10, 6);
}

/** Round, wire-framed glasses, one lens. */
export const wireLens = (g: MeshBuilder, x: number, color: Rgb) => g.tube((t) => { const a = t * 6.2832; return [x + Math.cos(a) * 0.066, HEAD - 0.015 + Math.sin(a) * 0.066, 0.222]; }, 0.007, color, 24, 6);
export const MOUTH = rgb('#7A2638');
