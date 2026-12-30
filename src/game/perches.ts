import { CONFIG } from '../config';
import type { Town } from '../data/types';
import { M4, type Vec3 } from '../engine/math';
import { TOWN_MODELS, type TownModel } from '../models/town';
import { placed } from './solids';

/** `at` is where a twig comes out of the leaves, `seat` is where the bird on it stands, and `way` is out of the tree, in radians. */
export interface Perch { at: Vec3; seat: Vec3; way: number }

/** Where the birds in a tree sit: all around it, so that you see some from every side. */
export function perches(tree: Town['things'][number]): Perch[] {
  const { inTree, up: [low, high], out } = CONFIG.town.birds, { edge } = TOWN_MODELS[tree.build] as TownModel, m = placed(tree);
  if (!edge) return [];
  return Array.from({ length: inTree }, (_, i) => {
    const way = ((i + 0.35 * Math.sin(i * 5 + tree.at[0])) / inTree) * Math.PI * 2, at = M4.pt(m, edge(way, low + (high - low) * ((i * 0.618 + 0.3) % 1))) as Vec3, turned = way + (tree.turn ?? 0);
    return { at, way: turned, seat: [at[0] + Math.sin(turned) * out, at[1], at[2] + Math.cos(turned) * out] };
  });
}
