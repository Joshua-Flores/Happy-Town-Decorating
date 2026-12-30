import { PARTS, type Look, type Part } from './looks';

type Paint = Look['topColor'];
/** The parts of a look that something from a shop can be, and where its color goes. */
export const COLOR_OF = { jacket: 'jacketColor', hat: 'hatColor', back: 'backColor', shoes: 'shoeColor' } as const satisfies Partial<Record<Part, Part>>;
export type SoldPart = keyof typeof COLOR_OF;

/** Special clothes. They have to be bought, and everything in looks.ts that isn't in this list is free. */
export interface Product {
  /** The same as the choice in looks.ts. */
  id: string;
  part: SoldPart;
  price: number;
  /** The color it has in the shop. Once it is hers, she can wear it in every color. */
  color: Paint;
  /** What the shopkeeper says about it. */
  about: string;
  /** There is something to see on the back of it. */
  back?: true;
}

export const PRODUCTS = [
  { id: 'beanie', part: 'hat', price: 15, color: 'teal', about: 'I knit these myself. No two are quite the same.' },
  { id: 'cap', part: 'hat', price: 20, color: 'red', about: 'Good for sunny days, and for days when your hair says no.' },
  { id: 'sling', part: 'back', price: 30, color: 'orange', about: 'Just big enough for tape, scissors and a snack.' },
  { id: 'highTops', part: 'shoes', price: 45, color: 'purple', about: 'Comfy enough to walk the whole town twice.' },
  { id: 'backpack', part: 'back', price: 50, color: 'sky', about: 'Lots of pockets. I counted seven, and then I found another one.', back: true },
  { id: 'headphones', part: 'hat', price: 60, color: 'pink', about: 'They look good even when nothing is playing.' },
  { id: 'denim', part: 'jacket', price: 80, color: 'denim', about: 'It goes with everything you own. I promise.' },
  { id: 'varsity', part: 'jacket', price: 120, color: 'green', about: 'The H is for Happy Town. Everybody asks.' },
  { id: 'starJacket', part: 'jacket', price: 200, color: 'purple', about: 'My best work. The star on the back took me a week.', back: true },
] as const satisfies readonly Product[];
export type ProductId = (typeof PRODUCTS)[number]['id'];

export const productOf = (id: string): Product | undefined => PRODUCTS.find((p) => p.id === id);
export const nameOf = ({ part, id }: Product): string => PARTS[part].find((c) => c.id === id)!.name;
/** Whether she can wear it: it is free, or she has bought it. */
export const canWear = (part: Part, id: string, owned: readonly string[]): boolean => !PRODUCTS.some((p) => p.part === part && p.id === id) || owned.includes(id);
/** Her, with this on. */
export const wearing = (look: Look, { part, id }: Product, color: string): Look => ({ ...look, [part]: id, [COLOR_OF[part]]: color }) as Look;
