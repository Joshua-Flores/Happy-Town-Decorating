import { DirectionalLight, Fog, HemisphereLight, PerspectiveCamera, PointLight, Scene, Texture, SRGBColorSpace } from 'three';
import { CONFIG } from '../config';
import { bookOf, type Actor, type BookId, type Picture } from '../data/books';
import { FURNITURE } from '../data/furniture';
import { FIRST_LOOK } from '../data/looks';
import { FIRST_PANDA } from '../data/panda';
import { M4, V, type Mat4, type Vec3 } from '../engine/math';
import { MeshBuilder } from '../engine/meshBuilder';
import type { Renderer } from '../engine/renderer';
import { disposeModel, makeModel, NO_AO_LAYER, Prop, srgb, type Model } from '../engine/toon';
import { actorModel } from '../models';
import { pageKey } from './api';
import { STORY_PLACES } from '../models/storyPlaces';
import type { StoryThingId } from '../models/storyThings';

/** What shines in a picture, apart from lamps, which know that themselves. */
const SHINES: Partial<Record<StoryThingId, { at: Vec3; color: Vec3; reach: number }>> = {
  moonShy: { at: [0, 0.3, 1.5], color: [1, 0.93, 0.72], reach: 4 }, moonHappy: { at: [0, 0, 1.6], color: [1, 0.93, 0.72], reach: 6 },
  potatoLanternLit: { at: [0, 0.3, 0.5], color: [1, 0.72, 0.38], reach: 5 }, starHappy: { at: [0, 0, 0.9], color: [1, 0.88, 0.5], reach: 4 }, star: { at: [0, 0, 0.9], color: [1, 0.88, 0.5], reach: 2 }, flyingElevator: { at: [0, 1.3, 1.5], color: [1, 0.86, 0.6], reach: 4 },
};
const LAMPS = 4;
const placed = ({ at, turn = 0, size = 1, lean = 0, tip = 0 }: Actor): Mat4 => M4.of(M4.move(...at), M4.ry(turn), M4.rx(tip), M4.rz(lean), M4.scale(size));

/**
 * The pictures in the library books. They are photos of little scenes, built from the models in the game.
 * Each one is made when somebody wants to see it, one in every frame, and then kept until the game closes.
 */
export class BookPictures {
  private readonly made = new Map<string, string>();
  private wanted: { key: string; picture: Picture }[] = [];
  private studio: { scene: Scene; camera: PerspectiveCamera; sun: DirectionalLight; fill: HemisphereLight; lamps: PointLight[] } | null = null;

  constructor(private readonly renderer: Renderer, private readonly ready: (pictures: Record<string, string>) => void) {}

  /** Asks for pictures, the first ones first. Whatever was asked for before and isn't made yet has to wait. */
  want(pages: readonly { book: BookId; page: number }[]): void {
    const now = pages.map(({ book, page }) => ({ key: pageKey(book, page), picture: bookOf(book).pages[page]?.picture })).filter((w): w is { key: string; picture: Picture } => !!w.picture && !this.made.has(w.key));
    this.wanted = [...now, ...this.wanted.filter((w) => !now.some((n) => n.key === w.key))];
  }
  get waiting(): boolean { return this.wanted.length > 0; }

  /** Makes one picture, if somebody wants one. Call it just before the frame is drawn. */
  drawOne(): void {
    const next = this.wanted.shift();
    if (!next) return;
    this.made.set(next.key, this.draw(next.picture));
    this.ready(Object.fromEntries(this.made));
  }

  private open(): NonNullable<BookPictures['studio']> {
    const scene = new Scene(), camera = new PerspectiveCamera(CONFIG.library.picture.fov, 1, 0.1, 200), sun = new DirectionalLight(), fill = new HemisphereLight(), { area, shadow } = CONFIG.library.picture, cam = sun.shadow.camera;
    camera.layers.enable(NO_AO_LAYER);
    sun.castShadow = true;
    sun.position.set(-5, 11, 8);
    sun.shadow.mapSize.set(shadow, shadow);
    cam.left = cam.bottom = -area; cam.right = cam.top = area; cam.near = 1; cam.far = 40;
    sun.shadow.radius = 4; sun.shadow.bias = -0.0012;
    const lamps = Array.from({ length: LAMPS }, () => new PointLight(0xffffff, 0, 1, CONFIG.light.pool.falloff)); // always as many, so the shaders stay the same
    scene.add(sun, sun.target, fill, ...lamps);
    return { scene, camera, sun, fill, lamps };
  }

  private draw({ in: where, from = [0, 1.4, 5], to = [0, 0.9, 0], cast }: Picture): string {
    const { scene, camera, sun, fill, lamps } = (this.studio ??= this.open()), place = STORY_PLACES[where], { size: [wide, high], fov } = CONFIG.library.picture;
    camera.position.set(...from); camera.lookAt(...to);
    const pitch = Math.atan2(to[1] - from[1], Math.hypot(to[0] - from[0], to[2] - from[2])), back = document.createElement('canvas');
    back.width = wide; back.height = high;
    place.paint(back.getContext('2d')!, wide, high, high * (0.5 + Math.tan(pitch) / Math.tan((fov * Math.PI) / 360) / 2));
    const behind = new Texture(back);
    behind.colorSpace = SRGBColorSpace; behind.needsUpdate = true;
    scene.background = behind;
    scene.fog = new Fog(place.haze, (place.far ?? 46) * 0.3, place.far ?? 46);
    sun.color.set(place.light.sun.color); sun.intensity = place.light.sun.strength;
    fill.color.set(place.light.fill.sky); fill.groundColor.set(place.light.fill.ground); fill.intensity = place.light.fill.strength;

    const props: Prop[] = [], ours: Model[] = [], put = (model: Model, at: Mat4 | null, mine: boolean) => { const p = new Prop(model); if (at) p.setMatrix(at); scene.add(p); props.push(p); if (mine) ours.push(model); };
    if (place.build) { const g = new MeshBuilder(); place.build(g); put(makeModel(g, { line: 0, castShadow: false }), null, true); }
    const shining: { at: Vec3; color: Vec3; reach: number }[] = [];
    for (const a of cast) {
      const at = placed(a), { model, mine } = actorModel(a, FIRST_LOOK, FIRST_PANDA), glow = 'thing' in a ? FURNITURE[a.thing].light : 'story' in a ? SHINES[a.story] : undefined;
      put(model, at, mine);
      if (glow) shining.push({ at: M4.pt(at, glow.at), color: glow.color, reach: glow.reach });
    }
    const near = (p: Vec3) => { const d = V.sub(p, to); return V.dot(d, d); };
    shining.sort((a, b) => near(a.at) - near(b.at));
    lamps.forEach((l, i) => { const s = shining[i]; l.intensity = s ? CONFIG.library.picture.lamp : 0; if (s) { l.position.set(...s.at); l.color.copy(srgb(s.color)); l.distance = s.reach; } });

    const url = this.renderer.picture(scene, camera, [wide, high]);
    for (const p of props) { scene.remove(p); p.dispose(); }
    ours.forEach(disposeModel);
    behind.dispose();
    return url;
  }
}
