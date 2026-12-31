import { CONFIG } from '../config';
import { isColor, type ColorId } from '../data/colors';
import { canWear } from '../data/clothes';
import { FIRST_LOOK, mendLook, type Look, type Part } from '../data/looks';
import { FURNITURE, type FurnitureId, type HouseZone } from '../data/furniture';
import { mendPanda, type MyPanda } from '../data/panda';
import { FIRST_THINGS } from '../data/picker';
import { office as building } from '../data/office';
import { themeOf } from '../data/themes';
import { canPlace } from '../data/specials';
import type { Used } from './api';
import type { Papers, SavedHouse } from './houseSite';

const KEY = 'happy-town.look';

/** Null on the first visit. Browsers can refuse to save, for example in private windows, and the game should still work. Clothes from the shop that she doesn't have are left out. */
export function loadLook(owned: readonly string[]): Look | null {
  try {
    const saved = localStorage.getItem(KEY);
    if (!saved) return null;
    const look = mendLook(JSON.parse(saved));
    return Object.fromEntries((Object.entries(look) as [Part, string][]).map(([part, id]) => [part, canWear(part, id, owned) ? id : FIRST_LOOK[part]])) as Look;
  } catch { return null; }
}

export function saveLook(look: Look): void {
  try { localStorage.setItem(KEY, JSON.stringify(look)); } catch { /* not remembered next time */ }
}

/** Her house, and her penthouse. Each is saved on its own. */
const HOME_KEYS = { house: 'happy-town.house', penthouse: 'happy-town.penthouse' };
export type HomeId = keyof typeof HOME_KEYS;
const numbers = (v: unknown, n: number): boolean => Array.isArray(v) && v.length === n && v.every(Number.isFinite);

const isThing = (id: unknown): id is FurnitureId => typeof id === 'string' && Object.hasOwn(FURNITURE, id);
/** A color, if this version of the game knows it and the thing can have one. */
const colorFor = (id: FurnitureId, color: unknown): ColorId | undefined => (FURNITURE[id].paint && isColor(color) ? color : undefined);

/** Null until something in that home has been changed. Anything this version of the game doesn't know is left out, and so is furniture from the store that she doesn't have. */
export function loadHouse(id: HomeId, owned: readonly string[]): SavedHouse | null {
  try {
    const saved = JSON.parse(localStorage.getItem(HOME_KEYS[id]) ?? 'null') as SavedHouse | null;
    if (!saved || !Array.isArray(saved.items)) return null;
    const known = (id: string, ...zones: HouseZone[]) => isThing(id) && canPlace(id, owned) && zones.includes(FURNITURE[id].zone);
    const items = saved.items.filter((i) => known(i.kind, 'floor', 'small', 'wall', 'ceiling') && Number.isInteger(i.id) && Number.isFinite(i.rot) && 'at' in i.spot && numbers(i.spot.at, 3)).map((i) => ({ ...i, color: colorFor(i.kind, i.color) }));
    const papers = Object.fromEntries(Object.entries(saved.papers ?? {}).filter(([, p]) => known(p.wall, 'wallpaper') && known(p.floor, 'flooring')).map(([id, p]) => [id, { ...p, wallColor: colorFor(p.wall, p.wallColor), floorColor: colorFor(p.floor, p.floorColor) }]));
    return { items: items.filter(({ spot }) => !('on' in spot) || items.some((i) => i.id === spot.on && !('on' in i.spot))), papers };
  } catch { return null; }
}

export function saveHouse(id: HomeId, house: SavedHouse): void {
  try { localStorage.setItem(HOME_KEYS[id], JSON.stringify(house)); } catch { /* not remembered next time */ }
}

const USED_KEY = 'happy-town.used';

/** What is in the bar in the house. The first time, a few things to start with. */
export function loadUsed(owned: readonly string[]): Used[] {
  const first = FIRST_THINGS.map((id): Used => ({ id }));
  try {
    const saved = (JSON.parse(localStorage.getItem(USED_KEY) ?? 'null') ?? []) as Used[], all = [...saved.filter((u) => isThing(u?.id) && canPlace(u.id, owned)).map(({ id, color }) => ({ id, color: colorFor(id, color) })), ...first];
    return all.filter((u, n) => all.findIndex((o) => o.id === u.id) === n).slice(0, first.length);
  } catch { return first; }
}

