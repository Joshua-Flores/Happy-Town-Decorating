import { M4, V, type Vec3 } from '../engine/math';
import type { MeshBuilder, Rgb } from '../engine/meshBuilder';
import { of } from '../engine/surfaces';
import { C, lit, mixc, PI, rgb } from './palette';
import type { TownModel } from './town';

// The machine that makes the ice smooth, built like a real one: a big white tank with a round nose in front, a blue body, and the seat all the way in the back. Its nose is at +z, and y = 0 is what its wheels stand on.
const TAU = PI * 2, SIDES = [-1, 1], WHITE = rgb('#FFF8EE'), RED = of('gloss', rgb('#D8434F')), DARK = rgb('#3B3650'), GREY = of('metal', rgb('#8F8BA3'));
const SHELL = of('gloss', rgb('#FBFAF8')), SHELL_LOW = of('gloss', rgb('#D9E6F2')), SEAM = rgb('#A9AEC4'), BLUE = of('gloss', rgb('#2C49B8')), BLUE_LOW = of('gloss', rgb('#1F3389')), NAVY = of('gloss', rgb('#1B2A6B')), STEEL = of('steel', rgb('#C9CEDB')), RUBBER = of('leather', rgb('#2A2838')), LEATHER = of('leather', rgb('#3A3748')), CLOTH = of('cloth', rgb('#8C8578')), ORANGE = lit(rgb('#FF9A3C'), 0.5);

/** In meters: how far its nose is from the middle, its wheels, where she sits, and where the panda sits. */
export const ZAMBONI = { nose: 2.42, wheel: { r: 0.4, front: { x: 0.8, z: 1.28 }, back: { x: 0.9, z: -0.82 } }, seat: [0, 1.36, -1.2] as Vec3, panda: [0.42, 1.9, 0.5] as Vec3 };
/** The part that cleans, behind the back wheels. Only the ice under this gets clean: from the blade in front to the end of the cloth, and `half` to each side. */
export const WASHER = { from: -2.62, to: -1.66, half: 1.4 };

type Paint = Rgb | ((p: Vec3) => Rgb);
/** A skin over rings with equally many points, closed at both ends. The ends keep their sharp edge. */
function loft(g: MeshBuilder, rings: Vec3[][], paint: Paint, flat = false): void {
  const n = rings[0].length, last = rings.length - 1, pts = rings.flat(), tris: number[][] = [];
  for (let j = 0; j < last; j++) for (let i = 0; i < n; i++) { const k = (i + 1) % n, a = j * n + i, b = j * n + k, c = a + n, d = b + n; tris.push([a, b, d], [a, d, c]); }
  for (const end of [0, last]) {
    const ring = rings[end], mid = ring.reduce<Vec3>((s, p) => [s[0] + p[0] / n, s[1] + p[1] / n, s[2] + p[2] / n], [0, 0, 0]), other = rings[end ? last - 1 : 1][0], away = V.mul(V.norm(V.sub(ring[0], other)), 0.0011), at = pts.length;
    pts.push(...ring.map((p) => V.add(p, away)), V.add(mid, away));
    for (let i = 0; i < n; i++) { const k = (i + 1) % n; tris.push(end ? [at + i, at + k, at + n] : [at + k, at + i, at + n]); }
  }
  g.add(pts, tris, typeof paint === 'function' ? (i) => paint(pts[i]) : paint, flat);
}
/** A box with round edges. `y` is its bottom. */
function soft(g: MeshBuilder, x: number, y: number, z: number, w: number, h: number, d: number, r: number, paint: Paint): void {
  const ring = (inset: number, at: number): Vec3[] => [0, 1, 2, 3].flatMap((c) => [0, 0.5, 1].map((k): Vec3 => {
    const a = (c + k) * (PI / 2), sx = c === 0 || c === 3 ? 1 : -1, sy = c < 2 ? 1 : -1;
    return [x + sx * (w / 2 - r) + Math.cos(a) * (r - inset), y + h / 2 + sy * (h / 2 - r) + Math.sin(a) * (r - inset), at];
  }));
  const ends = [0, 0.5, 1].map((k) => [r * 0.96 * (1 - Math.sin(k * PI / 2)), r * (1 - Math.cos(k * PI / 2))]);
  loft(g, [...ends.map(([i, o]) => ring(i, z - d / 2 + o)), ...[...ends].reverse().map(([i, o]) => ring(i, z + d / 2 - o))], paint);
}
/** A flat shape seen from the side, `list` is [z, y], from x to x + wide. */
const side = (g: MeshBuilder, x: number, wide: number, list: [number, number][], paint: Paint): void => loft(g, [x, x + wide].map((q) => list.map(([z, y]): Vec3 => [q, y, z])), paint, true);
const fromTo = (a: Vec3, b: Vec3) => (t: number): Vec3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const step = (from: number, to: number, v: number) => { const t = Math.max(0, Math.min(1, (v - from) / (to - from))); return t * t * (3 - 2 * t); };

