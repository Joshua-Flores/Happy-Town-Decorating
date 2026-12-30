import { reactive } from 'vue';
import { productOf, wearing, type Product, type ProductId } from '../data/clothes';
import type { Crop } from '../data/looks';
import type { GameApi } from '../game/api';

const CROP: Record<Product['part'], Crop> = { jacket: 'body', hat: 'head', back: 'body', shoes: 'feet' };
export type Side = 'front' | 'back';

/** Pictures of her wearing things from a shop. */
export function useClothesPictures(game: GameApi): { pictures: Record<string, string>; draw(wanted: { id: ProductId; side: Side }[], big?: boolean): void } {
  const pictures = reactive<Record<string, string>>({});
  return {
    pictures,
    draw: (wanted, big = false) => game.pictures(wanted.map(({ id, side }) => { const p = productOf(id)!, { look } = game.state; return { key: `${id}/${side}`, look: look[p.part] === id ? look : wearing(look, p, p.color), crop: CROP[p.part], back: side === 'back', big }; }), (key, src) => { pictures[key] = src; }),
  };
}
