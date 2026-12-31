import type { OutdoorModelId } from '../models/outdoors';
import type { Building, FacadeId } from './types';

const EAST = Math.PI / 2, WEST = -Math.PI / 2; // the way a front faces: 0 is south
type Spot = [number, number];

/** The way from Happy Town to New York. The road is straight and runs north along x = 0, so z gets smaller on the way there. */
export interface Ride {
  /** Where the bus sets off and where it arrives, and how far to the right it drives. */
  from: number;
  to: number;
  lane: number;
  /** The water, how far down it is, and the bridge over it with its two towers. */
  water: { from: number; to: number; deep: number };
  towers: [number, number];
  things: { build: OutdoorModelId; at: Spot; turn?: number; scale?: number }[];
  buildings: Building[];
  /** A sign over the road. */
  sign: { text: string; at: number };
  /** Cars that come the other way, by where they start. */
  cars: { kind: OutdoorModelId; from: number }[];
}

const both = <T>(fn: (side: 1 | -1) => T[]): T[] => [...fn(1), ...fn(-1)];
const wobble = (n: number) => { const v = Math.sin(n * 23.71 + 1.3) * 43758.5; return v - Math.floor(v); };

/** Shops at street level, and towers that get taller towards the middle of the city. */
const canyon = both((s) => Array.from({ length: 9 }, (_, i): Building => {
  const facades: FacadeId[] = ['brick', 'stone', 'glass', 'grid', 'deco'], fronts = ['#4C7C9A', '#D8453C', '#3F7F74', '#D9608F', '#C98A2E', '#5C6FB8'], n = i * 2 + (s > 0 ? 0 : 1), high = 21.4 + 3.4 * Math.round(2 + i * 1.9 + wobble(n) * 6);
  return { at: [s * 21, -268 - i * 21], turn: s > 0 ? WEST : EAST, wide: 18.5, deep: 20, high, facade: facades[(n * 2 + (s > 0 ? 0 : 1)) % 5], tint: ['#FFFFFF', '#FFE9DD', '#EEF2FA', '#FFF3E0'][n % 4], street: n % 4 === 2 ? 'lobby' : 'shop', front: fronts[n % 6], steps: high > 55 ? [{ from: 41.8, inside: 2 }] : [], top: (['tank', 'garden', 'mast', 'dome', 'tank'] as const)[(n + i) % 5] };
}));

export const ride: Ride = {
  from: 0,
  to: -372,
  lane: 3.6,
  water: { from: -104, to: -252, deep: 8 },
  towers: [-142, -214],
  sign: { text: 'New York', at: -78 },
  things: [
    { build: 'cottageRose', at: [17, -12], turn: WEST }, { build: 'townhouseSky', at: [-17, -20], turn: EAST }, { build: 'cottageSun', at: [-18, -47], turn: EAST }, { build: 'cottageMint', at: [18, -40], turn: WEST },
    ...both((s) => Array.from({ length: 13 }, (_, i) => ({ build: (['oak', 'blossom', 'pine', 'oak'] as const)[(i + (s > 0 ? 0 : 2)) % 4], at: [s * (10.6 + wobble(i + s) * 4 + (i % 3 ? 0 : 16)), 14 - i * 8.6] as Spot, turn: i, scale: 0.9 + wobble(i * 3 + s) * 0.5 }))),
    ...both((s) => Array.from({ length: 22 }, (_, i) => ({ build: (['pine', 'oak', 'oak'] as const)[i % 3], at: [s * (34 + wobble(i * 5 + s) * 34), 30 - i * 5.8] as Spot, turn: i, scale: 1.2 + wobble(i + 40) * 0.7 }))),
    ...both((s) => Array.from({ length: 6 }, (_, i) => ({ build: 'flowers' as const, at: [s * 8.4, 2 - i * 17] as Spot, turn: i }))),
    ...both((s) => [0, 1, 2, 3, 4, 5].map((i) => ({ build: 'cityLamp' as const, at: [s * 7.6, -262 - i * 26] as Spot, turn: EAST }))),
    ...both((s) => [0, 1, 2, 3, 4].map((i) => ({ build: 'oak' as const, at: [s * 8.4, -275 - i * 26] as Spot, turn: i, scale: 0.72 }))),
    ...both((s) => [0, 1, 2].map((i) => ({ build: (['planter', 'postBox', 'hydrant'] as const)[i], at: [s * 7.8, -283 - i * 32] as Spot, turn: EAST }))),
  ],
  buildings: [
    ...canyon,
    // The tallest tower, at the end of the street.
    { at: [0, -500], turn: 0, wide: 34, deep: 24, high: 112, facade: 'deco', trim: '#F7EAD2', street: 'lobby', steps: [{ from: 31.6, inside: 3 }, { from: 72.4, inside: 5.6 }, { from: 96, inside: 7.6 }], top: 'spire' },
  ],
  cars: [{ kind: 'taxi', from: -60 }, { kind: 'carBlue', from: -190 }, { kind: 'taxi', from: -285 }, { kind: 'carRed', from: -330 }, { kind: 'taxi', from: -420 }, { kind: 'carMint', from: -500 }],
};
