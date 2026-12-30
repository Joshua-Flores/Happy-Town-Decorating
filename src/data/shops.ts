import type { Vec3 } from '../engine/math';
import type { ProductId } from './clothes';
import type { ColorId } from './colors';
import type { FurnitureId } from './furniture';
import type { Inset, Room } from './house';
import { FIRST_LOOK } from './looks';
import type { Shopkeeper } from './shopkeeper';

/** One room with clothes for sale. To open another shop, add it to `shops` and let a door in town.ts lead to it. The furniture store is in stores.ts. */
export interface Shop {
  id: string;
  name: string;
  start: { at: [number, number]; yaw: number; pitch: number };
  room: Room;
  wallColor?: ColorId;
  windows: Inset[];
  /** The front door, which leads back to town. */
  exit: Inset;
  /** Blocks that things are shown on. `size` is how wide, high and deep, and `turn` is the way they face. */
  stands: { at: [number, number]; turn: number; size: Vec3; color: string; shows: { product: ProductId; /** From the middle of the stand, sideways. */ x?: number; /** Shows the back of it. */ back?: true }[] }[];
  furniture: { kind: FurnitureId; at: Vec3; turn: number; color?: ColorId }[];
  keeper: Shopkeeper;
}

const NORTH = 0, WEST = Math.PI / 2, SOUTH = Math.PI, EAST = -Math.PI / 2; // things against that wall face away from it
const X: [number, number] = [-4, 4], Z: [number, number] = [-3.2, 3.2], HIGH = 2.9;

export const shops: Shop[] = [
  {
    id: 'clothes',
    name: 'The clothes shop',
    start: { at: [0, 2.6], yaw: 0, pitch: -0.17 },
    room: { id: 'shop', x: X, z: Z, y: [0, HIGH], floors: [{ x: X, z: Z, y: 0 }], wallpaper: 'thinStripes', flooring: 'herringbone' },
    wallColor: 'pink',
    windows: [{ at: [-2.45, 0.8, Z[1]], turn: SOUTH, wide: 2.0, high: 1.4 }, { at: [2.45, 0.8, Z[1]], turn: SOUTH, wide: 2.0, high: 1.4 }],
    exit: { at: [0, 0, Z[1]], turn: SOUTH, wide: 1.0, high: 2.1 },
    stands: [
      { at: [0, 0.35], turn: NORTH, size: [2.2, 0.34, 0.72], color: '#FFD98A', shows: [{ product: 'beanie', x: -0.7 }, { product: 'cap' }, { product: 'headphones', x: 0.7 }] },
      { at: [-3.4, -1.9], turn: WEST, size: [0.95, 0.5, 0.8], color: '#F7B8CB', shows: [{ product: 'denim' }] },
      { at: [-3.4, -0.3], turn: WEST, size: [0.95, 0.62, 0.8], color: '#C3AEEA', shows: [{ product: 'starJacket', back: true }] },
      { at: [-3.4, 1.3], turn: WEST, size: [0.95, 0.5, 0.8], color: '#F7B8CB', shows: [{ product: 'varsity' }] },
      { at: [3.4, -1.9], turn: EAST, size: [0.95, 0.72, 0.8], color: '#9AD9C2', shows: [{ product: 'backpack' }] },
      { at: [3.4, -0.3], turn: EAST, size: [0.95, 0.86, 0.8], color: '#FFD98A', shows: [{ product: 'highTops' }] },
      { at: [3.4, 1.3], turn: EAST, size: [0.95, 0.72, 0.8], color: '#9AD9C2', shows: [{ product: 'sling' }] },
    ],
    furniture: [
      { kind: 'counter', at: [-0.5, 0, -1.75], turn: NORTH, color: 'lilac' }, { kind: 'counter', at: [0.5, 0, -1.75], turn: NORTH, color: 'lilac' },
      { kind: 'clothesRack', at: [2.1, 0, -2.85], turn: NORTH }, { kind: 'tallMirror', at: [-2.0, 0, -2.85], turn: NORTH, color: 'yellow' },
      { kind: 'plant', at: [-3.5, 0, 2.7], turn: NORTH }, { kind: 'monstera', at: [3.35, 0, 2.6], turn: NORTH },
      { kind: 'rugRound', at: [0, 0, 1.85], turn: NORTH, color: 'pink' },
      { kind: 'neonStar', at: [0, 2.35, Z[0]], turn: NORTH }, { kind: 'photoWall', at: [X[0], 2.05, -1.1], turn: WEST }, { kind: 'poster', at: [X[1], 1.95, 0.5], turn: EAST },
      { kind: 'roundLight', at: [-2.2, HIGH, 0], turn: NORTH }, { kind: 'roundLight', at: [2.2, HIGH, 0], turn: NORTH },
    ],
    keeper: {
      name: 'Juno',
      wears: 'tape',
      look: { ...FIRST_LOOK, skin: 'caramel', eyes: 'lashes', eyeColor: 'gold', hair: 'topknot', hairColor: 'mint', fringe: 'swept', top: 'long', topColor: 'black', bottom: 'pants', bottomColor: 'red', shoes: 'highTops', shoeColor: 'yellow', glasses: 'round', glassesColor: 'yellow', earrings: 'hoops', earringColor: 'gold' },
      at: [0, -2.45],
      says: {
        hello: 'Hi, come in! I’m Juno. I make everything in here myself.',
        again: 'You’re back! Have a look around.',
        ask: 'Do you want to see everything at once? I have pictures.',
        bought: ['Ooh, that is so you.', 'Good choice. I was hoping you would pick that one.', 'Wear it a lot. That’s what it’s for.'],
      },
    },
  },
];
