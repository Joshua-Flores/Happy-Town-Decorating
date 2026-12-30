import type { Vec3 } from '../engine/math';
import type { ColorId } from './colors';
import type { FurnitureId } from './furniture';
import { NO_STAIRS, type House, type Room } from './house';
import { FIRST_LOOK, type Look } from './looks';

/** The famous decorator who owns the building. */
export interface Boss {
  name: string;
  look: Look;
  size: number;
  /** Where he waits the first time she comes, then in his own office, and where he stands in hers while she decorates. */
  at: { first: [number, number]; his: [number, number]; hers: [number, number] };
  says: {
    /** Over his head when she comes close, before they have met and while he has a theme for her. */
    waiting: string;
    ready: string;
    hello: string;
    /** Asking what to put on her door. */
    name: string;
    /** After she has said yes to a theme. */
    start: string;
    /** When she talks to him while she decorates, and when everything on the list is there. */
    working: string;
    perfect: string;
    /** When he has paid. */
    paid: string;
    /** When the office is done and she wants another theme. The old things go away. */
    again: string;
  };
}
export interface Office {
  id: string;
  name: string;
  plan: House;
  /** The room that is hers. Only that one can be decorated. */
  hers: string;
  /** Everything else in the building. She can't move it. */
  furniture: { kind: FurnitureId; at: Vec3; rot: number; color?: ColorId; /** It stands on the one with this number, counted from 1. */ on?: number }[];
  wallColors: Record<string, ColorId | undefined>;
  boss: Boss;
  /** Names over the two doors. */
  signs: { hers: Vec3; his: Vec3 };
  /** Where photos of her offices hang, the newest one first. They face south. */
  photos: { at: Vec3[]; wide: number; high: number };
  /** His picture of himself. */
  portrait: { at: Vec3; turn: number; size: number };
  /** Where the picture is taken from, and about where everyone stands. */
  photo: { camera: { pos: Vec3; yaw: number; pitch: number; fov: number }; you: [number, number]; boss: [number, number]; panda: [number, number] };
}

const NORTH = 0, WEST = Math.PI / 2, SOUTH = Math.PI, EAST = -Math.PI / 2; // things against that wall face away from it
const HIGH = 2.9;
const room = (id: string, x: [number, number], z: [number, number], wallpaper: Room['wallpaper'], flooring: Room['flooring']): Room => ({ id, x, z, y: [0, HIGH], floors: [{ x, z, y: 0 }], wallpaper, flooring });

/**
 * The office building, on one floor. You come in through the lobby. Behind it is a hallway with photos of all the offices she has made,
 * and two doors: the boss's office on the west side, and hers next to it.
 */
