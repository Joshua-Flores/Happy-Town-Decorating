import { M4 } from '../engine/math';
import type { MeshBuilder, Rgb } from '../engine/meshBuilder';
import { LOOK, materialOf, of } from '../engine/surfaces';
import { CONFIG } from '../config';
import { C, lit, mixc, PI, rgb, shade } from './palette';

// Small shapes and colors that furniture is made of.
/** `c` is the color she chose for it, for things that can have one. */
export type Draw = (g: MeshBuilder, c?: Rgb) => void;
export const TAU = PI * 2, SIDES = [-1, 1];
export const WHITE = rgb('#FFF6EA'), PLUM = rgb('#4B3658'), PINK = rgb('#F59DB6'), MINT = rgb('#9AD9C2'), LILAC = rgb('#B79BE0'), SKY = rgb('#8CC4EA'), WOOD = of('wood', rgb('#D2A06A')), PALE = of('wood', rgb('#F0D0A4')), BULB = lit(of('glass', rgb('#FFE9A8')), 0.6), METAL = of('steel', rgb('#C9C6D6'));
/** Flames. In the richer look the light washes out their color, so they start darker. */
export const FIRE = LOOK.rich ? lit(rgb('#FFA41A'), 0.12) : lit(rgb('#FF9A3C'), 0.85), HOT = LOOK.rich ? lit(rgb('#FFD84A'), 0.3) : lit(rgb('#FFE07A'), 0.9);
/** Green that isn't leaves. */
export const PAINTED = of('paint', C.lime);
export const rnd = (n: number) => { const v = Math.sin(n * 45.164 + 2.3) * 43758.5; return v - Math.floor(v); };

/** A soft block: a cushion, a mattress, an arm of a sofa. */
export const soft = (g: MeshBuilder, x: number, y: number, z: number, w: number, h: number, d: number, c: Rgb, k = 4) => {
  const p = (v: number) => Math.sign(v) * Math.abs(v) ** (2 / k);
  // Thick soft things are made of cloth, unless their color or the whole thing is made of something else. Cushions have piping around them.
  const fabric = LOOK.rich && !materialOf(c) && (!g.base || g.base === 'paint') && Math.min(w, h, d) > 0.075;
  if (fabric) {
    c = of(w > 1 && d > 1 ? 'cloth' : 'velvet', [c[0], c[1], c[2], ...(c[3] === undefined ? [] : [c[3]])]);
    const { thick, shade: dark } = CONFIG.rich.seam, thin = h <= w && h <= d ? 1 : d <= w ? 2 : 0, half = [w / 2, h / 2, d / 2], [a, b] = [0, 1, 2].filter((i) => i !== thin), middle = [x, y + h / 2, z];
    if (Math.max(w, h, d) > 0.2) g.tube((t) => { const at = [...middle], q = t * TAU; at[a] += p(Math.cos(q)) * half[a]; at[b] += p(Math.sin(q)) * half[b]; return at; }, thick, shade(c, dark), 56, 6);
  }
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
export const pot = (g: MeshBuilder, r: number, h: number, c: Rgb) => { if (LOOK.rich && g.base === 'paint') { g.using('gloss', (q) => pot(q, r, h, c)); g.cyl(0, h * 0.86, 0, r * 0.88, 0.012, of('stone', rgb('#5E4030')), r * 0.88, 16); return; } g.lathe([[0.001, 0], [r * 0.72, 0], [r, h * 0.86], [r * 1.1, h * 0.88], [r * 1.1, h], [r * 0.9, h], [0.001, h * 0.92]], c, 20); };
export const flower = (g: MeshBuilder, x: number, y: number, z: number, c: Rgb, s = 1) => { if (LOOK.rich) { const k = of('petal', c as Rgb); for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU; g.leaf([x, y, z], [0, 1, 0], [Math.cos(a), 0.28, Math.sin(a)], 0.064 * s, 0.04 * s, k, 0.96 + (i % 2) * 0.1, true); } g.ball(x, y + 0.012 * s, z, 0.018 * s, 0.014 * s, 0.018 * s, of('petal', C.yolk), 9, 6); return; } for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; g.ball(x + Math.cos(a) * 0.035 * s, y, z + Math.sin(a) * 0.035 * s, 0.026 * s, 0.018 * s, 0.026 * s, c, 7, 5); } g.ball(x, y + 0.012 * s, z, 0.02 * s, 0.018 * s, 0.02 * s, C.gold, 7, 5); };
export const leaf = (g: MeshBuilder, x: number, y: number, z: number, turn: number, lean: number, long: number, wide: number, c: Rgb) => g.with(M4.of(M4.move(x, y, z), M4.ry(turn), M4.rx(lean)), (q) => {
  if (!LOOK.rich) { q.ball(0, long / 2, 0, wide / 2, long / 2, wide * 0.16, c, 10, 8); return; }
  // It bends down towards its tip, and it's folded along a light line in the middle.
  const base = of('petal', c), edge = shade(base, 0.82), rib = mixc(base, [1, 1, 0.8], 0.22);
  q.grid((u, v) => { const s = u * 2 - 1, w = (wide / 2) * Math.sin(PI * Math.min(1, 0.05 + v * 0.95)) ** 0.75; return [s * w, long * (v - 0.1 * v ** 3), long * 0.2 * v * v + Math.abs(s) * w * 0.35]; }, 6, 8, (u) => { const s = Math.abs(u * 2 - 1); return s < 0.1 ? rib : s > 0.8 ? edge : base; });
});
export const candle = (g: MeshBuilder, x: number, z: number, h: number, c: Rgb) => { g.cyl(x, 0, z, 0.034, h, c, 0.032, 12); g.ball(x, h + 0.03, z, 0.012, 0.026, 0.012, lit(rgb('#FFC95C'), 0.9), 8, 6); };