/** The tank: how high it is on top and at the bottom, and half as wide, at every z. In front it comes down in a big round nose. */
const TANK = { back: -0.34, bend: 1.2, front: 2.42, half: 1.08 };
const topOf = (z: number): number => { const k = Math.max(0, (z - TANK.bend) / (TANK.front - TANK.bend)); return 0.66 + (1.2 - 0.05 * step(0, TANK.bend, z)) * Math.max(0, 1 - k ** 2.5) ** 0.62; };
const lowOf = (z: number): number => 1.0 - 0.38 * step(1.45, 1.75, z);
const halfOf = (z: number): number => TANK.half - 0.1 * step(1.5, 2.42, z);
/** One slice of the tank, from its left edge over the top to its right edge. */
function slice(z: number, out = 0): Vec3[] {
  const top = topOf(z) + out, low = lowOf(z), w = halfOf(z) + out, r = Math.min(0.2, (top - low) * 0.5), all: [number, number][] = [[-w, low], [-w, low + (top - r - low) * 0.5]];
  for (let i = 0; i <= 5; i++) { const a = PI - (i / 5) * (PI / 2); all.push([-w + r + Math.cos(a) * r, top - r + Math.sin(a) * r]); }
  for (const k of [-0.5, 0, 0.5]) all.push([k * (w - r) * 1.1, top + 0.035 * (1 - k * k * 2)]);
  for (let i = 0; i <= 5; i++) { const a = PI / 2 - (i / 5) * (PI / 2); all.push([w - r + Math.cos(a) * r, top - r + Math.sin(a) * r]); }
  all.push([w, low + (top - r - low) * 0.5], [w, low]);
  // The back leans towards her.
  const lean = Math.max(0, 1 - (z - TANK.back) / 0.5) * 0.32;
  return all.map(([x, y]): Vec3 => [x, y, z - (top - y) * lean]);
}

