import type { Texture } from 'three';
import { CONFIG } from '../config';
import type { Town } from '../data/types';
import { M4 } from '../engine/math';
import { MeshBuilder } from '../engine/meshBuilder';
import type { Renderer } from '../engine/renderer';
import { makeModel, Prop } from '../engine/toon';
import { LOOK, of } from '../engine/surfaces';
import { richGrass, richStones } from './richGround';
import { build, rgb, shade } from './palette';

const rnd = (n: number) => { const v = Math.sin(n * 91.7) * 4375.5; return v - Math.floor(v); };
const TILE = 2.56; // meters of paving in one picture
/** Heights of things that lie flat, in meters. Paving is the ground everything stands on. */
const EDGE_Y = -0.012, GRASS_Y = -0.025;

/** Lays paving stones over whatever shape `fn` draws. The pattern runs through the whole world, so pieces that overlap or touch show no seam. */
export function pave(fn: (g: MeshBuilder) => void, renderer: Renderer): Prop {
  const g = new MeshBuilder();
  fn(g);
  over(g, (x, z) => [(x + 32) / TILE, (z + 32) / TILE]);
  return new Prop(makeModel(g, { line: 0, ...(LOOK.rich ? richStones(renderer) : { map: stones(renderer) }), castShadow: false }));
}
/** Sets the texture position of every corner from where it is in the world. */
export function over(g: MeshBuilder, uv: (x: number, z: number) => [number, number]): void {
  for (let i = 0; i < g.data.length; i += MeshBuilder.STRIDE) [g.data[i + 13], g.data[i + 14]] = uv(g.data[i], g.data[i + 2]);
}

/** Grass, roads and plazas. */
export function townGround(town: Pick<Town, 'edge' | 'roads' | 'plazas'>, renderer: Renderer, bare: (x: number, z: number) => boolean = () => false): Prop[] {
  const grass = new MeshBuilder(), { edge } = town, far = 90, tile = LOOK.rich ? CONFIG.rich.ground.grassTile : CONFIG.town.ground.grassTile;
  const x = [edge.x[0] - far, 70], z = [edge.z[0] - far, edge.z[1] + far];
  grass.add([[x[0], GRASS_Y, z[0]], [x[1], GRASS_Y, z[0]], [x[1], GRASS_Y, z[1]], [x[0], GRASS_Y, z[1]]], [[0, 2, 1], [0, 3, 2]], [1, 1, 1], true);
  over(grass, (a, b) => [a / tile, b / tile]);
  const shapes = (g: MeshBuilder, y: number, extra: number, color: number[]) => {
    for (const r of town.roads) ribbon(g, r.through, r.width / 2 + extra, y, color);
    for (const p of town.plazas) disc(g, p.at, p.r + extra, y, color);
  };
  const rim = new MeshBuilder();
  shapes(rim, EDGE_Y, 0.28, of('stone', rgb('#C9B6A4')));
  return [
    new Prop(makeModel(grass, { line: 0, ...(LOOK.rich ? richGrass(renderer) : { map: renderer.texture(grassPicture()) }), castShadow: false, under: 4 })),
    new Prop(makeModel(rim, { line: 0, castShadow: false, under: 2 })),
    pave((g) => shapes(g, 0, 0, [1, 1, 1]), renderer),
    ...(LOOK.rich ? [new Prop(makeModel(build((g) => curbs(g, town, bare)), { line: 0, castShadow: false }))] : []),
  ];
}

