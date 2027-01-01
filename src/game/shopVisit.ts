import type { Scene } from 'three';
import type { Shop } from '../data/shops';
import type { Store } from '../data/stores';
import type { WareId } from '../data/wares';
import type { Vec3 } from '../engine/math';
import type { Renderer } from '../engine/renderer';
import type { Day } from './day';
import type { Pet } from './pet';
import { RoomVisit, type VisitEvents } from './roomVisit';
import type { Seen, ShopView } from './shopParts';
import { ShopScene } from './shopScene';
import { ShopSite, type ShopFloor } from './shopSite';
import { StoreScene } from './storeScene';
import { StoreSite } from './storeSite';

/** Being inside a shop: walking around, looking at things, and talking to whoever works there. */
export class ShopVisit extends RoomVisit<WareId> {
  readonly site: ShopFloor;
  private readonly make: () => ShopView;
  private built: ShopView | null = null;
  private thanked = 0;

  constructor(readonly shop: Shop | Store, renderer: Renderer, pet: Pet, day: Day, private readonly events: VisitEvents & { browse(): void; /** What she has bought. */ owned(): readonly WareId[] }) {
    const store = 'plan' in shop ? { site: new StoreSite(shop), make: () => new StoreScene(shop, renderer, day) } : null, site = 'plan' in shop ? null : new ShopSite(shop);
    super(shop.keeper, store?.site ?? site!, renderer, pet, events);
    this.site = store?.site ?? site!;
    this.make = store?.make ?? (() => new ShopScene(shop as Shop, renderer, site!.shown, day));
  }

  protected build(): void { this.built ??= this.make(); }
  protected get scene(): Scene { return this.built!.scene; }
  protected draw(dt: number, seen: Omit<Seen, 'owned'>): void { this.built!.draw(dt, { ...seen, owned: this.events.owned() }); }
  get sells(): WareId[] { return this.site.sells; }
  get exit(): Vec3 { return ('plan' in this.shop ? this.shop.plan : this.shop).exit.at; }
  protected get choices(): string[] { return ['Show me everything!', 'Just looking, thanks!']; }
  answer(n: number): void { this.bye(); if (n === 0) this.events.browse(); }
  /** She bought something. */
  thank(): void { const { bought } = this.keeper.says; this.cheer(bought[this.thanked++ % bought.length]); }
}
