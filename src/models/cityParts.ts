import { M4, type Vec3 } from '../engine/math';
import type { MeshBuilder, Rgb } from '../engine/meshBuilder';
import { of } from '../engine/surfaces';
import { C, lit, PI, rgb, shade } from './palette';
import { awning } from './shops';
import { lantern } from './townParts';

// Things in the streets of New York, in full detail. They are exactly as large as the simple ones in city.ts.
const SIDES = [-1, 1], TAU = PI * 2;
const rnd = (n: number) => { const v = Math.sin(n * 78.23 + 3.7) * 43758.5; return v - Math.floor(v); };
const CHROME = of('steel', rgb('#DADFE4')), RUBBER = of('leather', rgb('#2F2B31')), BLACK = of('gloss', rgb('#2C2A33')), TINTED = of('glass', rgb('#4A6472')), LAMP = lit(of('glass', rgb('#FFF0C4')), 0.5), TAIL = lit(of('gloss', rgb('#C8281F')), 0.2), AMBER = of('gloss', rgb('#E08A2C')), CREAM = of('paint', rgb('#F3E5C6'));

/** A block with round corners, seen from above, and a soft edge at the top and the bottom. */
export function rounded(g: MeshBuilder, x: number, y: number, z: number, w: number, h: number, d: number, r: number, c: Rgb, edge = 0.03): void {
  const ring = (u: number, inset: number): [number, number] => {
    const k = Math.min(3, Math.floor(u * 4)), f = u * 4 - k, turn = Math.max(0, Math.min(1, (f - 0.12) / 0.76)), a = (k + turn) * (PI / 2), q = Math.max(0.001, r - inset), sx = k === 0 || k === 3 ? 1 : -1, sz = k < 2 ? 1 : -1;
    return [x + sx * (w / 2 - r) + Math.cos(a) * q, z + sz * (d / 2 - r) + Math.sin(a) * q];
  };
  const rows: [number, number][] = [[edge, 0], [edge * 0.3, edge * 0.3], [0, edge], [0, h - edge], [edge * 0.3, h - edge * 0.3], [edge, h]], n = 32;
  g.grid((u, v) => { const [inset, up] = rows[Math.round(v * 5)], [a, b] = ring(u % 1, inset); return [a, y + up, b]; }, n, 5, c);
  for (const [up, inset] of [[h, edge], [0, edge]]) { const pts = Array.from({ length: n }, (_, i): Vec3 => { const [a, b] = ring(i / n, inset); return [a, y + up, b]; }); g.add([...pts, [x, y + up, z]], pts.map((_, i) => (up ? [(i + 1) % n, i, n] : [i, (i + 1) % n, n])), c, true); }
}

/** Once around a rectangle with round corners, at the same speed everywhere. */
function along(w: number, d: number, r: number, t: number): [number, number] {
  const a = w - r * 2, b = d - r * 2, q = (r * PI) / 2;
  let s = (((t % 1) + 1) % 1) * (2 * (a + b) + 4 * q);
  for (let k = 0; k < 4; k++) {
    const line = k % 2 ? a : b, turn = (k * PI) / 2, c = Math.cos(turn), n = Math.sin(turn), out = (k % 2 ? d : w) / 2, half = line / 2; // the right side goes forward, then the front to the left, and so on
    if (s < line) { const m = s - half; return [c * out - n * m, n * out + c * m]; }
    s -= line;
    if (s < q) { const x = out - r + Math.cos(s / r) * r, y = half + Math.sin(s / r) * r; return [c * x - n * y, n * x + c * y]; }
    s -= q;
  }
  return [w / 2, -b / 2];
}