export function zamboni(g: MeshBuilder): void {
  const { seat: [, high, back], wheel: { r, front, back: rear } } = ZAMBONI, blue = (p: Vec3) => mixc(BLUE_LOW, BLUE, step(0.25, 0.8, p[1])), shell = (p: Vec3) => mixc(SHELL_LOW, SHELL, step(0.6, 1.5, p[1]));
  // ---------- the tank for the snow ----------
  const zs = [TANK.back, -0.1, 0.16, 0.6, TANK.bend, 1.45, 1.6, 1.75, 1.9, 2.03, 2.14, 2.23, 2.3, 2.35, 2.39, 2.415];
  loft(g, zs.map((z) => slice(z)), shell);
  // The lines where its plates meet: over the lid, and around the nose.
  const seam = (z: number) => { const line = slice(z, 0.004); g.tube((t) => { const k = t * (line.length - 1), i = Math.min(line.length - 2, Math.floor(k)); return fromTo(line[i], line[i + 1])(k - i); }, 0.0075, SEAM, 34, 5); };
  seam(1.34); seam(0.02);
  for (const s of SIDES) {
    g.tube(fromTo([s * (TANK.half + 0.004), 1.5, 0.02], [s * (TANK.half + 0.004), 1.5, 1.34]), 0.0075, SEAM, 2, 5);
    for (const z of [0.12, 0.68, 1.24]) for (const y of [1.08, 1.44]) g.ball(s * (TANK.half + 0.004), y, z, 0.008, 0.016, 0.016, GREY, 8, 5);
    // A blue plate with a snowflake.
    soft(g, s * (TANK.half + 0.004), 1.12, 0.68, 0.014, 0.3, 0.52, 0.006, BLUE);
    for (let i = 0; i < 3; i++) g.with(M4.of(M4.move(s * (TANK.half + 0.013), 1.27, 0.68), M4.rx((i / 3) * PI)), (q) => { q.box(0, -0.115, 0, 0.008, 0.23, 0.02, WHITE); for (const e of [-1, 1]) for (const t of [-1, 1]) q.with(M4.of(M4.move(0, e * 0.066, 0), M4.rx(t * 0.8)), (w) => w.box(0, e > 0 ? 0 : -0.045, 0, 0.008, 0.045, 0.015, WHITE)); });
    // The latch of the lid, and its hinges.
    soft(g, s * 0.62, topOf(0.02) + 0.02, 0.02, 0.16, 0.03, 0.1, 0.012, STEEL);
  }
  soft(g, -0.45, topOf(-0.2) + 0.022, -0.18, 0.34, 0.012, 0.09, 0.005, RUBBER);

  // ---------- the blue body ----------
  g.box(0, 0.3, 0.3, 1.5, 0.68, 3.8, NAVY);
  const arch = (z: number, at: number, big: number) => (Math.abs(z - at) < big ? r + Math.sqrt(big * big - (z - at) ** 2) : 0), BIG = 0.47;
  const cuts = [-1.74, -1.42, -1.36, 0.0, 0.5, 2.02, 2.2, 2.3, ...[front.z, rear.z].flatMap((at) => Array.from({ length: 13 }, (_, i) => at + BIG * Math.cos((i / 12) * PI) * 0.9999))].sort((p, q) => p - q);
  const under = (z: number) => Math.max(z < rear.z - BIG ? 0.42 + 0.12 * (1 - step(-1.6, -1.36, z)) : z > front.z + BIG ? 0.38 - 0.1 * step(1.75, 2.02, z) : 0.24, Math.min(0.74, arch(z, front.z, BIG)), arch(z, rear.z, BIG)), over = (z: number) => 0.92 + 0.1 * step(-0.44, -0.3, z) - 0.36 * step(1.46, 1.74, z);
  for (const s of SIDES) {
    const x = (z: number) => 1.06 - 0.12 * step(1.6, 2.3, z);
    loft(g, cuts.map((z) => [[s * 0.72, under(z), z], [s * x(z), under(z), z], [s * x(z), over(z), z], [s * 0.72, over(z), z]] as Vec3[]), blue, true);
    // A steel rail, bolts, and the seams between its doors.
    g.tube(fromTo([s * 1.075, 0.3, -0.26], [s * 1.075, 0.3, 0.72]), 0.022, STEEL, 2, 8);
    g.tube((t) => [s * 1.068, r + Math.sin(t * PI) * BIG, rear.z + Math.cos(t * PI) * BIG], 0.016, STEEL, 18, 6);
    for (const z of [-0.2, 0.72]) g.tube(fromTo([s * 1.062, 0.34, z], [s * 1.062, 0.98, z]), 0.0065, NAVY, 2, 5);
    for (const [z, y] of [[-0.1, 0.9], [-0.1, 0.42], [0.62, 0.9], [0.62, 0.42], [0.82, 0.9], [-1.52, 0.84]]) g.ball(s * 1.062, y, z, 0.009, 0.018, 0.018, STEEL, 8, 5);
    soft(g, s * 1.072, 0.62, 0.52, 0.03, 0.05, 0.16, 0.012, STEEL);
    // Rollers in front, so that it never scratches the boards.
    g.cyl(s * 0.86, 0.24, 2.3, 0.105, 0.075, WHITE, 0.105, 16); g.cyl(s * 0.86, 0.33, 2.3, 0.105, 0.075, WHITE, 0.105, 16); g.cyl(s * 0.86, 0.2, 2.3, 0.035, 0.25, GREY, 0.035, 8);
    // Head lights, deep in the nose.
    g.with(M4.of(M4.move(s * 0.62, 0.98, 2.325), M4.rx(-0.16)), (q) => { q.ball(0, 0, 0, 0.15, 0.118, 0.055, NAVY, 20, 8); q.ball(0, 0, 0.018, 0.128, 0.098, 0.05, STEEL, 18, 8); q.ball(0, 0, 0.034, 0.1, 0.074, 0.045, lit(rgb('#FFF6DC'), 0.5), 16, 8); });
    g.with(M4.move(s * 0.62, 0.79, 2.36), (q) => q.ball(0, 0, 0, 0.07, 0.03, 0.035, ORANGE, 12, 6));
  }
  soft(g, 0, 0.26, 2.24, 1.66, 0.38, 0.2, 0.07, blue); soft(g, 0, 0.34, 2.345, 1.36, 0.07, 0.03, 0.013, STEEL);
  for (let i = 0; i < 4; i++) soft(g, 0, 0.8 + i * 0.055, 2.385 - i * 0.004, 0.62, 0.024, 0.05, 0.01, NAVY);
  // The brush next to it, that sweeps along the boards.
  g.tube((t) => [-0.95 - t * 0.2, 0.36 - t * 0.14 + Math.sin(t * PI) * 0.06, 0.42], 0.026, STEEL, 6, 7); g.cyl(-1.17, 0.13, 0.42, 0.05, 0.13, DARK, 0.05, 10); g.cyl(-1.17, 0.1, 0.42, 0.12, 0.045, BLUE, 0.1, 16);
  for (let i = 0; i < 26; i++) { const a = (i / 26) * TAU; g.tube((t) => [-1.17 + Math.cos(a) * (0.09 + t * 0.1), 0.11 - t * 0.1, 0.42 + Math.sin(a) * (0.09 + t * 0.1)], 0.011, i % 2 ? STEEL : WHITE, 2, 4); }

  // ---------- where she sits ----------
  soft(g, 0, 0.8, -0.72, 1.5, 0.07, 0.9, 0.02, RUBBER);
  for (let i = 0; i < 7; i++) g.box(0, 0.868, -0.42 - i * 0.075, 1.38, 0.008, 0.022, GREY);
  // The dashboard: a desk on each side of her knees, with buttons, dials and handles.
  for (const s of SIDES) {
    side(g, s > 0 ? 0.36 : -1.06, 0.7, [[-0.2, 0.96], [-0.2, 1.66], [-0.4, 1.64], [-0.74, 1.4], [-0.76, 1.3], [-0.62, 0.96]], shell);
    g.with(M4.of(M4.move(s * 0.71, 1.525, -0.575), M4.rx(-0.615)), (q) => {
      soft(q, 0, 0, 0, 0.58, 0.018, 0.32, 0.008, DARK);
      if (s > 0) { // the one on her left
        for (const x of [-0.17, 0.02]) { q.cyl(x, 0.012, 0.055, 0.078, 0.02, STEEL, 0.074, 20); q.cyl(x, 0.03, 0.055, 0.062, 0.006, WHITE, 0.062, 20); q.with(M4.of(M4.move(x, 0.037, 0.055), M4.ry(0.6 + x * 3)), (n) => n.box(0, 0, 0.022, 0.01, 0.004, 0.055, RED)); }
        for (let i = 0; i < 4; i++) q.cyl(-0.2 + i * 0.075, 0.014, -0.09, 0.022, 0.018, [rgb('#5CC46B'), C.yolk, STEEL, STEEL][i], 0.018, 12);
        q.cyl(0.19, 0.012, 0.0, 0.055, 0.012, C.yolk, 0.055, 18); q.cyl(0.19, 0.02, 0.0, 0.022, 0.035, RED, 0.022, 12); q.cyl(0.19, 0.05, 0.0, 0.042, 0.026, RED, 0.036, 16);
      } else for (let i = 0; i < 3; i++) { const x = -0.16 + i * 0.16; q.box(x, 0.012, 0, 0.03, 0.008, 0.2, RUBBER); q.tube(fromTo([x, 0.01, 0.03], [x, 0.15, 0.03 - (i - 1) * 0.06]), 0.012, STEEL, 2, 7); q.ball(x, 0.165, 0.03 - (i - 1) * 0.065, 0.03, 0.034, 0.03, [RUBBER, BLUE, RED][i], 12, 8); }
    });
    // A rail to hold on to while climbing up.
    g.tube((t) => { const a = t * PI; return [s * 1.0, 0.98 + Math.sin(a) ** 0.5 * 0.3, -1.12 - Math.cos(a) * 0.2]; }, 0.02, STEEL, 16, 7);
  }
  // A step.
  soft(g, 1.12, 0.44, -0.16, 0.24, 0.045, 0.34, 0.015, STEEL); for (let i = 0; i < 4; i++) g.box(1.12, 0.486, -0.28 + i * 0.08, 0.2, 0.007, 0.022, DARK);
  // The steering wheel.
  g.tube(fromTo([0, 0.9, -0.34], [0, 1.74, -0.67]), (t) => 0.06 - t * 0.022, RUBBER, 4, 10);
  g.with(M4.of(M4.move(0, 1.77, -0.7), M4.rx(-0.5)), (q) => {
    q.tube((t) => [Math.cos(t * TAU) * 0.2, 0, Math.sin(t * TAU) * 0.2], 0.024, RUBBER, 28, 8);
    for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU + PI / 2; q.tube((t) => [Math.cos(a) * 0.2 * t, 0, Math.sin(a) * 0.2 * t], 0.015, STEEL, 2, 6); }
    q.cyl(0, -0.02, 0, 0.055, 0.045, RUBBER, 0.045, 14); q.ball(-0.14, 0.05, 0.14, 0.026, 0.034, 0.026, RUBBER, 10, 7);
  });
  // The motor under the seat, with a grille in the back.
  soft(g, 0, 0.56, back - 0.17, 1.62, 0.52, 0.76, 0.05, blue); soft(g, 0, 1.065, back - 0.17, 1.68, 0.045, 0.82, 0.018, BLUE);
  const tail = back - 0.555;
  soft(g, 0, 0.64, tail, 0.78, 0.36, 0.02, 0.008, NAVY); for (let i = 0; i < 6; i++) g.with(M4.of(M4.move(0, 0.675 + i * 0.054, tail - 0.012), M4.rx(0.5)), (q) => q.box(0, 0, 0, 0.72, 0.012, 0.05, STEEL));
  for (const s of SIDES) {
    soft(g, s * 0.62, 0.8, tail - 0.005, 0.2, 0.12, 0.05, 0.02, STEEL); soft(g, s * 0.655, 0.82, tail - 0.02, 0.1, 0.08, 0.05, 0.018, lit(rgb('#E8303C'), 0.45)); soft(g, s * 0.565, 0.82, tail - 0.02, 0.06, 0.08, 0.05, 0.018, ORANGE);
    for (const y of [0.62, 1.01]) g.ball(s * 0.74, y, tail + 0.004, 0.018, 0.018, 0.01, STEEL, 8, 5);
  }
  // The seat: it bounces on a bellows, like in a truck.
  for (let i = 0; i < 4; i++) soft(g, 0, 1.1 + i * 0.036, back - 0.06, i % 2 ? 0.52 : 0.6, 0.04, i % 2 ? 0.46 : 0.54, 0.016, RUBBER);
  soft(g, 0, high - 0.12, back - 0.04, 0.66, 0.14, 0.62, 0.06, LEATHER); for (const s of SIDES) soft(g, s * 0.28, high - 0.09, back - 0.04, 0.14, 0.15, 0.58, 0.06, RUBBER);
  g.with(M4.of(M4.move(0, high, back - 0.33), M4.rx(-0.1)), (q) => {
    soft(q, 0, 0, 0, 0.62, 0.5, 0.13, 0.06, RUBBER); soft(q, 0, 0.06, 0.03, 0.4, 0.4, 0.12, 0.05, LEATHER);
    for (const y of [0.14, 0.26, 0.38]) q.tube(fromTo([-0.2, y, -0.066], [0.2, y, -0.066]), 0.008, LEATHER, 2, 5);
    for (const s of SIDES) q.tube(fromTo([s * 0.3, 0.02, -0.066], [s * 0.27, 0.46, -0.066]), 0.01, STEEL, 2, 5);
  });
  for (const s of SIDES) { soft(g, s * 0.4, high + 0.19, back - 0.12, 0.08, 0.05, 0.36, 0.022, RUBBER); g.tube(fromTo([s * 0.38, high - 0.04, back - 0.27], [s * 0.4, high + 0.2, back - 0.24]), 0.02, STEEL, 2, 7); }
  // A light on a pole that says: look out!
  g.cyl(-0.72, 1.1, back - 0.44, 0.05, 0.03, DARK, 0.045, 12); g.cyl(-0.72, 1.12, back - 0.44, 0.02, 0.86, STEEL, 0.02, 10); g.cyl(-0.72, 1.97, back - 0.44, 0.085, 0.045, RUBBER, 0.08, 16); g.cyl(-0.72, 2.015, back - 0.44, 0.07, 0.09, ORANGE, 0.064, 16); g.ball(-0.72, 2.105, back - 0.44, 0.064, 0.034, 0.064, ORANGE, 14, 6);

  // ---------- what cleans ----------
  const { from, to, half } = WASHER, inner = half - 0.05;
  // Plates on both sides, standing on their steel edges.
  for (const s of SIDES) {
    side(g, s > 0 ? inner - 0.03 : -inner - 0.03, 0.06, [[to + 0.02, 0.04], [to - 0.1, 0.2], [to - 0.36, 0.5], [to - 0.62, 0.5], [to - 0.74, 0.3], [to - 0.74, 0.04]], blue);
    g.box(s * (half - 0.035), 0, to - 0.36, 0.07, 0.055, 0.8, STEEL);
    for (const [z, y] of [[-0.3, 0.2], [-0.42, 0.2], [-0.36, 0.3], [-0.58, 0.2], [-0.58, 0.36]]) g.ball(s * (inner + 0.03), y, to + z, 0.012, 0.02, 0.02, STEEL, 8, 5);
  }
  // The hood over the blade, open in the back, and the screw inside that carries the snow away.
  side(g, -inner, inner * 2, [[to - 0.02, 0.07], [to - 0.12, 0.22], [to - 0.34, 0.46], [to - 0.44, 0.46], [to - 0.44, 0.38], [to - 0.2, 0.12]], blue);
  g.box(0, 0.015, to - 0.1, inner * 2, 0.03, 0.12, STEEL);
  g.with(M4.of(M4.move(-inner + 0.03, 0.2, to - 0.42), M4.rz(-PI / 2)), (q) => q.cyl(0, 0, 0, 0.04, inner * 2 - 0.06, STEEL, 0.04, 10));
  g.tube((t) => [-inner + 0.06 + t * (inner * 2 - 0.12), 0.2 + Math.sin(t * TAU * 13) * 0.085, to - 0.42 + Math.cos(t * TAU * 13) * 0.085], 0.016, STEEL, 150, 5);
  // The water pipe, and the wet cloth that makes it shine.
  for (const [y, z, thick, c] of [[0.44, 0.6, 0.034, STEEL], [0.24, 0.72, 0.026, STEEL], [0.5, 0.36, 0.024, STEEL]] as const) g.tube(fromTo([-inner, y, to - z], [inner, y, to - z]), thick, c, 2, 10);
  for (let i = 0; i < 9; i++) g.cyl(-1.16 + i * 0.29, 0.17, to - 0.72, 0.016, 0.06, GREY, 0.016, 7);
  const cloth = (t: number): [number, number] => [to - 0.7 + (from - to + 0.7) * t, 0.012 + 0.2 * (1 - t) ** 2.6];
  loft(g, Array.from({ length: 8 }, (_, i) => { const [z, y] = cloth(i / 7); return [[-half + 0.02, y, z], [half - 0.02, y, z], [half - 0.02, y + 0.018, z], [-half + 0.02, y + 0.018, z]] as Vec3[]; }), (p) => mixc(CLOTH, rgb('#5F6B7C'), step(to - 0.72, from, p[2])), true);
  // The arms that lift it, with their pistons and hoses.
  for (const s of SIDES) {
    side(g, s * 0.62 - 0.035, 0.07, [[-1.6, 0.6], [-1.6, 0.74], [to - 0.34, 0.6], [to - 0.42, 0.44], [to - 0.28, 0.44]], BLUE);
    g.tube(fromTo([s * 0.36, 0.98, tail - 0.02], [s * 0.36, 0.76, tail - 0.14]), 0.036, RUBBER, 2, 10); g.tube(fromTo([s * 0.36, 0.78, tail - 0.13], [s * 0.36, 0.5, to - 0.5]), 0.019, STEEL, 2, 8); g.ball(s * 0.36, 0.49, to - 0.5, 0.034, 0.034, 0.034, STEEL, 10, 7);
    g.tube((t) => [s * (0.5 + t * 0.36), 0.68 - t * 0.2 + Math.sin(t * PI) * 0.1, tail - 0.01 - t * 0.28], 0.019, RUBBER, 12, 7);
  }
}

