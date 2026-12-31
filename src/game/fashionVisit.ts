import { Color, Fog, Scene } from 'three';
import { CONFIG } from '../config';
import { cityfolk } from '../data/cityfolk';
import { canDress, fashion, FASHION_MODELS, FASHION_THEMES, grants, type FashionTheme } from '../data/fashion';
import { mendLook, type Frame, type Look, type Part } from '../data/looks';
import { townsfolk } from '../data/townsfolk';
import { Lights } from '../engine/lights';
import { clamp, M4, type Mat4, type Vec3 } from '../engine/math';
import type { MeshBuilder } from '../engine/meshBuilder';
import type { Renderer, View } from '../engine/renderer';
import { disposeModel, makeModel, Prop } from '../engine/toon';
import { avatarModel, shopkeeperModel, walkingModels } from '../models';
import { GROWN_UP, KID } from '../models/avatar';
import { fashionHall, HALL, showChair } from '../models/fashionHall';
import type { Bubble, HudState } from './api';
import { onRunway, showSeconds, starOf } from './fashionShow';
import type { Pet } from './pet';
import type { Task } from './scoring';
import { paintedWords } from './signs';
import { WalkingBody } from './walkingBody';

const KEY = 'happy-town.fashion';
/** How many shows she has done, and what the models have on for the next one. */
interface Saved { shows: number; looks: Look[] }
const fresh = (): Look[] => FASHION_MODELS.map((m) => m.look);
export function loadFashion(): Saved {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Partial<Saved> | null, shows = saved && Number.isInteger(saved.shows) && saved.shows! >= 0 ? saved.shows! : 0;
    // Who they are never changes, only what they wear.
    return { shows, looks: FASHION_MODELS.map(({ look }, i) => { const had = saved?.looks?.[i]; if (!had) return look; const mended = mendLook({ ...look, ...had }); return Object.fromEntries((Object.entries(look) as [Part, string][]).map(([part, own]) => [part, canDress(part, mended[part]) ? mended[part] : own])) as Look; }) };
  } catch { return { shows: 0, looks: fresh() }; }
}

/** What is on the designer's list, and how far she is with it. */
export const fashionTasks = (theme: FashionTheme, looks: readonly Look[]): Task[] => theme.wishes.map((w) => { const have = Math.min(w.count, looks.filter((l) => grants(w, l)).length); return { text: w.text, have, need: w.count, done: have === w.count }; });

export interface FashionEvents {
  tell(change: Partial<HudState>): void;
  chime(notes: number[]): void;
  granted(all: boolean): void;
  leave(): void;
  /** The show is over. `src` is the picture of everybody on the stage. */
  finished(photo: { src: string; title: string; earned: number }): void;
}

/** In the fashion house: the designer gives a theme, she dresses three models, and they walk down the runway. */
export class FashionVisit {
  private readonly saved = loadFashion();
  private step: 'talk' | 'dress' | 'show' = 'talk';
  private model = 0;
  private choices: { text: string; pick: () => void }[] = [];
  private line = '';
  /** Seconds since the show began. */
  private t = 0;
  private scene: Scene | null = null;
  private lights!: Lights;
  private readonly bodies: ({ look: Look; body: WalkingBody } | null)[] = [null, null, null];
  private designer!: { calm: Prop; joy: Prop };
  private guests: { body: WalkingBody; at: Vec3; facing: number }[] = [];
  private camera: View | null = null;
  private frameOn: Frame = 'body';

  constructor(private readonly renderer: Renderer, private readonly pet: Pet, private readonly on: FashionEvents) {}

  get theme(): FashionTheme { return FASHION_THEMES[this.saved.shows % FASHION_THEMES.length]; }
  get looks(): readonly Look[] { return this.saved.looks; }
  private get tasks(): Task[] { return fashionTasks(this.theme, this.looks); }
  private get done(): boolean { return this.tasks.every((t) => t.done); }
  private save(): void { try { localStorage.setItem(KEY, JSON.stringify(this.saved)); } catch { /* not remembered next time */ } }
  private tell(): void { this.on.tell({ tasks: this.tasks, near: this.step === 'show' ? 'Skip to the end' : null, fashion: { step: this.step, theme: this.theme.name, model: this.model, models: FASHION_MODELS.map(({ name }, i) => ({ name, look: this.looks[i] })) } }); }

  /** The hall is built the first time she comes. */
  enter(): void { if (!this.scene) this.build((this.scene = new Scene())); this.camera = null; this.meet(this.saved.shows ? fashion.says.again : fashion.says.hello); }

  // ---------- talking ----------
  private ask(line: string, choices: FashionVisit['choices']): void { this.line = line; this.choices = choices; this.on.tell({ talk: { title: fashion.designer.name, choices: choices.map((c) => c.text) } }); }
  answer(n: number): void { this.choices[n]?.pick(); }
  private hush(): void { this.line = ''; this.choices = []; this.on.tell({ talk: null }); }
  private meet(line: string): void {
    this.step = 'talk'; this.model = 0; this.tell();
    this.ask(line, [{ text: 'Yes! What’s the theme?', pick: () => { this.on.chime([659, 880]); this.ask(this.theme.offer, [{ text: 'Let’s dress them!', pick: () => this.dress() }, { text: 'Not now', pick: () => this.go() }]); } }, { text: 'Not now', pick: () => this.go() }]);
  }
  private go(): void { this.hush(); this.on.leave(); }