/** A tire with a shining rim and bolts. Its middle is at `x`, and it looks the same from both sides. */
export function wheel(g: MeshBuilder, x: number, z: number, r: number, wide = 0.2): void {
  g.with(M4.of(M4.move(x, r, z), M4.rz(PI / 2)), (q) => {
    const w = wide / 2;
    q.lathe([[r * 0.6, -w], [r * 0.9, -w], [r, -w * 0.65], [r, w * 0.65], [r * 0.9, w], [r * 0.6, w]], RUBBER, 26);
    for (const s of SIDES) {
      q.lathe([[r * 0.62, s * w * 1.02], [r * 0.56, s * w * 1.06], [r * 0.5, s * w * 0.7], [r * 0.3, s * w * 0.78], [r * 0.24, s * w * 1.1], [0.001, s * w * 1.12]], CHROME, 22);
      q.either((p) => { for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; p.ball(Math.cos(a) * r * 0.37, s * w * 0.82, Math.sin(a) * r * 0.37, r * 0.05, r * 0.05, r * 0.05, shade(CHROME, 0.7), 6, 4); } }, () => {});
    }
  });
}
/** A dark half circle in the side of a car, where a wheel goes. */
const arch = (g: MeshBuilder, x: number, y: number, z: number, r: number, s: number): void => {
  const n = 14, pts = Array.from({ length: n + 1 }, (_, i): Vec3 => { const a = (i / n) * PI; return [x, y + Math.sin(a) * r, z + Math.cos(a) * r]; });
  g.add([...pts, [x, y, z]], pts.slice(1).map((_, i) => (s > 0 ? [i + 1, i, n + 1] : [i, i + 1, n + 1])), BLACK, true); g.tube((t) => [x, y + Math.sin(t * PI) * r, z + Math.cos(t * PI) * r], 0.028, BLACK, 14, 6);
};

const mix = (list: readonly (readonly number[])[], z: number, k: number): number => { let i = 0; while (i < list.length - 2 && z > list[i + 1][0]) i++; const [a, b] = [list[i], list[i + 1]], t = Math.max(0, Math.min(1, (z - a[0]) / (b[0] - a[0]))), s = t * t * (3 - 2 * t); return a[k] + (b[k] - a[k]) * s; };
/** From its tail to its nose: how far back, half as wide, and how high on top. */
const BODY = [[-2.14, 0.72, 0.66], [-2.04, 0.84, 0.8], [-1.7, 0.92, 0.89], [-0.6, 0.94, 0.9], [0.8, 0.94, 0.89], [1.6, 0.91, 0.83], [2.02, 0.84, 0.74], [2.14, 0.72, 0.62]];
export function richCar(g: MeshBuilder, color: string, taxi: boolean): void {
  const paint = of('gloss', rgb(color)), p = (v: number, k: number) => Math.sign(v) * Math.abs(v) ** k, low = 0.27;
  for (const s of SIDES) for (const z of [-1.32, 1.36]) { wheel(g, s * 0.86, z, 0.34, 0.2); arch(g, s * 0.945, 0.34, z, 0.42, s); }
  // One smooth body from the nose to the tail.
  g.grid((u, v) => { const z = -2.14 + v * 4.28, a = u * TAU, w = mix(BODY, z, 1), top = mix(BODY, z, 2), mid = (top + low) / 2; return [p(Math.cos(a), 0.42) * w, mid + p(Math.sin(a), 0.5) * (top - low) * 0.5, z]; }, 32, 26, paint);
  for (const s of SIDES) { const end = s < 0 ? BODY[0] : BODY[BODY.length - 1], mid = (end[2] + low) / 2, n = 32; g.add([...Array.from({ length: n }, (_, i): Vec3 => { const a = (i / n) * TAU; return [p(Math.cos(a), 0.42) * end[1], mid + p(Math.sin(a), 0.5) * (end[2] - low) * 0.5, end[0]]; }), [0, mid, end[0]]], Array.from({ length: n }, (_, i) => (s > 0 ? [i, (i + 1) % n, n] : [(i + 1) % n, i, n])), paint, true); }
  // The cabin: dark glass, with painted posts and a round roof.
  const roof = (y: number, z0: number, z1: number, w: number) => [[-w, y, z0], [w, y, z0], [w, y, z1], [-w, y, z1]];
  g.add([...roof(0.84, -1.46, 1.0, 0.84), ...roof(1.38, -1.0, 0.34, 0.68)], [[0, 1, 5], [0, 5, 4], [1, 2, 6], [1, 6, 5], [2, 3, 7], [2, 7, 6], [3, 0, 4], [3, 4, 7]], TINTED, true);
  rounded(g, 0, 1.34, -0.33, 1.46, 0.12, 1.46, 0.28, paint, 0.05);
  for (const s of SIDES) {
    for (const [a, b] of [[-1.48, -1.02], [1.0, 0.36]]) g.tube((t) => [s * (0.84 - t * 0.15), 0.86 + t * 0.52, a + (b - a) * t], 0.05, paint, 3, 8);
    g.tube((t) => [s * (0.85 - t * 0.155), 0.84 + t * 0.54, -0.3], 0.036, paint, 3, 6);
    g.with(M4.move(s * 0.99, 0.88, 0.76), (q) => { q.ball(0, 0.05, 0, 0.1, 0.075, 0.06, paint, 12, 8); q.box(0, 0, -0.045, 0.13, 0.1, 0.012, CHROME); });
    for (const z of [-1.02, -0.28, 0.72]) g.box(s * 0.938, 0.42, z, 0.012, 0.44, 0.014, shade(paint, 0.5));
    for (const z of [-0.86, -0.1]) g.box(s * 0.952, 0.72, z, 0.03, 0.035, 0.17, CHROME);
    g.box(s * 0.93, 0.3, 0, 0.05, 0.06, 1.7, shade(paint, 0.55));
    g.with(M4.of(M4.move(s * 0.62, 0.6, 2.09), M4.rx(PI / 2)), (q) => { q.cyl(0, 0, 0, 0.15, 0.05, CHROME, 0.14, 18); q.ball(0, 0.045, 0, 0.12, 0.05, 0.12, LAMP, 14, 8); });
    rounded(g, s * 0.64, 0.56, -2.1, 0.26, 0.14, 0.08, 0.035, TAIL, 0.02); g.box(s * 0.84, 0.5, 1.98, 0.12, 0.07, 0.14, AMBER);
  }
  for (let i = 0; i < 4; i++) g.box(0, 0.47 + i * 0.05, 2.11, 0.74, 0.022, 0.06, CHROME); g.box(0, 0.46, 2.1, 0.78, 0.2, 0.04, BLACK);
  for (const z of [2.15, -2.15]) { rounded(g, 0, 0.3, z, 1.66, 0.13, 0.14, 0.06, CHROME, 0.03); g.box(0, 0.31, z + Math.sign(z) * 0.076, 0.42, 0.11, 0.01, CREAM); }
  for (const s of SIDES) g.tube((t) => [s * (0.12 + t * 0.5), 0.9 + t * 0.03, 1.03 - t * 0.05], 0.009, BLACK, 3, 5); // wipers
  if (!taxi) return;
  rounded(g, 0, 1.47, -0.25, 0.66, 0.2, 0.24, 0.06, lit(of('gloss', rgb('#FFF3C8')), 0.35), 0.04); g.box(0, 1.44, -0.25, 0.72, 0.04, 0.3, BLACK);
  for (const s of SIDES) for (let i = 0; i < 20; i++) for (const r of [0, 1]) g.box(s * 0.944, 0.52 + r * 0.07, -1.5 + (i + 0.5) * 0.15, 0.014, 0.07, 0.15, (i + r) % 2 ? BLACK : CREAM);
}

