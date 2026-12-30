import { CONFIG } from '../config';
import type { House } from '../data/house';
import type { Surface } from '../data/sounds';
import type { Store } from '../data/stores';
import type { WareId } from '../data/wares';
import type { Vec3 } from '../engine/math';
import type { View } from '../engine/renderer';
import { HouseSite } from './houseSite';
import type { ShopFloor } from './shopSite';

/** The two floors of a store. You walk and point there the same way as in your house. */
export class StoreSite implements ShopFloor {
  readonly house: HouseSite;
  readonly start: ShopFloor['start'];
  readonly sells: WareId[];

  constructor(private readonly store: Store) {
    const { plan, wares, furniture, name } = store;
    const house: House = { ...plan, name, panda: { at: plan.start.at, facing: 0 }, items: [...wares.map((w) => ({ kind: w.id, at: w.at, rot: w.turn })), ...furniture.map((f) => ({ kind: f.kind, at: f.at, rot: f.turn }))] };
    this.house = new HouseSite(house, null);
    this.start = plan.start;
    this.sells = wares.map((w) => w.id);
  }

  /** What is for sale comes first, so its number says what it is. */
  target(view: View, d: Vec3): { is: WareId | 'door'; far: number } | null {
    const hit = this.house.pointed(view, d);
    if (!hit) return null;
    const is = hit.is === 'door' ? hit.is : this.store.wares[hit.is.id - 1]?.id;
    return is ? { is, far: hit.far } : null;
  }
  seesTo(view: View, d: Vec3): number { return this.house.wallAhead(view, d); }
  path(view: View, d: Vec3): [number, number][] | null { return this.house.path(view, d); }
  underfoot(feet: Vec3): Surface { return this.house.underfoot(feet); }

  step(from: Vec3, to: [number, number]): Vec3 {
    const at = this.house.step(from, to), [x, z] = this.store.keeper.at, dx = at[0] - x, dz = at[2] - z, far = Math.hypot(dx, dz), { body, keeper } = CONFIG.shop.apart;
    if (at[1] > 1 || far >= body + keeper) return at;
    // Around the shopkeeper.
    const k = (body + keeper) / (far || 1), next: Vec3 = [x + (dx || 0.01) * k, at[1], z + dz * k];
    return this.house.canStand(next) ? next : from;
  }
}