/** A flat round thing that faces you, such as a clock or a wheel. */
export const disc = (g: MeshBuilder, x: number, y: number, z: number, r: number, deep: number, c: Rgb, n = 26) => g.with(M4.of(M4.move(x, y, z), M4.rx(PI / 2)), (q) => q.cyl(0, 0, 0, r, deep, c, r, n));
/** A ring that faces you. */
export const hoop = (g: MeshBuilder, x: number, y: number, z: number, r: number, thick: number, c: Rgb, n = 30) => g.tube((t) => [x + Math.cos(t * TAU) * r, y + Math.sin(t * TAU) * r, z], thick, c, n, 7);
/** Something flat and shaped, standing up and facing you. */
export const badge = (g: MeshBuilder, shape: number[][], x: number, y: number, z: number, size: number, c: Rgb, deep = 0.012) => g.with(M4.move(x, y, z), (q) => plate(q, shape, size, deep, c));
/** The same, lying down. */
export const flat = (g: MeshBuilder, shape: number[][], x: number, y: number, z: number, size: number, c: Rgb, deep = 0.012, turn = 0) => g.with(M4.of(M4.move(x, y, z), M4.ry(turn), M4.rx(-PI / 2)), (q) => plate(q, shape, size, deep, c));
/** Drawers with a gold knob, from low to high. */
export const drawers = (g: MeshBuilder, x: number, w: number, z: number, ys: number[], h: number, c: Rgb) => { for (const y of ys) { g.box(x, y, z, w, h, 0.02, c); g.ball(x, y + h / 2, z + 0.025, 0.02, 0.02, 0.016, C.gold, 9, 6); } };
export const around = (n: number, fn: (x: number, z: number, i: number, a: number) => void) => { for (let i = 0; i < n; i++) { const a = (i / n) * TAU; fn(Math.cos(a), Math.sin(a), i, a); } };
/** Two eyes and a smile, on anything. */
export const face = (all: MeshBuilder, x: number, y: number, z: number, s = 1) => all.using('gloss', (g) => { for (const k of SIDES) { g.ball(x + k * 0.045 * s, y, z, 0.013 * s, 0.018 * s, 0.007 * s, C.ink, 9, 7); g.ball(x + k * 0.045 * s - 0.004 * s, y + 0.006 * s, z + 0.006 * s, 0.005 * s, 0.006 * s, 0.003 * s, C.white, 6, 4); } g.tube((t) => { const a = PI * (1.12 + t * 0.76); return [x + Math.cos(a) * 0.022 * s, y - 0.012 * s + Math.sin(a) * 0.016 * s, z + 0.002]; }, 0.004 * s, C.ink, 8, 5); });
export const FLOWER = Array.from({ length: 40 }, (_, i) => { const a = (i / 40) * TAU, r = 0.62 + 0.38 * Math.sqrt(Math.abs(Math.cos(a * 2.5))); return [Math.cos(a) * r, Math.sin(a) * r]; });
export const CLOUD = Array.from({ length: 48 }, (_, i) => { const a = (i / 48) * TAU, r = 0.62 + 0.38 * Math.sqrt(Math.abs(Math.sin(a * 3))); return [Math.cos(a) * r * 1.15, Math.sin(a) * r * 0.72]; });
/** A thin moon that faces you. */
export const crescent = (g: MeshBuilder, x: number, y: number, z: number, r: number, c: Rgb) => g.tube((t) => { const a = PI * (0.32 + t * 1.36); return [x + Math.cos(a) * r, y + Math.sin(a) * r, z]; }, (t) => r * 0.3 * Math.sin((0.04 + t * 0.92) * PI) ** 0.8, c, 30, 10);
