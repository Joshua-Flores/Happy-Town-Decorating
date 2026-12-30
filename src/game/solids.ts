import type { Level, Solid, Town } from '../data/types';
import { M4, type Mat4 } from '../engine/math';
import { TOWN_MODELS, type TownModel } from '../models/town';

type Thing = Town['things'][number];

/** Where a thing in town stands. */
export const placed = ({ at, turn = 0, scale = 1 }: Thing): Mat4 => M4.of(M4.move(at[0], 0, at[1]), M4.ry(turn), M4.scale(scale));

/** Everything in town you can't walk through. */
export function solidsOf(town: Town, level: Level): Solid[] {
  const { door } = level;
  const things = town.things.flatMap((t) => ((TOWN_MODELS[t.build] as TownModel).solid ?? []).map((s): Solid => {
    const { turn = 0, scale = 1 } = t, p = M4.pt(placed(t), [s.at[0], 0, s.at[1]]);
    const rest = { at: [p[0], p[2]] as [number, number], high: s.high * scale, turn, crown: s.crown && { y: s.crown.y * scale, r: s.crown.r * scale } };
    return 'half' in s ? { ...rest, half: [s.half[0] * scale, s.half[1] * scale] } : { ...rest, r: s.r * scale };
  }));
  return [...door.solid, { at: [door.client[0], door.client[2]], r: 0.35, high: 0 }, ...town.places.flatMap((p): Solid[] => (p.leads.to === 'zoo' ? [{ at: [p.facing[0], p.facing[2]], r: 0.35, high: 0 }] : [])), ...town.signs.map((s): Solid => ({ at: s.at, r: 0.2, high: 2 })), ...things];
}
