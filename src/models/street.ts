import { CONFIG } from '../config';
import { M4, type Mat4, type Vec3 } from '../engine/math';
import { MeshBuilder } from '../engine/meshBuilder';
import type { Renderer } from '../engine/renderer';
import { makeModel, Prop } from '../engine/toon';
import { C, PI, rgb, shade } from './palette';
import { SHOPS, type ShopId } from './shops';

// Warm stone, so the low sun turns it peach and the purple fill turns it mauve-gray.
const CURB = rgb('#B39C8C');

/** The set pieces a level can be built from. */
export type SceneryPiece =
  | { build: 'stones'; half: number; repeat: number }
  | { build: 'shopRow'; z: number; facing: 1 | -1; from: number; gap: number; shops: { shop: ShopId; tint?: Vec3; flip?: boolean }[] }
  | { build: 'curbs'; z: number; from: number; count: number }
  | { build: 'poles'; xs: number[]; z: number }
  | { build: 'gardenEnds' };

export function buildScenery(pieces: SceneryPiece[], renderer: Renderer): Prop[] {
  return pieces.flatMap((p) => {
    switch (p.build) {
      case 'stones': return [stones(p.half, p.repeat, renderer)];
      case 'shopRow': return shopRow(p, renderer);
      case 'curbs': return [one((g) => { for (const z of [-p.z, p.z]) for (let i = 0; i < p.count; i++) g.box(p.from + i * 1.57, 0, z, 1.53, 0.09, 0.76, shade(CURB, 0.94 + (i % 3) * 0.06)); })];
      case 'poles': return [one((g) => {
        for (const x of p.xs) for (const z of [-p.z, p.z]) { g.cyl(x, 0, z, 0.065, 4.0, C.dark, 0.05, 10); g.cyl(x, 0, z, 0.12, 0.16, shade(C.dark, 0.8), 0.09, 10); g.ball(x, 4.08, z, 0.12, 0.12, 0.12, C.gold, 14, 10); }
      })];
      case 'gardenEnds': return [one(gardenEnds)];
    }
  });
}

const one = (fn: (g: MeshBuilder) => void): Prop => { const g = new MeshBuilder(); fn(g); return new Prop(makeModel(g)); };

function shopRow(row: Extract<SceneryPiece, { build: 'shopRow' }>, renderer: Renderer): Prop[] {
  let x = row.from;
  return row.shops.flatMap(({ shop, tint = [1, 1, 1], flip = false }) => {
    const s = SHOPS[shop], middle = x + s.w / 2;
    const m: Mat4 = row.facing > 0 ? M4.move(middle, 0, row.z) : M4.of(M4.move(-middle, 0, row.z), M4.ry(PI));
    x += s.w + row.gap;
    const body = new MeshBuilder();
    body.box(0, 0, -1.36, s.w, s.h, 2.7, [s.wall[0] * tint[0], s.wall[1] * tint[1], s.wall[2] * tint[2]]);
    s.extra(body);
    for (let i = 0; i < body.data.length; i += MeshBuilder.STRIDE) for (let j = 0; j < 3; j++) body.data[i + 9 + j] *= tint[j];
    const front = new MeshBuilder();
    front.panel(s.w, s.h, 0.012, flip, tint);
    const parts = [new Prop(makeModel(body)), new Prop(makeModel(front, { line: 0, map: renderer.texture(`art/${shop}.jpg`), mapGlow: CONFIG.light.paintedGlow, castShadow: false }))];
    parts.forEach((p) => p.setMatrix(m));
    return parts;
  });
}

// Garden walls that close off both ends, with trees behind.
function gardenEnds(g: MeshBuilder): void {
  for (const s of [-1, 1]) {
    for (let i = 0; i < 9; i++) { g.box(s * 10.3, 0, -4.2 + i * 1.05, 0.5, 1.05, 1.02, shade(CURB, 0.92 + (i % 2) * 0.1)); g.box(s * 10.3, 1.05, -4.2 + i * 1.05, 0.66, 0.13, 1.04, shade(CURB, 1.14)); }
    for (let i = 0; i < 16; i++) { const z = -5 + i * 0.68; g.ball(s * 10.95, 1.35 + (i % 3) * 0.14, z, 0.55, 0.6, 0.5, i % 2 ? C.moss : C.leaf, 12, 8); }
    for (let i = 0; i < 6; i++) {
      const z = -7 + i * 2.8, h = 2.6 + ((i * 37) % 10) * 0.12, x = s * (13 + (i % 2) * 1.6);
      g.cyl(x, 0, z, 0.22, h, C.dark, 0.16, 9);
      for (const [a, b, c, r] of [[0, h + 0.7, 0, 1.25], [0.7, h + 0.1, 0.4, 1.0], [-0.6, h + 0.15, -0.5, 1.05], [0.1, h + 0.1, -0.8, 0.9]]) g.ball(x + a, b, z + c, r, r * 0.86, r, (i + (a > 0 ? 1 : 0)) % 2 ? C.moss : C.leaf, 14, 9);
    }
  }
}

function stones(half: number, repeat: number, renderer: Renderer): Prop {
  const rnd = (n: number) => { const v = Math.sin(n * 91.7) * 4375.5; return v - Math.floor(v); };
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
  const g = new MeshBuilder();
  g.add([[-half, 0, -half], [half, 0, -half], [half, 0, half], [-half, 0, half]], [[0, 2, 1], [0, 3, 2]], [1, 1, 1], true, [[0, 0], [repeat, 0], [repeat, repeat], [0, repeat]]);
  return new Prop(makeModel(g, { line: 0, map: renderer.texture(canvas), castShadow: false }));
}
