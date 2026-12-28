import { M4 } from '../engine/math';
import type { MeshBuilder } from '../engine/meshBuilder';
import { build, C, lit, PI, rgb, shade } from './palette';

export type Who = 'mei' | 'girl';
export type Mood = 'worried' | 'happy' | 'joy';

export const person = (who: Who, mood: Mood): MeshBuilder => build((g) => {
    const mei = who === 'mei', joy = mood === 'joy', hair = mei ? C.silver : C.brown, coat = mei ? C.red : C.yolk, hy = 1.12;
    const curve = (pts: number[][]) => (t: number) => { const n = pts.length - 1, i = Math.min(n - 1, Math.floor(t * n)), f = t * n - i; return pts[i].map((v, k) => v + (pts[i + 1][k] - v) * f); };
    for (const s of [-1, 1]) {
      if (mei) { g.tube((t) => [s * 0.095, 0.05 + t * 0.42, 0], 0.075, C.black, 4, 10); g.ball(s * 0.095, 0.045, 0.035, 0.07, 0.045, 0.115, C.ink, 14, 8); }
      else { g.tube((t) => [s * 0.095, 0.1 + t * 0.35, 0], 0.052, C.skin, 4, 10); g.cyl(s * 0.095, 0.14, 0, 0.062, 0.1, C.white, 0.062, 12); g.ball(s * 0.095, 0.06, 0.035, 0.085, 0.07, 0.13, C.brown, 14, 9); g.cyl(s * 0.095, 0.07, -0.01, 0.075, 0.1, C.brown, 0.075, 12); }
      const arm = joy || (mood === 'happy' && s === 1) ? [[s * 0.17, 0.8, 0], [s * 0.32, 0.86, 0.02], [s * 0.37, 1.12, 0.05]] : mei ? [[s * 0.17, 0.8, 0], [s * 0.27, 0.62, 0.06], [s * 0.06, 0.62, 0.23]] : [[s * 0.17, 0.8, 0], [s * 0.25, 0.63, 0.02], [s * 0.26, 0.46, 0.05]];
      const p = curve(arm);
      g.tube((t) => p(t * (mei ? 0.94 : 0.42)), mei ? 0.062 : 0.068, coat, 8, 10); if (!mei) g.tube((t) => p(0.35 + t * 0.65), 0.04, C.skin, 6, 9);
      g.ball(p(1)[0], p(1)[1], p(1)[2], 0.052, 0.058, 0.052, C.skin, 12, 8);
    }
    if (mei) {
      g.lathe([[0.26, 0.36], [0.245, 0.45], [0.2, 0.66], [0.18, 0.8], [0.12, 0.89], [0.001, 0.92]], (u) => (Math.abs(u - 0.25) < 0.02 ? C.deep : coat), 28); for (let i = 0; i < 4; i++) g.ball(0.03, 0.8 - i * 0.1, 0.19 + i * 0.014, 0.02, 0.02, 0.012, C.gold, 10, 6);
      const cp = joy ? M4.of(M4.move(0.44, 1.16, 0.06), M4.rz(-0.25)) : M4.of(M4.move(0, 0.63, 0.255), M4.rx(-0.12)); g.with(cp, (q) => { q.box(0, -0.13, 0, 0.21, 0.27, 0.018, C.wood); q.box(0, -0.11, 0.012, 0.17, 0.22, 0.008, C.white); q.box(0, 0.11, 0.016, 0.08, 0.035, 0.016, C.gold); for (let i = 0; i < 4; i++) q.box(0, 0.06 - i * 0.042, 0.018, 0.12, 0.008, 0.002, C.red); });
      if (!joy) for (const s of [-1, 1]) if (!(mood === 'happy' && s === 1)) g.ball(s * 0.08, 0.62, 0.28, 0.045, 0.04, 0.03, C.skin, 10, 7);
    } else {
      const den = rgb('#5D5FB4'); g.lathe([[0.15, 0.6], [0.17, 0.78], [0.12, 0.88], [0.001, 0.9]], coat, 24); g.lathe([[0.2, 0.33], [0.195, 0.45], [0.18, 0.6], [0.175, 0.72], [0.14, 0.73]], (_u, v) => (v < 0.24 ? shade(den, 1.35) : den), 28);
      for (const s of [-1, 1]) { g.tube((t) => { const a = t * PI; return [s * 0.09, 0.72 + Math.sin(a) * 0.17, 0.165 * Math.cos(a)]; }, 0.02, den, 12, 6); g.ball(s * 0.09, 0.71, 0.175, 0.02, 0.02, 0.012, C.gold, 10, 6); } g.box(0, 0.54, 0.178, 0.13, 0.1, 0.02, shade(den, 0.88));
    }
    g.cyl(0, 0.84, 0, 0.055, 0.1, C.skin, 0.055, 12); g.ball(0, hy, 0, 0.235, 0.225, 0.215, C.skin, 26, 18);
    for (const s of [-1, 1]) g.ball(s * 0.235, hy - 0.02, 0, 0.032, 0.05, 0.035, C.skin, 10, 7);
    // hair: a cap pushed back, then tufts over the forehead
    g.grid((u, v) => { const a = u * 6.2832, b = v * PI * 0.62, s = Math.sin(b), front = Math.max(0, Math.sin(a)), low = v * front * 0.17; return [0.258 * s * Math.cos(a), hy + 0.03 + 0.24 * Math.cos(b) + low, -0.02 + 0.243 * s * Math.sin(a)]; }, 32, 14, hair);
    const tuft = (x: number, y: number, z: number, r: number, rx: number, ry: number) => g.with(M4.of(M4.move(x, y, z), M4.rz(r)), (q) => q.ball(0, 0, 0, rx, ry, 0.035, hair, 10, 8));
    if (mei) { for (const s of [-1, 1]) { tuft(s * 0.12, hy + 0.15, 0.165, s * 1.0, 0.052, 0.14); tuft(s * 0.225, hy + 0.01, 0.06, s * 0.1, 0.032, 0.14); } g.ball(0, hy + 0.32, -0.03, 0.105, 0.09, 0.105, hair, 16, 10); g.tube((t) => [Math.cos(t * 6.2832) * 0.08, hy + 0.255, -0.03 + Math.sin(t * 6.2832) * 0.08], 0.02, C.red, 18, 7); }
    else {
      [[-0.15, 0.14, 0.13, -0.5, 0.055, 0.1], [-0.07, 0.125, 0.185, -0.2, 0.055, 0.1], [0.02, 0.125, 0.2, 0.12, 0.055, 0.095], [0.1, 0.13, 0.175, 0.35, 0.055, 0.1], [0.17, 0.13, 0.11, 0.6, 0.05, 0.1]].forEach(([x, y, z, r, a, b]) => tuft(x, hy + y, z, r, a, b));
      for (const s of [-1, 1]) { tuft(s * 0.225, hy - 0.06, 0.07, s * 0.08, 0.035, 0.17); g.ball(s * 0.2, hy + 0.24, -0.04, 0.115, 0.11, 0.11, hair, 16, 10); g.with(M4.of(M4.move(s * 0.27, hy + 0.32, -0.04), M4.rz(s * -0.8)), (q) => q.cyl(0, 0, 0, 0.035, 0.12, hair, 0.003, 7)); g.with(M4.of(M4.move(s * 0.3, hy + 0.2, -0.04), M4.rz(s * -1.7)), (q) => q.cyl(0, 0, 0, 0.035, 0.1, hair, 0.003, 7)); }
    }
    // face
    for (const s of [-1, 1]) {
      const x = s * 0.092, z = 0.2;
      if (joy) g.tube((t) => { const a = PI * (0.1 + t * 0.8); return [x + Math.cos(a) * 0.045, hy - 0.035 + Math.sin(a) * 0.04, z + 0.006]; }, 0.011, C.ink, 10, 6);
      else { g.ball(x, hy - 0.015, z - 0.012, 0.04, 0.056, 0.022, C.white, 14, 10); g.ball(x, hy - 0.018, z - 0.001, 0.031, 0.047, 0.017, mei ? rgb('#6B4A36') : rgb('#3B9BD4'), 14, 10); g.ball(x, hy - 0.012, z + 0.009, 0.018, 0.028, 0.009, C.ink, 10, 8); g.ball(x - 0.012, hy + 0.008, z + 0.016, 0.01, 0.013, 0.005, lit(C.white, 1), 8, 6); g.tube((t) => { const a = PI * (0.08 + t * 0.84); return [x + Math.cos(a) * 0.043, hy + Math.sin(a) * 0.042, z + 0.002]; }, 0.0085, C.ink, 10, 6); }
      const bw = mood === 'worried' ? -s * 0.35 : s * 0.12; g.with(M4.of(M4.move(x, hy + 0.082, z - 0.004), M4.rz(bw)), (q) => q.ball(0, 0, 0, 0.04, 0.009, 0.012, mei ? shade(hair, 0.72) : shade(hair, 0.6), 10, 6));
      g.ball(s * 0.145, hy - 0.085, 0.155, 0.035, 0.022, 0.018, C.pink, 10, 7);
      if (mei) g.tube((t) => { const a = t * 6.2832; return [x + Math.cos(a) * 0.066, hy - 0.015 + Math.sin(a) * 0.066, z + 0.022]; }, 0.007, C.gold, 24, 6);
    }
    if (mei) g.tube((t) => [-0.026 + t * 0.052, hy + 0.0, 0.226], 0.007, C.gold, 3, 6);
    g.ball(0, hy - 0.062, 0.213, 0.013, 0.01, 0.01, shade(C.skin, 0.88), 8, 6);
    if (joy) { g.ball(0, hy - 0.118, 0.178, 0.055, 0.044, 0.024, rgb('#7A1D2C'), 16, 10); g.ball(0, hy - 0.138, 0.19, 0.034, 0.02, 0.017, C.pink, 12, 7); }
    else g.tube((t) => { const a = mood === 'worried' ? PI * (0.2 + t * 0.6) : PI * (1.15 + t * 0.7); return [Math.cos(a) * 0.05, hy - (mood === 'worried' ? 0.145 : 0.092) + Math.sin(a) * 0.032, 0.187]; }, 0.009, rgb('#7A2638'), 10, 6);
  });
