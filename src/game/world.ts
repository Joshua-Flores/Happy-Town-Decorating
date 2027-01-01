import { CONFIG } from '../config';
import { DECORATIONS, SHELL_COLORS } from '../data/decorations';
import type { DecorationId, LampSpec, Level, Town } from '../data/types';
import { Fireworks, type Shell } from '../engine/fireworks';
import { Lights, type Lamp } from '../engine/lights';
import { M4, type Mat4, type Vec3 } from '../engine/math';
import { MeshBuilder } from '../engine/meshBuilder';
import type { Renderer } from '../engine/renderer';
import { disposeModel, makeModel, Prop, type Model } from '../engine/toon';
import { avatarModel, decorationModel, personModel, walkingModels, type DecorationModelId } from '../models';
import { KID } from '../models/avatar';
import { C, rgb } from '../models/palette';
import type { Look } from '../data/looks';
import type { Mood } from '../models/body';
import type { Who } from '../models/people';
import { buildScenery } from '../models/street';
import { placeOf, ropePoint, type Item } from './aiming';
import type { Passerby } from './crowd';
import { CrowdBodies } from './crowdBodies';
import { bounce, sway, Things } from './things';
import { TownScene } from './townScene';
import { WalkingBody } from './walkingBody';
import { TownAir } from './townAir';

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
  private walker: WalkingBody | null = null;
  /** Everyone else who walks around town. */
  private readonly crowd: CrowdBodies;
  readonly town: TownScene;
  private readonly ropes: Prop[];
  private readonly lights: Lights;
  private readonly air: TownAir;
  /** How much it is morning, from 0 to 1. On the party street it is always evening. */
  morning = 0;
  private readonly fireworks: Fireworks;

  constructor(private readonly level: Level, town: Town, private readonly renderer: Renderer, look: Look) {
    this.you = { look, moods: new Map() };
    const { scene } = renderer;
    this.crowd = new CrowdBodies(scene);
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
    this.air = new TownAir(scene, renderer, level.sky);
    this.fireworks = new Fireworks((p) => scene.add(p));
    for (const mood of ['worried', 'happy', 'joy'] as const) this.person(level.client.model, mood);
  }

  tintRopes(color: Vec3 | null): void { this.ropes.forEach((r) => r.tint(color)); }

  hidePeople(): void { for (const p of this.people.values()) p.visible = false; for (const { prop } of this.you.moods.values()) prop.visible = false; this.crowd.hide(); if (this.walker) this.walker.visible = false; }

  setLook(look: Look): void {
    for (const { model, prop } of this.you.moods.values()) { prop.removeFromParent(); prop.dispose(); disposeModel(model); }
    this.you = { look, moods: new Map() };
    this.walker?.dispose();
    this.walker = null;
  }

  /** You, walking. `walked` is in meters, and `pace` is 0 when standing, 1 walking and more when running. */
  showWalker(at: Vec3, facing: number, walked: number, pace: number, now: number, calm: boolean): void {
    this.walker ??= new WalkingBody(this.renderer.scene, walkingModels(this.you.look), KID);
    this.walker.show(at, facing, walked, pace, now, calm, CONFIG.town.step);
  }

  /** Everyone walking around town. */
  showCrowd(people: Passerby[], lit: Passerby | null, now: number, calm: boolean): void { this.crowd.show(people, lit, this.renderer.camera.position.toArray(), now, calm); }

  showPerson(who: Who | 'you', mood: Mood, at: Vec3, facing: number, scale: number | Vec3): void {
    const p = this.person(who, mood), m: Mat4 = M4.of(M4.move(...at), M4.ry(facing), typeof scale === 'number' ? M4.scale(scale) : M4.scale(...scale));
    p.visible = true;
    p.setMatrix(m);
  }

  /** Lights lanterns, food stands and the street's own lamps. */
  light(items: Item<DecorationId>[], dt: number, { extra = [], hidden = () => false, instant = false, inTown = null }: { extra?: LampSpec[]; hidden?: (i: Item<DecorationId>) => boolean; instant?: boolean; inTown?: { at: [number, number]; shadows: [number, number] } | null } = {}): void {
    const sunny = this.morning > CONFIG.day.lampsOut, lamps: Lamp[] = [...extra, ...(sunny ? [] : this.level.lamps)].map((l, n) => ({ ...l, id: `${extra.length ? 'photo' : 'street'}${n}` }));
    this.lights.blend(CONFIG.light, CONFIG.day.light, this.morning);
    if (inTown && !sunny) this.town.lamps.forEach((l, n) => lamps.push({ ...l, id: `town${n}` }));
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
    this.air.setFlash(flash);
  }

  draw(): void {
    this.renderer.show(this.renderer.scene);
    this.air.around(this.renderer.camera.position.toArray(), this.morning);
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
