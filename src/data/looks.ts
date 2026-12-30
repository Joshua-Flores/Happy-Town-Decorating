// Everything you can choose for your character. To add a style, add it here and draw it in models/avatar.ts.

export interface Choice { id: string; name: string; /** Leave it out for a shape, which is shown as a picture of her wearing it. */ color?: string }
export interface Skin extends Choice { color: string; /** The line of the mouth. */ mouth?: string }

export const SKINS = [
  { id: 'porcelain', name: 'Porcelain', color: '#FFE3D0' },
  { id: 'peach', name: 'Peach', color: '#F6CDAE' },
  { id: 'honey', name: 'Honey', color: '#EBB88C' },
  { id: 'almond', name: 'Almond', color: '#D39C6E' },
  { id: 'caramel', name: 'Caramel', color: '#B67B4F' },
  { id: 'chestnut', name: 'Chestnut', color: '#91603F', mouth: '#5E1826' },
  { id: 'cocoa', name: 'Cocoa', color: '#704731', mouth: '#C0606A' },
  { id: 'espresso', name: 'Espresso', color: '#533529', mouth: '#B55762' },
] as const satisfies readonly Skin[];

const HAIR_COLORS = [
  { id: 'black', name: 'Black', color: '#33283C' },
  { id: 'dark', name: 'Dark brown', color: '#4A2C22' },
  { id: 'brown', name: 'Brown', color: '#6F4028' },
  { id: 'auburn', name: 'Auburn', color: '#94452A' },
  { id: 'ginger', name: 'Ginger', color: '#D8692C' },
  { id: 'sandy', name: 'Sandy', color: '#B98A55' },
  { id: 'blonde', name: 'Blonde', color: '#F8DE94' },
  { id: 'silver', name: 'Silver', color: '#D3D0DB' },
  { id: 'red', name: 'Red', color: '#D8323C' },
  { id: 'pink', name: 'Pink', color: '#F58BB5' },
  { id: 'purple', name: 'Purple', color: '#8D62C9' },
  { id: 'blue', name: 'Blue', color: '#4C86DB' },
  { id: 'mint', name: 'Mint', color: '#66CDB0' },
] as const satisfies readonly Choice[];

const EYE_COLORS = [
  { id: 'blue', name: 'Blue', color: '#3B9BD4' },
  { id: 'brown', name: 'Brown', color: '#7A4A2C' },
  { id: 'hazel', name: 'Hazel', color: '#A9793A' },
  { id: 'green', name: 'Green', color: '#4FA35C' },
  { id: 'gray', name: 'Gray', color: '#7C8CA0' },
  { id: 'purple', name: 'Purple', color: '#8F64D0' },
  { id: 'pink', name: 'Pink', color: '#E26AA0' },
  { id: 'gold', name: 'Gold', color: '#E3A92E' },
] as const satisfies readonly Choice[];

const PAINTS = [
  { id: 'red', name: 'Red', color: '#E03A2E' },
  { id: 'orange', name: 'Orange', color: '#FF9A2B' },
  { id: 'yellow', name: 'Yellow', color: '#FFC83D' },
  { id: 'lime', name: 'Lime', color: '#8CCB5E' },
  { id: 'green', name: 'Green', color: '#3E9A5B' },
  { id: 'teal', name: 'Teal', color: '#2FA3A0' },
  { id: 'sky', name: 'Sky blue', color: '#6CB9EC' },
  { id: 'denim', name: 'Denim', color: '#5D5FB4' },
  { id: 'purple', name: 'Purple', color: '#9A66D0' },
  { id: 'pink', name: 'Pink', color: '#F487B0' },
  { id: 'brown', name: 'Brown', color: '#6F4028' },
  { id: 'gold', name: 'Gold', color: '#EDB23C' },
  { id: 'white', name: 'White', color: '#FAF4F0' },
  { id: 'black', name: 'Black', color: '#40354C' },
] as const satisfies readonly Choice[];

