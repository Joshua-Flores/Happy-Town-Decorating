import { NO_STAIRS, type House, type Room } from './house';
import type { FlooringId } from './furniture';
import type { Vec3 } from '../engine/math';

type Span = [number, number];
const NORTH = 0, WEST = Math.PI / 2, SOUTH = Math.PI, EAST = -Math.PI / 2; // things against that wall face away from it
const HIGH = 3.4, GLASS = { up: 0.06, high: 3.16 };
const room = (id: string, x: Span, z: Span, flooring: FlooringId = 'marble'): Room => ({ id, x, z, y: [0, HIGH], floors: [{ x, z, y: 0 }], wallpaper: 'cream', wallColor: 'white', flooring });
/** A window from the floor to the ceiling. */
const glass = (x: number, z: number, turn: number, wide: number) => ({ at: [x, GLASS.up, z] as [number, number, number], turn, wide, high: GLASS.high });

/**
 * The penthouse, on top of a tower in New York. x goes east, z goes south and y goes up, in meters, the same way as in the city.
 * The elevator opens into a small hall. North of it is the living room, with the kitchen and the bathroom on the east side,
 * and the bedroom and the roof terrace on the west side, over the square.
 */
const plan: House = {
  name: 'My Penthouse',
  start: { at: [0, 3.2], yaw: 0, pitch: -0.02 },
  glass: true,
  front: 'elevator',
  rooms: [
    room('hall', [-1.6, 1.6], [2.2, 5]),
    room('living', [-4.6, 4.6], [-5, 2]),
    room('kitchen', [4.8, 9.6], [-5, 0]),
    room('bathroom', [4.8, 9.6], [0.2, 5]),
    room('bedroom', [-10.4, -4.8], [0, 5]),
    { ...room('terrace', [-10.4, -4.8], [-5, -0.2], 'walnutFloor'), outside: { rails: [NORTH, WEST] } },
  ],
  doorways: [
    { x: [-1.2, 1.2], z: [2, 2.2], y: [0, 2.7] },
    { x: [4.6, 4.8], z: [-3.9, -1.1], y: [0, 2.7] }, { x: [4.6, 4.8], z: [0.5, 1.6], y: [0, 2.2] },
    { x: [-4.8, -4.6], z: [0.4, 1.5], y: [0, 2.2] },
    // Out to the terrace, with a window beside the door.
    { x: [-4.8, -4.6], z: [-2.5, -0.9], y: [0, 2.7] }, { x: [-4.8, -4.6], z: [-4.7, -2.8], y: [0.1, 2.7], rail: true },
  ],
  stairs: NO_STAIRS,
  windows: [
    glass(-2.3, -5, NORTH, 4.1), glass(2.3, -5, NORTH, 4.1),
    glass(7.2, -5, NORTH, 4.2), glass(9.6, -2.6, EAST, 3.8),
    glass(9.6, 2.8, EAST, 2.6),
    glass(-10.4, 2.5, WEST, 4.3), glass(-7.6, 5, SOUTH, 3.6),
  ],
  exit: { at: [0, 0, 5], turn: SOUTH, wide: 1.3, high: 2.3 },
  ways: {
    hall: [], living: [[0, 2.1]], kitchen: [[0, 2.1], [4.7, -2.5]], bathroom: [[0, 2.1], [4.7, 1.05]],
    bedroom: [[0, 2.1], [-4.7, 0.95]], terrace: [[0, 2.1], [-4.7, -1.7]],
  },
  // What is there on the first visit. She can move or delete all of it.
  items: [
    { kind: 'sofa', at: [-1.4, 0, -2.1], rot: SOUTH }, { kind: 'coffeeTable', at: [-1.4, 0, -3.4], rot: SOUTH }, // in front of the glass, looking out
    { kind: 'fridge', at: [5.5, 0, -0.4], rot: SOUTH }, { kind: 'stove', at: [6.6, 0, -0.36], rot: SOUTH },
    { kind: 'bed', at: [-7.9, 0, 1.05], rot: NORTH }, { kind: 'nightstand', at: [-6.85, 0, 0.26], rot: NORTH },
    { kind: 'bathtub', at: [9.15, 0, 2.8], rot: EAST }, { kind: 'toilet', at: [6.0, 0, 4.62], rot: SOUTH },
    { kind: 'bench', at: [-7.6, 0, -0.48], rot: SOUTH }, { kind: 'plant', at: [-9.9, 0, -0.7], rot: SOUTH },
  ],
  panda: { at: [1.6, 0.6], facing: -0.6 },
};

/** A home that is for sale, and whoever sells it. */
export interface Penthouse {
  id: 'penthouse';
  name: string;
  price: number;
  about: string;
  /** Where the middle of the plan is in the city, and how high up. */
  at: Vec3;
  plan: House;
  doorman: { name: string; says: { /** `$$` is how much more she needs. */ short: string; sale: string; bought: string; again: string } };
}

export const penthouse: Penthouse = {
  id: 'penthouse',
  name: 'Penthouse',
  price: 500,
  about: 'At the very top of the building, with a roof terrace.',
  at: [22.5, 55.93, 1.5], // on the roof of the glass tower in city.ts
  plan,
  doorman: {
    name: 'Otis',
    says: {
      short: 'Good day! The penthouse at the very top is for sale. You need $$ more. People say you earn well at parties!',
      sale: 'Good day! The penthouse at the very top is for sale. It has glass walls, and a terrace over the whole city. Would you like it?',
      bought: 'Congratulations! Here is your key. Nobody has a better view than you.',
      again: 'Welcome back! Your elevator is ready.',
    },
  },
};
