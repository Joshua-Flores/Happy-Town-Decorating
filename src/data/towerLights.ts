// The lights of the tallest tower in New York. To add a color or a pattern, add it here; how a pattern moves is in game/towerPattern.ts.

export const LIGHT_COLORS = [
  { id: 'red', name: 'Red', color: '#FF3B4E' },
  { id: 'orange', name: 'Orange', color: '#FF8A2B' },
  { id: 'gold', name: 'Gold', color: '#FFD23F' },
  { id: 'lime', name: 'Lime', color: '#A6F04A' },
  { id: 'green', name: 'Green', color: '#2FDC7A' },
  { id: 'aqua', name: 'Aqua', color: '#33E6E0' },
  { id: 'blue', name: 'Blue', color: '#3E8BFF' },
  { id: 'violet', name: 'Violet', color: '#9A5CFF' },
  { id: 'pink', name: 'Pink', color: '#FF62C0' },
  { id: 'white', name: 'White', color: '#FFF4E0' },
  { id: 'rainbow', name: 'Rainbow', color: 'conic-gradient(#FF3B4E, #FFD23F, #2FDC7A, #33E6E0, #3E8BFF, #FF62C0, #FF3B4E)' },
] as const;
export type LightColorId = (typeof LIGHT_COLORS)[number]['id'];

export const PATTERNS = [
  { id: 'still', name: 'Shine' },
  { id: 'breathe', name: 'Breathe' },
  { id: 'twinkle', name: 'Twinkle' },
  { id: 'waves', name: 'Waves' },
  { id: 'stripes', name: 'Candy stripes' },
  { id: 'hearts', name: 'Hearts' },
  { id: 'snow', name: 'Snow' },
  { id: 'dance', name: 'Dance floor' },
] as const;
export type PatternId = (typeof PATTERNS)[number]['id'];

/** The parts that can each have their own color, from high to low. */
export const TOWER_PARTS = [{ id: 'needle', name: 'Needle' }, { id: 'top', name: 'Top' }, { id: 'middle', name: 'Middle' }, { id: 'bottom', name: 'Bottom' }] as const;
export type TowerPart = (typeof TOWER_PARTS)[number]['id'];

export type TowerDesign = Record<TowerPart, LightColorId> & { pattern: PatternId };
export const FIRST_DESIGN: TowerDesign = { pattern: 'waves', needle: 'gold', top: 'pink', middle: 'violet', bottom: 'blue' };

const isColor = (id: unknown): id is LightColorId => LIGHT_COLORS.some((c) => c.id === id);
/** Makes a whole design out of whatever was saved. */
export function mendDesign(saved: unknown): TowerDesign {
  const from = (saved && typeof saved === 'object' ? saved : {}) as Record<string, unknown>, design = { ...FIRST_DESIGN };
  for (const { id } of TOWER_PARTS) { const c = from[id]; if (isColor(c)) design[id] = c; }
  const pattern = PATTERNS.find((p) => p.id === from.pattern);
  if (pattern) design.pattern = pattern.id;
  return design;
}
/** Never the same pattern twice in a row, so pressing the button always shows something new. */
export function surpriseDesign(now: TowerDesign, random: () => number = Math.random): TowerDesign {
  const any = <T>(from: readonly T[]): T => from[Math.floor(random() * from.length)], design = { ...now, pattern: any(PATTERNS.filter((p) => p.id !== now.pattern)).id };
  for (const { id } of TOWER_PARTS) design[id] = any(LIGHT_COLORS).id;
  return design;
}
