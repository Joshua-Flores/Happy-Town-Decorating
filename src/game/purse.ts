import { WARES, type Ware, type WareId } from '../data/wares';

const KEY = 'happy-town.purse';
export interface Purse { money: number; owned: WareId[] }

/** Her money and everything she has bought. They are saved together, so one can never be saved without the other. */
export function loadPurse(): Purse {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Partial<Purse> | null, { money } = saved ?? {}, owned: unknown[] = Array.isArray(saved?.owned) ? saved.owned : [];
    return { money: Number.isSafeInteger(money) && money! > 0 ? money! : 0, owned: WARES.map((w) => w.id).filter((id) => owned.includes(id)) };
  } catch { return { money: 0, owned: [] }; }
}
export function savePurse(purse: Purse): void {
  try { localStorage.setItem(KEY, JSON.stringify(purse)); } catch { /* not remembered next time */ }
}

export const earn = (purse: Purse, pay: number): Purse => ({ ...purse, money: purse.money + pay });
/** Pays for something she doesn't keep, such as a ticket. Null when she doesn't have enough. */
export const pay = (purse: Purse, price: number): Purse | null => (purse.money < price ? null : { ...purse, money: purse.money - price });
/** Null when she has it already, or doesn't have enough money. */
export const buy = (purse: Purse, { id, price }: Pick<Ware, 'id' | 'price'>): Purse | null => (purse.owned.includes(id) || purse.money < price ? null : { money: purse.money - price, owned: [...purse.owned, id] });
