import { CONFIG } from '../config';
import { DECORATIONS, SHELL_COLORS } from '../data/decorations';
import type { DecorationId, LampSpec, Level, Town } from '../data/types';
import { Fireworks, type Shell } from '../engine/fireworks';
import { Lights, type Lamp } from '../engine/lights';
import { M4, type Mat4, type Vec3 } from '../engine/math';
import { MeshBuilder } from '../engine/meshBuilder';
import type { Renderer } from '../engine/renderer';
import { Sky } from '../engine/sky';
import { disposeModel, makeModel, Prop, type Model } from '../engine/toon';
import { avatarModel, decorationModel, personModel, walkingModels, type DecorationModelId } from '../models';
import { HIP, SHOULDER } from '../models/avatar';
import { C, rgb } from '../models/palette';
import type { Look } from '../data/looks';
import { SIDES, type Mood } from '../models/body';
import type { Who } from '../models/people';
import { buildScenery } from '../models/street';
import { placeOf, ropePoint, type Item } from './aiming';
import { bounce, sway, Things } from './things';
import { TownScene } from './townScene';

const SHELLS = SHELL_COLORS.map(([a, b]) => [rgb(a), rgb(b)] as const);

/** Fits the shadows around the whole street, so they never shift as you walk. */
function streetArea({ walkTo }: Level): { at: Vec3; half: number; tall: number } {
  const half = Math.hypot(walkTo.x + 5, walkTo.z + 3);
  return { at: [0, 0, 0], half, tall: Math.min(half, walkTo.z + 13) };
}

/** Turns the game's items into things in the scene. */
export class World {
  /** Everything placed on the street, apart from fireworks. */
  readonly things: Things;
  private readonly people = new Map<string, Prop>();
  /** You, in each mood you have been seen in so far. */
  private you: { look: Look; moods: Map<Mood, { model: Model; prop: Prop }> };
  /** You again, in pieces that swing as you walk. */
  private walker: { models: Model[]; trunk: Prop; legs: Prop[]; arms: Prop[] } | null = null;
  readonly town: TownScene;
  private readonly ropes: Prop[];
  private readonly lights: Lights;
  private readonly sky: Sky;
  private readonly fireworks: Fireworks;

  constructor(private readonly level: Level, town: Town, private readonly renderer: Renderer, look: Look) {
    this.you = { look, moods: new Map() };
    const { scene } = renderer;
    this.things = new Things(scene, (kind) => (kind === 'fireworks' ? null : decorationModel(kind as DecorationModelId)), (i, now, calm) => {
      const kind = i.kind as DecorationId, at = M4.move(...placeOf(level, i.spot)), turn = M4.ry(i.rot);
      return DECORATIONS[kind].zone === 'hang' ? M4.of(at, sway(i, now, calm), turn) : M4.of(at, turn, bounce(i, now, calm));
    });
    scene.add(...buildScenery(level.scenery, renderer));
    this.town = new TownScene(town, level, renderer);
    this.ropes = level.ropes.map((r) => {
      const g = new MeshBuilder();
      g.tube((t) => ropePoint(r, -r.end + t * r.end * 2), 0.018, C.wood, 28, 6);
      return new Prop(makeModel(g, { line: CONFIG.outline.rope }));
    });
    scene.add(...this.ropes);
    this.lights = new Lights(scene, streetArea(level));
    this.sky = new Sky(renderer.texture(level.sky, true));
    scene.add(this.sky);
    this.fireworks = new Fireworks((p) => scene.add(p));
    for (const mood of ['worried', 'happy', 'joy'] as const) this.person(level.client.model, mood);
  }

  tintRopes(color: Vec3 | null): void { this.ropes.forEach((r) => r.tint(color)); }

  hidePeople(): void { for (const p of this.people.values()) p.visible = false; for (const { prop } of this.you.moods.values()) prop.visible = false; this.walkerProps().forEach((p) => { p.visible = false; }); }

  setLook(look: Look): void {
    for (const { model, prop } of this.you.moods.values()) { prop.removeFromParent(); prop.dispose(); disposeModel(model); }
    this.you = { look, moods: new Map() };
    this.walkerProps().forEach((p) => { p.removeFromParent(); p.dispose(); });
    this.walker?.models.forEach(disposeModel);
    this.walker = null;
  }

  private walkerProps(): Prop[] { const w = this.walker; return w ? [w.trunk, ...w.legs, ...w.arms] : []; }

