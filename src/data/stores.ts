import type { ColorId } from './colors';
import type { FurnitureId } from './furniture';
import type { House, Room } from './house';
import { FIRST_LOOK } from './looks';
import type { Shopkeeper } from './shopkeeper';
import type { SpecialId } from './specials';

/** A store with furniture that you walk around in, on two floors. It is built like your house, and everything in `wares` is for sale. */
export interface Store {
  id: string;
  name: string;
  plan: Pick<House, 'start' | 'rooms' | 'doorways' | 'stairs' | 'windows' | 'exit' | 'ways'>;
  /** The colors of the walls, for each room. */
  wallColors: Record<string, ColorId | undefined>;
  wares: { id: SpecialId; at: [number, number, number]; turn: number; color?: ColorId }[];
  /** Everything that is only there to look nice. */
  furniture: { kind: FurnitureId; at: [number, number, number]; turn: number; color?: ColorId }[];
  keeper: Shopkeeper;
}

const NORTH = 0, WEST = Math.PI / 2, SOUTH = Math.PI, EAST = -Math.PI / 2; // things against that wall face away from it
const UP = 3.3, HIGH = 3, Z: [number, number] = [-4, 4], MAIN: [number, number] = [-6, 4], STAIRS: [number, number] = [4.2, 6.3];
const floor = (id: string, y: number, wallpaper: Room['wallpaper'], flooring: Room['flooring']): Room => ({ id, x: MAIN, z: Z, y: [y, y + HIGH], floors: [{ x: MAIN, z: Z, y }], wallpaper, flooring });

