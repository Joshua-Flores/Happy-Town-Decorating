import { Scene } from 'three';
import { CONFIG } from '../config';
import type { ProductId } from '../data/clothes';
import { FURNITURE } from '../data/furniture';
import type { Shop } from '../data/shops';
import { Lights, type Lamp } from '../engine/lights';
import { M4, type Mat4, type Vec3 } from '../engine/math';
import type { Renderer } from '../engine/renderer';
import { Prop } from '../engine/toon';
import { furnitureModel, productModel, standModel } from '../models';
import type { FurnitureModelId } from '../models/furniture';
import { buildRooms, Keeper, Price, type Seen, type ShopView } from './shopParts';
import type { Shown } from './shopSite';
import type { Day } from './day';
import type { WindowViews } from './windowViews';

/** Draws the inside of a shop. */
export class ShopScene implements ShopView {
  readonly scene = new Scene();
  private readonly lights: Lights;
  private readonly views: WindowViews;
  private readonly lamps: Lamp[];
  private readonly things: { shown: Shown; prop: Prop; up: number; price: Price }[];
  private readonly keeper: Keeper;

  constructor(shop: Shop, private readonly renderer: Renderer, shown: Shown[], private readonly day: Day) {
    const { scene } = this, { home } = CONFIG, { room } = shop, inside = { rooms: [room], doorways: [], windows: shop.windows, exit: shop.exit };
    const put = (prop: Prop, at: Mat4) => { prop.setMatrix(at); scene.add(prop); return prop; };
    this.views = buildRooms(scene, renderer, inside, { [room.id]: shop.wallColor });

    const where = (at: Vec3, turn: number) => M4.of(M4.move(...at), M4.ry(turn));
    for (const f of shop.furniture) put(new Prop(furnitureModel(f.kind as FurnitureModelId, f.color)), where(f.at, f.turn));
    this.lamps = shop.furniture.flatMap((f, n): Lamp[] => { const { light: glow } = FURNITURE[f.kind]; return glow ? [{ ...glow, id: `${n}`, at: M4.pt(where(f.at, f.turn), glow.at) }] : []; });
    for (const s of shop.stands) put(new Prop(standModel(s.size, s.color)), where([s.at[0], 0, s.at[1]], s.turn));
    const tags = shop.stands.flatMap((s) => s.shows.map(({ x = 0 }) => { const { high, down } = CONFIG.shop.tag; return M4.of(where([s.at[0], 0, s.at[1]], s.turn), M4.move(x, s.size[1] - 0.04 - down - high, s.size[2] / 2 + 0.012)); }));
    this.things = shown.map((s, n) => ({ shown: s, prop: put(new Prop(productModel(s.product)), s.at), up: 0, price: new Price(scene, renderer, CONFIG.shop.tag, tags[n]) }));
    this.keeper = new Keeper(scene, shop.keeper);
    const half = Math.hypot(room.x[1] - room.x[0], room.z[1] - room.z[0]) / 2 + 0.5;
    this.lights = new Lights(scene, { at: [(room.x[0] + room.x[1]) / 2, 1, (room.z[0] + room.z[1]) / 2], half, tall: half }, home);
  }

  draw(dt: number, { eye, lit, owned, ...keeper }: Seen): void {
    const { things } = this, k = keeper.calm ? 1 : 1 - Math.exp(-dt * CONFIG.shop.ease);
    for (const t of things) {
      const id = t.shown.product.id as ProductId, on = lit === id;
      t.price.say(id, owned);
      t.up += ((on && !keeper.calm ? CONFIG.shop.hop : 0) - t.up) * k;
      t.prop.setMatrix(M4.of(M4.move(0, t.up, 0), t.shown.at));
      t.prop.highlight(on);
    }
    this.keeper.draw(eye, lit === 'keeper', keeper);
    this.views.show(this.day.morning, 0);
    this.lights.blend(CONFIG.home, CONFIG.day.home, this.day.morning);
    this.lights.update(this.lamps, eye, dt);
    this.renderer.show(this.scene);
    this.renderer.draw();
  }
}