/** A bench for two with a round back and a handle. Its front is towards +z. */
function busSeat(g: MeshBuilder, x: number, y: number, z: number, c: Rgb, wide = 0.92): void {
  rounded(g, x, y + 0.25, z, wide, 0.14, 0.46, 0.09, c, 0.05); g.with(M4.of(M4.move(x, y + 0.34, z - 0.22), M4.rx(-0.1)), (q) => rounded(q, 0, 0, 0, wide, 0.5, 0.12, 0.055, shade(c, 1.1), 0.05));
  for (const s of SIDES) g.box(x + s * wide * 0.3, y, z, 0.05, 0.27, 0.34, CHROME);
  g.tube((t) => { const a = PI * t; return [x + Math.cos(a) * wide * 0.4, y + 0.8 + Math.sin(a) * 0.11, z - 0.27]; }, 0.018, CHROME, 12, 7);
}
/** The red bus: panels with seams and rivets, windows you can see the seats through, and the open deck on top. */
export function richBus(g: MeshBuilder, { long, wide, deck }: { long: number; wide: number; deck: number }): void {
  const red = of('gloss', rgb('#CF2A26')), seam = of('paint', rgb('#8E1A1C')), blue = of('leather', rgb('#3F78B8')), brown = of('leather', rgb('#B4685A')), z = long / 2, x = wide / 2, r = 0.22;
  for (const s of SIDES) for (const k of [-2.7, 2.6]) { wheel(g, s * (x - 0.09), k, 0.5, 0.3); arch(g, s * (x + 0.008), 0.5, k, 0.62, s); }
  rounded(g, 0, 0.3, 0, wide, 0.86, long, r, red, 0.05); rounded(g, 0, 1.1, 0, wide + 0.03, 0.1, long + 0.03, r, CREAM, 0.03);
  // Inside: a dark floor, seats, yellow poles and a ceiling. The floor is higher than the cream band, or the two flicker.
  g.box(0, 1.17, 0, wide - 0.12, 0.05, long - 0.12, of('leather', rgb('#5B5058'))); g.box(0, 2.02, 0, wide - 0.12, 0.03, long - 0.12, CREAM);
  for (let i = 0; i < 7; i++) for (const s of SIDES) { if (s < 0 && i === 6) continue; const k = -3.7 + i * 1.02; rounded(g, s * 0.68, 1.2, k, 0.86, 0.26, 0.4, 0.07, brown, 0.04); rounded(g, s * 0.68, 1.3, k - 0.22, 0.86, 0.48, 0.1, 0.045, shade(brown, 1.15), 0.04); g.tube((t) => [s * 0.68 + Math.cos(t * PI) * 0.34, 1.76 + Math.sin(t * PI) * 0.08, k - 0.22], 0.016, CHROME, 8, 6); }
  for (const k of [-2.2, 0.4, 2.7]) g.cyl(0, 1.18, k, 0.02, 0.86, of('gloss', C.yolk), 0.02, 8);
  // Posts between the windows. Each window has a black rubber frame and a bar near its top.
  const n = 6, step = (long - 0.5) / n, doorAt = z - 1.35;
  for (const s of SIDES) {
    for (let i = 0; i <= n; i++) g.box(s * (x - 0.045), 1.18, -z + 0.25 + i * step, 0.09, 0.9, 0.17, red);
    for (let i = 0; i < n; i++) {
      const m = -z + 0.25 + (i + 0.5) * step, h = step - 0.17; if (s < 0 && Math.abs(m - doorAt) < 0.8) continue;
      for (const [b, y, d, hh] of [[0, 1.19, h, 0.045], [0, 2.02, h, 0.045], [0, 1.78, h, 0.03]]) g.box(s * (x - 0.02), y, m + b, 0.05, hh, d, BLACK);
      for (const e of SIDES) g.box(s * (x - 0.02), 1.19, m + e * (h / 2 - 0.02), 0.05, 0.87, 0.045, BLACK);
    }
  }
  for (const s of SIDES) for (const k of SIDES) g.cyl(s * (x - r), 1.18, k * (z - r), r, 0.9, red, r, 20);
  rounded(g, 0, 2.05, 0, wide, 0.4, long, r, red, 0.04);
  // The upper deck: a floor, and low walls with a cream edge.
  g.box(0, deck - 0.05, 0, wide - 0.1, 0.07, long - 0.1, of('steel', rgb('#9A95A0')));
  for (const s of SIDES) { g.box(s * (x - 0.03), deck - 0.02, 0, 0.06, 0.55, long - r * 2, red); g.box(0, deck - 0.02, s * (z - 0.03), wide - r * 2, 0.55, 0.06, red); }
  for (const s of SIDES) for (const k of SIDES) g.grid((u, v) => { const a = u * PI * 0.5; return [s * (x - r + Math.cos(a) * r), deck - 0.02 + v * 0.55, k * (z - r + Math.sin(a) * r)]; }, 8, 1, red);
  const edge = (t: number, y: number, out: number): Vec3 => { const [a, b] = along(wide + out * 2, long + out * 2, r + out, t); return [a, y, b]; };
  g.tube((t) => edge(t % 1, deck + 0.55, -0.02), 0.045, CREAM, 120, 8); g.tube((t) => edge(t % 1, deck + 0.02, 0.005), 0.022, CHROME, 120, 7); g.tube((t) => edge(t % 1, deck + 0.84, -0.03), 0.024, CHROME, 120, 8);
  for (const s of SIDES) for (let i = 0; i <= 5; i++) g.cyl(s * (x - 0.03), deck + 0.55, -z + 0.3 + (i * (long - 0.6)) / 5, 0.018, 0.3, CHROME, 0.018, 8);
  // Seams between the panels, and rivets along them.
  const seams = Array.from({ length: 6 }, (_, i) => -z + 0.3 + ((i + 0.5) * (long - 0.6)) / 6);
  g.either((q) => {
    for (const s of SIDES) for (const k of seams) {
      if (!(s < 0 && Math.abs(k - doorAt) < 0.6)) { q.box(s * (x + 0.001), 0.36, k, 0.006, 0.74, 0.012, seam); for (let i = 0; i < 4; i++) for (const e of SIDES) q.ball(s * (x + 0.002), 0.45 + i * 0.19, k + e * 0.05, 0.008, 0.012, 0.012, red, 6, 4); }
      q.box(s * (x + 0.001), 2.1, k + 0.35, 0.006, 0.84, 0.012, seam); for (let i = 0; i < 4; i++) for (const e of SIDES) q.ball(s * (x + 0.002), 2.16 + i * 0.2, k + 0.35 + e * 0.05, 0.008, 0.012, 0.012, red, 6, 4);
    }
  }, () => {});
  for (const s of SIDES) { g.box(s * (x + 0.006), 0.72, 1.4, 0.014, 0.06, 0.14, AMBER); g.box(s * (x + 0.006), 0.72, -1.2, 0.014, 0.06, 0.14, AMBER); }
  // The door is on the side of the sidewalk, near the front.
  g.box(-x - 0.005, 0.4, doorAt, 0.07, 1.7, 1.06, BLACK); g.box(-x - 0.02, 0.44, doorAt, 0.05, 1.6, 0.94, TINTED); for (const k of [-0.47, 0, 0.47]) g.box(-x - 0.045, 0.42, doorAt + k, 0.04, 1.64, 0.07, BLACK); for (const y of [0.42, 2.0]) g.box(-x - 0.045, y, doorAt, 0.04, 0.07, 1.0, BLACK);
  for (const k of [-0.09, 0.09]) g.tube((t) => [-x - 0.09, 0.85 + t * 0.6, doorAt + k], 0.014, CHROME, 4, 7);
  rounded(g, -x - 0.14, 0.28, doorAt, 0.34, 0.05, 1.02, 0.04, CHROME, 0.015); g.box(-x - 0.28, 0.33, doorAt, 0.045, 0.006, 0.98, of('paint', C.yolk));
  // The front: a wide window, lights, a grille and mirrors.
  rounded(g, 0, 1.24, z - 0.01, wide - 0.5, 0.8, 0.08, 0.035, BLACK, 0.03); rounded(g, 0, 1.29, z + 0.012, wide - 0.62, 0.7, 0.06, 0.025, TINTED, 0.02); g.box(0, 1.28, z + 0.045, 0.03, 0.72, 0.012, BLACK);
  rounded(g, 0, 2.1, z, 1.7, 0.3, 0.07, 0.03, BLACK, 0.02); g.box(0, 2.15, z + 0.036, 1.5, 0.2, 0.006, lit(of('paint', rgb('#F6C758')), 0.25));
  for (let i = 0; i < 5; i++) g.box(0, 0.66 + i * 0.07, z + 0.01, 0.9, 0.03, 0.05, CHROME); g.box(0, 0.64, z + 0.004, 0.98, 0.4, 0.03, BLACK);
  for (const s of SIDES) {
    g.with(M4.of(M4.move(s * 0.84, 0.72, z - 0.01), M4.rx(PI / 2)), (q) => { q.cyl(0, 0, 0, 0.19, 0.05, CHROME, 0.175, 20); q.ball(0, 0.045, 0, 0.15, 0.055, 0.15, LAMP, 16, 9); }); g.box(s * 0.84, 0.95, z + 0.01, 0.2, 0.06, 0.04, AMBER);
    g.tube((t) => [s * (x - 0.05 + Math.sin(t * PI * 0.5) * 0.24), 1.98 - t * t * 0.14, z - 0.02 + Math.sin(t * PI) * 0.1], 0.016, BLACK, 8, 6); rounded(g, s * (x + 0.19), 1.48, z - 0.02, 0.17, 0.38, 0.1, 0.04, BLACK, 0.03); g.box(s * (x + 0.19), 1.51, z - 0.075, 0.13, 0.31, 0.01, CHROME);
    rounded(g, s * 0.9, 0.58, -z, 0.22, 0.34, 0.07, 0.03, TAIL, 0.02); g.tube((t) => [s * (0.1 + t * 0.75), 1.32 + t * 0.03, z + 0.055], 0.01, BLACK, 3, 5);
  }
  rounded(g, 0, 0.34, z + 0.03, wide - 0.14, 0.2, 0.14, 0.06, CREAM, 0.04); rounded(g, 0, 0.34, -z - 0.03, wide - 0.14, 0.2, 0.14, 0.06, CREAM, 0.04); rounded(g, 0, 1.26, -z + 0.01, wide - 0.6, 0.74, 0.07, 0.03, BLACK, 0.03); rounded(g, 0, 1.31, -z - 0.01, wide - 0.72, 0.64, 0.06, 0.025, TINTED, 0.02);
  g.box(0, deck + 0.58, z - 0.05, wide - 0.5, 0.2, 0.02, of('glass', rgb('#A8C4CE')));
  for (let row = 0; row < 6; row++) for (const s of SIDES) { if (s < 0 && row > 3) continue; busSeat(g, s * 0.62, deck, 3.35 - row * 1.15, blue); }
  // The stairs come up at the back.
  g.box(-0.62, deck + 0.02, -3.3, 0.95, 0.03, 1.7, BLACK); for (const k of [-4.1, -2.5]) { for (const s of SIDES) g.cyl(-0.62 + s * 0.46, deck, k, 0.022, 0.72, CHROME, 0.022, 8); g.tube((t) => [-1.08 + t * 0.92, deck + 0.72, k], 0.024, CHROME, 3, 8); }
}

