import { Fog, type Scene, type Texture } from 'three';
import { CONFIG } from '../config';
import { hexOf, type ColorId } from '../data/colors';
import type { Shopkeeper } from '../data/shopkeeper';
import { wareOf, type WareId } from '../data/wares';
import { M4, type Mat4, type Vec3 } from '../engine/math';
import { MeshBuilder } from '../engine/meshBuilder';
import type { Renderer } from '../engine/renderer';
import { makeModel, Prop, type ModelOptions } from '../engine/toon';
import { shopkeeperModel } from '../models';
import { GROWN_UP } from '../models/avatar';
import { ceilings, roomFloors, roomWalls, windowFrames, woodwork, type Inside } from '../models/house';
import { paintLabel } from '../models/labels';
import { FLOORINGS, paintPaper, WALLPAPERS, type Paper } from '../models/papers';
import { WindowViews } from './windowViews';

/** What is going on in a shop, to draw it. `lit` is what you point at, and `hop` is how high the shopkeeper jumps. */
export interface Seen { eye: Vec3; lit: WareId | 'keeper' | null; owned: readonly WareId[]; happy: boolean; hop: number; calm: boolean }
/** Draws the inside of a shop or a store. */
export interface ShopView { readonly scene: Scene; draw(dt: number, seen: Seen): void }

/** Walls, floors, ceilings, windows and the door. Returns what is behind the windows. */
export function buildRooms(scene: Scene, renderer: Renderer, inside: Inside, colors: Record<string, ColorId | undefined>): WindowViews {
  const still = (g: MeshBuilder, o: ModelOptions = {}) => scene.add(new Prop(makeModel(g, { castShadow: false, ...o })));
  const paper = (p: Paper, color?: string) => { const t = renderer.texture(paintPaper(p, color)); t.repeat.setScalar(1 / p.meters); return t; };
  scene.fog = new Fog(CONFIG.light.haze.color, 200, 400); // never seen indoors, but it keeps the outlines the same as outside
  for (const room of inside.rooms) {
    const color = colors[room.id];
    still(roomWalls(inside, room), { line: 0, map: paper(WALLPAPERS[room.wallpaper], color && hexOf(color)) });
    still(roomFloors(inside, room), { line: 0, map: paper(FLOORINGS[room.flooring]) });
  }
  still(ceilings(inside), { line: 0 });
  still(woodwork(inside), { line: CONFIG.outline.rope });
  still(windowFrames(inside));
  return new WindowViews(scene, renderer, inside);
}

/** A price tag, which says "Yours" once it is hers. */
export class Price {
  private readonly prop: Prop;
  private map: Texture;
  private says = '';

  constructor(scene: Scene, private readonly renderer: Renderer, { wide, high }: { wide: number; high: number }, at: Mat4) {
    this.map = renderer.texture(document.createElement('canvas'));
    const g = new MeshBuilder();
    g.panel(wide, high, 0);
    this.prop = new Prop(makeModel(g, { map: this.map, mapGlow: 0.25, castShadow: false }));
    this.prop.setMatrix(at);
    scene.add(this.prop);
  }
  show(on: boolean): void { this.prop.visible = on; }
  say(id: WareId, owned: readonly WareId[]): void {
    const says = owned.includes(id) ? 'Yours' : `$${wareOf(id).price}`;
    if (this.says === says) return;
    this.says = says;
    const map = this.renderer.texture(paintLabel(says, null, 256, 128, () => { map.needsUpdate = true; }));
    this.prop.cover(map);
    this.map.dispose();
    this.map = map;
  }
}

/** How high the top of a shopkeeper's head is. */
export const keeperHigh = ({ size = 1 }: Shopkeeper): number => GROWN_UP.high * size;
/** The shopkeeper, who always turns to look at you. */
export class Keeper {
  private readonly moods: { calm: Prop; joy: Prop };
  constructor(scene: Scene, private readonly who: Shopkeeper) {
    const stand = (mood: 'calm' | 'joy') => { const p = new Prop(shopkeeperModel(who, mood)); scene.add(p); return p; };
    this.moods = { calm: stand('calm'), joy: stand('joy') };
  }
  draw(eye: Vec3, lit: boolean, { happy, hop }: Pick<Seen, 'happy' | 'hop'>, here = true): void {
    const { at: [x, z], size = 1 } = this.who;
    for (const mood of ['calm', 'joy'] as const) {
      const p = this.moods[mood];
      p.visible = here && (mood === 'joy') === happy;
      p.setMatrix(M4.of(M4.move(x, hop, z), M4.ry(Math.atan2(eye[0] - x, eye[2] - z)), M4.scale(size)));
      p.highlight(lit);
    }
  }
}
