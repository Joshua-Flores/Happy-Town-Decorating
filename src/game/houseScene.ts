import { Color, Fog, Scene, type Texture } from 'three';
import { CONFIG } from '../config';
import { hexOf, type ColorId } from '../data/colors';
import { FURNITURE, type FlooringId, type FurnitureId, type WallpaperId } from '../data/furniture';
import type { House, Room } from '../data/house';
import { PANDA_BED } from '../data/panda';
import type { City } from '../data/types';
import { Lights, mixGlow, type Lamp } from '../engine/lights';
import { M4, type Mat4, type Vec3 } from '../engine/math';
import { MeshBuilder } from '../engine/meshBuilder';
import type { Renderer } from '../engine/renderer';
import { disposeModel, makeModel, Prop, type Model, type ModelOptions } from '../engine/toon';
import { furnitureModel, leftoversModel, townModel } from '../models';
import type { FurnitureModelId } from '../models/furniture';
import { ceilings, panes, roomFloors, roomWalls, staircase, terraces, windowFrames, woodwork } from '../models/house';
import { paintLabel } from '../models/labels';
import type { FoodId } from '../models/servings';
import { FLOORINGS, WALLPAPERS } from '../models/papers';
import type { Item } from './aiming';
import { coverOf, type Cover } from './covers';
import { Air, cityPieces, glowOn } from './cityScene';
import { Fish } from './fish';
import type { HouseSite, Papers } from './houseSite';
import type { Night } from './night';
import { bounce, sway, Things } from './things';
import type { TowerGlow } from './towerGlow';
import type { Traffic } from './traffic';
import type { Day } from './day';
import { WindowViews } from './windowViews';

/** What is really outside the windows of a house with glass walls: a city, with its cars, and where in it the house is. */
export interface Outlook { city: City; traffic: Traffic; at: Vec3; night: Night }

/** Draws the inside of the house. */
export class HouseScene {
  readonly scene = new Scene();
  readonly things: Things;
  private readonly lights: Lights;
  private readonly fish = new Fish(this.scene);
  private readonly rooms: { id: string; wall: Prop; floor: Prop; wears: { wall?: string; floor?: string } }[] = [];
  private readonly papers = new Map<string, Cover>();
  private showing: Item[] = [];
  /** The panda's name, painted on its bed. */
  private air: Air | null = null;
  private glow: TowerGlow | null = null;
  private views: WindowViews | null = null;
  /** What is out there and gets dark at night. */
  private outside: Prop[] = [];
  private cars: Prop[] = [];
  private sign: { name: string; model: Model; map: Texture; props: Prop[] } | null = null;

  constructor(private readonly house: House, private readonly site: HouseSite, private readonly renderer: Renderer, private readonly day: Day, private readonly outlook: Outlook | null = null) {
    const { scene } = this, { home, light, penthouse } = CONFIG, still = (g: MeshBuilder, o: ModelOptions = {}) => { const p = new Prop(makeModel(g, { castShadow: false, ...o })); scene.add(p); return p; };
    scene.fog = new Fog(light.haze.color, 200, 400); // never seen indoors, but it keeps the outlines the same as outside
    this.things = new Things(scene, (kind, color, plate) => (plate ? leftoversModel(kind as FoodId, plate.left, color, plate.away) : furnitureModel(kind as FurnitureModelId, color)), (i, now, calm) => {
      const m = site.matrix(i as Item<FurnitureId>), { zone } = FURNITURE[i.kind as FurnitureId];
      return zone === 'ceiling' ? M4.of(m, sway(i, now, calm)) : M4.of(m, bounce(i, now, calm));
    });
    this.rooms = house.rooms.map((r) => ({ id: r.id, wall: still(roomWalls(house, r), { line: 0, ...this.paper(r.wallpaper) }), floor: still(roomFloors(house, r), { line: 0, ...this.paper(r.flooring) }), wears: {} }));
    still(ceilings(house), { line: 0 });
    still(woodwork(house), { line: CONFIG.outline.rope });
    still(staircase(house), { line: CONFIG.outline.rope });
    still(windowFrames(house));
    if (outlook) this.lookOut(outlook); else this.views = new WindowViews(scene, renderer, house);
    const xs = house.rooms.flatMap((r) => r.x), zs = house.rooms.flatMap((r) => r.z), mid = (v: number[]) => (Math.min(...v) + Math.max(...v)) / 2, half = Math.hypot(Math.max(...xs) - mid(xs), Math.max(...zs) - mid(zs)) + 0.5;
    this.lights = new Lights(scene, { at: [mid(xs), house.stairs.y[1], mid(zs)], half, tall: half }, outlook ? penthouse.light : home);
  }

