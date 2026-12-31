import { nameOf, PRODUCTS, productOf, type ProductId } from './clothes';
import { FURNITURE } from './furniture';
import { townMap } from './maps';
import { penthouse } from './penthouse';
import { specialOf, SPECIALS, type SpecialId } from './specials';

/** Everything that can be bought: clothes, furniture, the penthouse, and the map. */
export type WareId = ProductId | SpecialId | typeof penthouse.id | typeof townMap.id;
export interface Ware { id: WareId; name: string; price: number; about: string }

export const WARES: readonly Ware[] = [
  ...PRODUCTS.map((p): Ware => ({ id: p.id, name: nameOf(p), price: p.price, about: p.about })),
  ...SPECIALS.map((s): Ware => ({ ...s, name: FURNITURE[s.id].name })),
  { id: penthouse.id, name: penthouse.name, price: penthouse.price, about: penthouse.about },
  { id: townMap.id, name: townMap.name, price: townMap.price, about: townMap.about },
];
const BY_ID = Object.fromEntries(WARES.map((w) => [w.id, w])) as Record<WareId, Ware>;
export const wareOf = (id: WareId): Ware => BY_ID[id];
export const isClothes = (id: WareId): id is ProductId => !!productOf(id);
export const isFurniture = (id: WareId): id is SpecialId => !!specialOf(id);
