import { M4 } from '../engine/math';
import type { MeshBuilder, Rgb } from '../engine/meshBuilder';
import { of } from '../engine/surfaces';
import { C, PI, rgb, shade } from './palette';

export type ShopId = 'teal' | 'ochre' | 'green' | 'blue';
export interface Shop { w: number; h: number; wall: Rgb; extra: (g: MeshBuilder) => void }

// One shop: painted front, solid walls, a real roof and the parts that stick out.
export const SHOPS: Record<ShopId, Shop> = {
  teal: { w: 4.6, h: 4.3, wall: C.teal, extra: (g) => { roof(g, 4.6, 4.3, C.roofT); awning(g, 1.28, 2.78, 1.6, 0.5, () => rgb('#9CC4C8')); } },
  ochre: { w: 4.4, h: 4.3, wall: C.ochre, extra: (g) => { cap(g, 4.4, 4.3, shade(C.ochre, 0.72)); awning(g, 0, 2.86, 4.3, 0.85, (i) => (i % 2 ? C.cream : C.orange), 12); } },
  green: { w: 4.6, h: 4.5, wall: C.green, extra: (g) => {
    roof(g, 4.6, 4.5, C.roofG); g.box(0, 2.72, 0.4, 4.5, 0.14, 0.86, C.dark); for (const y of [2.98, 3.32]) g.box(0, y, 0.78, 4.5, 0.07, 0.07, C.wood);
    for (let i = 0; i <= 15; i++) g.box(-2.2 + i * 4.4 / 15, 2.86, 0.78, i % 5 ? 0.05 : 0.1, i % 5 ? 0.48 : 0.58, i % 5 ? 0.05 : 0.1, C.wood); for (const x of [-1.9, 1.9]) g.box(x, 2.42, 0.25, 0.12, 0.3, 0.45, C.dark);
  } },
  blue: { w: 5.0, h: 4.2, wall: C.blue, extra: (g) => {
    cap(g, 5.0, 4.2, C.trim); g.box(-0.95, 0, 0.3, 2.6, 0.42, 0.45, C.plank);
    for (let i = 0; i < 11; i++) { const x = -2.1 + i * 0.23, z = 0.3 + (i % 2) * 0.12; g.ball(x, 0.5, z, 0.17, 0.15, 0.17, i % 2 ? C.leaf : C.lime, 10, 7); g.ball(x, 0.68, z + 0.06, 0.075, 0.07, 0.075, i % 3 ? C.white : rgb('#F58FB0'), 10, 7); g.ball(x, 0.69, z + 0.12, 0.028, 0.028, 0.028, C.gold, 8, 5); }
  } }
};
function roof(g: MeshBuilder, w: number, h: number, c: Rgb) {
  const W = w + 0.5, rise = 1.35, deep = 2.1, n = Math.round(W * 3.4);
  g.with(M4.move(0, h, -1.3), (q) => {
    q.grid((u, v) => { const s = Math.abs(v - 0.5) * 2, y = rise * Math.pow(1 - s, 1.5) - 0.08 + 0.1 * Math.pow(s, 6), pinch = 1 - 0.09 * (1 - s); return [(u - 0.5) * W * pinch, y + Math.abs(Math.sin(u * PI * n)) * 0.09, (v - 0.5) * 2 * deep]; }, n * 6, 26, (u, v) => shade(c, (Math.round(v * 26) % 3 === 0 ? 0.76 : 1) * (0.9 + 0.12 * Math.abs(Math.sin(u * PI * n)))));
    q.tube((t) => [(t - 0.5) * W * 0.95, rise + 0.03, 0], 0.1, shade(c, 0.72), 10, 8); for (const s of [-1, 1]) q.ball(s * W * 0.475, rise + 0.08, 0, 0.15, 0.17, 0.13, C.gold, 12, 8);
    q.box(0, -0.2, 0, w + 0.16, 0.16, deep * 2 - 0.35, C.dark);
    for (const s of [-1, 1]) q.add([[s * w * 0.46, -0.1, -deep * 0.85], [s * w * 0.46, -0.1, deep * 0.85], [s * w * 0.455, rise * 0.9, 0], [s * w * 0.45, -0.1, deep * 0.4]], [[0, 1, 2]], shade(c, 0.6), true);
  });
}
function cap(g: MeshBuilder, w: number, h: number, c: Rgb) { g.box(0, h - 0.02, -1.35, w + 0.24, 0.34, 3.2, c); g.box(0, h + 0.3, -1.35, w + 0.06, 0.2, 3.0, shade(c, 1.14)); }
export function awning(g: MeshBuilder, x: number, y: number, w: number, out: number, color: (i: number) => Rgb, n = 5) {
  for (let i = 0; i < n; i++) { const a = x - w / 2 + i * w / n, d = w / n; g.grid((u, v) => (v < 0.7 ? [a + u * d, y - v / 0.7 * out * 0.42, 0.03 + v / 0.7 * out] : [a + u * d, y - out * 0.42 - (v - 0.7) / 0.3 * (0.1 + 0.1 * Math.sin(u * PI)), out + 0.03]), 6, 10, of('cloth', color(i))); }
}
