import { nameOf, PRODUCTS, productOf, type ProductId } from './clothes';
import { FURNITURE } from './furniture';
import { specialOf, SPECIALS, type SpecialId } from './specials';

/** Everything that can be bought: clothes and furniture. */
export type WareId = ProductId | SpecialId;
export interface Ware { id: WareId; name: string; price: number; about: string }

export const WARES: readonly Ware[] = [
  ...PRODUCTS.map((p): Ware => ({ id: p.id, name: nameOf(p), price: p.price, about: p.about })),
  ...SPECIALS.map((s): Ware => ({ ...s, name: FURNITURE[s.id].name })),
];
const BY_ID = Object.fromEntries(WARES.map((w) => [w.id, w])) as Record<WareId, Ware>;
export const wareOf = (id: WareId): Ware => BY_ID[id];
export const isClothes = (id: WareId): id is ProductId => !!productOf(id);
export const isFurniture = (id: WareId): id is SpecialId => !!specialOf(id);
