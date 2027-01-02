import { M4 } from '../engine/math';
import type { MeshBuilder, Rgb } from '../engine/meshBuilder';
import { around, badge, crescent, disc, face, HEART, LILAC, legs, METAL, MINT, PALE, PINK, PLUM, ring, SIDES, SKY, soft, STAR, WHITE, WOOD, type Draw } from './bits';
import { C, lit, PI, rgb, shade } from './palette';

// Beds, sofas and chairs. Same rules as in furniture.ts.
/** Mattress, blanket and pillow. `y` is the top of the frame. */
const bedding = (g: MeshBuilder, w: number, d: number, y: number, blanket: Rgb, pillows = 2): void => {
  if (g.base === 'gloss') { g.using('paint', (q) => bedding(q, w, d, y, blanket, pillows)); return; }
  soft(g, 0, y, 0.02, w, 0.22, d, WHITE, 7); soft(g, 0, y + 0.03, d * 0.15, w * 1.05, 0.24, d * 0.72, blanket, 7); soft(g, 0, y + 0.08, -d * 0.18, w * 1.04, 0.21, d * 0.15, WHITE, 6);
  for (let i = 0; i < pillows; i++) g.with(M4.of(M4.move(pillows > 1 ? (i - 0.5) * w * 0.48 : 0, y + 0.19, -d * 0.36), M4.rx(-0.35)), (q) => soft(q, 0, 0, 0, pillows > 1 ? w * 0.42 : w * 0.7, 0.15, 0.34, i ? rgb('#FFD9E2') : WHITE, 3.2));
};
const pad = (g: MeshBuilder, x: number, y: number, z: number, c: Rgb, turn = 0) => g.with(M4.of(M4.move(x, y, z), M4.ry(turn), M4.rx(-0.3)), (q) => soft(q, 0, 0, 0, 0.4, 0.4, 0.15, c, 3));
const casters = (g: MeshBuilder, r: number) => around(5, (x, z) => { g.tube((t) => [x * r * t, 0.09 - t * 0.03, z * r * t], 0.018, PLUM, 4, 6); g.ball(x * r, 0.03, z * r, 0.03, 0.03, 0.03, PLUM, 8, 6); });

