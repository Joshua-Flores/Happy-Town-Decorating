import { FIRST_LOOK, PARTS, TABS, type Look, type Part } from './looks';
import type { Shopkeeper } from './shopkeeper';

/** Something the designer wants to see. A model counts when she wears any of `any`, and `count` models have to. */
export interface FashionWish { text: string; any: Partial<Record<Part, readonly string[]>>; count: number }
/** What a show is about. The designer hands them out in this order, and starts again after the last one. */
export interface FashionTheme { id: string; name: string; /** How she gives it to her. */ offer: string; wishes: FashionWish[] }

const COLORS = ['topColor', 'jacketColor', 'bottomColor', 'shoeColor', 'hatColor', 'backColor', 'glassesColor', 'earringColor'] as const satisfies readonly Part[];
/** Anything she wears in one of these colors. */
const colored = (...ids: string[]) => Object.fromEntries(COLORS.map((c) => [c, ids])) as FashionWish['any'];

export const FASHION_THEMES: readonly FashionTheme[] = [
  {
    id: 'pink', name: 'Pink Party', offer: 'Tonight’s theme is… Pink Party! From head to toe, or just a little. But everybody gets some.',
    wishes: [{ text: 'Something pink on everyone', any: colored('pink'), count: 3 }, { text: 'A tutu', any: { bottom: ['tutu'] }, count: 1 }, { text: 'Hearts', any: { top: ['heart'], glasses: ['hearts'], earrings: ['hearts'], paint: ['hearts'] }, count: 2 }],
  },
  {
    id: 'stars', name: 'Reach for the Stars', offer: 'Close your eyes. Think of the night sky. The theme is… Reach for the Stars!',
    wishes: [{ text: 'Stars on everyone', any: { top: ['star'], jacket: ['starJacket'], glasses: ['stars'], earrings: ['stars'], paint: ['star'] }, count: 3 }, { text: 'Something purple', any: colored('purple'), count: 2 }, { text: 'Golden shoes', any: { shoeColor: ['gold'] }, count: 1 }],
  },
  {
    id: 'rain', name: 'Singing in the Rain', offer: 'It rained on my way here, and I had the best idea. The theme is… Singing in the Rain!',
    wishes: [{ text: 'Rain boots on everyone', any: { shoes: ['rain'] }, count: 3 }, { text: 'Something yellow', any: colored('yellow'), count: 2 }, { text: 'A hoodie', any: { top: ['hoodie'] }, count: 1 }],
  },
  {
    id: 'school', name: 'First Day of School', offer: 'Everybody wants to look good on this one. The theme is… First Day of School!',
    wishes: [{ text: 'Backpacks', any: { back: ['backpack'] }, count: 2 }, { text: 'Sneakers or high-tops on everyone', any: { shoes: ['sneakers', 'highTops'] }, count: 3 }, { text: 'A cap or headphones', any: { hat: ['cap', 'headphones'] }, count: 1 }],
  },
  {
    id: 'animals', name: 'Cats and Bunnies', offer: 'Meow! Hop! I couldn’t choose, so we do both. The theme is… Cats and Bunnies!',
    wishes: [{ text: 'Cat whiskers', any: { paint: ['whiskers'] }, count: 2 }, { text: 'Bunny slippers', any: { shoes: ['bunny'] }, count: 2 }, { text: 'Something orange', any: colored('orange'), count: 1 }],
  },
  {
    id: 'rainbow', name: 'Over the Rainbow', offer: 'Too many colors? No such thing! The theme is… Over the Rainbow!',
    wishes: [{ text: 'Something red', any: colored('red'), count: 1 }, { text: 'Something sky blue', any: colored('sky'), count: 1 }, { text: 'Something lime or green', any: colored('lime', 'green'), count: 1 }, { text: 'Rainbow face paint', any: { paint: ['rainbow'] }, count: 1 }],
  },
];

const wears = (look: Partial<Look>): Look => ({ ...FIRST_LOOK, top: 'tee', topColor: 'white', bottom: 'shorts', bottomColor: 'black', shoes: 'straps', shoeColor: 'black', ...look });
/** The three models, the way they come in. She can dress them in everything, also in what is sold in the shops. */
export const FASHION_MODELS: readonly { name: string; look: Look }[] = [
  { name: 'Nia', look: wears({ skin: 'cocoa', eyes: 'lashes', eyeColor: 'brown', hair: 'puffs', fringe: 'none', hairColor: 'black' }) },
  { name: 'Suki', look: wears({ skin: 'honey', eyes: 'sparkle', eyeColor: 'green', hair: 'long', fringe: 'straight', hairColor: 'dark' }) },
  { name: 'Wren', look: wears({ skin: 'porcelain', eyes: 'round', eyeColor: 'blue', paint: 'freckles', hair: 'braids', fringe: 'swept', hairColor: 'ginger' }) },
];

/** What she can change about a model: all but who the model is. */
export const FASHION_TABS = [...TABS.filter((t) => t.name !== 'Face' && t.name !== 'Hair'), ...TABS.filter((t) => t.name === 'Hair'), ...TABS.filter((t) => t.name === 'Face').map((t) => ({ ...t, name: 'Paint', parts: t.parts.filter((p) => p.part === 'paint') }))];
const CHANGES = new Set<Part>(FASHION_TABS.flatMap((t) => t.parts.map((p) => p.part)));
export const canDress = (part: Part, id: string): boolean => CHANGES.has(part) && PARTS[part].some((c) => c.id === id);

const SHAPE_OF = new Map<Part, Part>(TABS.flatMap((t) => t.parts.flatMap((p) => (p.colorOf ? [[p.part, p.colorOf] as [Part, Part]] : []))));
/** Whether a look has what a wish asks for. The color of a hat only counts when there is a hat. */
export const grants = (wish: FashionWish, look: Look): boolean => (Object.entries(wish.any) as [Part, readonly string[]][]).some(([part, ids]) => ids.includes(look[part]) && look[SHAPE_OF.get(part) ?? part] !== 'none');

export const fashion = {
  name: 'The fashion house',
  pay: 200,
  designer: {
    name: 'Odette', wears: 'tape',
    look: { ...FIRST_LOOK, skin: 'almond', eyes: 'lashes', eyeColor: 'green', hair: 'topknot', hairColor: 'silver', fringe: 'swept', top: 'long', topColor: 'black', bottom: 'skirt', bottomColor: 'pink', shoes: 'boots', shoeColor: 'black', glasses: 'round', glassesColor: 'pink', earrings: 'hoops', earringColor: 'gold' },
  } satisfies Pick<Shopkeeper, 'name' | 'look' | 'wears'>,
  says: {
    hello: 'You’re here! I’m Odette, and in a little while three models walk down that runway. All they need is something to wear. Will you dress them?',
    again: 'Back for another show? Wonderful. My models are waiting.',
    bravo: ['Bravo! Listen to that applause!', 'I have never clapped so hard in my life.', 'Everyone will want to dress like that tomorrow!'],
  },
  /** Who comes to watch, from the people in both worlds. */
  guests: ['priya', 'zadie', 'coco', 'theo', 'milo', 'dre', 'imani', 'hiro', 'lucia', 'andre', 'noor', 'ingrid'],
} as const;
