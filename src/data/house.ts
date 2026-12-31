import type { FlooringId, FurnitureId, WallpaperId } from './furniture';
import type { ColorId } from './colors';
import type { Vec3 } from '../engine/math';

type Span = [number, number];
/** A flat piece of floor you can walk on and put things on. */
export interface FloorPiece { x: Span; z: Span; y: number }
export interface Room { id: string; x: Span; z: Span; /** Floor and ceiling. */ y: Span; floors: FloorPiece[]; wallpaper: WallpaperId; /** For a wallpaper that can have any color. */ wallColor?: ColorId; flooring: FlooringId; /** Under the open sky. On the sides in `rails` (the way they face, like `turn`) there is a railing instead of a wall, and beams run over it to hang things from. */ outside?: { rails: number[] } }
/** Something set into a wall, that pictures can't hang on. `at` is the middle of its bottom edge, and `turn` the way it faces. */
export interface Inset { at: Vec3; turn: number; wide: number; high: number }

export interface House {
  name: string;
  start: { at: [number, number]; yaw: number; pitch: number };
  rooms: Room[];
  /** Gaps through the walls between rooms. */
  doorways: { x: Span; z: Span; y: Span; /** You can look through it, but not walk through. */ rail?: true; /** Only this part of `z` can be walked through, for example beside stairs. */ walk?: Span }[];
  /** They go up from south to north. A place on one floor has NO_STAIRS. */
  stairs: { x: Span; z: Span; y: Span; steps: number };
  windows: Inset[];
  /** The windows are real glass, with the world outside. Otherwise a painting shows what is behind them. */
  glass?: true;
  /** The front door, which leads back outdoors. */
  exit: Inset;
  /** What it looks like. Leave it out for a wooden door. */
  front?: 'elevator';
  /** How to walk to each room from the front hall: the spots to pass on the way. */
  ways: Record<string, [number, number][]>;
  items: { kind: FurnitureId; at: Vec3; rot: number }[];
  /** Where the panda waits for her: in sight of the front door. */
  panda: { at: [number, number]; facing: number };
}

/** Far outside, and never drawn. */
export const NO_STAIRS: House['stairs'] = { x: [98, 99], z: [98, 99], y: [0, 3], steps: 0 };

const NORTH = 0, WEST = Math.PI / 2, SOUTH = Math.PI, EAST = -Math.PI / 2; // things against that wall face away from it
const UP = 3, HIGH = 2.7;
const room = (id: string, x: Span, y: number, flooring: FlooringId): Room => ({ id, x, z: [-4, 4], y: [y, y + HIGH], floors: [{ x, z: [-4, 4], y }], wallpaper: 'cream', flooring });

/**
 * Your house. x goes east, z goes south and y goes up, in meters. A hall with the front door and the stairs runs through the middle:
 * downstairs the living room is on the west side and the kitchen on the east, and upstairs the bedroom and the bathroom.
 * The panda's garden room is a one-floor room on the far side of the living room.
 */
export const house: House = {
  name: 'My House',
  start: { at: [0.55, 3.35], yaw: 0.95, pitch: -0.12 },
  rooms: [
    { id: 'hall', x: [-1, 1], z: [-4, 4], y: [0, UP + HIGH], floors: [{ x: [-1, 1], z: [1.4, 4], y: 0 }, { x: [-1, 1], z: [-4, -2.4], y: UP }], wallpaper: 'cream', flooring: 'oakFloor' },
    room('living', [-6.8, -1.2], 0, 'oakFloor'),
    room('kitchen', [1.2, 5.6], 0, 'whiteTiles'),
    room('bedroom', [-6.8, -1.2], UP, 'oakFloor'),
    room('bathroom', [1.2, 5.6], UP, 'tileFloor'),
    { ...room('panda', [-12.4, -7], 0, 'grassFloor'), wallpaper: 'leaves' },
  ],
  doorways: [
    { x: [-7, -6.8], z: [-0.4, 1.2], y: [0, 2.15] },
    { x: [-1.2, -1], z: [1.95, 3.35], y: [0, 2.15] }, { x: [1, 1.2], z: [1.95, 3.35], y: [0, 2.15] },
    { x: [-1.2, -1], z: [-3.85, -2.55], y: [UP, UP + 2.15] }, { x: [1, 1.2], z: [-3.85, -2.55], y: [UP, UP + 2.15] },
  ],
  stairs: { x: [-1, 1], z: [-2.4, 1.4], y: [0, UP], steps: 15 },
  windows: [
    { at: [-4, 0.75, 4], turn: SOUTH, wide: 2.6, high: 1.3 },
    { at: [3.4, 0.95, 4], turn: SOUTH, wide: 1.9, high: 1.1 }, { at: [5.6, 1.05, -1], turn: EAST, wide: 1.4, high: 1.0 },
    { at: [-4, UP + 0.75, 4], turn: SOUTH, wide: 2.6, high: 1.3 }, { at: [-6.8, UP + 0.85, 0.4], turn: WEST, wide: 1.5, high: 1.2 },
    { at: [3.4, UP + 1.05, 4], turn: SOUTH, wide: 1.4, high: 1.0 },
    { at: [0, UP + 0.6, 4], turn: SOUTH, wide: 1.4, high: 1.5 },
    // The panda's room is almost all windows.
    { at: [-12.4, 0.4, -2], turn: WEST, wide: 2.6, high: 1.68 }, { at: [-12.4, 0.4, 2], turn: WEST, wide: 2.6, high: 1.68 },
    { at: [-9.7, 0.4, 4], turn: SOUTH, wide: 3.0, high: 1.68 },
  ],
  exit: { at: [0, 0, 4], turn: SOUTH, wide: 1.0, high: 2.1 },
  ways: {
    hall: [], living: [[-1.1, 2.65]], kitchen: [[1.1, 2.65]], panda: [[-1.1, 2.65], [-6.3, 0.4], [-7.5, 0.4]],
    landing: [[0, 1.9], [0, -3.1]], bedroom: [[0, 1.9], [0, -3.1], [-1.1, -3.2]], bathroom: [[0, 1.9], [0, -3.1], [1.1, -3.2]],
  },
  // What is there on the first visit. She can move or delete all of it.
  items: [
    { kind: 'sofa', at: [-4, 0, -3.55], rot: NORTH }, { kind: 'coffeeTable', at: [-4, 0, -2.3], rot: NORTH },
    { kind: 'fridge', at: [1.75, 0, -3.6], rot: NORTH }, { kind: 'stove', at: [2.75, 0, -3.64], rot: NORTH },
    { kind: 'bed', at: [-4, UP, -2.95], rot: NORTH }, { kind: 'nightstand', at: [-2.95, UP, -3.74], rot: NORTH },
    { kind: 'bathtub', at: [5.16, UP, -2.6], rot: EAST }, { kind: 'toilet', at: [2.6, UP, -3.62], rot: NORTH },
    { kind: 'pandaBed', at: [-10.9, 0, -3.3], rot: NORTH }, { kind: 'bambooGrove', at: [-8.0, 0, -3.3], rot: NORTH }, { kind: 'bambooPile', at: [-9.3, 0, -1.6], rot: 0.4 },
  ],
  panda: { at: [-2.6, 1.8], facing: 1.1 },
};