export const PARTS = {
  skin: SKINS,
  eyes: [{ id: 'round', name: 'Round' }, { id: 'lashes', name: 'Lashes' }, { id: 'sparkle', name: 'Sparkly' }, { id: 'smiley', name: 'Smiley' }],
  eyeColor: EYE_COLORS,
  paint: [{ id: 'none', name: 'Nothing' }, { id: 'freckles', name: 'Freckles' }, { id: 'hearts', name: 'Hearts' }, { id: 'star', name: 'Star' }, { id: 'whiskers', name: 'Cat whiskers' }, { id: 'rainbow', name: 'Rainbow' }],
  hair: [
    { id: 'buns', name: 'Two buns' }, { id: 'topknot', name: 'Top bun' }, { id: 'pigtails', name: 'Pigtails' }, { id: 'braids', name: 'Braids' }, { id: 'ponytail', name: 'Ponytail' }, { id: 'long', name: 'Long' },
    { id: 'bob', name: 'Bob' }, { id: 'short', name: 'Short' }, { id: 'curls', name: 'Curls' }, { id: 'puffs', name: 'Puffs' }, { id: 'afro', name: 'Afro' },
  ],
  fringe: [{ id: 'spiky', name: 'Spiky' }, { id: 'straight', name: 'Straight' }, { id: 'swept', name: 'Swept' }, { id: 'parted', name: 'Parted' }, { id: 'none', name: 'No bangs' }],
  hairColor: HAIR_COLORS,
  top: [
    { id: 'tee', name: 'T-shirt' }, { id: 'stripes', name: 'Stripes' }, { id: 'heart', name: 'Heart shirt' }, { id: 'star', name: 'Star shirt' },
    { id: 'puff', name: 'Puffy sleeves' }, { id: 'long', name: 'Long sleeves' }, { id: 'hoodie', name: 'Hoodie' }, { id: 'tank', name: 'Tank top' },
  ],
  topColor: PAINTS,
  bottom: [{ id: 'overalls', name: 'Overalls' }, { id: 'pinafore', name: 'Overall dress' }, { id: 'dress', name: 'Dress' }, { id: 'skirt', name: 'Skirt' }, { id: 'tutu', name: 'Tutu' }, { id: 'shorts', name: 'Shorts' }, { id: 'pants', name: 'Pants' }],
  bottomColor: PAINTS,
  shoes: [{ id: 'boots', name: 'Boots' }, { id: 'sneakers', name: 'Sneakers' }, { id: 'straps', name: 'Strap shoes' }, { id: 'rain', name: 'Rain boots' }, { id: 'bunny', name: 'Bunny slippers' }, { id: 'highTops', name: 'High-tops' }],
  shoeColor: PAINTS,
  jacket: [{ id: 'none', name: 'No jacket' }, { id: 'denim', name: 'Denim jacket' }, { id: 'varsity', name: 'Varsity jacket' }, { id: 'starJacket', name: 'Star jacket' }],
  jacketColor: PAINTS,
  hat: [{ id: 'none', name: 'Nothing' }, { id: 'beanie', name: 'Beanie' }, { id: 'cap', name: 'Cap' }, { id: 'headphones', name: 'Headphones' }],
  hatColor: PAINTS,
  back: [{ id: 'none', name: 'No bag' }, { id: 'sling', name: 'Sling bag' }, { id: 'backpack', name: 'Backpack' }],
  backColor: PAINTS,
  glasses: [{ id: 'none', name: 'Nothing' }, { id: 'round', name: 'Round' }, { id: 'square', name: 'Square' }, { id: 'hearts', name: 'Hearts' }, { id: 'stars', name: 'Stars' }, { id: 'shades', name: 'Sunglasses' }],
  glassesColor: PAINTS,
  earrings: [{ id: 'none', name: 'Nothing' }, { id: 'studs', name: 'Studs' }, { id: 'hoops', name: 'Hoops' }, { id: 'stars', name: 'Stars' }, { id: 'hearts', name: 'Hearts' }],
  earringColor: PAINTS,
} as const satisfies Record<string, readonly Choice[]>;

export type Part = keyof typeof PARTS;
/** One whole character: an id for every part. */
export type Look = { [P in Part]: (typeof PARTS)[P][number]['id'] };

