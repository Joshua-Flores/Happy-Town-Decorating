import type { LibraryThingId } from '../models/libraryThings';
import type { BookId } from './books';
import type { Inset, Room } from './house';
import { FIRST_LOOK } from './looks';
import type { Shop } from './shops';
import type { Shopkeeper } from './shopkeeper';

/** The New York library: one grand room with high bookcases. Books are borrowed here, and it never costs anything. */
export interface Library {
  id: 'library';
  name: string;
  start: Shop['start'];
  room: Room;
  windows: Inset[];
  /** The front door, which leads back to New York. */
  exit: Inset;
  /** What only a library has. `block` is how much room it takes, when that isn't all of it. */
  things: { kind: LibraryThingId; at: [number, number, number]; turn: number }[];
  furniture: Shop['furniture'];
  /** Racks with books that show their covers, from left to right. */
  racks: { at: [number, number]; turn: number; sign: string; books: BookId[] }[];
  /** Where books go back. */
  returns: [number, number, number];
  keeper: Shopkeeper & { says: {
    /** The very first time she borrows something. */
    card: string;
    /** She has three books, and wants another one. */
    full: string;
    /** When a book comes back. They take turns. */
    back: [string, ...string[]];
  } };
}

const NORTH = 0, WEST = Math.PI / 2, SOUTH = Math.PI, EAST = -Math.PI / 2; // things against that wall face away from it
const X: [number, number] = [-7, 7], Z: [number, number] = [-5.6, 5.4], HIGH = 5, CASE = 0.21; // half as deep as a bookcase
const both = <T>(f: (side: 1 | -1) => T[]): T[] => [...f(-1), ...f(1)];

export const library: Library = {
  id: 'library',
  name: 'The Library',
  start: { at: [0, 4.5], yaw: 0, pitch: -0.04 },
  room: { id: 'library', x: X, z: Z, y: [0, HIGH], floors: [{ x: X, z: Z, y: 0 }], wallpaper: 'cream', flooring: 'herringbone' },
  windows: [
    ...both((s) => [-2.15, 2.15].map((z): Inset => ({ at: [s * 7, 0.95, z], turn: s < 0 ? WEST : EAST, wide: 1.7, high: 3 }))),
    ...both((s): Inset[] => [{ at: [s * 3.9, 0.95, Z[1]], turn: SOUTH, wide: 2.4, high: 3 }]),
  ],
  exit: { at: [0, 0, Z[1]], turn: SOUTH, wide: 1.5, high: 2.6 },
  things: [
    ...[-5, -3, 3, 5].map((x, i) => ({ kind: (['caseA', 'caseB', 'caseC', 'caseA'] as const)[i], at: [x, 0, Z[0] + CASE] as [number, number, number], turn: NORTH })),
    { kind: 'caseC', at: [-1, 0, Z[0] + CASE], turn: NORTH }, { kind: 'caseB', at: [1, 0, Z[0] + CASE], turn: NORTH },
    ...both((s) => [-4.2, 0, 4.2].map((z, i) => ({ kind: (['caseB', 'caseA', 'caseC'] as const)[i], at: [s * (7 - CASE), 0, z] as [number, number, number], turn: s < 0 ? WEST : EAST }))),
    { kind: 'bigClock', at: [0, 3.55, Z[0]], turn: NORTH },
    { kind: 'ladder', at: [-3.95, 0, Z[0] + CASE * 2], turn: NORTH },
    { kind: 'frontDesk', at: [0, 0, -2.5], turn: NORTH },
    { kind: 'returnsBox', at: [2.15, 0, -2.5], turn: NORTH },
    { kind: 'bookCart', at: [-2.35, 0, -3.1], turn: NORTH },
    { kind: 'readingTable', at: [-4.5, 0, -2.1], turn: NORTH }, { kind: 'readingTable', at: [4.5, 0, -2.1], turn: NORTH },
    ...both((s) => [-2.1, 2.4].map((z) => ({ kind: 'ringLamp' as const, at: [s * 3.7, HIGH, z] as [number, number, number], turn: NORTH }))),
  ],
  racks: [
    { at: [-2.75, 0.55], turn: NORTH, sign: 'Stories', books: ['moon', 'sloth', 'lions', 'lantern', 'penguin'] },
    { at: [2.75, 0.55], turn: NORTH, sign: 'More stories', books: ['glitz', 'fox', 'elevator', 'tiger', 'robot'] },
  ],
  returns: [2.15, 1, -2.35],
  furniture: [
    ...both((s) => [-0.62, 0.62].flatMap((x) => [{ kind: 'chair' as const, at: [s * 4.5 + x, 0, -1.25] as [number, number, number], turn: SOUTH }, { kind: 'chair' as const, at: [s * 4.5 + x, 0, -2.95] as [number, number, number], turn: NORTH }])),
    // A corner with armchairs, and one with beanbags.
    { kind: 'rugRound', at: [-4.7, 0, 3.55], turn: NORTH, color: 'green' }, { kind: 'armchair', at: [-5.7, 0, 3], turn: 0.9, color: 'green' }, { kind: 'armchair', at: [-4.2, 0, 4.7], turn: 2.85, color: 'green' }, { kind: 'floorLamp', at: [-5.75, 0, 4.85], turn: NORTH, color: 'yellow' },
    { kind: 'rugStar', at: [4.7, 0, 3.5], turn: NORTH, color: 'purple' }, { kind: 'beanbag', at: [5.45, 0, 2.85], turn: EAST, color: 'orange' }, { kind: 'beanbag', at: [5.3, 0, 4.35], turn: -2.4, color: 'blue' }, { kind: 'beanbag', at: [3.85, 0, 4.5], turn: 2.8, color: 'pink' },
    { kind: 'plant', at: [-1.45, 0, 4.9], turn: NORTH }, { kind: 'plant', at: [1.45, 0, 4.9], turn: NORTH },
    { kind: 'globe', at: [-4.25, 0.76, -2.25], turn: 0.4 },
  ],
  keeper: {
    name: 'Ms. Okafor',
    wears: 'beads',
    look: { ...FIRST_LOOK, skin: 'cocoa', eyes: 'lashes', eyeColor: 'brown', hair: 'afro', fringe: 'none', hairColor: 'black', top: 'long', topColor: 'teal', bottom: 'skirt', bottomColor: 'purple', shoes: 'straps', shoeColor: 'red' },
    at: [0, -3.35],
    says: {
      hello: 'Welcome to the library! I’m Ms. Okafor. Every book in here is free to borrow.',
      again: 'Hello again! Your favorite chair is still warm.',
      ask: 'What can I do for you? You can whisper. I have very good ears.',
      card: 'Here’s your own library card. It’s free, and it never runs out. Enjoy your book!',
      bought: ['Ooh, that one. Don’t read it under the covers. Or do. I did.', 'Good choice! I’ve read it eleven times.', 'Take all the time you need. Books are patient.'],
      full: 'You already have three books at home. Bring one back, and this one is yours.',
      back: ['Thank you! Not even a bent corner.', 'Welcome home, little book. And? Did you like it?', 'Back on the shelf it goes. Somebody else will be happy today.'],
    },
  },
};
