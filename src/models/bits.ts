import { M4 } from '../engine/math';
import type { MeshBuilder, Rgb } from '../engine/meshBuilder';
import { C, lit, PI, rgb } from './palette';

// Small shapes and colors that furniture is made of.
export type Draw = (g: MeshBuilder) => void;
export const TAU = PI * 2, SIDES = [-1, 1];
export const WHITE = rgb('#FFF6EA'), PLUM = rgb('#4B3658'), PINK = rgb('#F59DB6'), MINT = rgb('#9AD9C2'), LILAC = rgb('#B79BE0'), SKY = rgb('#8CC4EA'), WOOD = rgb('#D2A06A'), PALE = rgb('#F0D0A4'), BULB = lit(rgb('#FFE9A8'), 0.6), METAL = rgb('#C9C6D6');
export const rnd = (n: number) => { const v = Math.sin(n * 45.164 + 2.3) * 43758.5; return v - Math.floor(v); };

/** A soft block: a cushion, a mattress, an arm of a sofa. */
export const soft = (g: MeshBuilder, x: number, y: number, z: number, w: number, h: number, d: number, c: Rgb, k = 4) => {
  const p = (v: number) => Math.sign(v) * Math.abs(v) ** (2 / k);
  g.grid((u, v) => { const a = u * TAU, b = (v - 0.5) * PI, e = p(Math.cos(b)); return [x + (p(Math.cos(a)) * e * w) / 2, y + h / 2 + (p(Math.sin(b)) * h) / 2, z + (p(Math.sin(a)) * e * d) / 2]; }, 28, 14, c);
};
export const legs = (g: MeshBuilder, w: number, d: number, h: number, c: Rgb, r = 0.03) => { for (const x of SIDES) for (const z of SIDES) g.cyl((x * w) / 2, 0, (z * d) / 2, r * 0.8, h, c, r, 8); };
export const HEART = Array.from({ length: 24 }, (_, i) => { const t = (i / 24) * TAU; return [(16 * Math.sin(t) ** 3) / 17, (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t) + 2) / 17]; });
export const STAR = Array.from({ length: 10 }, (_, i) => { const a = PI / 2 + (i / 10) * TAU, r = i % 2 ? 0.48 : 1; return [Math.cos(a) * r, Math.sin(a) * r]; });
export function plate(g: MeshBuilder, shape: number[][], size: number, depth: number, c: Rgb): void {
  const n = shape.length, ring = (z: number) => shape.map(([x, y]) => [x * size, y * size, z]), tris: number[][] = [];
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; tris.push([i, j, 2 * n], [n + j, n + i, 2 * n + 1], [n + i, n + j, j], [n + i, j, i]); }
  g.add([...ring(depth), ...ring(0), [0, 0, depth], [0, 0, 0]], tris, c, true);
}
export const ring = (g: MeshBuilder, r: number, y: number, thick: number, c: Rgb, n = 26) => g.tube((t) => [Math.cos(t * TAU) * r, y, Math.sin(t * TAU) * r], thick, c, n, 7);
export const pot = (g: MeshBuilder, r: number, h: number, c: Rgb) => { g.lathe([[0.001, 0], [r * 0.72, 0], [r, h * 0.86], [r * 1.1, h * 0.88], [r * 1.1, h], [r * 0.9, h], [0.001, h * 0.92]], c, 20); };
export const flower = (g: MeshBuilder, x: number, y: number, z: number, c: Rgb, s = 1) => { for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; g.ball(x + Math.cos(a) * 0.035 * s, y, z + Math.sin(a) * 0.035 * s, 0.026 * s, 0.018 * s, 0.026 * s, c, 7, 5); } g.ball(x, y + 0.012 * s, z, 0.02 * s, 0.018 * s, 0.02 * s, C.gold, 7, 5); };
export const leaf = (g: MeshBuilder, x: number, y: number, z: number, turn: number, lean: number, long: number, wide: number, c: Rgb) => g.with(M4.of(M4.move(x, y, z), M4.ry(turn), M4.rx(lean)), (q) => q.ball(0, long / 2, 0, wide / 2, long / 2, wide * 0.16, c, 10, 8));
export const candle = (g: MeshBuilder, x: number, z: number, h: number, c: Rgb) => { g.cyl(x, 0, z, 0.034, h, c, 0.032, 12); g.ball(x, h + 0.03, z, 0.012, 0.026, 0.012, lit(rgb('#FFC95C'), 0.9), 8, 6); };