  // ---------- dressing ----------
  private dress(): void { this.hush(); this.on.chime([523, 659, 784]); this.step = 'dress'; this.tell(); }
  pickModel(n: number): void { if (this.step === 'dress' && FASHION_MODELS[n]) { this.model = n; this.tell(); } }
  look(frame: Frame): void { this.frameOn = frame; }
  wear(part: Part, id: string): void {
    if (this.step !== 'dress' || !canDress(part, id)) return;
    const before = this.tasks.filter((t) => t.done).length;
    this.saved.looks = this.looks.map((l, i) => (i === this.model ? mendLook({ ...l, [part]: id }) : l));
    this.save(); this.tell();
    if (this.tasks.filter((t) => t.done).length > before) this.on.granted(this.done);
  }

  // ---------- the show ----------
  begin(): void { if (this.step !== 'dress' || !this.done) return; this.step = 'show'; this.t = 0; this.camera = null; this.on.chime([523, 659, 784, 1047]); this.tell(); }
  skip(): void { if (this.step === 'show') this.t = Infinity; }
  /** Everybody comes out once more for the picture, and she gets paid. */
  private finish(her: Look): void {
    const { theme } = this, src = this.photo(her);
    this.saved.shows++; this.saved.looks = fresh(); this.save();
    this.step = 'talk'; this.camera = null; this.tell();
    this.on.finished({ src, title: theme.name, earned: fashion.pay });
  }
  /** After the picture: the next theme. */
  next(): void { const { bravo } = fashion.says; this.meet(bravo[(this.saved.shows - 1) % bravo.length] + ' Shall we do another one?'); }

  private photo(her: Look): string {
    const { photo } = CONFIG.fashion, y = HALL.stage.up, face = ([x, z]: readonly [number, number]) => Math.atan2(photo.view.pos[0] - x, photo.view.pos[2] - z), all = [...this.looks, her], props = all.map((look) => { const model = avatarModel(look, 'joy'), p = new Prop(model); this.scene!.add(p); return { p, model }; });
    this.bodies.forEach((b) => { if (b) b.body.visible = false; });
    props.forEach(({ p }, i) => { const at = photo.at[i]; p.setMatrix(M4.of(M4.move(at[0], y, at[1]), M4.ry(face(at)))); });
    this.pose('joy', photo.designer, face(photo.designer));
    if (this.pet.isWithYou) this.pet.pose(this.scene!, [photo.panda[0], y, photo.panda[1]], face(photo.panda), true); else this.pet.hide();
    this.renderer.aimPhoto(photo.view);
    this.render(photo.view.pos);
    const src = this.renderer.snapshot();
    props.forEach(({ p, model }) => { p.removeFromParent(); p.dispose(); disposeModel(model); });
    return src;
  }

  // ---------- each frame ----------
  private pose(mood: 'calm' | 'joy', [x, z]: readonly [number, number], facing: number): void { const { calm, joy } = this.designer; calm.visible = mood === 'calm'; joy.visible = mood === 'joy'; this.designer[mood].setMatrix(M4.of(M4.move(x, HALL.stage.up, z), M4.ry(facing))); }
  private bodyOf(i: number): WalkingBody { const look = this.looks[i], had = this.bodies[i]; if (had?.look === look) return had.body; had?.body.dispose(); const body = new WalkingBody(this.scene!, walkingModels(look), KID); this.bodies[i] = { look, body }; return body; }
  private render(eye: Vec3): void { this.lights.update([], eye, 0); this.renderer.show(this.scene!); this.renderer.draw(); }