export const SEATS_AND_BEDS = {
  // ---------- beds ----------
  bunkBed: (g, c = SKY) => {
    for (const x of SIDES) for (const z of SIDES) g.box(x * 0.64, 0, z * 0.95, 0.09, 1.75, 0.09, WOOD);
    for (const y of [0.24, 1.1]) { g.box(0, y, 0, 1.24, 0.1, 1.9, WOOD); g.with(M4.move(0, y + 0.08, 0), (q) => bedding(q, 1.12, 1.78, 0, y > 1 ? shade(c, 1.12) : c, 1)); for (const z of SIDES) g.box(0, y + 0.2, z * 0.95, 1.24, 0.2, 0.05, PALE); }
    for (const y of [1.42, 1.58]) g.box(-0.64, y, 0, 0.04, 0.07, 1.86, PALE); g.box(0.64, 1.42, -0.35, 0.04, 0.07, 1.16, PALE); g.box(0.64, 1.58, -0.35, 0.04, 0.07, 1.16, PALE);
    for (const z of [0.42, 0.78]) g.box(0.71, 0, z, 0.045, 1.66, 0.045, PALE); for (let i = 0; i < 5; i++) g.box(0.71, 0.24 + i * 0.27, 0.6, 0.04, 0.045, 0.36, PALE);
  },
  canopyBed: (g, c = PINK) => {
    legs(g, 1.24, 1.86, 0.2, WHITE, 0.05); g.box(0, 0.16, 0, 1.36, 0.15, 1.96, WHITE); bedding(g, 1.27, 1.84, 0.27, c);
    g.with(M4.move(0, 0.24, -0.97), (q) => { soft(q, 0, 0, 0, 1.36, 0.85, 0.12, shade(c, 1.05), 5); badge(q, HEART, 0, 0.62, 0.06, 0.12, C.gold); });
    for (const x of SIDES) for (const z of SIDES) { g.cyl(x * 0.66, 0.1, z * 0.96, 0.03, 1.9, WHITE, 0.026, 9); g.ball(x * 0.66, 2.03, z * 0.96, 0.05, 0.05, 0.05, C.gold, 10, 7); }
    soft(g, 0, 1.93, 0, 1.44, 0.1, 2.02, shade(c, 1.08), 9); for (const z of SIDES) for (let i = 0; i < 7; i++) g.ball(-0.6 + i * 0.2, 1.93, z * 0.99, 0.1, 0.085, 0.03, i % 2 ? WHITE : c, 10, 7); for (const s of SIDES) for (let i = 0; i < 9; i++) g.ball(s * 0.7, 1.93, -0.84 + i * 0.21, 0.03, 0.085, 0.105, i % 2 ? WHITE : c, 10, 7);
    for (const s of SIDES) g.grid((u, v) => [s * (0.64 - Math.sin(v * PI) * 0.03), 0.42 + v * 1.5, -0.96 + u * (0.3 - Math.sin(v * PI) * 0.14) + 0], 8, 10, (u) => (Math.floor(u * 8) % 2 ? WHITE : shade(c, 1.12)));
  },
  cloudBed: (g, c = SKY) => {
    for (const [x, z, r] of [[-0.55, 0.85, 0.24], [0, 0.95, 0.27], [0.55, 0.85, 0.24], [-0.7, 0.35, 0.26], [0.7, 0.35, 0.26], [-0.7, -0.25, 0.25], [0.7, -0.25, 0.25], [-0.66, -0.75, 0.26], [0.66, -0.75, 0.26]]) g.ball(x, 0.23, z, r, 0.23, r, C.white, 14, 10);
    g.box(0, 0.05, 0, 1.3, 0.24, 1.8, C.white); for (const [x, y, r] of [[-0.6, 0.55, 0.26], [-0.25, 0.76, 0.3], [0.22, 0.84, 0.32], [0.6, 0.58, 0.27], [0, 0.5, 0.36]]) g.ball(x, y, -0.93, r, r, 0.13, C.white, 16, 11);
    bedding(g, 1.24, 1.72, 0.27, c); g.with(M4.move(0.3, 0.84, -0.8), (q) => badge(q, STAR, 0, 0, 0, 0.09, C.yolk)); crescent(g, -0.28, 0.76, -0.79, 0.09, C.yolk);
  },
  carBed: (g, c = C.red) => {
    soft(g, 0, 0.12, 0.05, 1.3, 0.42, 2.1, c, 8); g.box(0, 0.4, 0, 1.06, 0.1, 1.6, shade(c, 0.7)); bedding(g, 1.0, 1.6, 0.36, SKY, 1); soft(g, 0, 0.16, 0.98, 1.24, 0.3, 0.32, shade(c, 1.05), 5);
    for (const x of SIDES) { for (const z of [-0.66, 0.68]) g.with(M4.of(M4.move(x * 0.65, 0.22, z), M4.rz(PI / 2)), (q) => { q.cyl(0, -0.07, 0, 0.22, 0.14, PLUM, 0.22, 24); q.cyl(0, -0.085, 0, 0.12, 0.17, METAL, 0.12, 18); }); g.ball(x * 0.42, 0.36, 1.12, 0.09, 0.08, 0.05, lit(rgb('#FFF3B8'), 0.5), 12, 8); g.box(x * 0.655, 0.34, 0, 0.01, 0.07, 0.8, C.yolk); }
    g.box(0, 0.2, 1.14, 0.5, 0.1, 0.03, METAL); soft(g, 0, 0.62, -0.98, 1.36, 0.07, 0.3, shade(c, 0.9), 6); for (const s of SIDES) g.box(s * 0.45, 0.45, -0.96, 0.05, 0.2, 0.12, PLUM); disc(g, 0, 0.33, 1.13, 0.1, 0.02, C.white); badge(g, STAR, 0, 0.33, 1.15, 0.075, C.yolk);
  },
  moonBed: (g, c = LILAC) => {
    soft(g, 0, 0, 0, 1.7, 0.34, 1.86, shade(c, 0.86), 3); g.with(M4.move(0, 0.22, 0), (q) => { soft(q, 0, 0, 0, 1.5, 0.24, 1.66, WHITE, 3); soft(q, 0, 0.04, 0.2, 1.54, 0.24, 1.3, c, 3); }); for (const s of SIDES) g.with(M4.of(M4.move(s * 0.28, 0.42, -0.5), M4.rx(-0.3)), (q) => soft(q, 0, 0, 0, 0.5, 0.15, 0.34, s < 0 ? C.yolk : WHITE, 3));
    g.with(M4.move(0, 0.75, -0.86), (q) => { crescent(q, 0, 0, 0, 0.55, C.yolk); badge(q, STAR, 0.22, 0.16, 0, 0.13, rgb('#FFF0B8'), 0.05); badge(q, STAR, 0.36, -0.12, 0, 0.08, rgb('#FFF0B8'), 0.05); }); for (let i = 0; i < 6; i++) g.with(M4.of(M4.move(-0.45 + (i % 3) * 0.45, 0.5, 0.05 + Math.floor(i / 3) * 0.42), M4.rx(-PI / 2)), (q) => badge(q, STAR, 0, 0, 0, 0.055, C.yolk, 0.012));
  },

  // ---------- sofas ----------
  cornerSofa: (g, c = rgb('#8FA9DE')) => {
    for (const [x, z] of [[-1, -0.7], [1, -0.7], [-1, 0.7], [-0.4, 0.7], [1, 0]]) g.cyl(x, 0, z, 0.03, 0.12, WOOD, 0.035, 8);
    soft(g, 0, 0.1, -0.38, 2.2, 0.28, 0.82, c, 8); soft(g, -0.7, 0.1, 0.2, 0.8, 0.28, 1.2, c, 8); soft(g, 0, 0.2, -0.7, 2.18, 0.62, 0.22, c, 6); soft(g, -1.0, 0.2, 0, 0.22, 0.62, 1.6, shade(c, 0.95), 6); soft(g, 1.02, 0.12, -0.36, 0.2, 0.48, 0.8, shade(c, 0.94), 5);
    for (const x of [-0.1, 0.57]) soft(g, x, 0.33, -0.29, 0.66, 0.16, 0.64, shade(c, 1.1), 5); soft(g, -0.64, 0.33, 0.16, 0.62, 0.16, 1.18, shade(c, 1.1), 6); pad(g, 0.68, 0.45, -0.47, C.yolk, -0.2); pad(g, 0.05, 0.45, -0.47, WHITE, 0.1); pad(g, -0.75, 0.45, -0.44, PINK, 0.6);
  },
  heartSofa: (g, c = rgb('#F07A9A')) => { legs(g, 1.1, 0.5, 0.13, C.gold, 0.03); soft(g, 0, 0.1, 0, 1.4, 0.3, 0.76, c, 6); g.with(M4.of(M4.move(0, 0.72, -0.27), M4.scale(1.12, 0.78, 1)), (q) => { badge(q, HEART, 0, 0, -0.08, 0.62, c, 0.17); badge(q, HEART, 0, 0.0, 0.08, 0.5, shade(c, 1.1), 0.03); }); for (const s of SIDES) g.with(M4.of(M4.move(s * 0.66, 0.4, 0.02), M4.rx(PI / 2)), (q) => q.cyl(0, -0.36, 0, 0.12, 0.72, shade(c, 0.93), 0.12, 18)); soft(g, 0, 0.33, 0.07, 1.14, 0.17, 0.62, shade(c, 1.12), 5); },
  cloudSofa: (g, c = C.white) => { for (const [x, y, z, r] of [[-0.8, 0.3, 0, 0.3], [0.8, 0.3, 0, 0.3], [-0.62, 0.55, -0.26, 0.29], [-0.2, 0.68, -0.28, 0.33], [0.28, 0.72, -0.28, 0.34], [0.66, 0.54, -0.26, 0.28], [-0.55, 0.19, 0.2, 0.27], [0, 0.2, 0.24, 0.3], [0.55, 0.19, 0.2, 0.27]]) g.ball(x, y, z, r, Math.min(r, y), r * 0.85, c, 16, 11); soft(g, 0, 0.24, 0.05, 1.4, 0.24, 0.66, shade(c, 0.97), 4); pad(g, -0.42, 0.44, -0.12, SKY, 0.2); pad(g, 0.45, 0.44, -0.12, C.yolk, -0.2); },
  fancySofa: (g, c = rgb('#4F9C8A')) => { legs(g, 1.6, 0.56, 0.18, C.gold, 0.028); soft(g, 0, 0.16, 0.02, 1.9, 0.16, 0.8, C.gold, 9); soft(g, 0, 0.22, 0.02, 1.86, 0.26, 0.78, c, 7); g.grid((u, v) => { const x = (u * 2 - 1) * 0.92, h = 0.5 + 0.2 * Math.cos(x * 1.7) ** 2; return [x, 0.36 + h * Math.sin(v * PI * 0.5) * 1.0, -0.36 + Math.cos(v * PI) * 0.0 + (v < 0.5 ? 0.1 : 0.0)]; }, 20, 6, c); soft(g, 0, 0.36, -0.33, 1.8, 0.56, 0.16, c, 5); for (let i = 0; i < 14; i++) g.ball(-0.7 + (i % 7) * 0.233, i < 7 ? 0.62 : 0.78, -0.245, 0.02, 0.02, 0.012, C.gold, 8, 6); for (const s of SIDES) { g.with(M4.of(M4.move(s * 0.9, 0.58, 0.02), M4.rx(PI / 2)), (q) => { q.cyl(0, -0.38, 0, 0.11, 0.76, shade(c, 0.92), 0.11, 18); q.cyl(0, 0.38, 0, 0.07, 0.012, C.gold, 0.07, 16); }); g.box(s * 0.9, 0.3, 0.02, 0.14, 0.26, 0.74, shade(c, 0.92)); } },

  // ---------- armchairs ----------
  eggChair: (g, c = rgb('#F58C6C')) => { g.cyl(0, 0, 0, 0.27, 0.03, METAL, 0.25, 26); g.cyl(0, 0.03, 0, 0.03, 0.24, METAL, 0.03, 10); const shell = (k: number, col: Rgb) => g.grid((u, v) => { const a = PI * (0.5 + 0.17) + u * PI * (2 - 0.34) , b = 0.08 + v * 0.92; const front = 0.5 + 0.5 * Math.sin(a), y = 0.24 + (1 - Math.cos(b * PI * 0.5) * 1) * (0.42 + (1 - front) * 0.78), r = Math.sin(Math.min(1, b * 1.25) * PI * 0.5) * (1 - 0.28 * b * b); return [Math.cos(a) * 0.45 * r * k, y, Math.sin(a) * 0.42 * r * k]; }, 34, 14, col); shell(1, c); shell(0.93, C.cream); soft(g, 0, 0.32, 0.03, 0.62, 0.16, 0.6, shade(c, 1.12), 3.4); pad(g, 0, 0.45, -0.17, C.cream); },
  rockingChair: (g, c = WOOD) => { for (const s of SIDES) { g.tube((t) => [s * 0.27, 0.03 + ((t - 0.5) * 2) ** 2 * 0.1, -0.45 + t * 0.9], 0.024, c, 14, 8); for (const z of [-0.2, 0.2]) g.cyl(s * 0.25, 0.05, z, 0.022, 0.36, c, 0.022, 8); g.cyl(s * 0.27, 0.42, 0.2, 0.018, 0.22, c, 0.018, 8); soft(g, s * 0.28, 0.62, 0.0, 0.08, 0.05, 0.52, c, 5); } soft(g, 0, 0.38, 0, 0.6, 0.07, 0.54, c, 6); g.with(M4.of(M4.move(0, 0.42, -0.24), M4.rx(-0.18)), (q) => { for (let i = 0; i < 5; i++) q.cyl(-0.2 + i * 0.1, 0, 0, 0.016, 0.58, shade(c, 0.92), 0.014, 7); soft(q, 0, 0.55, 0, 0.6, 0.16, 0.06, c, 4); badge(q, HEART, 0, 0.63, 0.03, 0.05, C.cream); }); soft(g, 0, 0.43, 0.01, 0.5, 0.09, 0.46, rgb('#F2879B'), 4); },
  bunnyChair: (g, c = rgb('#FFE3EA')) => { soft(g, 0, 0.04, 0.02, 0.84, 0.36, 0.76, c, 4); soft(g, 0, 0.24, -0.26, 0.78, 0.6, 0.28, c, 3.2); for (const s of SIDES) { g.with(M4.of(M4.move(s * 0.17, 0.78, -0.26), M4.rz(s * -0.14)), (q) => { q.ball(0, 0.2, 0, 0.09, 0.24, 0.06, c, 14, 10); q.ball(0, 0.2, 0.035, 0.05, 0.18, 0.035, PINK, 12, 9); }); g.ball(s * 0.38, 0.4, 0.06, 0.1, 0.1, 0.32, shade(c, 0.95), 12, 10); g.ball(s * 0.2, 0.09, 0.38, 0.11, 0.07, 0.07, WHITE, 12, 8); } soft(g, 0, 0.33, 0.08, 0.56, 0.14, 0.52, WHITE, 4); face(g, 0, 0.66, -0.12, 1.9); g.ball(0, 0.66, -0.118, 0.02, 0.014, 0.012, rgb('#F2879B'), 9, 6); },
  hangingChair: (g, c = PALE) => { g.cyl(0, 0, -0.1, 0.42, 0.04, PLUM, 0.4, 28); g.tube((t) => [0, 0.04 + Math.sin(Math.min(1, t * 1.15) * PI * 0.62) * 1.72, -0.46 + (1 - Math.cos(t * PI * 0.62)) * 0.36], 0.024, PLUM, 20, 8); for (let i = 0; i < 15; i++) { const a = PI * 0.72 + (i / 14) * PI * 1.56; g.tube((t) => { const b = 0.06 + t * 0.88, r = Math.sin(b * PI) * 0.42; return [Math.cos(a) * r, 1.62 - b * 1.28, 0.03 + Math.sin(a) * r * 0.86]; }, 0.013, c, 14, 6); } for (const y of [0.62, 0.82, 1.02, 1.22]) { const b = (1.62 - y) / 1.28, r = Math.sin(b * PI) * 0.42; g.tube((t) => { const a = PI * 0.72 + t * PI * 1.56; return [Math.cos(a) * r, y, 0.03 + Math.sin(a) * r * 0.86]; }, 0.011, shade(c, 0.88), 24, 6); } g.cyl(0, 1.56, 0.03, 0.01, 0.17, PLUM, 0.01, 6); g.with(M4.move(0, 0.42, 0.05), (q) => { soft(q, 0, 0, 0, 0.62, 0.17, 0.58, WHITE, 3); pad(q, 0, 0.14, -0.15, PINK); }); },

  // ---------- chairs and stools ----------
  deskChair: (g, c = rgb('#7DB6E8')) => { casters(g, 0.24); g.cyl(0, 0.08, 0, 0.026, 0.32, METAL, 0.026, 10); soft(g, 0, 0.39, 0, 0.48, 0.11, 0.46, c, 4); g.tube((t) => [0, 0.42 + t * 0.22, -0.2 - Math.sin(t * PI) * 0.05], 0.018, METAL, 7, 7); g.with(M4.of(M4.move(0, 0.56, -0.2), M4.rx(-0.1)), (q) => soft(q, 0, 0, 0, 0.44, 0.38, 0.08, c, 3)); },
  bench: (g, c = WHITE) => { for (const s of SIDES) { g.box(s * 0.5, 0, 0, 0.07, 0.4, 0.38, c); g.box(s * 0.5, 0.4, -0.17, 0.06, 0.36, 0.05, c); } g.box(0, 0.38, 0, 1.2, 0.05, 0.42, c); for (let i = 0; i < 6; i++) g.box(-0.4 + i * 0.16, 0.42, -0.17, 0.035, 0.3, 0.03, c); soft(g, 0, 0.68, -0.17, 1.14, 0.1, 0.06, c, 6); soft(g, 0, 0.42, 0.02, 1.08, 0.08, 0.38, rgb('#F2A0B4'), 6); },
  barStool: (g, c = MINT) => { g.cyl(0, 0, 0, 0.2, 0.025, METAL, 0.18, 26); g.cyl(0, 0.02, 0, 0.022, 0.64, METAL, 0.022, 10); ring(g, 0.13, 0.26, 0.012, METAL); for (const s of SIDES) g.box(s * 0.07, 0.253, 0, 0.12, 0.014, 0.014, METAL); g.cyl(0, 0.65, 0, 0.19, 0.03, METAL, 0.19, 24); g.ball(0, 0.7, 0, 0.19, 0.06, 0.19, c, 24, 9); },
  pouf: (g, c = C.orange) => { g.lathe([[0.001, 0], [0.22, 0.01], [0.3, 0.1], [0.31, 0.2], [0.24, 0.32], [0.001, 0.36]], (u) => (Math.floor(u * 10) % 2 ? c : shade(c, 1.12)), 40); g.ball(0, 0.36, 0, 0.035, 0.018, 0.035, shade(c, 0.75), 10, 6); },
  mushroomStool: (g, c = C.red) => { g.lathe([[0.001, 0], [0.15, 0], [0.12, 0.12], [0.11, 0.26], [0.001, 0.27]], C.cream, 22); g.lathe([[0.001, 0.24], [0.24, 0.25], [0.26, 0.3], [0.21, 0.4], [0.1, 0.46], [0.001, 0.47]], c, 28); around(6, (x, z, i) => g.ball(x * 0.17, 0.42, z * 0.17, 0.04, 0.02, 0.04, i % 2 ? C.white : C.cream, 10, 6)); g.ball(0, 0.466, 0, 0.05, 0.014, 0.05, C.white, 12, 6); face(g, 0, 0.15, 0.125, 1.0); },
  toadChair: (g, c = rgb('#86C766')) => { legs(g, 0.34, 0.32, 0.34, WOOD, 0.026); soft(g, 0, 0.32, 0, 0.46, 0.1, 0.44, c, 4); soft(g, 0, 0.4, -0.19, 0.46, 0.42, 0.09, c, 3); for (const s of SIDES) { g.ball(s * 0.14, 0.83, -0.19, 0.07, 0.07, 0.055, c, 12, 9); g.ball(s * 0.14, 0.835, -0.145, 0.04, 0.042, 0.018, C.white, 11, 8); g.ball(s * 0.14, 0.835, -0.13, 0.02, 0.026, 0.01, C.ink, 9, 7); } g.tube((t) => { const a = PI * (1.12 + t * 0.76); return [Math.cos(a) * 0.12, 0.7 + Math.sin(a) * 0.06, -0.142]; }, 0.007, shade(c, 0.45), 12, 6); },
} satisfies Record<string, Draw>;