/** One wheel, that turns around x. A steel cover with a ring of round holes, and a tire with grooves. */
export function zamboniWheel(g: MeshBuilder): void {
  const { r } = ZAMBONI.wheel;
  g.with(M4.rz(PI / 2), (q) => {
    q.lathe([[r * 0.6, -0.14], [r * 0.9, -0.145], [r * 0.985, -0.115], [r, -0.06], [r, 0.06], [r * 0.985, 0.115], [r * 0.9, 0.145], [r * 0.6, 0.14]], RUBBER, 30);
    for (let i = 0; i < 30; i++) { const a = (i / 30) * TAU; q.with(M4.ry(a), (w) => w.box(r - 0.004, -0.11, 0, 0.012, 0.22, 0.03, DARK)); }
    q.lathe([[0, -0.165], [r * 0.2, -0.165], [r * 0.3, -0.15], [r * 0.6, -0.16], [r * 0.69, -0.14], [r * 0.69, 0.14], [r * 0.6, 0.16], [r * 0.3, 0.15], [r * 0.2, 0.165], [0, 0.165]], SHELL, 28);
    for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU; q.cyl(Math.cos(a) * r * 0.5, -0.162, Math.sin(a) * r * 0.5, 0.021, 0.324, DARK, 0.021, 9); }
    q.cyl(0, -0.175, 0, r * 0.13, 0.35, STEEL, r * 0.13, 12);
  });
}