/** A wooden stand with boards, maps on a rack, a striped cloth, and a big red map pin on top. */
export function richMapStand(g: MeshBuilder): void {
  const wood = of('wood', rgb('#A8693B')), low = of('wood', rgb('#85512F')), red = of('gloss', rgb('#D8302A')), papers = ['#6FAF52', '#4F94CC', '#E3BC6C', '#DD6F98'].map((c) => of('paint', rgb(c))), white = of('paint', rgb('#FBF4E6'));
  g.box(0, 0.05, 0, 1.34, 0.8, 0.64, shade(low, 0.7));
  for (const s of SIDES) { for (let i = 0; i < 8; i++) g.box(-0.61 + i * 0.1745, 0.08, s * 0.335, 0.166, 0.78, 0.03, shade(wood, 0.9 + rnd(i + s * 3) * 0.22)); for (let i = 0; i < 4; i++) g.box(s * 0.685, 0.08, -0.255 + i * 0.17, 0.03, 0.78, 0.162, shade(wood, 0.9 + rnd(i + s * 7) * 0.22)); }
  g.box(0, 0, 0, 1.48, 0.1, 0.78, low); g.box(0, 0.84, 0, 1.44, 0.05, 0.74, low); rounded(g, 0, 0.87, 0, 1.64, 0.065, 0.92, 0.03, shade(wood, 1.12), 0.015);
  // Folded maps, each with a picture on it, leaning on wires.
  const wire = of('steel', rgb('#B9BEC4'));
  for (let r = 0; r < 2; r++) {
    for (let i = 0; i < 6; i++) g.with(M4.of(M4.move(-0.6 + i * 0.24, 0.945 + r * 0.14, 0.24 - r * 0.24), M4.rx(-0.4)), (q) => {
      const c = papers[(i + r) % 4], k = i * 3.1 + r * 7; for (let n = 0; n < 3; n++) q.box(n * 0.002, 0, -0.012 + n * 0.012, 0.185, 0.27, 0.009, n < 2 ? white : c);
      q.box(0, 0.185, 0.0175, 0.14, 0.05, 0.003, white); q.box(0.01, 0.03, 0.0175, 0.14, 0.13, 0.002, shade(c, 1.25)); q.tube((t) => [-0.05 + t * 0.12, 0.05 + Math.sin(t * 5 + k) * 0.022 + t * 0.06, 0.02], 0.004, white, 8, 4); q.ball(0.03 - rnd(k) * 0.06, 0.1, 0.021, 0.012, 0.014, 0.004, red, 8, 6);
    });
    g.tube((t) => [-0.74 + t * 1.48, 1.0 + r * 0.14, 0.275 - r * 0.24], 0.006, wire, 3, 5); for (const s of SIDES) g.tube((t) => [s * 0.74, 0.93 + t * (0.07 + r * 0.14), 0.3 - r * 0.24 - t * 0.02], 0.006, wire, 3, 5);
  }
  for (const s of SIDES) { g.box(s * 0.7, 0.9, -0.33, 0.085, 1.28, 0.085, shade(wood, 0.95)); g.with(M4.of(M4.move(s * 0.7, 1.78, -0.3), M4.rx(0.9)), (q) => q.box(0, 0, 0, 0.05, 0.5, 0.05, low)); }
  g.box(0, 2.02, -0.33, 1.6, 0.11, 0.1, shade(wood, 0.95)); g.with(M4.move(0, 0, -0.3), (q) => awning(q, 0, 2.14, 1.66, 0.84, (i) => of('cloth', i % 2 ? rgb('#FBF4E6') : rgb('#CF2F2A')), 9));
  g.with(M4.move(0, 2.12, -0.32), (q) => {
    q.lathe([[0.004, 0], [0.035, 0.07], [0.1, 0.2], [0.17, 0.33], [0.212, 0.45], [0.215, 0.52], [0.185, 0.61], [0.12, 0.675], [0.05, 0.7], [0.001, 0.704]], red, 28);
    for (const s of SIDES) q.with(M4.of(M4.move(0, 0.48, s * 0.165), M4.rx((s * PI) / 2)), (p) => { p.cyl(0, 0, 0, 0.1, 0.06, of('gloss', rgb('#FFFFFF')), 0.085, 22); p.tube((t) => [Math.cos(t * TAU) * 0.1, 0.045, Math.sin(t * TAU) * 0.1], 0.014, shade(red, 0.85), 24, 7); });
  });
}