/** A row of stones along every road and plaza, but not where one leads into another or up to a door. */
function curbs(g: MeshBuilder, { roads, plazas }: Pick<Town, 'roads' | 'plazas'>, bare: (x: number, z: number) => boolean): void {
  const { long, gap, wide, high } = CONFIG.rich.curb, pitch = long + gap, off = wide / 2 + 0.01, stone = of('stone', rgb('#CDBFAE')), lines = roads.map((r) => ({ line: smooth(r.through), half: r.width / 2 }));
  const open = (x: number, z: number) => !bare(x, z) && !plazas.some((p) => Math.hypot(x - p.at[0], z - p.at[1]) < p.r + off - 0.06) && !lines.some(({ line, half }) => toLine(x, z, line) < half + off - 0.06);
  let n = 0;
  const lay = (x: number, z: number, turn: number, size = long) => {
    // Only as long as there is room, so none of them sticks out into another road.
    const c = Math.cos(turn), s = Math.sin(turn), parts = 9, free = Array.from({ length: parts }, (_, i) => { const t = (i / (parts - 1) - 0.5) * size; return open(x + c * t, z - s * t); }), from = free.indexOf(true), to = free.lastIndexOf(true);
    if (to - from < 2) return;
    const a = (from / (parts - 1) - 0.5) * size, b = (to / (parts - 1) - 0.5) * size, m = (a + b) / 2;
    g.with(M4.of(M4.move(x + c * m, -0.03, z - s * m), M4.ry(turn)), (q) => q.box(0, 0, 0, b - a, 0.03 + high + rnd(n) * 0.008, wide, shade(stone, 0.92 + rnd(++n) * 0.14)));
  };
  const circle = ([cx, cz]: readonly number[], r: number) => { const many = Math.round((Math.PI * 2 * r) / pitch), size = (Math.PI * 2 * r) / many - gap; for (let i = 0; i < many; i++) { const a = (i / many) * Math.PI * 2; lay(cx + Math.sin(a) * r, cz + Math.cos(a) * r, a, size); } };
  for (const p of plazas) circle(p.at, p.r + off);
  for (const { line, half } of lines) {
    for (const end of [line[0], line[line.length - 1]]) circle(end, half + off);
    for (const s of [-1, 1]) {
      // Along the edge itself, which is longer than the middle of the road on the outside of a bend.
      const edge = line.map(([x, z], i) => { const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [x - ((b[1] - a[1]) / l) * s * (half + off), z + ((b[0] - a[0]) / l) * s * (half + off)]; });
      let left = pitch / 2;
      for (let i = 1; i < edge.length; i++) { const [a, b] = [edge[i - 1], edge[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]); for (; left < l; left += pitch) lay(a[0] + ((b[0] - a[0]) * left) / l, a[1] + ((b[1] - a[1]) * left) / l, -Math.atan2(b[1] - a[1], b[0] - a[0])); left -= l; }
    }
  }
}

/** How far a spot is from a line through these points. Ones that are far apart aren't next to each other on the road. */
export function toLine(x: number, z: number, line: readonly (readonly [number, number])[]): number {
  let least = Infinity;
  for (let i = 0; i < line.length; i++) {
    const [ax, az] = line[Math.max(0, i - 1)], [bx, bz] = line[i], dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz, t = l ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l)) : 0;
    if (l < 9) least = Math.min(least, Math.hypot(x - ax - dx * t, z - az - dz * t));
  }
  return least;
}

/** A smooth curve through the points, one step for about every meter. */
export function smooth(points: [number, number][]): [number, number][] {
  const out: [number, number][] = [];
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[Math.max(0, i - 1)], b = points[i], c = points[i + 1], d = points[Math.min(points.length - 1, i + 2)], n = Math.max(1, Math.round(Math.hypot(c[0] - b[0], c[1] - b[1])));
    for (let k = 0; k < n; k++) { const t = k / n; out.push([0, 1].map((j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3)) as [number, number]); }
  }
  out.push(points[points.length - 1]);
  return out;
}