export const stores: Store[] = [
  {
    id: 'furniture',
    name: 'The furniture store',
    plan: {
      start: { at: [-1, 3.2], yaw: 0, pitch: -0.08 },
      rooms: [
        // The stairs go up at the east end. Beside them the wall is open on both floors.
        { id: 'hall', x: STAIRS, z: Z, y: [0, UP + HIGH], floors: [{ x: STAIRS, z: [1.6, 4], y: 0 }, { x: STAIRS, z: [-4, -2.5], y: UP }], wallpaper: 'woodWall', flooring: 'herringbone' },
        floor('down', 0, 'halfPanels', 'herringbone'),
        floor('up', UP, 'forestWall', 'oakFloor'),
      ],
      doorways: [
        { x: [4, 4.2], z: [0.3, 3.8], y: [0, 2.6], walk: [1.1, 3.8] },
        { x: [4, 4.2], z: [-3.8, -2.6], y: [UP, UP + 2.3] },
        { x: [4, 4.2], z: [-2.2, 3.8], y: [UP + 0.95, UP + 2.3], rail: true },
      ],
      stairs: { x: STAIRS, z: [-2.5, 1.6], y: [0, UP], steps: 17 },
      windows: [
        { at: [-4, 0.45, 4], turn: SOUTH, wide: 3.2, high: 2.05 }, { at: [1.8, 0.45, 4], turn: SOUTH, wide: 3.2, high: 2.05 },
        ...[-4.2, -1, 2.2].map((x) => ({ at: [x, UP + 0.5, 4] as [number, number, number], turn: SOUTH, wide: 2.5, high: 2.0 })), { at: [5.25, UP + 0.5, 4], turn: SOUTH, wide: 1.4, high: 2.0 },
      ],
      exit: { at: [-1, 0, 4], turn: SOUTH, wide: 1.1, high: 2.2 },
      ways: { hall: [], down: [[4.1, 2.7]], landing: [[5.25, 2.1], [5.25, -3.2]], up: [[5.25, 2.1], [5.25, -3.2], [4.1, -3.2]] },
    },
    wallColors: { down: 'white', hall: undefined, up: undefined },
    wares: [
      // Downstairs: the aquarium is the first thing you see, and the stylish corner is on the left.
      { id: 'giantAquarium', at: [-1, 0, -3.6], turn: NORTH },
      { id: 'curvySofa', at: [-5.35, 0, -0.5], turn: WEST }, { id: 'glassTable', at: [-3.75, 0, -0.5], turn: WEST }, { id: 'twistCandles', at: [-3.75, 0.4, -0.5], turn: WEST },
      { id: 'loungeChair', at: [-3.75, 0, -2.25], turn: 0.35 }, { id: 'globeLamp', at: [-5.6, 0, -2.2], turn: WEST }, { id: 'archShelf', at: [-4.9, 0, -3.8], turn: NORTH }, { id: 'lightMirror', at: [-5.7, 0, 1.75], turn: WEST },
      // Upstairs: the forest.
      { id: 'treehouseBed', at: [-4.7, UP, -2.85], turn: NORTH }, { id: 'leafBed', at: [-1.2, UP, -2.85], turn: NORTH }, { id: 'fireflyLamp', at: [0.15, UP + 0.4, -3.45], turn: NORTH },
      { id: 'mossRug', at: [-1.2, UP, -0.5], turn: NORTH }, { id: 'branchDesk', at: [2.1, UP, -3.6], turn: NORTH }, { id: 'acornChair', at: [2.5, UP, -2.0], turn: 0.3 },
    ],
    furniture: [
      { kind: 'counter', at: [1.95, 0, -1.9], turn: NORTH, color: 'teal' }, { kind: 'counter', at: [2.95, 0, -1.9], turn: NORTH, color: 'teal' },
      { kind: 'easel', at: [1.1, 0, -3.35], turn: 0.3 }, { kind: 'monstera', at: [3.55, 0, -3.5], turn: NORTH }, { kind: 'plant', at: [-5.5, 0, 3.4], turn: NORTH }, { kind: 'monstera', at: [3.5, 0, -0.45], turn: NORTH },
      { kind: 'rugFluffy', at: [-4.05, 0, -0.5], turn: WEST }, { kind: 'poster', at: [4, 1.7, -0.8], turn: EAST }, { kind: 'moonPicture', at: [2.45, 1.95, -4], turn: NORTH },
      { kind: 'pendants', at: [2.45, HIGH, -1.7], turn: NORTH }, { kind: 'roundLight', at: [-4, HIGH, 1.6], turn: NORTH }, { kind: 'roundLight', at: [1.2, HIGH, 1.8], turn: NORTH },
      { kind: 'stumpTable', at: [0.15, UP, -3.45], turn: NORTH }, { kind: 'pineTree', at: [-5.2, UP, 3.1], turn: NORTH }, { kind: 'blossomTree', at: [3.1, UP, 3.0], turn: NORTH }, { kind: 'toadstools', at: [-2.6, UP, 3.4], turn: NORTH },
      { kind: 'starLights', at: [-1.2, UP + HIGH, -1.2], turn: NORTH }, { kind: 'roundLight', at: [1.8, UP + HIGH, 0.6], turn: NORTH }, { kind: 'roundLight', at: [-4.2, UP + HIGH, 0.8], turn: NORTH },
    ],
    keeper: {
      name: 'Leo',
      wears: 'paint',
      size: 0.94,
      look: { ...FIRST_LOOK, skin: 'almond', eyes: 'round', eyeColor: 'green', hair: 'short', hairColor: 'dark', fringe: 'swept', top: 'stripes', topColor: 'white', bottom: 'overalls', bottomColor: 'denim', shoes: 'highTops', shoeColor: 'red', hat: 'beanie', hatColor: 'orange' },
      at: [2.45, -2.75],
      says: {
        hello: 'Hey! I’m Leo. I design everything in here. The forest is upstairs!',
        again: 'Hey, you’re back! Look around as long as you want.',
        ask: 'Want to see everything at once? I have pictures.',
        bought: ['Nice! I’ll bring it to your house.', 'Great pick. That’s one of my favorites.', 'Yes! It’s going to look so good at your place.'],
      },
    },
  },
];
