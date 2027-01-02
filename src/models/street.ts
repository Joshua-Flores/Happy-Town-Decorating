import { CONFIG } from '../config';
import { M4, type Mat4, type Vec3 } from '../engine/math';
import { MeshBuilder } from '../engine/meshBuilder';
import type { Renderer } from '../engine/renderer';
import { makeModel, Prop } from '../engine/toon';
import { LOOK, of } from '../engine/surfaces';
import { pave } from './ground';
import { C, PI, rgb, shade } from './palette';
import { SHOPS, type ShopId } from './shops';

// Warm stone, so the low sun turns it peach and the purple fill turns it mauve-gray.
const CURB = of('stone', rgb('#B39C8C'));

/** The set pieces a level can be built from. */
export type SceneryPiece =
  | { build: 'stones'; x: [number, number]; z: [number, number] }
  | { build: 'shopRow'; z: number; facing: 1 | -1; from: number; gap: number; shops: { shop: ShopId; tint?: Vec3; flip?: boolean }[] }
  | { build: 'curbs'; z: number; from: number; count: number }
  | { build: 'poles'; xs: number[]; z: number }
  | { build: 'gardenEnds' };

export function buildScenery(pieces: SceneryPiece[], renderer: Renderer): Prop[] {
  return pieces.flatMap((p) => {
    switch (p.build) {
      case 'stones': return [pave((g) => g.add([[p.x[0], 0, p.z[0]], [p.x[1], 0, p.z[0]], [p.x[1], 0, p.z[1]], [p.x[0], 0, p.z[1]]], [[0, 2, 1], [0, 3, 2]], [1, 1, 1], true), renderer)];
      case 'shopRow': return shopRow(p, renderer);
      case 'curbs': return [one((g) => { for (const z of [-p.z, p.z]) for (let i = 0; i < p.count; i++) g.box(p.from + i * 1.57, 0, z, 1.53, 0.09, 0.76, shade(CURB, 0.94 + (i % 3) * 0.06)); })];
      case 'poles': return [one((g) => {
        for (const x of p.xs) for (const z of [-p.z, p.z]) { g.cyl(x, 0, z, 0.065, 4.0, C.dark, 0.05, 10); g.cyl(x, 0, z, 0.12, 0.16, shade(C.dark, 0.8), 0.09, 10); if (LOOK.rich) for (const y of [0.3, 2.2, 3.86]) g.lathe([[0.058, y - 0.05], [0.086, y - 0.02], [0.086, y + 0.02], [0.056, y + 0.05]], C.gold, 14); g.ball(x, 4.08, z, 0.12, 0.12, 0.12, C.gold, 14, 10); }
      })];
      case 'gardenEnds': return gardenEnds();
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
    for (const data of [body.data, body.far]) for (let i = 0; i < data.length; i += MeshBuilder.STRIDE) for (let j = 0; j < 3; j++) data[i + 9 + j] *= tint[j];
    const front = new MeshBuilder();
    front.panel(s.w, s.h, 0.012, flip, tint);
    const parts = [new Prop(makeModel(body)), new Prop(makeModel(front, { line: 0, map: renderer.texture(`art/${shop}.jpg`), mapGlow: CONFIG.light.paintedGlow, castShadow: false }))];
    parts.forEach((p) => p.setMatrix(m));
    return parts;
  });
}

/** How far from the middle the garden walls stand. */
export const WALL = 10.3;

// Garden walls at both ends, with trees behind. The west one has the way in from town, so its middle is open.
/** Walls, bushes and trees at both ends. Each tree is a model of its own, so what is behind you isn't drawn and what is far away gets simpler. */
function gardenEnds(): Prop[] {
  return [-1, 1].flatMap((s) => {
    const open = (z: number, half: number) => s < 0 && Math.abs(z) < half;
    const wall = one((g) => { for (let i = 0; i < 9; i++) if (!open(-4.2 + i * 1.05, 1.5)) { g.box(s * WALL, 0, -4.2 + i * 1.05, 0.5, 1.05, 1.02, shade(CURB, 0.92 + (i % 2) * 0.1)); g.box(s * WALL, 1.05, -4.2 + i * 1.05, 0.66, 0.13, 1.04, shade(CURB, 1.14)); } });
    const bushes = [0, 4, 8, 12].filter((from) => [0, 1, 2, 3].some((k) => !open(-5 + (from + k) * 0.68, 2.3))).map((from) => one((g) => { for (let i = from; i < from + 4; i++) { const z = -5 + i * 0.68; if (!open(z, 2.3)) g.ball(s * 10.95, 1.35 + (i % 3) * 0.14, z, 0.55, 0.6, 0.5, i % 2 ? C.moss : C.leaf, 12, 8); } }));
    const trees = [0, 1, 2, 3, 4, 5].filter((i) => !open(-7 + i * 2.8, 6)).map((i) => one((g) => {
      const z = -7 + i * 2.8, h = 2.6 + ((i * 37) % 10) * 0.12, x = s * (13 + (i % 2) * 1.6);
      g.cyl(x, 0, z, 0.22, h, C.dark, 0.16, 9);
      for (const [a, b, c, r] of [[0, h + 0.7, 0, 1.25], [0.7, h + 0.1, 0.4, 1.0], [-0.6, h + 0.15, -0.5, 1.05], [0.1, h + 0.1, -0.8, 0.9]]) g.ball(x + a, b, z + c, r, r * 0.86, r, (i + (a > 0 ? 1 : 0)) % 2 ? C.moss : C.leaf, 14, 9);
    }));
    return [wall, ...bushes, ...trees];
  });
}