/** The girl from the prototype. */
export const FIRST_LOOK: Look = {
  skin: 'peach', eyes: 'round', eyeColor: 'blue', paint: 'none', hair: 'buns', fringe: 'spiky', hairColor: 'brown', top: 'tee', topColor: 'yellow', bottom: 'overalls', bottomColor: 'denim',
  shoes: 'boots', shoeColor: 'brown', glasses: 'none', glassesColor: 'red', earrings: 'none', earringColor: 'gold',
  jacket: 'none', jacketColor: 'denim', hat: 'none', hatColor: 'teal', back: 'none', backColor: 'sky',
};

/** What the camera looks at while you choose. */
export type Frame = 'head' | 'body' | 'feet';
/** `colorOf` is a shape that has no color to pick while it is 'none'. */
/** How the pictures are cropped. */
export type Crop = Frame | 'face';
export const TABS: { name: string; frame: Frame; parts: { part: Part; name: string; colorOf?: Part; crop?: Crop }[] }[] = [
  { name: 'Face', frame: 'head', parts: [{ part: 'skin', name: 'Skin' }, { part: 'eyes', name: 'Eyes', crop: 'face' }, { part: 'eyeColor', name: 'Eye color' }, { part: 'paint', name: 'Face paint', crop: 'face' }] },
  { name: 'Hair', frame: 'head', parts: [{ part: 'hair', name: 'Hair' }, { part: 'hairColor', name: 'Hair color' }, { part: 'fringe', name: 'Bangs', crop: 'face' }] },
  { name: 'Clothes', frame: 'body', parts: [{ part: 'top', name: 'Top' }, { part: 'topColor', name: 'Top color' }, { part: 'jacket', name: 'Jacket' }, { part: 'jacketColor', name: 'Jacket color', colorOf: 'jacket' }, { part: 'bottom', name: 'Bottom' }, { part: 'bottomColor', name: 'Bottom color' }] },
  { name: 'Shoes', frame: 'feet', parts: [{ part: 'shoes', name: 'Shoes' }, { part: 'shoeColor', name: 'Shoe color' }] },
  { name: 'Extras', frame: 'head', parts: [{ part: 'hat', name: 'Hat' }, { part: 'hatColor', name: 'Hat color', colorOf: 'hat' }, { part: 'back', name: 'Bag', crop: 'body' }, { part: 'backColor', name: 'Bag color', colorOf: 'back' }, { part: 'glasses', name: 'Glasses', crop: 'face' }, { part: 'glassesColor', name: 'Glasses color', colorOf: 'glasses' }, { part: 'earrings', name: 'Earrings', crop: 'head' }, { part: 'earringColor', name: 'Earring color', colorOf: 'earrings' }] },
];

export function pick<P extends Part>(look: Look, part: P): (typeof PARTS)[P][number] {
  return (PARTS[part] as readonly Choice[]).find((c) => c.id === look[part]) as (typeof PARTS)[P][number];
}

/** Makes a whole look out of whatever was saved, so an old or broken save never stops the game. */
export function mendLook(saved: unknown): Look {
  const look: Record<string, string> = { ...FIRST_LOOK }, from = (saved && typeof saved === 'object' ? saved : {}) as Record<string, unknown>;
  for (const [part, choices] of Object.entries(PARTS)) if (choices.some((c) => c.id === from[part])) look[part] = from[part] as string;
  return look as Look;
}

/** `canWear` leaves out what she hasn't bought. */
export function surprise(canWear: (part: Part, id: string) => boolean, random: () => number = Math.random): Look {
  const look: Record<string, string> = {};
  // Half the time an extra is left off, or everyone would end up in glasses and whiskers.
  for (const [part, all] of Object.entries(PARTS) as [Part, readonly Choice[]][]) {
    const choices = all.filter((c) => canWear(part, c.id));
    look[part] = choices[0].id === 'none' && random() < 0.5 ? 'none' : choices[Math.floor(random() * choices.length)].id;
  }
  return look as Look;
}
