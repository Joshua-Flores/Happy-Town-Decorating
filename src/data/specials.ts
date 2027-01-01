import type { STORE_THINGS } from '../models/storeThings';
import { bookIn } from './books';
import { THEMED } from './themes';

export type SpecialId = keyof typeof STORE_THINGS;
/** Special furniture. It has to be bought, and everything in furniture.ts that isn't in this list is free. Once it is hers, she can put as many in her house as she wants, in every color. */
export interface Special {
  id: SpecialId;
  price: number;
  /** What the shopkeeper says about it. */
  about: string;
}

export const SPECIALS: readonly Special[] = [
  // The forest set.
  { id: 'mossRug', price: 25, about: 'It’s so soft that I fell asleep on it. Twice.' },
  { id: 'fireflyLamp', price: 35, about: 'They’re pretend fireflies, so they never get tired.' },
  { id: 'acornChair', price: 45, about: 'I found an acorn on my way home and thought, that’s a chair.' },
  { id: 'branchDesk', price: 65, about: 'No two legs are the same. That’s how trees do it.' },
  { id: 'leafBed', price: 90, about: 'It’s like sleeping under a big plant, but without the bugs.' },
  // Cool and stylish.
  { id: 'twistCandles', price: 15, about: 'I twisted these by hand. The first ten looked like noodles.' },
  { id: 'globeLamp', price: 30, about: 'Three moons on one stick. It makes any corner look good.' },
  { id: 'glassTable', price: 40, about: 'It takes up space, but it looks like it doesn’t.' },
  { id: 'loungeChair', price: 60, about: 'Sit in it once and you’ll want to read a whole book.' },
  { id: 'archShelf', price: 70, about: 'Books, plants, rocks you found. It makes everything look important.' },
  { id: 'lightMirror', price: 75, about: 'Just like the ones that movie stars have.' },
  { id: 'curvySofa', price: 110, about: 'I got bored of straight sofas. So I bent one.' },
  // To save up for.
  { id: 'giantAquarium', price: 180, about: 'All the fish get along. I checked.' },
  { id: 'treehouseBed', price: 200, about: 'I wanted one of these my whole life. So I built it.' },
];

const PRICED = new Map<string, Special>(SPECIALS.map((s) => [s.id, s]));
export const specialOf = (id: string): Special | undefined => PRICED.get(id);
/** Whether she can put it in her house: it is free, or she has bought it. What belongs to the office stays there. Library books count as hers while she has borrowed them. */
export const canPlace = (id: string, owned: readonly string[]): boolean => !THEMED.has(id) && ((!PRICED.has(id) && !bookIn(id)) || owned.includes(id));
