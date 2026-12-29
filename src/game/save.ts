import { mendLook, type Look } from '../data/looks';
import { FURNITURE, type FurnitureId, type HouseZone } from '../data/furniture';
import { mendPanda, type MyPanda } from '../data/panda';
import type { SavedHouse } from './houseSite';

const KEY = 'happy-town.look';

/** Null on the first visit. Browsers can refuse to save, for example in private windows, and the game should still work. */
export function loadLook(): Look | null {
  try {
    const saved = localStorage.getItem(KEY);
    return saved ? mendLook(JSON.parse(saved)) : null;
  } catch { return null; }
}

export function saveLook(look: Look): void {
  try { localStorage.setItem(KEY, JSON.stringify(look)); } catch { /* not remembered next time */ }
}

const HOUSE_KEY = 'happy-town.house';
const numbers = (v: unknown, n: number): boolean => Array.isArray(v) && v.length === n && v.every(Number.isFinite);

/** Null until something in the house has been changed. Anything this version of the game doesn't know is left out. */
export function loadHouse(): SavedHouse | null {
  try {
    const saved = JSON.parse(localStorage.getItem(HOUSE_KEY) ?? 'null') as SavedHouse | null;
    if (!saved || !Array.isArray(saved.items)) return null;
    const known = (id: string, ...zones: HouseZone[]) => Object.hasOwn(FURNITURE, id) && zones.includes(FURNITURE[id as FurnitureId].zone);
    const items = saved.items.filter((i) => known(i.kind, 'floor', 'small', 'wall', 'ceiling') && Number.isInteger(i.id) && Number.isFinite(i.rot) && 'at' in i.spot && numbers(i.spot.at, 3));
    const papers = Object.fromEntries(Object.entries(saved.papers ?? {}).filter(([, p]) => known(p.wall, 'wallpaper') && known(p.floor, 'flooring')));
    return { items: items.filter(({ spot }) => !('on' in spot) || items.some((i) => i.id === spot.on && !('on' in i.spot))), papers };
  } catch { return null; }
}

export function saveHouse(house: SavedHouse): void {
  try { localStorage.setItem(HOUSE_KEY, JSON.stringify(house)); } catch { /* not remembered next time */ }
}

const PANDA_KEY = 'happy-town.panda';

export function loadPanda(): MyPanda {
  try { return mendPanda(JSON.parse(localStorage.getItem(PANDA_KEY) ?? 'null')); } catch { return mendPanda(null); }
}

export function savePanda(panda: MyPanda): void {
  try { localStorage.setItem(PANDA_KEY, JSON.stringify(panda)); } catch { /* not remembered next time */ }
}
