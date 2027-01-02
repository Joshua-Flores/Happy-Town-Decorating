import { M4 } from '../engine/math';
import type { MeshBuilder, Rgb } from '../engine/meshBuilder';
import { of } from '../engine/surfaces';
import { rgb } from './palette';

// Flowers with petals, and what grows in the grass by itself.
const rnd = (n: number) => { const v = Math.sin(n * 127.1 + 11.7) * 43758.5; return v - Math.floor(v); };
const TAU = Math.PI * 2, HEART = of('petal', rgb('#F2B632')), STEM = of('foliage', rgb('#5C9440')), CLOVER = of('foliage', rgb('#5E9E48'));
const WHITE = of('petal', rgb('#FFFDF6')), YELLOW = of('petal', rgb('#FFD23F')), LILAC = of('petal', rgb('#B795E4'));

/** One flower, seen from above or a little from the side. White ones are daisies, with many thin petals. `long` is a petal, in meters. */
export function blossom(g: MeshBuilder, x: number, y: number, z: number, seed: number, color: Rgb, long: number): void {
  const daisy = Math.min(...color.slice(0, 3)) > 0.9, n = daisy ? 10 : 5 + Math.floor(rnd(seed + 3) * 2), lean = 0.15 + rnd(seed + 5) * 0.3, from = rnd(seed + 7) * TAU;
  g.with(M4.of(M4.move(x, y, z), M4.ry(from), M4.rx(lean)), (q) => {
    for (let i = 0; i < n; i++) { const a = (i / n) * TAU, out = [Math.cos(a), 0, Math.sin(a)]; q.leaf([out[0] * long * 0.12, 0, out[2] * long * 0.12], [0, 1, 0], [out[0], 0.28, out[2]], long * (0.92 + rnd(seed + i) * 0.16), long * (daisy ? 0.34 : 0.82), color, 0.94 + rnd(seed + i * 3) * 0.1, true); }
    q.ball(0, long * 0.06, 0, long * 0.27, long * 0.17, long * 0.27, HEART, 8, 5);
  });
}

/** A few flowers of one kind close together, or some clover. */
export function wild(g: MeshBuilder, x: number, z: number, seed: number): void {
  const kind = rnd(seed), many = 2 + Math.floor(rnd(seed + 1) * 4);
  for (let i = 0; i < many; i++) {
    const a = rnd(seed + i * 5) * TAU, r = 0.06 + rnd(seed + i * 7) * 0.22, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r;
    if (kind > 0.66) { // three round leaves
      const size = 0.055 + rnd(seed + i) * 0.035, turn = rnd(seed + i * 9) * TAU;
      for (let k = 0; k < 3; k++) { const b = turn + (k / 3) * TAU; g.leaf([px, 0.035 + i * 0.006, pz], [0, 1, 0], [Math.cos(b), 0.25, Math.sin(b)], size, size * 1.05, CLOVER, 0.9 + rnd(seed + i + k) * 0.25, true); }
      continue;
    }
    const high = 0.1 + rnd(seed + i * 11) * 0.09;
    g.leaf([px - 0.004, 0, pz], [0, 0, 1], [0.03, 1, 0], high, 0.014, STEM, 1, true); g.leaf([px, 0, pz - 0.004], [1, 0, 0], [0.03, 1, 0], high, 0.014, STEM, 1, true);
    for (const s of [0, 2.2, 4.1]) g.leaf([px, 0.005, pz], [0, 1, 0], [Math.cos(a + s), 0.5, Math.sin(a + s)], 0.085, 0.03, STEM, 1, true);
    blossom(g, px + 0.03 * high, high, pz, seed + i, kind < 0.36 ? WHITE : kind < 0.53 ? YELLOW : LILAC, 0.046 + rnd(seed + i * 13) * 0.014);
  }
}
