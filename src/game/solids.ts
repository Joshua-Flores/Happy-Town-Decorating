import type { Level, Outdoors, Place, Solid } from '../data/types';
import { M4, type Mat4 } from '../engine/math';
import { buildingSolid } from '../models/buildings';
import { outdoorModel } from '../models/outdoors';

type Thing = Outdoors['things'][number];

/** Whether somebody stands at this door, who has to be asked first. */
export const hosted = ({ leads }: Place): boolean => leads.to === 'zoo' || leads.to === 'penthouse' || leads.to === 'map';

/** Where a thing in town stands. */
export const placed = ({ at, turn = 0, scale = 1 }: Thing): Mat4 => M4.of(M4.move(at[0], 0, at[1]), M4.ry(turn), M4.scale(scale));

/** Parts of a thing, where they really are in town. */
const standing = (t: Thing, parts: Solid[] = []): Solid[] => parts.map((s) => {
  const { turn = 0, scale = 1 } = t, p = M4.pt(placed(t), [s.at[0], 0, s.at[1]]);
  const rest = { at: [p[0], p[2]] as [number, number], high: s.high * scale, turn, crown: s.crown && { y: s.crown.y * scale, r: s.crown.r * scale } };
  return 'half' in s ? { ...rest, half: [s.half[0] * scale, s.half[1] * scale] } : { ...rest, r: s.r * scale };
});
/** Its steps and porches, where nothing grows. */
export const bareOf = (t: Thing): Solid[] => standing(t, outdoorModel(t.build).bare);

/** Everything outdoors you can't walk through. `level` is the party street in it, if there is one. */
export function solidsOf(town: Outdoors, level: Level | null): Solid[] {
  const party: Solid[] = level ? [...level.door.solid, { at: [level.door.client[0], level.door.client[2]], r: 0.35, high: 0 }] : [];
  const things = town.things.flatMap((t) => standing(t, outdoorModel(t.build).solid));
  return [...party, ...town.places.flatMap((p): Solid[] => (hosted(p) ? [{ at: [p.facing[0], p.facing[2]], r: 0.35, high: 0 }] : [])), ...town.signs.map((s): Solid => ({ at: s.at, r: 0.2, high: 2 })), ...things, ...(town.buildings ?? []).map(buildingSolid)];
}