export const office: Office = {
  id: 'office',
  name: 'Glitz Design',
  hers: 'hers',
  plan: {
    name: 'Glitz Design',
    start: { at: [0, 6.5], yaw: 0, pitch: -0.03 },
    rooms: [
      room('hall', [-3.8, 3.8], [3, 7.6], 'halfPanels', 'bigChecks'),
      room('hallway', [-5.2, 5.2], [0.6, 2.8], 'cream', 'bigChecks'),
      room('his', [-6.6, -0.1], [-5.4, 0.4], 'thinStripes', 'herringbone'),
      room('hers', [0.1, 6.6], [-5.4, 0.4], 'cream', 'oakFloor'),
    ],
    doorways: [
      { x: [-1.7, 1.7], z: [2.8, 3], y: [0, 2.4] },
      { x: [-3.9, -2.7], z: [0.4, 0.6], y: [0, 2.15] }, { x: [2.7, 3.9], z: [0.4, 0.6], y: [0, 2.15] },
    ],
    stairs: NO_STAIRS,
    windows: [
      { at: [-2.4, 0.3, 7.6], turn: SOUTH, wide: 2.1, high: 2.2 }, { at: [2.4, 0.3, 7.6], turn: SOUTH, wide: 2.1, high: 2.2 },
      { at: [-6.6, 0.6, -2.5], turn: WEST, wide: 3.0, high: 1.75 }, { at: [6.6, 0.6, -2.2], turn: EAST, wide: 3.0, high: 1.75 },
    ],
    exit: { at: [0, 0, 7.6], turn: SOUTH, wide: 1.1, high: 2.2 },
    ways: { hall: [], hallway: [[0, 2.9]], his: [[0, 2.9], [-3.3, 1.6], [-3.3, 0.5]], hers: [[0, 2.9], [3.3, 1.6], [3.3, 0.5]] },
    items: [],
    panda: { at: [1.2, 5.6], facing: 0 },
  },
  furniture: [
    // The lobby.
    { kind: 'curvySofa', at: [-2.65, 0, 5.1], rot: WEST, color: 'white' }, { kind: 'glassTable', at: [-1.35, 0, 5.1], rot: WEST },
    { kind: 'counter', at: [2.75, 0, 4.75], rot: EAST, color: 'purple' }, { kind: 'counter', at: [2.75, 0, 5.73], rot: EAST, color: 'purple' },
    { kind: 'palm', at: [-3.3, 0, 3.5], rot: NORTH }, { kind: 'palm', at: [3.3, 0, 3.5], rot: NORTH }, { kind: 'chandelier', at: [0, HIGH, 5.2], rot: NORTH }, { kind: 'roundLight', at: [0, HIGH, 1.7], rot: NORTH },
    { kind: 'roses', at: [0, 0.9, 0.1], rot: 0, on: 3 }, { kind: 'laptop', at: [0, 0.9, 0], rot: 0, on: 4 },
    // The hallway.
    { kind: 'monstera', at: [-4.75, 0, 2.35], rot: NORTH }, { kind: 'monstera', at: [4.75, 0, 2.35], rot: NORTH },
    // The boss's office.
    { kind: 'desk', at: [-3.6, 0, -3.7], rot: NORTH, color: 'yellow' }, { kind: 'fancySofa', at: [-1.35, 0, -5.0], rot: NORTH, color: 'purple' }, { kind: 'grandPiano', at: [-5.5, 0, -4.35], rot: NORTH, color: 'white' },
    { kind: 'rugFluffy', at: [-3.5, 0, -1.7], rot: NORTH, color: 'pink' }, { kind: 'lightMirror', at: [-0.42, 0, -2.6], rot: EAST }, { kind: 'globeLamp', at: [-2.55, 0, -5.05], rot: NORTH },
    { kind: 'chandelier', at: [-3.4, HIGH, -2.2], rot: NORTH }, { kind: 'loungeChair', at: [-5.7, 0, -0.65], rot: 2.4, color: 'red' }, { kind: 'monstera', at: [-0.6, 0, -0.1], rot: NORTH },
    { kind: 'vase', at: [-0.42, 0.72, 0], rot: 0, on: 13 }, { kind: 'neonStar', at: [-1.35, 1.95, -5.4], rot: NORTH },
  ],
  wallColors: { hall: undefined, hallway: undefined, his: 'purple', hers: undefined },
  boss: {
    name: 'Mr. Glitz',
    look: { ...FIRST_LOOK, skin: 'honey', hair: 'short', hairColor: 'silver', fringe: 'swept', top: 'long', topColor: 'black', jacket: 'starJacket', jacketColor: 'purple', bottom: 'pants', bottomColor: 'white', shoes: 'boots', shoeColor: 'gold', glasses: 'none' },
    size: 1.04,
    at: { first: [0, 2.0], his: [-3.5, -2.55], hers: [1.35, -0.55] },
    says: {
      waiting: 'Is that my new decorator? Come in, come in!',
      ready: 'I have a new theme for you, darling!',
      hello: 'Hello, darling! I’m Mr. Glitz. I’ve decorated for kings, queens and one very picky cat. How would you like an office of your own?',
      name: 'Fabulous! And what name goes on the door?',
      start: 'I made you a list. You can use everything we have for this theme!',
      working: 'I can’t wait to see it. What do you need?',
      perfect: 'It’s FABULOUS! Quick, a photo!',
      paid: 'Worth every penny! Your photo is on the wall in the hallway.',
      again: 'Another one? I’ll keep the photo and clear the room, so you can start fresh.',
    },
  },
  signs: { hers: [3.3, 2.36, 0.6], his: [-3.3, 2.36, 0.6] },
  photos: { at: [[0, 1.98, 0.6], [-1.35, 1.98, 0.6], [1.35, 1.98, 0.6], [0, 1.08, 0.6], [-1.35, 1.08, 0.6], [1.35, 1.08, 0.6]], wide: 1.12, high: 0.63 },
  portrait: { at: [-3.6, 1.75, -5.4], turn: NORTH, size: 1.25 },
  photo: { camera: { pos: [3.35, 1.72, 0.28], yaw: 0, pitch: -0.1, fov: 1.12 }, you: [1.95, -2.05], boss: [4.75, -2.05], panda: [2.75, -2.5] },
};
