import { Scene, type Texture } from 'three';
import { CONFIG } from '../config';
import { bookOf, type BookId } from '../data/books';
import { FURNITURE } from '../data/furniture';
import type { Library } from '../data/library';
import { Lights, type Lamp } from '../engine/lights';
import { M4, type Mat4, type Vec3 } from '../engine/math';
import { MeshBuilder } from '../engine/meshBuilder';
import type { Renderer } from '../engine/renderer';
import { makeModel, Prop } from '../engine/toon';
import { furnitureModel, libraryModel, rackBookModel } from '../models';
import { paintCover } from '../models/bookCovers';
import type { FurnitureModelId } from '../models/furniture';
import { paintLabel } from '../models/labels';
import { RACK_BOOK, SHINES } from '../models/libraryThings';
import type { LibraryTarget, OnRack } from './librarySite';
import type { Night } from './night';
import { buildRooms, Keeper, type Seen } from './shopParts';
import type { WindowViews } from './windowViews';

/** What is going on in the library, to draw it. `borrowed` are the books she has at home. */
export interface LibrarySeen extends Omit<Seen, 'lit' | 'owned'> { lit: LibraryTarget | 'keeper' | null; borrowed: readonly BookId[] }

/** Something flat with a picture on it, which can change. */
class Panel {
  readonly prop: Prop;
  private map: Texture;
  constructor(scene: Scene, private readonly renderer: Renderer, wide: number, high: number, paint: (again: () => void) => HTMLCanvasElement, glow = 0.16) {
    this.map = this.painted(paint);
    const g = new MeshBuilder();
    g.panel(wide, high, 0);
    this.prop = new Prop(makeModel(g, { map: this.map, mapGlow: glow, castShadow: false, line: 0 }));
    scene.add(this.prop);
  }
  private painted(paint: (again: () => void) => HTMLCanvasElement): Texture { let map: Texture | null = null; map = this.renderer.texture(paint(() => { if (map) map.needsUpdate = true; })); return map; }
  repaint(paint: (again: () => void) => HTMLCanvasElement): void { const old = this.map; this.map = this.painted(paint); this.prop.cover(this.map); old.dispose(); }
}

/** Draws the inside of the library. */
export class LibraryScene {
  readonly scene = new Scene();
  private readonly lights: Lights;
  private readonly views: WindowViews;
  private readonly lamps: Lamp[];
  private readonly books: { on: OnRack; body: Prop; cover: Panel; gone: Panel; out: number; src: string | null }[];
  private readonly box: Prop | null = null;
  private readonly keeper: Keeper;

  constructor(library: Library, private readonly renderer: Renderer, shown: OnRack[], private readonly night: Night) {
    const { scene } = this, { room } = library, where = (at: Vec3, turn: number) => M4.of(M4.move(...at), M4.ry(turn));
    const put = (prop: Prop, at: Mat4) => { prop.setMatrix(at); scene.add(prop); return prop; };
    this.views = buildRooms(scene, renderer, { rooms: [room], doorways: [], windows: library.windows, exit: library.exit }, { [room.id]: room.wallColor });
    this.lamps = [];
    for (const f of library.furniture) { const at = where(f.at, f.turn), glow = FURNITURE[f.kind].light; put(new Prop(furnitureModel(f.kind as FurnitureModelId, f.color)), at); if (glow) this.lamps.push({ ...glow, id: `f${this.lamps.length}`, at: M4.pt(at, glow.at) }); }
    for (const t of library.things) { const at = where(t.at, t.turn), prop = put(new Prop(libraryModel(t.kind)), at); if (t.kind === 'returnsBox') this.box = prop; for (const s of SHINES[t.kind] ?? []) this.lamps.push({ ...s, id: `t${this.lamps.length}`, at: M4.pt(at, s.at) }); }
    const label = (text: string, wide: number, high: number, at: Mat4) => put(new Panel(scene, renderer, wide, high, (again) => paintLabel(text, null, Math.round((256 * wide) / high), 256, again)).prop, at);
    for (const r of library.racks) { const at = where([r.at[0], 0, r.at[1]], r.turn); put(new Prop(libraryModel('rack')), at); label(r.sign, 1.5, 0.28, M4.of(at, M4.move(0, 1.66, 0.006))); }
    const [x, , z] = library.things.find((t) => t.kind === 'returnsBox')!.at;
    label('Returns', 0.62, 0.17, M4.move(x, 0.46, z + 0.316));
    const { wide, high, deep } = RACK_BOOK;
    this.books = shown.map((on) => ({
      on, out: 0, src: null, body: put(new Prop(rackBookModel(bookOf(on.book).color)), on.at),
      cover: new Panel(scene, renderer, wide, high, (again) => paintCover(bookOf(on.book), null, again)),
      gone: new Panel(scene, renderer, 0.38, 0.095, (again) => paintLabel('At your house', null, 512, 128, again)),
    }));
    for (const b of this.books) { b.cover.prop.setMatrix(M4.of(b.on.at, M4.move(0, 0, deep + 0.0095))); b.gone.prop.setMatrix(M4.of(b.on.at, M4.move(0, high * 0.42, 0.01))); }
    this.keeper = new Keeper(scene, library.keeper);
    const half = Math.hypot(room.x[1] - room.x[0], room.z[1] - room.z[0]) / 2 + 0.5;
    this.lights = new Lights(scene, { at: [0, 1, 0], half, tall: half }, CONFIG.home);
  }

  /** Puts the pictures on the covers, once they are made. */
  dress(pictures: Readonly<Record<string, string>>): void {
    for (const b of this.books) {
      const book = bookOf(b.on.book), src = pictures[`${book.id}/${book.front}`];
      if (src && src !== b.src) { b.src = src; b.cover.repaint((again) => paintCover(book, src, again)); }
    }
  }

  draw(dt: number, { eye, lit, borrowed, ...keeper }: LibrarySeen): void {
    const k = keeper.calm ? 1 : 1 - Math.exp(-dt * CONFIG.shop.ease), { light, hop } = CONFIG.library, { level } = this.night;
    for (const b of this.books) {
      const here = !borrowed.includes(b.on.book), on = here && lit === b.on.book;
      b.out += ((on && !keeper.calm ? hop : 0) - b.out) * k;
      const at = M4.of(b.on.at, M4.move(0, b.out * 0.5, b.out));
      b.body.visible = b.cover.prop.visible = here;
      b.gone.prop.visible = !here;
      b.body.setMatrix(at); b.cover.prop.setMatrix(M4.of(at, M4.move(0, 0, RACK_BOOK.deep + 0.0095)));
      b.body.highlight(on);
    }
    this.box?.highlight(lit === 'returns');
    this.keeper.draw(eye, lit === 'keeper', keeper);
    this.views.show(1, level * light.dark);
    this.lights.blend(light.day, light.night, level);
    this.lights.update(this.lamps, eye, dt);
    this.renderer.show(this.scene);
    this.renderer.draw();
  }
}
