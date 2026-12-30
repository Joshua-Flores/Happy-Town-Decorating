import { CONFIG } from '../config';
import type { Level, Town } from '../data/types';
import { clamp } from '../engine/math';

type Spot = [number, number];
/** How much you hear of something, from 0 to 1, before its own loudness, and the spot it comes from. */
export interface Heard { much: number; at: Spot }
export interface Around { birds: Heard; ducks: Heard[]; murmur: Heard }

/** 1 up to `near` meters away, and nothing from `reach` meters on. It fades quickly at first, as real sounds do. */
export const fading = (away: number, { near, reach }: { near: number; reach: number }): number => clamp((reach - away) / (reach - near), 0, 1) ** 2;

/** Several places that make the same sound. It is as loud as the loudest, and in between two of them it comes from both, so it never jumps from one side to the other. */
export function together(spots: Spot[], [x, z]: Spot, how: { near: number; reach: number }): Heard {
  let much = 0, all = 0, sx = 0, sz = 0;
  for (const [a, b] of spots) { const m = fading(Math.hypot(a - x, b - z), how); much = Math.max(much, m); all += m; sx += a * m; sz += b * m; }
  return { much, at: all ? [sx / all, sz / all] : [x, z] };
}

/** Says what you hear at a spot in town, when the party street is as lively as it gets. */
export function around(town: Town, level: Level): (at: Spot) => Around {
  const { birds, ducks, murmur } = CONFIG.sound.around, trees = town.things.flatMap((t) => (t.birds ? [t.at] : []));
  const streets = level.scenery.flatMap((s) => (s.build === 'stones' ? [s] : []));
  return (at) => {
    const [x, z] = at, far = (p: Spot) => Math.hypot(p[0] - x, p[1] - z);
    const doors = streets.map((s): Spot => [clamp(x, s.x[0], s.x[1]), clamp(z, s.z[0], s.z[1])]);
    const street = doors.reduce((a, b) => (far(b) < far(a) ? b : a), doors[0] ?? [Infinity, Infinity]);
    return {
      birds: together(trees, at, birds),
      ducks: town.ducks.map((d) => ({ much: fading(far(d.at), ducks), at: d.at })),
      murmur: { much: murmur.outside * fading(far(street), murmur), at: street },
    };
  };
}
