// Every model is built from simple shapes. Units are meters. Ground items stand on y = 0; hanging items hang down from y = 0.
const C = Object.fromEntries(Object.entries({
  red: '#E03A2E', deep: '#A92430', gold: '#EDB23C', pale: '#FFE39A', cream: '#FFF3DE', white: '#FFFFFF', ink: '#2B1B3D', wood: '#A06A42', dark: '#6E4630', plank: '#8C5936',
  leaf: '#3E9A5B', moss: '#2C7A50', lime: '#6FBE62', orange: '#FF9A2B', teal: '#2C7F83', roofT: '#2B6277', ochre: '#D9973F', green: '#7FA36B', roofG: '#4C7C46', blue: '#7089C4', trim: '#4E64A4', stone: '#B0899D', pink: '#F7A8A0', jade: '#2FA37C',
  skin: '#F6CDAE', silver: '#D3D0DB', brown: '#6F4028', sky: '#4A6DB5', yolk: '#FFC83D', black: '#33283C', broth: '#EDA33C', noodle: '#FFE4A0'
}).map(([k, v]) => [k, rgb(v)]));
const lit = (c, e) => [...c, e], shade = (c, k) => [c[0] * k, c[1] * k, c[2] * k], mixc = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const PI = Math.PI, build = (fn) => { const g = new Mesh(); fn(g); return g; };
const rope = (g, x, y0, y1, c = C.wood) => g.cyl(x, y1, 0, 0.012, y0 - y1, c, 0.012, 6);

