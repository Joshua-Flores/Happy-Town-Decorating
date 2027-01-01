import { CONFIG } from '../config';
import type { FurnitureId } from '../data/furniture';
import type { Room } from '../data/house';
import type { Office } from '../data/office';
import { THEMED } from '../data/themes';
import type { Vec3 } from '../engine/math';
import type { View } from '../engine/renderer';
import { DRAWN_ON } from '../models/themeThings';
import type { Item } from './aiming';
import { HouseSite, type Papers } from './houseSite';
import type { SavedOffice } from './save';

/** The office building. It works like your house, but only one room is hers, and what stands in the others can't be moved. Those things have numbers below zero. */
export class OfficeSite extends HouseSite {
  /** What she has drawn, by the number of the thing it is on. */
  art: Record<string, string>;
  /** Where the boss is, so nobody walks through him. */
  boss: [number, number] | null = null;
  readonly mine: Room;
  private readonly bare: Papers[string];

  constructor(readonly office: Office, saved: Pick<SavedOffice, 'items' | 'papers' | 'art'>) {
    super(office.plan, null, office.hers);
    this.mine = office.plan.rooms.find((r) => r.id === office.hers)!;
    this.bare = this.papers[office.hers];
    for (const [id, color] of Object.entries(office.wallColors)) this.papers[id] = { ...this.papers[id], wallColor: color };
    if (saved.papers) this.papers[office.hers] = saved.papers;
    this.items = [...office.furniture.map(({ kind, at, rot, color, on }, i): Item<FurnitureId> => ({ id: -1 - i, kind, color, spot: on ? { on: -on, at } : { at }, rot, born: -9 })), ...saved.items.map((i) => ({ ...i, born: -9 }))];
    this.art = { ...saved.art };
  }

  /** Everything she put there. */
  get own(): Item<FurnitureId>[] { return this.items.filter((i) => i.id > 0); }
  /** The same with the wallpaper and the floor, for the boss's list. */
  get placed(): FurnitureId[] { const { wall, floor } = this.papers[this.mine.id]; return [...this.own.map((i) => i.kind), ...[wall, floor].filter((p) => THEMED.has(p))]; }
  get kept(): Pick<SavedOffice, 'items' | 'papers' | 'art'> {
    const items = this.own.map(({ id, kind, color, spot, rot }) => ({ id, kind, color, spot, rot }));
    return { items, papers: this.papers[this.mine.id], art: Object.fromEntries(Object.entries(this.art).filter(([id]) => items.some((i) => `${i.id}` === id))) };
  }
  /** An empty room, for the next theme. */
  clearOut(): void { this.items = this.items.filter((i) => i.id < 0); this.papers = { ...this.papers, [this.mine.id]: this.bare }; this.art = {}; }

  isMine([x, , z]: Vec3, slack = 0): boolean { const { x: a, z: b } = this.mine; return x > a[0] + slack && x < a[1] - slack && z > b[0] + slack && z < b[1] - slack; }
  /** She works here. */
  override canSleep(): boolean { return false; }
  override canEat(): null { return null; }
  canDraw(kind: FurnitureId): boolean { return kind in DRAWN_ON; }

  override hit(view: View, d: Vec3): Item<FurnitureId> | string | null { const what = super.hit(view, d); return what && typeof what !== 'string' && what.id < 0 ? null : what; }

  override step(from: Vec3, to: [number, number]): Vec3 {
    const at = super.step(from, to);
    if (!this.boss) return at;
    const [x, z] = this.boss, dx = at[0] - x, dz = at[2] - z, far = Math.hypot(dx, dz), { apart } = CONFIG.office.boss;
    if (far >= apart) return at;
    const k = apart / (far || 1), next: Vec3 = [x + (dx || 0.01) * k, at[1], z + dz * k];
    return this.canStand(next) ? next : from;
  }

  /** The nearest spot in her office where somebody can stand. `ok` can ask for more. Null if there is none. */
  spotNear([x, z]: readonly [number, number], ok: (at: [number, number]) => boolean = () => true): [number, number] | null {
    for (let r = 0; r < 4; r += 0.2) for (let i = 0; i < (r ? 20 : 1); i++) { const a = (i / 20) * Math.PI * 2, at: [number, number] = [x + Math.cos(a) * r, z + Math.sin(a) * r], p: Vec3 = [at[0], 0, at[1]]; if (this.isMine(p, 0.3) && this.canStand(p) && ok(at)) return at; }
    return null;
  }
}