/** A green iron lamp post with a lantern, 3.9 m high. */
export function richLamp(g: MeshBuilder): void {
  const green = of('metal', rgb('#2F6350'));
  g.lathe([[0.22, 0], [0.22, 0.08], [0.17, 0.12], [0.165, 0.3], [0.19, 0.34], [0.13, 0.4], [0.1, 0.62], [0.12, 0.66], [0.07, 0.74], [0.062, 0.85]], green, 16);
  g.cyl(0, 0.8, 0, 0.058, 2.2, green, 0.046, 12); for (const [y, r] of [[1.2, 0.075], [2.7, 0.07], [2.98, 0.11]]) g.lathe([[0.046, y - 0.05], [r, y - 0.018], [r, y + 0.018], [0.046, y + 0.05]], green, 14);
  for (const s of SIDES) g.tube((t) => [s * (0.04 + t * 0.3), 2.82 + Math.sin(t * PI) * 0.03, 0], 0.016, green, 6, 6);
  g.with(M4.move(0, 3.0, 0), (q) => lantern(q, 0, 0, 0, 1.2));
}

/** Leaves that fell on the ground around these spots: `at` is where, `y` how high the ground is there, and `many` how many. */
export function fallenLeaves(g: MeshBuilder, spots: readonly { at: readonly [number, number]; reach: number; many: number }[], ground: (x: number, z: number) => number | null, long: number): void {
  const colors = ['#D98A35', '#C9702C', '#DDB13F', '#A9B04A', '#B85A2A'].map((c) => of('foliage', rgb(c)));
  spots.forEach(({ at, reach, many }, s) => { for (let i = 0; i < many; i++) {
    const k = s * 31.7 + i * 2.3, a = rnd(k) * TAU, r = Math.sqrt(rnd(k + 0.4)) * reach, x = at[0] + Math.cos(a) * r, z = at[1] + Math.sin(a) * r, y = ground(x, z), turn = rnd(k + 0.8) * TAU;
    if (y !== null) g.leaf([x, y + 0.012, z], [0, 1, 0], [Math.cos(turn), 0.06 + rnd(k + 0.2) * 0.22, Math.sin(turn)], long * (0.7 + rnd(k + 0.6) * 0.6), long * 0.62, colors[Math.floor(rnd(k + 0.9) * colors.length)], 0.9 + rnd(k + 1.1) * 0.25, true);
  } });
}
