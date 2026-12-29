import { Fog, Scene, type Texture } from 'three';
import { CONFIG } from '../config';
import { FURNITURE, type FlooringId, type FurnitureId, type WallpaperId } from '../data/furniture';
import type { House, Room } from '../data/house';
import { Lights, type Lamp } from '../engine/lights';
import { M4, type Vec3 } from '../engine/math';
import type { MeshBuilder } from '../engine/meshBuilder';
import type { Renderer } from '../engine/renderer';
import { makeModel, Prop, type ModelOptions } from '../engine/toon';
import { furnitureModel } from '../models';
import type { FurnitureModelId } from '../models/furniture';
import { ceilings, paintView, roomFloors, roomWalls, staircase, windowFrames, windowViews, woodwork } from '../models/house';
import { FLOORINGS, paintPaper, WALLPAPERS } from '../models/papers';
import type { Item } from './aiming';
import type { HouseSite, Papers } from './houseSite';
import { bounce, sway, Things } from './things';

/** Draws the inside of the house. */
export class HouseScene {
  readonly scene = new Scene();
  readonly things: Things;
  private readonly lights: Lights;
  private readonly rooms: { id: string; wall: Prop; floor: Prop; wears: { wall?: WallpaperId; floor?: FlooringId } }[];
  private readonly papers = new Map<string, Texture>();
  private showing: Item[] = [];

  constructor(private readonly house: House, private readonly site: HouseSite, private readonly renderer: Renderer) {
    const { scene } = this, { home, light } = CONFIG, still = (g: MeshBuilder, o: ModelOptions = {}) => { const p = new Prop(makeModel(g, { castShadow: false, ...o })); scene.add(p); return p; };
    scene.fog = new Fog(light.haze.color, 200, 400); // never seen indoors, but it keeps the outlines the same as outside
    this.things = new Things(scene, (kind) => furnitureModel(kind as FurnitureModelId), (i, now, calm) => {
      const m = site.matrix(i as Item<FurnitureId>), { zone } = FURNITURE[i.kind as FurnitureId];
      return zone === 'ceiling' ? M4.of(m, sway(i, now, calm)) : M4.of(m, bounce(i, now, calm));
    });
    this.rooms = house.rooms.map((r) => ({ id: r.id, wall: still(roomWalls(house, r), { line: 0, map: this.paper(r.wallpaper) }), floor: still(roomFloors(house, r), { line: 0, map: this.paper(r.flooring) }), wears: {} }));
    still(ceilings(house), { line: 0 });
    still(woodwork(house), { line: CONFIG.outline.rope });
    still(staircase(house), { line: CONFIG.outline.rope });
    still(windowFrames(house));
    still(windowViews(house), { line: 0, map: renderer.texture(paintView()), mapGlow: home.windowGlow });
    const xs = house.rooms.flatMap((r) => r.x), zs = house.rooms.flatMap((r) => r.z), mid = (v: number[]) => (Math.min(...v) + Math.max(...v)) / 2, half = Math.hypot(Math.max(...xs) - mid(xs), Math.max(...zs) - mid(zs)) + 0.5;
    this.lights = new Lights(scene, { at: [mid(xs), house.stairs.y[1], mid(zs)], half, tall: half }, home);
  }

  private paper(id: WallpaperId | FlooringId): Texture {
    let t = this.papers.get(id);
    if (!t) {
      const p = id in WALLPAPERS ? WALLPAPERS[id as WallpaperId] : FLOORINGS[id as FlooringId];
      t = this.renderer.texture(paintPaper(p));
      t.repeat.setScalar(1 / p.meters); // walls and floors are measured in meters
      this.papers.set(id, t);
    }
    return t;
  }

  wear(papers: Papers): void {
    for (const r of this.rooms) {
      const { wall, floor } = papers[r.id];
      if (r.wears.wall !== wall) { r.wall.cover(this.paper(wall)); r.wears.wall = wall; }
      if (r.wears.floor !== floor) { r.floor.cover(this.paper(floor)); r.wears.floor = floor; }
    }
  }

  /** Rooms on the other floor can't be seen, so their things are left out. That also keeps shadows from falling through the ceiling. */
  private hidden(room: Room, feet: number): boolean {
    const { y } = this.house.stairs, middle = (y[0] + y[1]) / 2;
    return room.id !== 'hall' && (room.y[0] > middle ? feet < middle : feet > y[1] - 0.4);
  }

  showItems(now: number, calm: boolean, feet: number): void {
    const { items } = this.site, away = new Set(items.filter((i) => { const m = this.site.matrix(i); return this.hidden(this.site.roomOf([m[12], m[13], m[14]]), feet); }).map((i) => i.id));
    this.things.show(items, now, calm, (i) => away.has(i.id));
    this.showing = items.filter((i) => !away.has(i.id));
  }

  draw(dt: number, eye: Vec3): void {
    const lamps = this.showing.flatMap((i): Lamp[] => { const { light } = FURNITURE[i.kind as FurnitureId]; return light ? [{ ...light, id: `${i.id}`, at: M4.pt(this.site.matrix(i as Item<FurnitureId>), light.at) }] : []; });
    this.lights.update(lamps, eye, dt);
    this.renderer.show(this.scene);
    this.renderer.draw();
  }
}