  /** The city around a house with glass walls, and the glass itself. */
  private lookOut({ city, traffic, at: [x, y, z] }: Outlook): void {
    const { scene, renderer, house } = this, { glass, far, haze } = CONFIG.penthouse, put = (p: Prop, m: Mat4): Prop => { p.setMatrix(m); scene.add(p); return p; }, made = (g: MeshBuilder, line: number) => makeModel(g, { line, castShadow: false });
    this.air = new Air(scene, renderer, haze, far);
    this.glow = glowOn(scene, city.buildings, M4.move(-x, -y, -z));
    for (const p of cityPieces(city, renderer)) if (!p.small && !p.hers) this.outside.push(put(new Prop(p.model, { shadow: false }), M4.of(M4.move(-x, -y, -z), p.at)));
    this.cars = traffic.cars.map((c) => put(new Prop(townModel(c.kind), { shadow: false }), M4.id()));
    this.outside.push(...this.cars);
    put(new Prop(made(terraces(house), CONFIG.outline.item)), M4.id());
    put(new Prop(made(panes(house), 0), { opacity: glass }), M4.id());
  }
  /** What time it is outside. In the city, far below, the cars go on. */
  private showOutside(dt: number, eye: Vec3, now: number, calm: boolean): void {
    if (!this.outlook) { const { home, day: { home: morning, night } } = CONFIG, { day } = this; this.views!.show(day.morning, day.dark); this.lights.blend(mixGlow(home, morning, day.morning), night, day.dark); return; }
    const { traffic, city, at: [x, y, z], night } = this.outlook, { penthouse, city: { night: { outside } } } = CONFIG, dark = night.level, shade = new Color(outside);
    traffic.step(dt, []);
    traffic.cars.forEach((c, i) => { const { at, facing } = c.place; this.cars[i].setMatrix(M4.of(M4.move(at[0] - x, -y - city.low.deep, at[1] - z), M4.ry(facing))); });
    this.air!.around(eye, dark);
    this.lights.blend(penthouse.light, penthouse.night, dark);
    for (const p of this.outside) p.dusk(dark, shade);
    this.glow?.show(night.design, night.lit ? dark : 0, now, calm); // her lights aren't on before she has lit them
  }

  /** Only so many are kept, because she can try hundreds and each one takes a lot of memory. */
  private paper(id: WallpaperId | FlooringId, color?: ColorId): Cover {
    const key = `${id}/${color ?? ''}`, { papers } = this;
    let t = papers.get(key);
    if (!t) {
      const p = id in WALLPAPERS ? WALLPAPERS[id as WallpaperId] : FLOORINGS[id as FlooringId], worn = new Set(this.rooms.flatMap(({ wears }) => [wears.wall, wears.floor]));
      for (const [old, { map, relief }] of papers) if (papers.size >= CONFIG.home.papersKept && !worn.has(old)) { map.dispose(); relief?.dispose(); papers.delete(old); }
      t = coverOf(p, this.renderer, color && hexOf(color));
      papers.set(key, t);
    }
    return t;
  }

  wear(papers: Papers): void {
    for (const r of this.rooms) {
      const { wall, wallColor, floor, floorColor } = papers[r.id], up = `${wall}/${wallColor ?? ''}`, down = `${floor}/${floorColor ?? ''}`;
      if (r.wears.wall !== up) { { const { map, relief } = this.paper(wall, wallColor); r.wall.cover(map, relief); } r.wears.wall = up; }
      if (r.wears.floor !== down) { { const { map, relief } = this.paper(floor, floorColor); r.floor.cover(map, relief); } r.wears.floor = down; }
    }
  }

  /** Rooms on the other floor can't be seen, so their things are left out. That also keeps shadows from falling through the ceiling. */
  private hidden(room: Room, feet: number): boolean {
    const { y } = this.house.stairs, middle = (y[0] + y[1]) / 2;
    return room.id !== 'hall' && (room.y[0] > middle ? feet < middle : feet > y[1] - 0.4);
  }

  /** `without` are left out of a photo. */
  showItems(now: number, calm: boolean, feet: number, without?: (i: Item) => boolean): void {
    const { items } = this.site, away = new Set(items.filter((i) => { if (without?.(i)) return true; const m = this.site.matrix(i); return this.hidden(this.site.roomOf([m[12], m[13], m[14]]), feet); }).map((i) => i.id));
    this.things.show(items, now, calm, (i) => away.has(i.id));
    this.showing = items.filter((i) => !away.has(i.id));
  }

  /** Puts the panda's name on every panda bed. */
  nameBeds(name: string): void {
    if (this.sign?.name !== name) {
      this.sign?.props.forEach((p) => p.removeFromParent());
      if (this.sign) { disposeModel(this.sign.model); this.sign.map.dispose(); }
      this.sign = null;
      if (!name) return;
      const { wide, high } = CONFIG.home.bedSign, map = this.renderer.texture(paintLabel(name, null, Math.round((128 * wide) / high), 128, () => { map.needsUpdate = true; })), g = new MeshBuilder();
      g.panel(wide, high, 0);
      this.sign = { name, map, props: [], model: makeModel(g, { line: 0, map, mapGlow: 0.2, castShadow: false }) };
    }
    const { sign } = this, beds = this.showing.filter((i) => i.kind === PANDA_BED);
    if (!sign) return;
    while (sign.props.length < beds.length) { const p = new Prop(sign.model); this.scene.add(p); sign.props.push(p); }
    sign.props.forEach((p, n) => { p.visible = n < beds.length; if (beds[n]) p.setMatrix(M4.of(this.site.matrix(beds[n] as Item<FurnitureId>), M4.move(...CONFIG.home.bedSign.at))); });
  }

  /** `instant` turns the right lamps on right away, for a photo. */
  draw(dt: number, eye: Vec3, now: number, calm: boolean, instant = false): void {
    this.fish.show(this.showing.filter((i) => i.kind === 'giantAquarium').map((i) => ({ id: i.id, at: this.site.matrix(i as Item<FurnitureId>) })), now, calm);
    const lamps = this.showing.flatMap((i): Lamp[] => { const { light } = FURNITURE[i.kind as FurnitureId]; return light ? [{ ...light, id: `${i.id}`, at: M4.pt(this.site.matrix(i as Item<FurnitureId>), light.at) }] : []; });
    this.lights.update(lamps, eye, dt, instant);
    this.showOutside(dt, eye, now, calm);
    this.renderer.show(this.scene, this.outlook ? CONFIG.penthouse.far : undefined);
    this.renderer.draw();
  }
}
