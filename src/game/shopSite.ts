import { CONFIG } from '../config';
import { FURNITURE } from '../data/furniture';
import { productOf, type Product, type ProductId } from '../data/clothes';
import type { Inset, Room } from '../data/house';
import type { Shop } from '../data/shops';
import type { Surface } from '../data/sounds';
import type { WareId } from '../data/wares';
import { clamp, M4, V, type Mat4, type Vec3 } from '../engine/math';
import type { View } from '../engine/renderer';
import type { Ground } from './movement';

/** The inside of a shop, a store or the library: where you can walk, and what you point at. `Id` is what can be clicked there. */
export interface VisitFloor<Id extends string> extends Ground {
  target(view: View, d: Vec3): { is: Id | 'door'; far: number } | null;
  /** Nothing further away than this can be seen, because a wall or a floor is in front of it. */
  seesTo(view: View, d: Vec3): number;
  /** The spots to walk through to get to where you clicked, or null if you can't walk there. */
  path(view: View, d: Vec3): [number, number][] | null;
  underfoot(feet: Vec3): Surface;
}
/** The inside of a shop or a store, with everything that is for sale there. */
export interface ShopFloor extends VisitFloor<WareId> { readonly sells: WareId[] }

/** Something for sale: where it stands, and where its middle is. */
export interface Shown { product: Product; at: Mat4; middle: Vec3 }
/** Where everything in a shop stands. */
export const shownIn = (shop: Shop): Shown[] => shop.stands.flatMap(({ at: [x, z], turn, size: [, high], shows }) => shows.map((s) => {
  const product = productOf(s.product)!, at = M4.of(M4.move(x, high, z), M4.ry(turn), M4.move(s.x ?? 0, 0, 0), M4.ry(s.back ? Math.PI : 0));
  return { product, at, middle: M4.pt(at, [0, CONFIG.shop.high[product.part] / 2, 0]) };
}));


/** How far along `d` something round is, if you point at it. */
export const passes = (from: Vec3, d: Vec3, middle: Vec3, r: number): number | null => { const q = V.sub(middle, from), t = V.dot(q, d); return t > 0 && Math.sqrt(Math.max(0, V.dot(q, q) - t * t)) < r ? t : null; };

export interface Block { x: [number, number]; z: [number, number] }
/** `turn` is always a quarter turn. */
export const blockAt = (x: number, z: number, turn: number, wide: number, deep: number): Block => { const side = Math.abs(Math.sin(turn)) > 0.5, a = (side ? deep : wide) / 2, b = (side ? wide : deep) / 2; return { x: [x - a, x + a], z: [z - b, z + b] }; };

/** What is in the way, out of a list of furniture. Rugs are for walking on. */
export const blocksOf = (furniture: Shop['furniture']): Block[] => furniture.flatMap((f) => { const { zone, size: [w, h, d] } = FURNITURE[f.kind]; return zone === 'floor' && h > 0.1 ? [blockAt(f.at[0], f.at[2], f.turn, w, d)] : []; });

/** One room with things to walk around, and a door to leave by. */
export class RoomFloor implements Ground {
  constructor(readonly start: Ground['start'], private readonly room: Pick<Room, 'x' | 'z'>, private readonly exit: Inset, readonly blocks: Block[], private readonly surface: Surface) {}

  /** How far away the door is, if you point at it. */
  protected doorAt({ pos }: View, d: Vec3): number | null {
    const { exit } = this, t = (exit.at[2] - pos[2]) / d[2], x = pos[0] + d[0] * t, y = pos[1] + d[1] * t;
    return t > 0 && Math.abs(x - exit.at[0]) < exit.wide / 2 && y > exit.at[1] && y < exit.at[1] + exit.high ? t : null;
  }
  seesTo(): number { return Infinity; }
  path({ pos }: View, d: Vec3): [number, number][] | null { if (d[1] > -0.03) return null; const t = Math.min(CONFIG.walkReach, -pos[1] / d[1]); return [[pos[0] + d[0] * t, pos[2] + d[2] * t]]; }
  underfoot(): Surface { return this.surface; }

  private blocked(x: number, z: number): boolean { const { body } = CONFIG.shop, edge = body - 1e-6; return this.blocks.some((b) => x > b.x[0] - edge && x < b.x[1] + edge && z > b.z[0] - edge && z < b.z[1] + edge); }

  step(from: Vec3, [toX, toZ]: [number, number]): Vec3 {
    const { room } = this, { body } = CONFIG.shop, inX = (v: number) => clamp(v, room.x[0] + body, room.x[1] - body), inZ = (v: number) => clamp(v, room.z[0] + body, room.z[1] - body);
    let x = inX(toX), z = inZ(toZ);
    // Out of whatever you walk into, by the shortest way that stays in the room. Twice, because that can be into the next thing.
    for (let again = 0; again < 2; again++) for (const b of this.blocks) {
      const [x0, x1, z0, z1] = [b.x[0] - body, b.x[1] + body, b.z[0] - body, b.z[1] + body];
      if (x <= x0 || x >= x1 || z <= z0 || z >= z1) continue;
      const ways: [number, number][] = [[x0, z], [x1, z], [x, z0], [x, z1]], [best] = ways.filter(([a, c]) => inX(a) === a && inZ(c) === c).sort((a, c) => Math.hypot(a[0] - x, a[1] - z) - Math.hypot(c[0] - x, c[1] - z));
      if (best) [x, z] = best;
    }
    // Where two things nearly touch there is no way through, so stay.
    return this.blocked(x, z) ? [from[0], 0, from[2]] : [x, 0, z];
  }
}

/** The floor of a shop: one room, with stands and furniture to walk around. */
export class ShopSite extends RoomFloor implements ShopFloor {
  readonly shown: Shown[];
  readonly sells: ProductId[];

  constructor(shop: Shop) {
    super(shop.start, shop.room, shop.exit, [...shop.stands.map((s) => blockAt(s.at[0], s.at[1], s.turn, s.size[0], s.size[2])), ...blocksOf(shop.furniture), blockAt(...shop.keeper.at, 0, 0.5, 0.5)], 'wood');
    this.shown = shownIn(shop);
    this.sells = this.shown.map((s) => s.product.id as ProductId);
  }

  target(view: View, d: Vec3): { is: WareId | 'door'; far: number } | null {
    const found: { is: WareId | 'door'; far: number }[] = [], door = this.doorAt(view, d);
    for (const { middle, product } of this.shown) { const far = passes(view.pos, d, middle, CONFIG.shop.click.size); if (far !== null) found.push({ is: product.id as ProductId, far }); }
    if (door !== null) found.push({ is: 'door', far: door });
    return found.sort((a, b) => a.far - b.far)[0] ?? null;
  }
}