function ribbon(g: MeshBuilder, through: [number, number][], half: number, y: number, color: number[]): void {
  const line = smooth(through), pts: number[][] = [], tris: number[][] = [];
  line.forEach(([x, z], i) => {
    const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l;
    pts.push([x + nx * half, y, z + nz * half], [x - nx * half, y, z - nz * half]);
    if (i) { const k = i * 2; tris.push([k - 2, k, k - 1], [k - 1, k, k + 1]); }
  });
  flat(g, pts, tris, color);
  for (const end of [line[0], line[line.length - 1]]) disc(g, end, half, y, color);
}
export function disc(g: MeshBuilder, [x, z]: readonly [number, number], r: number, y: number, color: number[]): void {
  const n = 40, pts = Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return [x + Math.cos(a) * r, y, z + Math.sin(a) * r]; });
  flat(g, [...pts, [x, y, z]], pts.map((_, i) => [(i + 1) % n, i, n]), color);
}
/** Adds triangles that all face up. */
function flat(g: MeshBuilder, pts: number[][], tris: number[][], color: number[]): void {
  const up = tris.map(([a, b, c]) => { const A = pts[a], B = pts[b], D = pts[c]; return (B[2] - A[2]) * (D[0] - A[0]) - (B[0] - A[0]) * (D[2] - A[2]) > 0 ? [a, b, c] : [a, c, b]; });
  g.add(pts, up, color, true, pts.map(() => [0, 0]));
}

// ---------- pictures ----------
let stonePicture: Texture | null = null;
function stones(renderer: Renderer): Texture {
  if (stonePicture) return stonePicture;
  const size = 512, canvas = document.createElement('canvas'); canvas.width = canvas.height = size;
  const x = canvas.getContext('2d')!;
  x.fillStyle = '#6A5148'; x.fillRect(0, 0, size, size);
  for (let r = 0; r < 4; r++) for (let i = -1; i < 3; i++) {
    const sx = i * 256 + (r % 2) * 128 + 5, sy = r * 128 + 5, q = r * 7 + ((i + 2) % 2) * 3 + (r % 2), t = rnd(q);
    x.fillStyle = `hsl(${18 + t * 12} ${20 + t * 9}% ${60 + t * 7}%)`; x.beginPath(); x.roundRect(sx, sy, 246, 118, 14); x.fill();
    x.fillStyle = 'rgba(255,226,190,.16)'; x.beginPath(); x.roundRect(sx + 8, sy + 6, 226, 30, 12); x.fill();
    x.fillStyle = 'rgba(84,48,52,.10)'; x.beginPath(); x.roundRect(sx + 6, sy + 88, 232, 24, 10); x.fill();
    for (let n = 0; n < 5; n++) { x.fillStyle = 'rgba(96,62,56,.18)'; x.beginPath(); x.ellipse(sx + 25 + rnd(q * 9 + n) * 195, sy + 22 + rnd(q * 5 + n * 3) * 72, 9, 4, rnd(n) * 3, 0, 7); x.fill(); }
  }
  return (stonePicture = renderer.texture(canvas));
}

export function grassPicture(): HTMLCanvasElement {
  const size = 512, canvas = document.createElement('canvas'); canvas.width = canvas.height = size;
  const x = canvas.getContext('2d')!;
  x.fillStyle = CONFIG.town.ground.grass; x.fillRect(0, 0, size, size);
  // Drawn nine times over, so the edges of the picture meet.
  const wrap = (cx: number, cy: number, draw: () => void) => { for (const dx of [-size, 0, size]) for (const dy of [-size, 0, size]) { x.save(); x.translate(cx + dx, cy + dy); draw(); x.restore(); } };
  for (let i = 0; i < 26; i++) wrap(rnd(i) * size, rnd(i + 40) * size, () => { x.fillStyle = i % 2 ? 'rgba(170,205,110,.26)' : 'rgba(74,140,84,.2)'; x.beginPath(); x.ellipse(0, 0, 40 + rnd(i + 80) * 60, 24 + rnd(i + 90) * 34, rnd(i) * 3, 0, 7); x.fill(); });
  for (let i = 0; i < 90; i++) wrap(rnd(i + 200) * size, rnd(i + 300) * size, () => { x.strokeStyle = i % 3 ? 'rgba(66,128,72,.5)' : 'rgba(206,226,140,.6)'; x.lineWidth = 3; x.lineCap = 'round'; for (const k of [-5, 0, 5]) { x.beginPath(); x.moveTo(k * 0.6, 0); x.lineTo(k * 1.4, -9 - (k ? 0 : 4)); x.stroke(); } });
  return canvas;
}
