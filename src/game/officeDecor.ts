import type { Scene, Texture } from 'three';
import { CONFIG } from '../config';
import { hexOf } from '../data/colors';
import type { FurnitureId } from '../data/furniture';
import type { Office } from '../data/office';
import { M4, type Mat4, type Vec3 } from '../engine/math';
import { MeshBuilder } from '../engine/meshBuilder';
import type { Renderer } from '../engine/renderer';
import { makeModel, Prop } from '../engine/toon';
import { shopkeeperModel } from '../models';
import { FONT, paintLabel } from '../models/labels';
import { C } from '../models/palette';
import { DRAWN_ON } from '../models/themeThings';
import type { Item } from './aiming';
import type { OfficeSite } from './officeSite';

/** A flat picture that can be changed. */
class Picture {
  private readonly prop: Prop;
  private map: Texture;
  private shows: string | null = null;
  constructor(private readonly scene: Scene, private readonly renderer: Renderer, wide: number, high: number, glow = 0.12) {
    this.map = renderer.texture(document.createElement('canvas'));
    const g = new MeshBuilder();
    g.panel(wide, high, 0);
    this.prop = new Prop(makeModel(g, { line: 0, map: this.map, mapGlow: glow, castShadow: false }));
    scene.add(this.prop);
  }
  /** `key` says what it shows, so that it is only made again when that changes. */
  show(at: Mat4, key: string, make: () => string | HTMLCanvasElement): void {
    this.prop.visible = true;
    this.prop.setMatrix(at);
    if (this.shows === key) return;
    this.shows = key;
    const map = this.renderer.texture(make());
    this.prop.cover(map);
    this.map.dispose();
    this.map = map;
  }
  /** The words on it were painted again, because their font has loaded. */
  again(): void { this.map.needsUpdate = true; }
  hide(): void { this.prop.visible = false; }
  dispose(): void { this.scene.remove(this.prop); this.prop.dispose(); this.map.dispose(); }
}

/** A white sheet that asks her to draw something. */
function blankPaper(repainted: () => void): HTMLCanvasElement {
  const canvas = document.createElement('canvas'), [w, h] = CONFIG.office.drawing.size, x = canvas.getContext('2d')!;
  canvas.width = w; canvas.height = h;
  const paint = () => {
    x.fillStyle = '#FFFFFF'; x.fillRect(0, 0, w, h);
    x.strokeStyle = '#D8CBDD'; x.lineWidth = 5; x.setLineDash([16, 14]); x.lineCap = 'round'; x.beginPath(); x.roundRect(26, 26, w - 52, h - 52, 26); x.stroke(); x.setLineDash([]);
    x.fillStyle = '#B7A5C0'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `64px ${FONT}, sans-serif`; x.fillText('Draw here!', w / 2, h * 0.53);
  };
  paint();
  void document.fonts?.load(`64px ${FONT}`).then(() => { paint(); repainted(); });
  return canvas;
}

/** What is on the walls of the office building: names over the doors, photos of her offices, a portrait of the boss, and her own drawings. */
export class OfficeDecor {
  private readonly names: { hers: Picture; his: Picture };
  private readonly photos: Picture[];
  private readonly self: Picture;
  private readonly drawings = new Map<number, Picture>();

  constructor(private readonly scene: Scene, private readonly office: Office, private readonly renderer: Renderer) {
    const { sign, frame } = CONFIG.office, { photos, portrait } = office, g = new MeshBuilder();
    for (const [x, y, z] of Object.values(office.signs)) g.box(x, y, z + sign.deep / 2, sign.wide + 0.05, sign.high + 0.05, sign.deep, C.gold);
    const edge = ([x, y, z]: Vec3, wide: number, high: number) => g.box(x, y - high / 2 - frame, z + 0.018, wide + frame * 2, high + frame * 2, 0.036, C.gold);
    for (const at of photos.at) edge(at, photos.wide, photos.high);
    edge(portrait.at, portrait.size, portrait.size);
    scene.add(new Prop(makeModel(g, { castShadow: false, line: CONFIG.outline.rope })));
    this.names = { hers: new Picture(scene, renderer, sign.wide, sign.high, 0.3), his: new Picture(scene, renderer, sign.wide, sign.high, 0.3) };
    this.photos = photos.at.map(() => new Picture(scene, renderer, photos.wide, photos.high));
    this.self = new Picture(scene, renderer, portrait.size, portrait.size);
  }

  /** It is made on the same canvas as the game, so this has to happen just before a frame is drawn. */
  private himself(): void {
    const { office: { portrait, boss }, renderer } = this, [x, y, z] = portrait.at;
    this.self.show(M4.of(M4.move(x, y - portrait.size / 2, z + 0.038), M4.ry(portrait.turn)), 'boss', () => renderer.portrait(shopkeeperModel({ ...boss, wears: 'glitz' }, 'joy'), { y: 1.36, high: 1.05, turn: 0.28 }, 512));
  }

  private name(which: 'hers' | 'his', text: string): void {
    const { wide, high, deep } = CONFIG.office.sign, [x, y, z] = this.office.signs[which], picture = this.names[which];
    picture.show(M4.move(x, y + 0.025, z + deep + 0.002), text, () => paintLabel(text, null, Math.round((160 * wide) / high), 160, () => picture.again()));
  }

  /** `items` are the ones that show. */
  show(owner: string, photos: readonly string[], site: OfficeSite, items: readonly Item[]): void {
    this.himself();
    this.name('hers', owner ? `${owner}’s office` : 'Your office?');
    this.name('his', this.office.boss.name);
    const { at, high } = this.office.photos;
    this.photos.forEach((p, i) => {
      const [x, y, z] = at[i], src = photos[i] as string | undefined;
      p.show(M4.move(x, y - high / 2, z + 0.038), src ?? '', () => { if (src) return src; const c = document.createElement('canvas'); c.width = 16; c.height = 9; const g = c.getContext('2d')!; g.fillStyle = hexOf('white'); g.fillRect(0, 0, 16, 9); return c; });
    });
    const paper = items.filter((i) => i.kind in DRAWN_ON);
    for (const [id, p] of this.drawings) if (!paper.some((i) => i.id === id)) { p.dispose(); this.drawings.delete(id); }
    for (const i of paper) {
      const { at: [x, y, z], lean, wide, high: tall } = DRAWN_ON[i.kind as keyof typeof DRAWN_ON];
      let p = this.drawings.get(i.id);
      if (!p) this.drawings.set(i.id, (p = new Picture(this.scene, this.renderer, wide, tall)));
      const src = site.art[i.id] as string | undefined, sheet = p;
      p.show(M4.of(site.matrix(i as Item<FurnitureId>), M4.move(x, y, z), M4.rx(lean), M4.move(0, -tall / 2, 0)), src ?? '', () => src ?? blankPaper(() => sheet.again()));
    }
  }
}
