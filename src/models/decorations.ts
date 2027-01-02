import { M4 } from '../engine/math';
import type { MeshBuilder, Rgb } from '../engine/meshBuilder';
import { LOOK, of } from '../engine/surfaces';
import { build, C, lit, mixc, PI, rgb, rope, shade } from './palette';

const SILK = of('velvet', C.red);
// Units are meters. Ground items stand on y = 0; hanging items hang down from y = 0. Shapes are the prototype's.
export const DECORATION_MODELS = {
  lantern: () => build((g) => {
    g.base = 'cloth';
    rope(g, 0, 0, -0.2);
    g.lathe([[0.001, -0.17], [0.15, -0.17], [0.17, -0.2], [0.17, -0.25], [0.12, -0.27]], C.gold);
    const p: number[][] = []; for (let i = 0; i <= 14; i++) { const a = i / 14 * PI; p.push([0.13 + 0.3 * Math.sin(a), -0.55 + 0.3 * Math.cos(a)]); }
    g.lathe(p, (u, v) => { const rib = Math.abs(Math.sin(u * PI * 12)) < 0.2 || Math.round(v * 14) % 3 === 0; return lit(mixc(rib ? shade(C.red, 0.78) : C.red, C.orange, Math.sin(v * PI) ** 3 * 0.26), 0.55); }, 48);
    g.lathe([[0.12, -0.83], [0.17, -0.85], [0.17, -0.9], [0.15, -0.93], [0.001, -0.93]], C.gold);
    rope(g, 0, -0.93, -1.04, C.gold); g.ball(0, -1.04, 0, 0.045, 0.045, 0.045, C.gold, 10, 6);
    g.lathe([[0.02, -1.07], [0.05, -1.12], [0.045, -1.3], [0.001, -1.31]], (u) => shade(C.gold, Math.floor(u * 10) % 2 ? 1 : 0.8), 10);
  }),
  goat: () => build((g) => {
    g.base = 'cloth';
    rope(g, 0, 0, -0.2); g.lathe([[0.001, -0.17], [0.11, -0.17], [0.11, -0.25], [0.001, -0.25]], C.gold);
    g.ball(0, -0.6, 0, 0.36, 0.4, 0.32, (_u, v) => lit(Math.round(v * 14) % 3 === 0 ? shade(C.cream, 0.88) : C.cream, 0.55), 28, 14);
    for (const s of [-1, 1]) {
      g.tube((t) => { const a = 0.3 + t * 5.4, r = 0.2 * (1 - t * 0.55); return [s * (0.4 + Math.cos(a) * r * -0.9), -0.36 + Math.sin(a) * r, 0.02 + t * 0.12]; }, (t) => 0.075 * (1 - t * 0.6), (_u, v) => shade(C.gold, Math.round(v * 24) % 4 === 0 ? 0.75 : 1), 26, 10);
      g.with(M4.of(M4.move(s * 0.42, -0.62, 0), M4.rz(s * -0.5)), (q) => { q.ball(0, 0, 0, 0.17, 0.075, 0.05, C.cream); q.ball(0.01 * s, 0, 0.035, 0.12, 0.045, 0.03, C.pink); });
      g.ball(s * 0.14, -0.56, 0.285, 0.05, 0.062, 0.03, C.ink, 12, 8); g.ball(s * 0.14 - 0.016, -0.538, 0.312, 0.017, 0.02, 0.01, lit(C.white, 1), 8, 6);
      g.ball(s * 0.21, -0.69, 0.225, 0.062, 0.05, 0.03, C.pink, 12, 8);
    }
    g.ball(0, -0.665, 0.32, 0.04, 0.025, 0.02, rgb('#E8766A'), 10, 6);
    g.tube((t) => { const a = PI * (1.12 + t * 0.76); return [Math.cos(a) * 0.075, -0.69 + Math.sin(a) * 0.045, 0.315]; }, 0.009, C.ink, 10, 6);
    g.lathe([[0.001, -0.97], [0.09, -0.97], [0.09, -1.04], [0.001, -1.04]], C.gold); g.lathe([[0.05, -1.04], [0.07, -1.1], [0.001, -1.26]], C.red, 8);
  }),
  crackers: () => build((g) => {
    rope(g, 0, 0, -1.2);
    for (let i = 0; i < 5; i++) for (const s of [-1, 1]) g.with(M4.of(M4.move(s * 0.02, -0.16 - i * 0.2, i % 2 * 0.03), M4.ry(i * 0.5), M4.rz(s * 0.62)), (q) => { q.cyl(0, -0.24, 0, 0.055, 0.24, i % 2 ? C.red : shade(C.red, 0.86)); q.cyl(0, -0.24, 0, 0.06, 0.04, C.gold); q.cyl(0, -0.05, 0, 0.06, 0.03, C.gold); });
    const pts = [[0, -1.24, 0.045], [0, -1.24, -0.045]], tris: number[][] = [];
    for (let i = 0; i < 10; i++) { const a = PI / 2 + i * PI / 5, r = i % 2 ? 0.055 : 0.13; pts.push([Math.cos(a) * r, -1.24 + Math.sin(a) * r, 0]); }
    for (let i = 0; i < 10; i++) { const a = 2 + i, b = 2 + (i + 1) % 10; tris.push([0, a, b], [1, b, a]); }
    g.add(pts, tris, lit(C.gold, 0.3), true);
  }),
  ramen: () => build((g) => {
    for (const x of [-1.25, 1.25]) for (const z of [-0.45, 0.45]) g.box(x, 0, z, 0.12, 2.0, 0.12, C.dark);
    for (let i = 0; i < 9; i++) g.box(-1.16 + i * 0.29, 0.06, 0.47, 0.27, 0.76, 0.05, shade(C.plank, i % 2 ? 1 : 0.9));
    g.box(0, 0.06, 0, 2.5, 0.76, 0.86, C.plank); g.box(0, 0.82, 0.05, 2.86, 0.1, 1.16, C.wood);
    g.box(0, 0.92, -0.46, 2.4, 1.05, 0.05, lit(C.pale, 0.5));
    g.grid((u, v) => [-1.6 + u * 3.2, 2.36 - Math.abs(v - 0.5) * 0.76 + Math.abs(Math.sin(u * PI * 14)) * 0.025, -0.95 + v * 1.9], 56, 8, (u) => shade(C.wood, Math.floor(u * 14) % 2 ? 0.92 : 1.04));
    const n = 9; for (let i = 0; i < n; i++) g.grid((u, v) => { const drop = (0.3 + 0.1 * Math.sin(u * PI)) * v; return [-1.5 + (i + u) * 3 / n, 1.99 - drop, 0.93 + v * 0.07]; }, 8, 3, of('cloth', i % 2 ? C.white : C.red));
    const bowl = (all: MeshBuilder, k: number, rim: Rgb) => all.using('gloss', (q) => { q.lathe([[0.001, 0], [0.3 * k, 0], [0.32 * k, 0.05 * k], [0.55 * k, 0.24 * k], [0.62 * k, 0.42 * k], [0.57 * k, 0.42 * k], [0.52 * k, 0.33 * k]], C.white, 28); q.lathe([[0.575 * k, 0.26 * k], [0.6 * k, 0.29 * k], [0.625 * k, 0.36 * k], [0.61 * k, 0.37 * k]], rim, 28); q.cyl(0, 0.3 * k, 0, 0.55 * k, 0.04 * k, C.broth, 0.55 * k, 24); });
    g.with(M4.of(M4.move(0, 2.33, 0.02), M4.rx(0.36)), (q) => {
      bowl(q, 1.15, C.red); q.ball(0, 0.36, 0, 0.6, 0.12, 0.6, C.broth, 24, 10); q.m = M4.mul(q.m, M4.move(0, 0.055, 0));
      for (let i = 0; i < 8; i++) q.tube((t) => [-0.5 + t * 0.85, 0.42 + Math.sin(t * PI) * 0.045 + Math.sin(t * 14 + i) * 0.025, -0.36 + i * 0.095 + Math.sin(t * 9 + i * 2) * 0.04], 0.028, C.noodle, 26, 6);
      q.ball(0.3, 0.46, 0.18, 0.17, 0.07, 0.14, C.white); q.ball(0.3, 0.51, 0.18, 0.08, 0.04, 0.07, C.orange); q.ball(-0.28, 0.45, 0.3, 0.13, 0.03, 0.12, C.white); q.ball(-0.28, 0.47, 0.3, 0.06, 0.02, 0.05, C.pink);
      for (let i = 0; i < 9; i++) q.cyl(-0.05 + Math.cos(i * 2.4) * 0.16, 0.45, -0.05 + Math.sin(i * 2.4) * 0.16, 0.03, 0.03, C.lime, 0.03, 8);
      for (const z of [-0.06, 0.08]) q.tube((t) => [-0.15 - t * 0.75, 0.42 + t * 0.75, z - 0.2 - t * 0.1], 0.026, C.dark, 3, 7);
    });
    for (const x of [-0.75, 0, 0.75]) g.with(M4.move(x, 0.92, 0.32), (q) => bowl(q, 0.27, C.sky));
  }),
  table: () => build((g) => {
    g.lathe([[0.001, 0.74], [0.6, 0.74], [0.72, 0.725], [0.76, 0.68], [0.79, 0.4], [0.825, 0.22], [0.827, 0.215], [0.84, 0.16]], (u, v) => (v > 0.8 ? C.gold : mixc(SILK, C.deep, (Math.sin(u * 6.283 * 9) + 1) * 0.22 * v)), 72, (a, v) => 1 + Math.sin(a * 9) * 0.045 * Math.max(0, v - 0.5) * 2);
    for (let i = 0; i < 4; i++) g.box(Math.cos(i * PI / 2 + 0.78) * 0.5, 0, Math.sin(i * PI / 2 + 0.78) * 0.5, 0.09, 0.3, 0.09, C.dark);
    g.base = 'gloss'; // the teapot and the cups
    g.with(M4.move(0, 0.74, 0), (q) => {
      q.lathe([[0.001, 0], [0.11, 0], [0.17, 0.08], [0.17, 0.15], [0.09, 0.23], [0.05, 0.24], [0.001, 0.25]], C.white, 24); q.ball(0, 0.275, 0, 0.032, 0.032, 0.032, C.red, 10, 7);
      q.tube((t) => [0.13 + t * 0.17, 0.09 + t * t * 0.17, 0], (t) => 0.036 - t * 0.016, C.white, 8, 8); q.tube((t) => { const a = PI * (0.45 + t * 1.1); return [-0.16 + Math.cos(a) * 0.1, 0.125 + Math.sin(a) * 0.08, 0]; }, 0.017, C.white, 12, 7);
    });
    g.with(M4.move(0.38, 0.74, 0.2), (q) => q.lathe([[0.001, 0], [0.04, 0], [0.065, 0.08], [0.05, 0.08], [0.001, 0.06]], C.white, 14)); g.with(M4.move(-0.4, 0.74, 0.15), (q) => q.lathe([[0.001, 0], [0.04, 0], [0.065, 0.08], [0.05, 0.08], [0.001, 0.06]], C.white, 14));
    for (const x of [-1.2, 1.2]) g.with(M4.move(x, 0, 0), (q) => {
      q.lathe([[0.001, 0.5], [0.22, 0.5], [0.25, 0.46], [0.25, 0.41], [0.22, 0.38], [0.001, 0.38]], of('velvet', C.sky), 22);
      for (let i = 0; i < 4; i++) { const a = i * PI / 2 + 0.78; q.tube((t) => [Math.cos(a) * (0.2 - t * 0.05), t * 0.4, Math.sin(a) * (0.2 - t * 0.05)], 0.028, C.wood, 2, 7); }
      q.with(M4.move(0, 0.17, 0), (w) => w.tube((t) => [Math.cos(t * 6.283) * 0.16, 0, Math.sin(t * 6.283) * 0.16], 0.016, C.wood, 16, 6));
    });
  }),
  tree: () => build((g) => {
    g.lathe([[0.001, 0], [0.3, 0], [0.4, 0.34], [0.46, 0.35], [0.47, 0.44], [0.4, 0.45], [0.38, 0.39], [0.001, 0.39]], (_u, v) => of('gloss', v < 0.4 ? C.red : v < 0.82 ? C.deep : C.dark), 26);
    g.tube((t) => [Math.sin(t * 3) * 0.04, 0.35 + t * 0.55, 0], (t) => 0.07 - t * 0.02, C.dark, 8, 8);
    const blobs = [[0, 1.75, 0, 0.36], [0.3, 1.42, 0.12, 0.4], [-0.32, 1.4, 0.06, 0.4], [0.02, 1.36, -0.3, 0.4], [0.04, 1.33, 0.32, 0.38], [0.24, 1.12, -0.2, 0.36], [-0.26, 1.1, -0.18, 0.36], [0.2, 1.08, 0.24, 0.34], [-0.2, 1.06, 0.26, 0.34]];
    const bump = (a: number, b: number) => 1 + 0.07 * Math.sin(a * 5) * Math.sin(b * 5);
    if (LOOK.rich) blobs.forEach(([x, y, z, r], i) => g.ball(x, y, z, r, r * 0.92, r, i % 3 ? C.leaf : C.lime));
    else blobs.forEach(([x, y, z, r], i) => g.grid((u, v) => { const a = u * 6.2832, b = v * PI, s = Math.sin(b), k = r * bump(a + i, b); return [x + k * s * Math.cos(a), y + k * Math.cos(b) * 0.92, z + k * s * Math.sin(a)]; }, 18, 12, (_u, v) => mixc(C.lime, C.moss, Math.min(1, v * 1.25))));
    for (let i = 0; i < 24; i++) { const y = 1 - (i + 0.5) / 24 * 1.75, r = Math.sqrt(1 - Math.min(1, y * y)), a = i * 2.4, q = [Math.cos(a) * r * 0.67, 1.36 + y * 0.62, Math.sin(a) * r * 0.67]; g.ball(q[0], q[1], q[2], 0.085, 0.082, 0.085, lit(of('gloss', C.orange), 0.12), 12, 8); g.ball(q[0], q[1] + 0.08, q[2], 0.045, 0.012, 0.025, C.lime, 8, 5); }
    g.with(M4.move(0, 0.6, 0.07), (q) => { for (const s of [-1, 1]) { q.ball(s * 0.13, 0.02, 0.03, 0.13, 0.075, 0.05, C.gold); q.with(M4.rz(s * 0.5), (w) => w.box(s * 0.04, -0.2, 0.03, 0.06, 0.2, 0.02, shade(C.gold, 0.9))); } q.ball(0, 0.02, 0.05, 0.045, 0.045, 0.04, C.pale, 10, 7); });
  }),
  dragon: () => build((g) => {
    g.base = 'velvet';
    const path = (t: number) => [-1.45 + t * 3.5, 1.12 + Math.sin(t * PI * 2.6 + 2.7) * 0.36 * (0.6 + t * 0.5), Math.sin(t * PI * 2) * 0.22], rad = (t: number) => 0.23 * (1 - Math.max(0, t - 0.6) * 1.75);
    g.tube(path, rad, (u, v) => { const under = Math.sin(u * 6.2832) < -0.55; return under ? shade(C.gold, Math.round(v * 72) % 3 ? 1 : 0.8) : (Math.round(u * 14) + Math.round(v * 72)) % 2 ? C.red : mixc(C.red, C.orange, 0.42); }, 72, 14);
    for (let i = 2; i < 24; i++) { const t = i / 25, p = path(t); g.with(M4.of(M4.move(p[0], p[1] + rad(t) * 0.85, p[2]), M4.rz(-0.5)), (q) => q.cyl(0, 0, 0, 0.075 * (1.2 - t), 0.2 * (1.25 - t), C.gold, 0.004, 6)); }
    const end = path(1); for (let i = 0; i < 5; i++) g.with(M4.of(M4.move(end[0], end[1], end[2]), M4.rz(-0.7 + i * 0.4)), (q) => q.ball(0, 0.2, 0, 0.065, 0.24, 0.05, i % 2 ? C.jade : shade(C.jade, 1.2), 10, 8));
    for (const t of [0.1, 0.36, 0.63, 0.86]) { const p = path(t); g.cyl(p[0], 0, p[2], 0.035, p[1] - rad(t) * 0.7, C.wood, 0.035, 8); }
    g.with(M4.of(M4.move(-1.62, 1.42, 0), M4.scale(1.12)), (q) => {
      for (let i = 0; i < 13; i++) { const a = i / 13 * 6.2832; q.with(M4.of(M4.move(0.2, 0, 0), M4.rx(a), M4.rz(-0.75)), (w) => w.ball(0, 0.32, 0, 0.07, 0.17, 0.05, i % 2 ? C.jade : shade(C.jade, 1.22), 10, 7)); }
      q.ball(0.06, 0.03, 0, 0.31, 0.27, 0.28, C.red, 20, 14); q.ball(-0.3, -0.04, 0, 0.25, 0.13, 0.2, C.red, 18, 12); q.ball(-0.22, -0.23, 0, 0.23, 0.07, 0.16, C.deep, 16, 10); q.ball(-0.24, -0.155, 0, 0.2, 0.05, 0.13, rgb('#7A1D2C'), 14, 8); q.ball(-0.28, -0.15, 0, 0.17, 0.028, 0.07, C.pink, 12, 7);
      for (let i = 0; i < 5; i++) for (const s of [-1, 1]) { q.with(M4.of(M4.move(-0.46 + i * 0.08, -0.09, s * (0.09 + i * 0.022)), M4.rx(PI)), (w) => w.cyl(0, 0, 0, 0.024, i === 1 ? 0.12 : 0.07, C.white, 0.003, 7)); if (i < 4) q.cyl(-0.4 + i * 0.08, -0.2, s * (0.08 + i * 0.02), 0.02, 0.055, C.white, 0.003, 7); }
      for (const s of [-1, 1]) {
        q.ball(-0.5, 0.03, s * 0.085, 0.07, 0.06, 0.065, shade(C.red, 1.12), 12, 8); q.ball(-0.12, 0.2, s * 0.15, 0.1, 0.11, 0.08, C.white, 14, 10); q.ball(-0.175, 0.205, s * 0.185, 0.05, 0.066, 0.05, C.ink, 12, 8); q.ball(-0.2, 0.235, s * 0.22, 0.017, 0.02, 0.017, lit(C.white, 1), 8, 6);
        q.with(M4.of(M4.move(-0.1, 0.32, s * 0.15), M4.rz(0.35)), (w) => w.ball(0, 0, 0, 0.14, 0.042, 0.06, C.gold, 12, 7));
        q.tube((t) => [0.08 + t * 0.32, 0.24 + t * 0.42 - t * t * 0.08, s * (0.12 + t * 0.16)], (t) => 0.045 * (1 - t * 0.75), C.gold, 12, 8); q.tube((t) => [0.2 + t * 0.02, 0.4 + t * 0.18, s * (0.18 + t * 0.1)], (t) => 0.03 * (1 - t * 0.8), C.gold, 6, 7);
        q.tube((t) => [-0.5 - Math.sin(t * 3) * 0.22, -0.01 - t * 0.12 + Math.sin(t * 5) * 0.09, s * (0.12 + t * 0.26)], (t) => 0.018 * (1 - t * 0.7), C.gold, 16, 6);
        q.ball(0.14, 0.12, s * 0.3, 0.05, 0.12, 0.05, C.red, 10, 7);
      }
      for (let i = 0; i < 5; i++) q.with(M4.of(M4.move(-0.3 + i * 0.05, -0.28, (i - 2) * 0.055), M4.rx(PI)), (w) => w.cyl(0, 0, 0, 0.04, 0.17, C.jade, 0.004, 7));
    });
  })
};
