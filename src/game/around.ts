import { CONFIG } from '../config';
import type { Level, Town } from '../data/types';
import { clamp } from '../engine/math';

type Spot = [number, number];
/** How much you hear of each thing around you, from 0 to 1, before its own loudness. `street` is where the murmur comes from. */
export interface Around { birds: number; ducks: number; murmur: number; street: Spot }

/** 1 when you are there, and nothing from `reach` meters on. It fades quickly at first, as real sounds do. */
const near = (away: number, reach: number): number => clamp(1 - away / reach, 0, 1) ** 2;

/** Says what you hear at a spot in town, when the party street is as lively as it gets. */
export function around(town: Town, level: Level): (at: Spot) => Around {
  const { birds, ducks, murmur } = CONFIG.sound.around, { park, pond } = town;
  const streets = level.scenery.flatMap((s) => (s.build === 'stones' ? [s] : []));
  return (at) => {
    const [x, z] = at, inPark = clamp(1 - Math.max(0, Math.hypot(x - park.at[0], z - park.at[1]) - park.r) / birds.reach, 0, 1);
    const doors = streets.map((s): Spot => [clamp(x, s.x[0], s.x[1]), clamp(z, s.z[0], s.z[1])]), far = (p: Spot) => Math.hypot(p[0] - x, p[1] - z);
    const street = doors.reduce((a, b) => (far(b) < far(a) ? b : a), doors[0] ?? [Infinity, Infinity]);
    return {
      birds: birds.least + (1 - birds.least) * inPark,
      ducks: near(Math.max(0, Math.hypot(x - pond.at[0], z - pond.at[1]) - Math.min(...pond.half)), ducks.reach),
      murmur: murmur.outside * near(far(street), murmur.reach),
      street,
    };
  };
}