/** Half of the gate in the boards. It turns around x = 0, and goes from there to x = `long`. */
export const gateLeaf = (long: number) => (g: MeshBuilder): void => { g.box(long / 2, 0.14, 0, long - 0.06, 0.7, 0.12, WHITE); g.box(long / 2, 0.84, 0, long - 0.04, 0.1, 0.2, rgb('#4F92D6')); g.box(long / 2, 0.14, 0, long - 0.05, 0.14, 0.14, C.yolk); g.box(long / 2, 0.44, 0, long - 0.3, 0.14, 0.14, RED); };

/** Where it is parked: a mat from the gate to its spot, with stripes on both sides. Its middle is where the Zamboni stands, and the ice is at +z. */
const PAD = { wide: 4.1, back: 2.9, front: 3.0 };
export const zamboniPad: TownModel = {
  solid: SIDES.map((s) => ({ at: [s * (PAD.wide / 2), -PAD.back + 0.1] as [number, number], r: 0.14, high: 1 })),
  build: (g) => {
    const long = PAD.back + PAD.front, mid = (PAD.front - PAD.back) / 2, edge = PAD.wide / 2;
    g.box(0, 0, mid, PAD.wide, 0.035, long, rgb('#6E6A86'));
    for (let i = 0; i < 12; i++) for (const s of SIDES) g.box(s * (edge - 0.12), 0.035, -PAD.back + (i + 0.5) * (long / 12), 0.24, 0.012, long / 12, i % 2 ? WHITE : C.yolk);
    // The outline of its spot.
    for (const s of SIDES) g.box(s * 1.5, 0.035, 0, 0.08, 0.01, 4.9, WHITE);
    g.box(0, 0.035, -2.45, 3.08, 0.01, 0.08, WHITE);
    for (const s of SIDES) { g.cyl(s * edge, 0, -PAD.back + 0.1, 0.09, 0.9, C.yolk, 0.09, 10); g.ball(s * edge, 0.94, -PAD.back + 0.1, 0.12, 0.12, 0.12, RED, 12, 8); }
  },
};

/** Points down at where she has to go. Its tip is at y = 0. */
export function downArrow(g: MeshBuilder): void { const c = lit(C.yolk, 0.45); g.cyl(0, 0, 0, 0.02, 0.75, c, 0.62, 20); g.cyl(0, 0.75, 0, 0.27, 0.75, c, 0.27, 16); }