  /** You, walking. `walked` is in meters, and `pace` is 0 when standing, 1 walking and more when running. */
  showWalker(at: Vec3, facing: number, walked: number, pace: number, now: number, calm: boolean): void {
    if (!this.walker) {
      const { trunk, legs, arms } = walkingModels(this.you.look), prop = (m: Model) => { const p = new Prop(m); this.renderer.scene.add(p); return p; };
      this.walker = { models: [trunk, ...legs, ...arms], trunk: prop(trunk), legs: legs.map(prop), arms: arms.map(prop) };
    }
    const { step } = CONFIG.town, { trunk, legs, arms } = this.walker, a = (walked / step.long) * Math.PI * 2, go = Math.min(1, pace), swing = (step.swing + (step.runSwing - step.swing) * Math.max(0, Math.min(1, pace - 1))) * go;
    const up = calm ? 0 : Math.abs(Math.cos(a)) * step.bounce * go + Math.sin(now * 2.2) * 0.004 * (1 - go);
    const body = M4.of(M4.move(at[0], at[1] + up, at[2]), M4.ry(facing), M4.rz(calm ? 0 : Math.sin(a) * step.sway * go));
    const hang = (p: Prop, [x, y]: readonly [number, number], s: number, turn: number) => p.setMatrix(M4.of(body, M4.move(s * x, y, 0), M4.rx(turn), M4.move(-s * x, -y, 0)));
    trunk.setMatrix(body);
    SIDES.forEach((s, i) => { hang(legs[i], HIP, s, Math.sin(a) * swing * s); hang(arms[i], SHOULDER, s, -Math.sin(a) * swing * step.arms * s); });
    this.walkerProps().forEach((p) => { p.visible = true; });
  }

  showPerson(who: Who | 'you', mood: Mood, at: Vec3, facing: number, scale: number | Vec3): void {
    const p = this.person(who, mood), m: Mat4 = M4.of(M4.move(...at), M4.ry(facing), typeof scale === 'number' ? M4.scale(scale) : M4.scale(...scale));
    p.visible = true;
    p.setMatrix(m);
  }

  /** Lights lanterns, food stands and the street's own lamps. */
  light(items: Item<DecorationId>[], dt: number, { extra = [], hidden = () => false, instant = false, inTown = null }: { extra?: LampSpec[]; hidden?: (i: Item<DecorationId>) => boolean; instant?: boolean; inTown?: { at: [number, number]; shadows: [number, number] } | null } = {}): void {
    const lamps: Lamp[] = [...extra, ...this.level.lamps].map((l, n) => ({ ...l, id: `${extra.length ? 'photo' : 'street'}${n}` }));
    if (inTown) this.town.lamps.forEach((l, n) => lamps.push({ ...l, id: `town${n}` }));
    this.lights.shadowsAround(inTown?.shadows ?? null);
    for (const i of items) {
      const l = DECORATIONS[i.kind].light;
      if (l && !hidden(i)) lamps.push({ ...l, id: `item${i.id}`, at: M4.pt(M4.of(M4.move(...placeOf(this.level, i.spot)), M4.ry(i.rot)), l.at) });
    }
    this.lights.update(lamps, inTown ? [inTown.at[0], 1.2, inTown.at[1]] : this.renderer.camera.position.toArray(), dt, instant);
  }

  /** `still` freezes every burst at its fullest, for the photo and for people who prefer less motion. */
  showFireworks(items: { id: number; at: Vec3; born: number }[], now: number, still: boolean): void {
    const flash: Vec3 = [0, 0, 0], { loop, rise, flash: bright, flashFade, stillAge, stillFlash } = CONFIG.fireworks;
    const shells = items.map((i): Shell => {
      const life = now - i.born, n = Math.max(0, Math.floor(life / loop)), age = still ? stillAge : life - n * loop, [inner, outer] = SHELLS[(i.id + n) % SHELLS.length];
      if (age < rise) {
        const u = age / rise;
        return { at: [i.at[0], 1.5 + (i.at[1] - 1.5) * (1 - (1 - u) ** 2), i.at[2]], inner: [1, 0.85, 0.55], outer: [1, 0.85, 0.55], age: 0.012 };
      }
      const u = (age - rise) / (loop - rise), f = still ? stillFlash : bright * Math.exp(-u * flashFade);
      for (let c = 0; c < 3; c++) flash[c] += inner[c] * f;
      return { at: i.at, inner, outer, age: u };
    });
    this.fireworks.update(shells, this.renderer.pixelHeight);
    this.lights.setFlash(flash);
    this.sky.setFlash(flash);
  }

  draw(): void {
    this.renderer.show(this.renderer.scene);
    this.sky.position.copy(this.renderer.camera.position);
    this.renderer.draw();
  }

  private person(who: Who | 'you', mood: Mood): Prop {
    if (who === 'you') {
      const { look, moods } = this.you;
      let mine = moods.get(mood);
      if (!mine) { const model = avatarModel(look, mood); mine = { model, prop: new Prop(model) }; moods.set(mood, mine); this.renderer.scene.add(mine.prop); }
      return mine.prop;
    }
    const key = who + mood;
    let p = this.people.get(key);
    if (!p) { p = new Prop(personModel(who, mood)); p.visible = false; this.people.set(key, p); this.renderer.scene.add(p); }
    return p;
  }
}