export function saveUsed(used: Used[]): void {
  try { localStorage.setItem(USED_KEY, JSON.stringify(used)); } catch { /* not remembered next time */ }
}

const PANDA_KEY = 'happy-town.panda';

export function loadPanda(): MyPanda {
  try { return mendPanda(JSON.parse(localStorage.getItem(PANDA_KEY) ?? 'null')); } catch { return mendPanda(null); }
}

export function savePanda(panda: MyPanda): void {
  try { localStorage.setItem(PANDA_KEY, JSON.stringify(panda)); } catch { /* not remembered next time */ }
}

const OFFICE_KEY = 'happy-town.office';

/** Her office: the theme she is working on, what is in it, and photos of it and of the ones before, the newest one first. */
export interface SavedOffice {
  /** What it says on the door. Empty until she has met the boss. */
  name: string;
  theme: string | null;
  /** He has seen this one, and paid. Its photo is the first one. */
  paid: boolean;
  items: SavedHouse['items'];
  /** Null until she has put up a wallpaper or a floor. */
  papers: Papers[string] | null;
  /** What she has drawn, by the number of the thing it is on. */
  art: Record<string, string>;
  photos: string[];
}
export const mendOwner = (name: unknown): string => (typeof name === 'string' ? name.replace(/\s+/g, ' ').trim().slice(0, 14).trim() : '');
const isPicture = (v: unknown): v is string => typeof v === 'string' && /^data:image\/(jpeg|png|webp);base64,/.test(v);

/** Anything that doesn't belong to the theme is left out. */
export function loadOffice(): SavedOffice {
  const empty: SavedOffice = { name: '', theme: null, paid: false, items: [], papers: null, art: {}, photos: [] };
  try {
    const saved = JSON.parse(localStorage.getItem(OFFICE_KEY) ?? 'null') as SavedOffice | null;
    if (!saved || typeof saved !== 'object') return empty;
    const name = mendOwner(saved.name), photos = (Array.isArray(saved.photos) ? saved.photos : []).filter(isPicture).slice(0, CONFIG.office.kept), theme = typeof saved.theme === 'string' && name ? themeOf(saved.theme) : undefined;
    if (!theme) return { ...empty, name, photos };
    const known = (id: unknown): id is FurnitureId => theme.things.some(([k]) => k === id), isPaper = (id: FurnitureId) => ['wallpaper', 'flooring'].includes(FURNITURE[id].zone);
    const items = (Array.isArray(saved.items) ? saved.items : []).filter((i) => known(i?.kind) && !isPaper(i.kind) && Number.isInteger(i.id) && i.id > 0 && Number.isFinite(i.rot) && i.spot && 'at' in i.spot && numbers(i.spot.at, 3)).map((i) => ({ ...i, color: colorFor(i.kind, i.color) }));
    const bare = building.plan.rooms.find((r) => r.id === building.hers)!;
    const standing = items.filter(({ spot }) => !('on' in spot) || items.some((i) => i.id === spot.on && !('on' in i.spot))), paper = (id: unknown, zone: HouseZone, first: FurnitureId) => (known(id) && FURNITURE[id].zone === zone ? id : first), p = saved.papers;
    return {
      name, photos, theme: theme.id, paid: saved.paid === true, items: standing,
      papers: p && { wall: paper(p.wall, 'wallpaper', bare.wallpaper), floor: paper(p.floor, 'flooring', bare.flooring), wallColor: known(p.wall) ? colorFor(p.wall, p.wallColor) : undefined, floorColor: known(p.floor) ? colorFor(p.floor, p.floorColor) : undefined } as Papers[string],
      art: Object.fromEntries(Object.entries(saved.art ?? {}).filter(([id, src]) => isPicture(src) && standing.some((i) => `${i.id}` === id))),
    };
  } catch { return empty; }
}

export function saveOffice(office: SavedOffice): void {
  try { localStorage.setItem(OFFICE_KEY, JSON.stringify(office)); } catch { /* not remembered next time */ }
}
