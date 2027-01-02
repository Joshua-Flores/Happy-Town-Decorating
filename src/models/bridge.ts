import type { MeshBuilder } from '../engine/meshBuilder';
import { M4 } from '../engine/math';
import { LOOK, of } from '../engine/surfaces';
import { C, rgb, shade } from './palette';

// The big bridge into New York: two stone towers with pointed arches, and the road hanging from long cables.
const STONE = of('brick', rgb(LOOK.rich ? '#CDAE8E' : '#E0C3A4')), STEEL = of('metal', rgb('#6F8FA8')), SIDES = [-1, 1];
/** Half the width of the bridge, and how high its towers are. */
export const BRIDGE = { half: 9, high: 36 };

/** One tower, with an arch for each direction. */
export function bridgeTower(g: MeshBuilder, deep: number): void {
  const { half, high } = BRIDGE, w = half + 1.6, d = 5, open = { from: 1.3, to: 7.7, straight: 12.5, top: 17.5 }, light = shade(STONE, 1.08);
  g.box(0, -deep - 3, 0, w * 2 + 3, deep + 1.6, d + 3, shade(STONE, 0.86));
  for (const s of [-1, 0, 1]) { const x0 = s ? open.to : -open.from, x1 = s ? w : open.from; g.box(s ? (s * (x0 + x1)) / 2 : 0, -1.5, 0, x1 - x0, open.straight + 1.5, d, STONE); }
  // The arch comes to a point.
  const mid = (open.from + open.to) / 2, wide = (open.to - open.from) / 2, n = 12, line = Array.from({ length: n * 2 + 1 }, (_, i) => { const t = i / n - 1; return [mid + t * wide, open.straight + (open.top - open.straight) * (1 - Math.abs(t) ** 1.7)]; });
  for (const s of SIDES) for (const z of SIDES) {
    const pts = [...line.map(([x, y]) => [s * x, y, (z * d) / 2]), ...line.map(([x]) => [s * x, high - 8, (z * d) / 2])], k = line.length;
    g.add(pts, line.slice(1).flatMap((_, i) => [[i, i + 1, k + 1 + i], [i, k + 1 + i, k + i]]), STONE, true);
  }
  for (const s of SIDES) g.add([...line.map(([x, y]) => [s * x, y, d / 2]), ...line.map(([x, y]) => [s * x, y, -d / 2])], line.slice(1).flatMap((_, i) => [[i, i + 1, line.length + 1 + i], [i, line.length + 1 + i, line.length + i]]), shade(STONE, 0.8), true);
  for (const s of [-1, 0, 1]) { const x0 = s ? open.to : -open.from, x1 = s ? w : open.from; g.box(s ? (s * (x0 + x1)) / 2 : 0, open.straight, 0, x1 - x0, high - 8 - open.straight, d, STONE); }
  g.box(0, high - 8, 0, w * 2, 6.6, d, STONE); g.box(0, high - 8.4, 0, w * 2 + 0.7, 0.7, d + 0.7, light); g.box(0, high - 1.4, 0, w * 2 + 1.6, 1.4, d + 1.6, light); g.box(0, high, 0, w * 2 + 0.4, 0.8, d + 0.4, shade(STONE, 0.92));
  for (const x of [-w, -open.from, open.from, w]) for (const z of SIDES) g.box(x * 0.985, 0, (z * d) / 2, 0.5, high - 8, 0.4, light);
}

/** The road over the water, with railings, and the cables that hold it. */
export function bridgeDeck(g: MeshBuilder, from: number, to: number, towers: readonly [number, number]): void {
  const { half, high } = BRIDGE, long = from - to, mid = (from + to) / 2, top = high - 1.2, [a, b] = towers;
  g.box(0, -1.7, mid, half * 2, 1.55, long, STEEL); for (const s of SIDES) { g.box(s * half, -1.9, mid, 0.4, 2.3, long, shade(STEEL, 1.12)); for (const y of [0.75, 1.15]) g.box(s * half, y, mid, 0.09, 0.09, long, shade(STEEL, 1.2)); }
  for (let z = from; z >= to; z -= 4) for (const s of SIDES) g.box(s * half, 0.3, z, 0.1, 0.9, 0.1, shade(STEEL, 1.2));
  const sag = (z: number) => (z < a && z > b ? 4 + (top - 4) * ((z - (a + b) / 2) / ((a - b) / 2)) ** 2 : z >= a ? 1.2 + (top - 1.2) * (1 - (z - a) / (from + 4 - a)) ** 1.6 : 1.2 + (top - 1.2) * (1 - (b - z) / (b - to + 4)) ** 1.6);
  for (const s of SIDES) {
    g.tube((t) => { const z = from + 3.5 - t * (long + 7); return [s * half, sag(z), z]; }, 0.26, of('metal', rgb('#8FB0C6')), 60, 8);
    for (let z = from - 3; z > to + 3; z -= 3.6) { const h = sag(z); if (h > 1.8) g.tube((t) => [s * half, 0.4 + t * (h - 0.4), z], 0.045, C.silver, 1, 5); }
  }
}

/** The wall where the land stops and the water starts. */
export function quay(g: MeshBuilder, z: number, deep: number, wide: number): void { g.box(0, -deep - 2, z, wide, deep + 1.97, 1.6, of('stone', rgb('#C9BBAE'))); for (const s of SIDES) g.box(s * (wide / 4 + BRIDGE.half / 2 + 0.4), -0.05, z, wide / 2 - BRIDGE.half - 0.8, 0.8, 0.7, rgb('#E6DBCF')); }

/** A sign over the whole road, on two posts. The words are put on it apart. */
export function roadSign(g: MeshBuilder): void {
  for (const s of SIDES) { g.cyl(s * 7.6, 0, 0, 0.16, 7.6, C.silver, 0.13, 12); g.with(M4.move(s * 7.6, 7.6, 0), (q) => q.ball(0, 0.1, 0, 0.24, 0.24, 0.24, C.gold, 14, 9)); }
  for (const y of [5.6, 7.1]) g.box(0, y, -0.1, 15.2, 0.12, 0.12, C.silver);
  g.box(0, 5.35, 0, 8.4, 2.1, 0.14, of('gloss', rgb('#2F8F6B'))); g.box(0, 5.27, -0.01, 8.6, 2.26, 0.1, C.white);
}
