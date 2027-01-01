import { Scene } from 'three';
import { CONFIG } from '../config';
import { FURNITURE, type FurnitureId } from '../data/furniture';
import type { Store } from '../data/stores';
import type { WareId } from '../data/wares';
import { Lights, type Lamp } from '../engine/lights';
import { M4, type Mat4, type Vec3 } from '../engine/math';
import type { Renderer } from '../engine/renderer';
import { makeModel, Prop } from '../engine/toon';
import { furnitureModel, priceStandModel } from '../models';
import type { FurnitureModelId } from '../models/furniture';
import { staircase, stairSide } from '../models/house';
import { rgb } from '../models/palette';
import { Fish } from './fish';
import { buildRooms, Keeper, Price, type Seen, type ShopView } from './shopParts';
import type { Day } from './day';
import type { WindowViews } from './windowViews';

interface Thing { id: number; kind: FurnitureId; ware: WareId | null; at: Mat4; prop: Prop; up: number; upstairs: boolean; price: { stand: Prop; tag: Price } | null }

/** Draws both floors of a store. */
export class StoreScene implements ShopView {
  readonly scene = new Scene();
  private readonly lights: Lights;
  private readonly views: WindowViews;
  private readonly things: Thing[];
  private readonly keeper: Keeper;
  private readonly fish: Fish;
  private now = 0;

  constructor(private readonly store: Store, private readonly renderer: Renderer, private readonly day: Day) {
    const { scene } = this, { plan, wares, furniture } = store, { stairs, rooms } = plan;
    this.views = buildRooms(scene, renderer, plan, store.wallColors);
    for (const g of [staircase(plan), stairSide(stairs, 0, rgb('#FFF6EA'))]) scene.add(new Prop(makeModel(g, { castShadow: false, line: CONFIG.outline.rope })));
    const thing = (id: number, kind: FurnitureId, at: Vec3, turn: number, color: Store['wares'][number]['color'], ware: WareId | null): Thing => {
      const m = M4.of(M4.move(...at), M4.ry(turn)), prop = new Prop(furnitureModel(kind as FurnitureModelId, color));
      scene.add(prop);
      prop.setMatrix(m);
      return { id, kind, ware, at: m, prop, up: 0, upstairs: at[1] >= stairs.y[1], price: ware && this.priceOf(kind, m) };
    };
    this.things = [...wares.map((w, n) => thing(n + 1, w.id, w.at, w.turn, w.color, w.id)), ...furniture.map((f, n) => thing(wares.length + n + 1, f.kind, f.at, f.turn, f.color, null))];
    this.keeper = new Keeper(scene, store.keeper);
    this.fish = new Fish(scene);
    const xs = rooms.flatMap((r) => r.x), zs = rooms.flatMap((r) => r.z), mid = (v: number[]) => (Math.min(...v) + Math.max(...v)) / 2, half = Math.hypot(Math.max(...xs) - mid(xs), Math.max(...zs) - mid(zs)) + 0.5;
    this.lights = new Lights(scene, { at: [mid(xs), stairs.y[1], mid(zs)], half, tall: half }, CONFIG.home);
  }

  /** A little sign in front of it. */
  private priceOf(kind: FurnitureId, m: Mat4): Thing['price'] {
    const { zone, size: [w, , d] } = FURNITURE[kind], { up, low, aside, front, wide, high } = CONFIG.shop.price, small = zone === 'small';
    const at = M4.of(m, small ? M4.move(0, 0, d / 2 + front / 2) : M4.move(w / 2 - aside, 0, d / 2 + front)), stand = new Prop(priceStandModel(small));
    stand.setMatrix(at);
    this.scene.add(stand);
    return { stand, tag: new Price(this.scene, this.renderer, { wide, high }, M4.of(at, M4.move(0, small ? low : up, 0.008))) };
  }

  /** From one floor the things on the other can't be seen, so they are left out. That also keeps shadows from falling through the ceiling. */
  private hidden(t: Thing, feet: number): boolean { const { from, to } = CONFIG.shop.otherFloor; return t.upstairs ? feet < from : feet > this.store.plan.stairs.y[1] - to; }

  draw(dt: number, { eye, lit, owned, ...keeper }: Seen): void {
    const { calm } = keeper, k = calm ? 1 : 1 - Math.exp(-dt * CONFIG.shop.ease), feet = eye[1] - CONFIG.eye, lamps: Lamp[] = [], tanks: { id: number; at: Mat4 }[] = [];
    this.now += dt;
    for (const t of this.things) {
      const on = !!t.ware && lit === t.ware, seen = !this.hidden(t, feet);
      t.prop.visible = seen;
      if (t.price && t.ware) { t.price.stand.visible = seen; t.price.tag.show(seen); t.price.tag.say(t.ware, owned); }
      if (!seen) continue;
      t.up += ((on && !calm ? CONFIG.shop.hop : 0) - t.up) * k;
      const at = M4.of(M4.move(0, t.up, 0), t.at), { light } = FURNITURE[t.kind];
      t.prop.setMatrix(at);
      t.prop.highlight(on);
      if (light) lamps.push({ ...light, id: `${t.id}`, at: M4.pt(t.at, light.at) });
      if (t.kind === 'giantAquarium') tanks.push({ id: t.id, at });
    }
    this.fish.show(tanks, this.now, calm);
    this.keeper.draw(eye, lit === 'keeper', keeper, feet < this.store.plan.stairs.y[1] - CONFIG.shop.otherFloor.to);
    this.views.show(this.day.morning, 0);
    this.lights.blend(CONFIG.home, CONFIG.day.home, this.day.morning);
    this.lights.update(lamps, eye, dt);
    this.renderer.show(this.scene);
    this.renderer.draw();
  }
}