  frame(dt: number, { paused, calm, now, her, spin, aspect }: { paused: boolean; calm: boolean; now: number; her: Look; /** How far the model has been turned around while she dresses her. */ spin: number; aspect: number }): Bubble {
    const { fashion: { spots, designer, show }, town: { step }, maker } = CONFIG, y = HALL.stage.up;
    if (this.step === 'show' && !paused) { this.t += dt; if (this.t >= showSeconds(3) + show.wait) this.finish(her); }
    const star = starOf(this.t, 3);
    FASHION_MODELS.forEach((_, i) => {
      const body = this.bodyOf(i), stay = this.step === 'show' ? null : spots[i];
      if (stay) { body.show([stay[0], y, stay[1]], this.step === 'dress' && i === this.model ? spin : 0, 0, 0, now + i * 2, calm, step); return; }
      const p = onRunway(i, this.t);
      if (!p) { body.visible = false; return; }
      if (p.pace > 0 || !p.posing) body.show([p.at[0], y, p.at[1]], p.facing, p.walked, p.pace, now, calm, show.step);
      else body.pose([p.at[0], y, p.at[1]], p.facing + p.posing * 0.35, { lean: 0, legs: [0, -0.18 * p.posing], arms: [0.5 * p.posing, 2.3 * p.posing] });
    });
    const near = this.step === 'show' ? designer.show : designer.at;
    this.pose(this.step === 'show' ? 'joy' : 'calm', near, this.step === 'show' ? Math.PI * 0.35 : 0.35);
    if (this.pet.isWithYou && this.step !== 'dress') this.pet.pose(this.scene!, [...designer.panda] as Vec3, designer.pandaTurn, this.step === 'show'); else this.pet.hide();
    // Everyone sits and watches, and claps when somebody poses.
    const posing = this.step === 'show' ? onRunway(star, this.t)?.posing ?? 0 : 0;
    this.guests.forEach(({ body, at, facing }, i) => { const clap = calm ? 0 : posing * (0.25 + Math.sin(now * 14 + i * 1.7) * 0.18); body.pose(at, facing, { lean: 0.02, legs: [-1.45, -1.45], arms: [clap, clap] }); });

    this.aim(this.viewOf(star, aspect), this.step === 'show' ? show.follow : maker.ease, dt, calm);
    this.render(this.camera!.pos);
    return { text: paused ? '' : this.line, at: this.renderer.toScreen([near[0], y + GROWN_UP.high + 0.3, near[1]]) };
  }

  /** The camera moves there smoothly. */
  private aim(to: View, ease: number, dt: number, calm: boolean): void {
    const k = calm ? 1 : 1 - Math.exp(-dt * ease), c = (this.camera ??= { ...to, pos: [...to.pos] as Vec3 }), go = (a: number, b: number) => a + (b - a) * k;
    this.camera = { pos: c.pos.map((v, i) => go(v, to.pos[i])) as Vec3, yaw: go(c.yaw, to.yaw), pitch: go(c.pitch, to.pitch), fov: go(c.fov, to.fov) };
    this.renderer.aim(this.camera);
  }
  private viewOf(star: number, aspect: number): View {
    const { views, spots, show } = CONFIG.fashion, y = HALL.stage.up, narrow = clamp(1.5 / aspect, 1, 1.7);
    if (this.step === 'talk') return { ...views.talk, fov: Math.min(1.4, views.talk.fov * Math.sqrt(narrow)) };
    if (this.step === 'dress') {
      const { fov, frames, above, across } = CONFIG.maker, { y: high, far } = frames[this.frameOn], [x, z] = spots[this.model], off = far * narrow;
      return { pos: [x, y + high + off * above, z + off], yaw: -Math.atan((1 - across * 2) * Math.tan(fov / 2) * aspect), pitch: -Math.atan(above), fov };
    }
    const p = onRunway(star, this.t)?.at ?? [0, show.from], { pos, fov } = views.show, dx = p[0] - pos[0], dz = p[1] - pos[2];
    return { pos, fov: Math.min(1.3, fov * Math.sqrt(narrow)), yaw: Math.atan2(-dx, -dz), pitch: Math.atan2(y + 0.85 - pos[1], Math.hypot(dx, dz)) };
  }

  // ---------- building it ----------
  private build(scene: Scene): void {
    const { light, guests } = CONFIG.fashion, put = (p: Prop, m: Mat4 = M4.id()): Prop => { p.setMatrix(m); scene.add(p); return p; }, made = (g: MeshBuilder) => makeModel(g), folk = [...cityfolk, ...townsfolk];
    scene.background = new Color('#F7D3E0');
    scene.fog = new Fog('#F7D3E0', 200, 400); // never seen indoors, but it keeps the outlines the same as outside
    put(new Prop(makeModel(fashionHall(), { castShadow: false })));
    put(paintedWords(this.renderer, 'Fashion Show', 'star', 3.2, 0.72), M4.move(0, 3.75, HALL.back + 0.66));
    const chair = made(showChair()), { designer } = fashion;
    fashion.guests.forEach((id, i) => {
      const who = folk.find((p) => p.id === id)!, side = i % 2 ? 1 : -1, row = Math.floor(i / 2), at: Vec3 = [side * guests.x, who.grown ? guests.sit.grown : guests.sit.kid, guests.from + row * guests.apart], facing = -side * (Math.PI / 2 - 0.25);
      put(new Prop(chair), M4.of(M4.move(at[0], 0, at[2]), M4.ry(facing), M4.scale(who.grown ? 1.25 : 1)));
      this.guests.push({ body: new WalkingBody(scene, walkingModels({ ...who.look, back: 'none' }, who.grown), who.grown ? GROWN_UP : KID), at, facing });
    });
    this.designer = { calm: put(new Prop(shopkeeperModel(designer, 'happy'))), joy: put(new Prop(shopkeeperModel(designer, 'joy'))) };
    this.lights = new Lights(scene, { at: [0, 0, 0], half: 11, tall: 11 }, light, 0);
  }
}
