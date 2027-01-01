import type { Mood } from '../models/body';
import type { DecorationModelId } from '../models';
import type { OutdoorModelId } from '../models/outdoors';
import type { PandaFace, PandaPose } from '../models/panda';
import type { StoryThingId } from '../models/storyThings';
import type { ZooBuild } from '../models/zooThings';
import type { ColorId } from './colors';
import type { FurnitureId } from './furniture';
import type { Look } from './looks';
import type { PandaLook } from './panda';
import type { Shopkeeper } from './shopkeeper';
import type { AnimalId, AnimalPose } from './zoo';
import { elevator } from './stories/elevator';
import { fox } from './stories/fox';
import { glitz } from './stories/glitz';
import { lantern } from './stories/lantern';
import { lions } from './stories/lions';
import { moon } from './stories/moon';
import { penguin } from './stories/penguin';
import { robot } from './stories/robot';
import { sloth } from './stories/sloth';
import { tiger } from './stories/tiger';

// The books in the library. Each story has its own file in stories/, and its pictures are made from the models in the game.
// To add a book, write its file, add its id here and put it in the list. It then needs a spot in `shelves` in library.ts.

export type BookId = 'lions' | 'moon' | 'glitz' | 'sloth' | 'penguin' | 'fox' | 'elevator' | 'tiger' | 'lantern' | 'robot';

/** Where a picture takes place. What each one looks like is in models/storyPlaces.ts. */
export type PlaceId = 'meadow' | 'evening' | 'night' | 'street' | 'streetNight' | 'ice' | 'beach' | 'room' | 'roomNight' | 'jungle' | 'jungleDusk' | 'jungleNight' | 'cave' | 'clouds' | 'stars' | 'moon' | 'stage' | 'elevator';
/** Somebody or something in a picture. */
export type Actor = (
  | { panda: PandaPose; face?: PandaFace; look?: Partial<PandaLook> }
  | { person: Partial<Look>; mood?: Mood; grown?: true; wears?: Shopkeeper['wears'] | 'glassesUp' }
  | { mei: Mood }
  | { animal: AnimalId; pose: AnimalPose; asleep?: true; look?: number }
  | { thing: FurnitureId; color?: ColorId }
  | { outdoors: ZooBuild | OutdoorModelId }
  | { decoration: DecorationModelId }
  | { story: StoryThingId }
) & {
  /** x to the right, y up and z towards you, in meters. */
  at: readonly [number, number, number];
  /** 0 looks at you, and more turns to the right. */
  turn?: number;
  size?: number;
  /** Leaning over to the left, and forward. */
  lean?: number;
  tip?: number;
};
export interface Picture {
  in: PlaceId;
  /** Where you look from, and at what. */
  from?: [number, number, number];
  to?: [number, number, number];
  cast: readonly Actor[];
}
export interface Page { text: string; picture: Picture }
export interface Book {
  id: BookId;
  title: string;
  /** Who wrote it, in the game. */
  by: string;
  /** What it says on the back. */
  about: string;
  /** The color of the cover, and the page whose picture is on it. */
  color: string;
  front: number;
  pages: Page[];
}

export const BOOKS: readonly Book[] = [lions, moon, fox, elevator, glitz, penguin, sloth, tiger, lantern, robot];
const BY_ID = new Map<string, Book>(BOOKS.map((b) => [b.id, b]));
export const bookOf = (id: BookId): Book => BY_ID.get(id)!;
export const isBook = (id: unknown): id is BookId => typeof id === 'string' && BY_ID.has(id);

/** A book as a thing in her house. */
export type BookThingId = `book-${BookId}`;
export const thingOf = (id: BookId): BookThingId => `book-${id}`;
/** The book that a thing is, or null for anything else. */
export const bookIn = (thing: string): BookId | null => { const id = thing.startsWith('book-') ? thing.slice(5) : null; return isBook(id) ? id : null; };
