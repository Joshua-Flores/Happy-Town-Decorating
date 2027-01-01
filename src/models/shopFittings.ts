import type { Look } from '../data/looks';
import type { Shopkeeper } from '../data/shopkeeper';
import { M4, type Vec3 } from '../engine/math';
import type { MeshBuilder } from '../engine/meshBuilder';
import { avatar } from './avatar';
import { HEAD, type Mood } from './body';
import { build, C, rgb, shade } from './palette';

/** A block to show things on, with its bottom at 0. */
export const stand = ([w, h, d]: Vec3, color: string): MeshBuilder => build((g) => { const c = rgb(color); g.box(0, 0, 0, w - 0.1, 0.06, d - 0.1, shade(c, 0.7)); g.box(0, 0.06, 0, w, h - 0.1, d, c); g.box(0, h - 0.04, 0, w + 0.05, 0.04, d + 0.05, C.white); });

const TAPE = rgb('#FFD84A');
/** A tape measure around the neck, with both ends hanging down. */
const tape = (g: MeshBuilder): void => {
  const end = (s: number, low: number) => {
    const z = (y: number) => 0.176 - Math.max(0, y - 0.78) * 0.62;
    const points: number[][] = [], n = 12, tris: number[][] = [];
    for (let i = 0; i <= n; i++) { const y = 0.875 - (i / n) * (0.875 - low), x = s * (0.085 + Math.min(1, i / 4) * 0.012); points.push([x - 0.021, y, z(y)], [x + 0.021, y, z(y)]); if (i) { const a = i * 2; tris.push([a - 2, a, a + 1], [a - 2, a + 1, a - 1]); } }
    g.add(points, tris, TAPE);
    for (let y = low + 0.03; y < 0.8; y += 0.03) g.box(s * 0.097 - 0.01, y, z(y) + 0.002, 0.018, 0.005, 0.004, C.ink);
    g.box(s * 0.097, low - 0.01, z(low), 0.046, 0.016, 0.01, C.silver);
  };
  end(-1, 0.56); end(1, 0.62);
  g.tube((t) => { const a = Math.PI * (1 + t); return [Math.cos(a) * 0.1, 0.885, Math.sin(a) * 0.1]; }, 0.02, TAPE, 18, 7);
};
const PAINTS = ['#E8536A', '#FFC83D', '#6CB9EC', '#8CCB5E', '#FAF4F0'].map(rgb);
/** Paint all over the overalls, and a brush in the pocket. */
const paint = (g: MeshBuilder): void => {
  const front = (y: number) => (y > 0.6 ? 0.178 : 0.18 + (0.6 - y) * 0.06);
  [[-0.07, 0.66, 0.02], [0.05, 0.69, 0.015], [0.1, 0.46, 0.024], [-0.11, 0.42, 0.019], [-0.02, 0.4, 0.014], [0.03, 0.5, 0.012], [-0.1, 0.52, 0.013], [0.12, 0.38, 0.015]].forEach(([x, y, r], i) => { const z = Math.sqrt(front(y) ** 2 - x * x * 0.9), c = PAINTS[i % PAINTS.length]; g.with(M4.of(M4.move(x, y, z), M4.ry(Math.asin(x / front(y)))), (q) => { q.ball(0, 0, 0, r, r * 0.9, 0.007, c, 10, 7); q.ball(r * 0.9, -r * 0.8, 0, r * 0.34, r * 0.34, 0.005, c, 7, 5); }); });
  g.with(M4.of(M4.move(0.035, 0.6, 0.2), M4.rz(-0.18)), (q) => { q.cyl(0, 0, 0, 0.007, 0.1, C.wood, 0.007, 7); q.cyl(0, 0.1, 0, 0.01, 0.02, C.silver, 0.012, 8); q.ball(0, 0.138, 0, 0.013, 0.024, 0.01, PAINTS[0], 8, 6); });
};
const SCARF = rgb('#E4438E'), FRINGE = rgb('#FFD45E');
/** A long scarf with one end thrown over the shoulder. */
const scarf = (g: MeshBuilder): void => {
  const folds = (u: number) => (Math.floor(u * 8) % 2 ? SCARF : shade(SCARF, 0.9));
  for (const [y, r] of [[0.862, 0.135], [0.9, 0.118]]) g.tube((t) => { const a = t * Math.PI * 2; return [Math.cos(a) * r, y + Math.sin(a) * 0.012, Math.sin(a) * r * 1.02 + 0.008]; }, 0.04, folds, 32, 9);
  const end = (x: number, z: number, low: number, out: number) => { g.grid((u, v) => { const a = u * Math.PI * 2, y = 0.86 - v * (0.86 - low); return [x + Math.cos(a) * (0.045 + v * 0.018), y, z + out * Math.sin(v * Math.PI * 0.5) + Math.sin(a) * 0.018]; }, 16, 8, (_, v) => (v > 0.72 && v < 0.86 ? FRINGE : SCARF)); for (let i = -2; i <= 2; i++) g.cyl(x + i * 0.022, low - 0.045, z + out, 0.007, 0.05, FRINGE, 0.007, 6); };
  end(0.075, 0.15, 0.44, 0.075); end(-0.09, -0.14, 0.56, -0.075); g.ball(0.05, 0.855, 0.155, 0.055, 0.05, 0.045, SCARF, 14, 10);
};
/** Very big sunglasses. */
const shades = (g: MeshBuilder): void => {
  const y = HEAD - 0.008, dark = rgb('#33254A');
  for (const s of [-1, 1]) { g.ball(s * 0.098, y, 0.216, 0.094, 0.084, 0.02, dark, 24, 12); g.tube((t) => { const a = t * Math.PI * 2; return [s * 0.098 + Math.cos(a) * 0.095, y + Math.sin(a) * 0.085, 0.222]; }, 0.0115, C.gold, 30, 7); g.with(M4.of(M4.move(s * 0.098 - 0.03, y + 0.034, 0.234), M4.rz(-0.6)), (q) => q.ball(0, 0, 0, 0.028, 0.009, 0.005, C.white, 9, 6)); g.tube((t) => [s * (0.19 + Math.sin(t * Math.PI * 0.5) * 0.05), y + 0.02, 0.21 - t * 0.2], 0.01, C.gold, 8, 6); }
  g.tube((t) => [-0.02 + t * 0.04, y + 0.03, 0.234], 0.011, C.gold, 3, 6);
};
const glitz = (g: MeshBuilder): void => { scarf(g); shades(g); };
/** The same, with the sunglasses pushed up on top of his head. */
const glassesUp = (g: MeshBuilder): void => { scarf(g); g.with(M4.of(M4.move(0, HEAD + 0.17, 0), M4.rx(-0.62), M4.move(0, -HEAD, 0.005)), shades); };
const BEADS = ['#F2B53C', '#E4639A', '#2F8F94'].map(rgb);
/** Big round beads, and reading glasses on a string. */
const beads = (g: MeshBuilder): void => {
  for (let i = 0; i < 17; i++) { const a = -2.1 + (i / 16) * 4.2; g.ball(Math.sin(a) * 0.14, 0.8 - Math.max(0, Math.cos(a)) * 0.065, 0.02 + Math.cos(a) * 0.17, 0.021, 0.021, 0.021, BEADS[i % BEADS.length], 10, 7); }
  for (const s of [-1, 1]) { g.tube((t) => { const a = t * Math.PI * 2; return [s * 0.045 + Math.cos(a) * 0.036, 0.625 + Math.sin(a) * 0.03, 0.205]; }, 0.006, C.gold, 18, 6); g.tube((t) => [s * (0.08 + Math.sin(t * Math.PI) * 0.03), 0.63 + t * 0.2, 0.205 - t * 0.05], 0.004, C.gold, 8, 5); }
  g.tube((t) => [-0.01 + t * 0.02, 0.632, 0.208], 0.006, C.gold, 3, 5);
};
/** What people have on over their clothes. */
export const WORN: Record<Shopkeeper['wears'] | 'glassesUp', (g: MeshBuilder) => void> = { tape, paint, glitz, beads, glassesUp };
export const shopkeeper = (look: Look, mood: Mood, wears: Shopkeeper['wears']): MeshBuilder => avatar(look, mood, true, WORN[wears]);

/** What a price stands on: a little post on the floor, or a foot for on a table. The price itself is put at the front, `up` meters high. */
export const priceStand = (low: boolean, up: number, wide: number, high: number): MeshBuilder => build((g) => {
  if (low) { g.box(0, 0, -0.01, wide * 0.5, 0.02, 0.05, C.wood); g.box(0, up - 0.008, -0.012, wide + 0.016, high + 0.016, 0.014, C.wood); return; }
  g.cyl(0, 0, -0.02, 0.09, 0.02, C.dark, 0.085, 20); g.cyl(0, 0.02, -0.02, 0.011, up, C.dark, 0.011, 8); g.box(0, up - 0.012, -0.012, wide + 0.024, high + 0.024, 0.018, C.wood);
});