const MODELS = {
  lantern: () => build((g) => {
    rope(g, 0, 0, -0.2);
    g.lathe([[0.001, -0.17], [0.15, -0.17], [0.17, -0.2], [0.17, -0.25], [0.12, -0.27]], C.gold);
    const p = []; for (let i = 0; i <= 14; i++) { const a = i / 14 * PI; p.push([0.13 + 0.3 * Math.sin(a), -0.55 + 0.3 * Math.cos(a)]); }
    g.lathe(p, (u, v) => { const rib = Math.abs(Math.sin(u * PI * 12)) < 0.2 || Math.round(v * 14) % 3 === 0; return lit(mixc(rib ? shade(C.red, 0.78) : C.red, C.orange, Math.sin(v * PI) ** 3 * 0.26), 0.55); }, 48);
    g.lathe([[0.12, -0.83], [0.17, -0.85], [0.17, -0.9], [0.15, -0.93], [0.001, -0.93]], C.gold);
    rope(g, 0, -0.93, -1.04, C.gold); g.ball(0, -1.04, 0, 0.045, 0.045, 0.045, C.gold, 10, 6);
    g.lathe([[0.02, -1.07], [0.05, -1.12], [0.045, -1.3], [0.001, -1.31]], (u) => shade(C.gold, Math.floor(u * 10) % 2 ? 1 : 0.8), 10);
  }),
  goat: () => build((g) => {
    rope(g, 0, 0, -0.2); g.lathe([[0.001, -0.17], [0.11, -0.17], [0.11, -0.25], [0.001, -0.25]], C.gold);
    g.ball(0, -0.6, 0, 0.36, 0.4, 0.32, (u, v) => lit(Math.round(v * 14) % 3 === 0 ? shade(C.cream, 0.88) : C.cream, 0.55), 28, 14);
    for (const s of [-1, 1]) {
      g.tube((t) => { const a = 0.3 + t * 5.4, r = 0.2 * (1 - t * 0.55); return [s * (0.4 + Math.cos(a) * r * -0.9), -0.36 + Math.sin(a) * r, 0.02 + t * 0.12]; }, (t) => 0.075 * (1 - t * 0.6), (u, v) => shade(C.gold, Math.round(v * 24) % 4 === 0 ? 0.75 : 1), 26, 10);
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
    const pts = [[0, -1.24, 0.045], [0, -1.24, -0.045]], tris = [];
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
    const n = 9; for (let i = 0; i < n; i++) g.grid((u, v) => { const drop = (0.3 + 0.1 * Math.sin(u * PI)) * v; return [-1.5 + (i + u) * 3 / n, 1.99 - drop, 0.93 + v * 0.07]; }, 8, 3, i % 2 ? C.white : C.red);
    const bowl = (q, k, rim) => { q.lathe([[0.001, 0], [0.3 * k, 0], [0.32 * k, 0.05 * k], [0.55 * k, 0.24 * k], [0.62 * k, 0.42 * k], [0.57 * k, 0.42 * k], [0.52 * k, 0.33 * k]], C.white, 28); q.lathe([[0.575 * k, 0.26 * k], [0.6 * k, 0.29 * k], [0.625 * k, 0.36 * k], [0.61 * k, 0.37 * k]], rim, 28); q.cyl(0, 0.3 * k, 0, 0.55 * k, 0.04 * k, C.broth, 0.55 * k, 24); };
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
    g.lathe([[0.001, 0.74], [0.6, 0.74], [0.72, 0.725], [0.76, 0.68], [0.79, 0.4], [0.825, 0.22], [0.827, 0.215], [0.84, 0.16]], (u, v) => (v > 0.8 ? C.gold : mixc(C.red, C.deep, (Math.sin(u * 6.283 * 9) + 1) * 0.22 * v)), 72, (a, v) => 1 + Math.sin(a * 9) * 0.045 * Math.max(0, v - 0.5) * 2);
    for (let i = 0; i < 4; i++) g.box(Math.cos(i * PI / 2 + 0.78) * 0.5, 0, Math.sin(i * PI / 2 + 0.78) * 0.5, 0.09, 0.3, 0.09, C.dark);
    g.with(M4.move(0, 0.74, 0), (q) => {
      q.lathe([[0.001, 0], [0.11, 0], [0.17, 0.08], [0.17, 0.15], [0.09, 0.23], [0.05, 0.24], [0.001, 0.25]], C.white, 24); q.ball(0, 0.275, 0, 0.032, 0.032, 0.032, C.red, 10, 7);
      q.tube((t) => [0.13 + t * 0.17, 0.09 + t * t * 0.17, 0], (t) => 0.036 - t * 0.016, C.white, 8, 8); q.tube((t) => { const a = PI * (0.45 + t * 1.1); return [-0.16 + Math.cos(a) * 0.1, 0.125 + Math.sin(a) * 0.08, 0]; }, 0.017, C.white, 12, 7);
    });
    g.with(M4.move(0.38, 0.74, 0.2), (q) => q.lathe([[0.001, 0], [0.04, 0], [0.065, 0.08], [0.05, 0.08], [0.001, 0.06]], C.white, 14)); g.with(M4.move(-0.4, 0.74, 0.15), (q) => q.lathe([[0.001, 0], [0.04, 0], [0.065, 0.08], [0.05, 0.08], [0.001, 0.06]], C.white, 14));
    for (const x of [-1.2, 1.2]) g.with(M4.move(x, 0, 0), (q) => {
      q.lathe([[0.001, 0.5], [0.22, 0.5], [0.25, 0.46], [0.25, 0.41], [0.22, 0.38], [0.001, 0.38]], C.sky, 22);
      for (let i = 0; i < 4; i++) { const a = i * PI / 2 + 0.78; q.tube((t) => [Math.cos(a) * (0.2 - t * 0.05), t * 0.4, Math.sin(a) * (0.2 - t * 0.05)], 0.028, C.wood, 2, 7); }
      q.with(M4.move(0, 0.17, 0), (w) => w.tube((t) => [Math.cos(t * 6.283) * 0.16, 0, Math.sin(t * 6.283) * 0.16], 0.016, C.wood, 16, 6));
    });
  }),
  tree: () => build((g) => {
    g.lathe([[0.001, 0], [0.3, 0], [0.4, 0.34], [0.46, 0.35], [0.47, 0.44], [0.4, 0.45], [0.38, 0.39], [0.001, 0.39]], (u, v) => (v < 0.4 ? C.red : v < 0.82 ? C.deep : C.dark), 26);
    g.tube((t) => [Math.sin(t * 3) * 0.04, 0.35 + t * 0.55, 0], (t) => 0.07 - t * 0.02, C.dark, 8, 8);
    const blobs = [[0, 1.75, 0, 0.36], [0.3, 1.42, 0.12, 0.4], [-0.32, 1.4, 0.06, 0.4], [0.02, 1.36, -0.3, 0.4], [0.04, 1.33, 0.32, 0.38], [0.24, 1.12, -0.2, 0.36], [-0.26, 1.1, -0.18, 0.36], [0.2, 1.08, 0.24, 0.34], [-0.2, 1.06, 0.26, 0.34]];
    const bump = (a, b) => 1 + 0.07 * Math.sin(a * 5) * Math.sin(b * 5);
    blobs.forEach(([x, y, z, r], i) => g.grid((u, v) => { const a = u * 6.2832, b = v * PI, s = Math.sin(b), k = r * bump(a + i, b); return [x + k * s * Math.cos(a), y + k * Math.cos(b) * 0.92, z + k * s * Math.sin(a)]; }, 18, 12, (u, v) => mixc(C.lime, C.moss, Math.min(1, v * 1.25))));
    for (let i = 0; i < 24; i++) { const y = 1 - (i + 0.5) / 24 * 1.75, r = Math.sqrt(1 - Math.min(1, y * y)), a = i * 2.4, q = [Math.cos(a) * r * 0.67, 1.36 + y * 0.62, Math.sin(a) * r * 0.67]; g.ball(...q, 0.085, 0.082, 0.085, lit(C.orange, 0.12), 12, 8); g.ball(q[0], q[1] + 0.08, q[2], 0.045, 0.012, 0.025, C.lime, 8, 5); }
    g.with(M4.move(0, 0.6, 0.07), (q) => { for (const s of [-1, 1]) { q.ball(s * 0.13, 0.02, 0.03, 0.13, 0.075, 0.05, C.gold); q.with(M4.rz(s * 0.5), (w) => w.box(s * 0.04, -0.2, 0.03, 0.06, 0.2, 0.02, shade(C.gold, 0.9))); } q.ball(0, 0.02, 0.05, 0.045, 0.045, 0.04, C.pale, 10, 7); });
  }),
  dragon: () => build((g) => {
    const path = (t) => [-1.45 + t * 3.5, 1.12 + Math.sin(t * PI * 2.6 + 2.7) * 0.36 * (0.6 + t * 0.5), Math.sin(t * PI * 2) * 0.22], rad = (t) => 0.23 * (1 - Math.max(0, t - 0.6) * 1.75);
    g.tube(path, rad, (u, v) => { const under = Math.sin(u * 6.2832) < -0.55; return under ? shade(C.gold, Math.round(v * 72) % 3 ? 1 : 0.8) : (Math.round(u * 14) + Math.round(v * 72)) % 2 ? C.red : mixc(C.red, C.orange, 0.42); }, 72, 14);
    for (let i = 2; i < 24; i++) { const t = i / 25, p = path(t); g.with(M4.of(M4.move(p[0], p[1] + rad(t) * 0.85, p[2]), M4.rz(-0.5)), (q) => q.cyl(0, 0, 0, 0.075 * (1.2 - t), 0.2 * (1.25 - t), C.gold, 0.004, 6)); }
    const end = path(1); for (let i = 0; i < 5; i++) g.with(M4.of(M4.move(...end), M4.rz(-0.7 + i * 0.4)), (q) => q.ball(0, 0.2, 0, 0.065, 0.24, 0.05, i % 2 ? C.jade : shade(C.jade, 1.2), 10, 8));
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
  }),
  // mood: worried, happy, joy. who: mei or girl.
  person: (who, mood) => build((g) => {
    const mei = who === 'mei', joy = mood === 'joy', hair = mei ? C.silver : C.brown, coat = mei ? C.red : C.yolk, hy = 1.12;
    const curve = (pts) => (t) => { const n = pts.length - 1, i = Math.min(n - 1, Math.floor(t * n)), f = t * n - i; return pts[i].map((v, k) => v + (pts[i + 1][k] - v) * f); };
    for (const s of [-1, 1]) {
      if (mei) { g.tube((t) => [s * 0.095, 0.05 + t * 0.42, 0], 0.075, C.black, 4, 10); g.ball(s * 0.095, 0.045, 0.035, 0.07, 0.045, 0.115, C.ink, 14, 8); }
      else { g.tube((t) => [s * 0.095, 0.1 + t * 0.35, 0], 0.052, C.skin, 4, 10); g.cyl(s * 0.095, 0.14, 0, 0.062, 0.1, C.white, 0.062, 12); g.ball(s * 0.095, 0.06, 0.035, 0.085, 0.07, 0.13, C.brown, 14, 9); g.cyl(s * 0.095, 0.07, -0.01, 0.075, 0.1, C.brown, 0.075, 12); }
      const arm = joy || (mood === 'happy' && s === 1) ? [[s * 0.17, 0.8, 0], [s * 0.32, 0.86, 0.02], [s * 0.37, 1.12, 0.05]] : mei ? [[s * 0.17, 0.8, 0], [s * 0.27, 0.62, 0.06], [s * 0.06, 0.62, 0.23]] : [[s * 0.17, 0.8, 0], [s * 0.25, 0.63, 0.02], [s * 0.26, 0.46, 0.05]];
      const p = curve(arm);
      g.tube((t) => p(t * (mei ? 0.94 : 0.42)), mei ? 0.062 : 0.068, coat, 8, 10); if (!mei) g.tube((t) => p(0.35 + t * 0.65), 0.04, C.skin, 6, 9);
      g.ball(...p(1), 0.052, 0.058, 0.052, C.skin, 12, 8);
    }
    if (mei) {
      g.lathe([[0.26, 0.36], [0.245, 0.45], [0.2, 0.66], [0.18, 0.8], [0.12, 0.89], [0.001, 0.92]], (u) => (Math.abs(u - 0.25) < 0.02 ? C.deep : coat), 28); for (let i = 0; i < 4; i++) g.ball(0.03, 0.8 - i * 0.1, 0.19 + i * 0.014, 0.02, 0.02, 0.012, C.gold, 10, 6);
      const cp = joy ? M4.of(M4.move(0.44, 1.16, 0.06), M4.rz(-0.25)) : M4.of(M4.move(0, 0.63, 0.255), M4.rx(-0.12)); g.with(cp, (q) => { q.box(0, -0.13, 0, 0.21, 0.27, 0.018, C.wood); q.box(0, -0.11, 0.012, 0.17, 0.22, 0.008, C.white); q.box(0, 0.11, 0.016, 0.08, 0.035, 0.016, C.gold); for (let i = 0; i < 4; i++) q.box(0, 0.06 - i * 0.042, 0.018, 0.12, 0.008, 0.002, C.red); });
      if (!joy) for (const s of [-1, 1]) if (!(mood === 'happy' && s === 1)) g.ball(s * 0.08, 0.62, 0.28, 0.045, 0.04, 0.03, C.skin, 10, 7);
    } else {
      const den = rgb('#5D5FB4'); g.lathe([[0.15, 0.6], [0.17, 0.78], [0.12, 0.88], [0.001, 0.9]], coat, 24); g.lathe([[0.2, 0.33], [0.195, 0.45], [0.18, 0.6], [0.175, 0.72], [0.14, 0.73]], (u, v) => (v < 0.24 ? shade(den, 1.35) : den), 28);
      for (const s of [-1, 1]) { g.tube((t) => { const a = t * PI; return [s * 0.09, 0.72 + Math.sin(a) * 0.17, 0.165 * Math.cos(a)]; }, 0.02, den, 12, 6); g.ball(s * 0.09, 0.71, 0.175, 0.02, 0.02, 0.012, C.gold, 10, 6); } g.box(0, 0.54, 0.178, 0.13, 0.1, 0.02, shade(den, 0.88));
    }
    g.cyl(0, 0.84, 0, 0.055, 0.1, C.skin, 0.055, 12); g.ball(0, hy, 0, 0.235, 0.225, 0.215, C.skin, 26, 18);
    for (const s of [-1, 1]) g.ball(s * 0.235, hy - 0.02, 0, 0.032, 0.05, 0.035, C.skin, 10, 7);
    // hair: a cap pushed back, then tufts over the forehead
    g.grid((u, v) => { const a = u * 6.2832, b = v * PI * 0.62, s = Math.sin(b), front = Math.max(0, Math.sin(a)), low = v * front * 0.17; return [0.258 * s * Math.cos(a), hy + 0.03 + 0.24 * Math.cos(b) + low, -0.02 + 0.243 * s * Math.sin(a)]; }, 32, 14, hair);
    const tuft = (x, y, z, r, rx, ry) => g.with(M4.of(M4.move(x, y, z), M4.rz(r)), (q) => q.ball(0, 0, 0, rx, ry, 0.035, hair, 10, 8));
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
  })
};

// One shop: painted front, solid walls, a real roof and the parts that stick out.
const SHOPS = {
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
function roof(g, w, h, c) {
  const W = w + 0.5, rise = 1.35, deep = 2.1, n = Math.round(W * 3.4);
  g.with(M4.move(0, h, -1.3), (q) => {
    q.grid((u, v) => { const s = Math.abs(v - 0.5) * 2, y = rise * Math.pow(1 - s, 1.5) - 0.08 + 0.1 * Math.pow(s, 6), pinch = 1 - 0.09 * (1 - s); return [(u - 0.5) * W * pinch, y + Math.abs(Math.sin(u * PI * n)) * 0.09, (v - 0.5) * 2 * deep]; }, n * 6, 26, (u, v) => shade(c, (Math.round(v * 26) % 3 === 0 ? 0.76 : 1) * (0.9 + 0.12 * Math.abs(Math.sin(u * PI * n)))));
    q.tube((t) => [(t - 0.5) * W * 0.95, rise + 0.03, 0], 0.1, shade(c, 0.72), 10, 8); for (const s of [-1, 1]) q.ball(s * W * 0.475, rise + 0.08, 0, 0.15, 0.17, 0.13, C.gold, 12, 8);
    q.box(0, -0.2, 0, w + 0.16, 0.16, deep * 2 - 0.35, C.dark);
    for (const s of [-1, 1]) q.add([[s * w * 0.46, -0.1, -deep * 0.85], [s * w * 0.46, -0.1, deep * 0.85], [s * w * 0.455, rise * 0.9, 0], [s * w * 0.45, -0.1, deep * 0.4]], [[0, 1, 2]], shade(c, 0.6), true);
  });
}
function cap(g, w, h, c) { g.box(0, h - 0.02, -1.35, w + 0.24, 0.34, 3.2, c); g.box(0, h + 0.3, -1.35, w + 0.06, 0.2, 3.0, shade(c, 1.14)); }
function awning(g, x, y, w, out, color, n = 5) {
  for (let i = 0; i < n; i++) { const a = x - w / 2 + i * w / n, d = w / n; g.grid((u, v) => (v < 0.7 ? [a + u * d, y - v / 0.7 * out * 0.42, 0.03 + v / 0.7 * out] : [a + u * d, y - out * 0.42 - (v - 0.7) / 0.3 * (0.1 + 0.1 * Math.sin(u * PI)), out + 0.03]), 6, 10, color(i)); }
}
