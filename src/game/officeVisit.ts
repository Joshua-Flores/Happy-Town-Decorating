import { CONFIG } from '../config';
import { FURNITURE, type FurnitureId } from '../data/furniture';
import type { Look } from '../data/looks';
import type { Office } from '../data/office';
import { nextTheme, themeOf, type Theme } from '../data/themes';
import { M4, V, type Vec3 } from '../engine/math';
import type { Renderer } from '../engine/renderer';
import { disposeModel, Prop } from '../engine/toon';
import { avatarModel } from '../models';
import type { Item } from './aiming';
import type { Bubble, HudState, SelectionSpot } from './api';
import { BossBody, BossWalk } from './boss';
import type { Controls } from './controls';
import { HouseScene } from './houseScene';
import { Indoors, type IndoorsEvents, type IndoorsFrame } from './indoors';
import { OfficeDecor } from './officeDecor';
import { OfficeSite } from './officeSite';
import type { Pet } from './pet';
import { loadOffice, mendOwner, saveOffice, type SavedOffice } from './save';
import { score, type Score } from './scoring';
import { passes } from './shopSite';
import type { Day } from './day';

interface Choice { text: string; pick: () => void }
export interface OfficeEvents extends IndoorsEvents {
  chime(notes: number[]): void;
  /** A wish came true, or all of them did. */
  granted(all: boolean): void;
  /** She says yes to the photo. */
  photo(): void;
}

/** Being in the office building: the boss gives her a theme, she decorates her own office with it, and he comes to look, pays, and has another theme. */
export class OfficeVisit extends Indoors<OfficeSite> {
  protected override readonly on: OfficeEvents;
  readonly boss: BossWalk;
  private body: BossBody | null = null;
  private walls: OfficeDecor | null = null;
  private readonly saved: SavedOffice;
  private last: Score = { tasks: [], granted: 0, happy: 0 };
  private choices: Choice[] = [];
  private speech = { text: '', from: -9, until: -9 };
  private near = false;
  /** She is in her own office, and has a theme. */
  private decorating = false;
  /** He goes ahead to show her which office is hers. */
  private leading = false;
  private naming = false;

  constructor(private readonly office: Office, renderer: Renderer, pet: Pet, private readonly day: Day, on: OfficeEvents) {
    const saved = loadOffice(), site = new OfficeSite(office, saved);
    super(office.plan, site, renderer, pet, on);
    this.on = on;
    this.saved = saved;
    this.boss = new BossWalk(office.boss.at.first);
  }

  private get theme(): Theme | null { return themeOf(this.saved.theme ?? '') ?? null; }
  private get met(): boolean { return !!this.saved.name; }
  private get done(): boolean { return this.last.happy >= CONFIG.happiness.done; }
  get isDecorating(): boolean { return this.decorating; }

  /** It is built the first time you go in. */
  enter(): void {
    if (!this.scene) { this.scene = new HouseScene(this.house, this.site, this.renderer, this.day); this.walls = new OfficeDecor(this.scene.scene, this.office, this.renderer); this.body = new BossBody(this.scene.scene, this.office.boss); }
    this.player.restart();
    this.choices = []; this.speech.until = -9; this.near = this.decorating = this.leading = this.naming = false;
    this.boss.place(this.met ? this.office.boss.at.his : this.office.boss.at.first, 0);
    this.site.boss = this.boss.at;
    this.pet.arrive(this.her, this.site, null);
    this.rescore();
  }
  protected save(): void { Object.assign(this.saved, this.site.kept); saveOffice(this.saved); this.told = this.last; if (this.scene) this.rescore(); }

  // ---------- what the HUD shows ----------
  get state(): NonNullable<HudState['office']> {
    const { theme, decorating, naming } = this;
    return { boss: this.office.boss.name, theme: theme?.name ?? null, things: theme ? theme.things.map(([id]) => ({ id })) : [], decorating, naming, owner: this.saved.name };
  }
  private tellOffice(): void { this.on.tell({ office: this.state }); }
  private rescore(): Score {
    const { theme } = this;
    this.last = theme ? score(theme, this.site.placed) : { tasks: [], granted: 0, happy: 0 };
    this.on.tell({ happy: this.last.happy, tasks: this.last.tasks, photoReady: this.done, office: this.state });
    return this.last;
  }
  protected placed(kind: FurnitureId, { moved }: { moved: boolean }): void {
    const { theme } = this, before = this.told;
    if (!theme) return;
    const all = this.done && before.happy < CONFIG.happiness.done;
    if (all) { this.on.tell({ listOpen: true }); this.on.granted(true); } else if (this.last.granted > before.granted) this.on.granted(false);
    if (all) this.say(this.office.boss.says.perfect);
    else if (!moved) this.say(theme.things.find(([id]) => id === kind)![1]);
  }
  /** The score before the last change. */
  private told: Score = { tasks: [], granted: 0, happy: 0 };

  // ---------- the boss ----------
  private say(text: string, seconds = CONFIG.speechSeconds): void { const now = this.on.now(); this.speech = { text, from: now, until: now + seconds }; }
  private get headOf(): Vec3 { const [x, z] = this.boss.at; return [x, CONFIG.office.lookAt, z]; }
  private get away(): number { const { pos } = this.player.view, [x, z] = this.boss.at; return Math.hypot(pos[0] - x, pos[2] - z); }
  /** Whether there is no wall between them. */
  private get seesHim(): boolean { const { view } = this.player, d = V.sub(this.headOf, view.pos), far = Math.hypot(...d); return this.site.wallAhead(view, V.mul(d, 1 / (far || 1))) > far; }

  /** While she decorates he is always close, so the button is only there when she looks at him. */
  private get facesHim(): boolean { const { pos, yaw } = this.player.view, [x, z] = this.boss.at; return (-Math.sin(yaw) * (x - pos[0]) - Math.cos(yaw) * (z - pos[2])) / (this.away || 1) > CONFIG.office.facing; }

  private ask(line: string, choices: Choice[]): void {
    this.player.stop();
    this.choices = choices;
    this.say(line, Infinity);
    this.on.chime([587, 784]);
    this.on.tell({ near: null, talk: { title: this.office.boss.name, choices: choices.map((c) => c.text) } });
  }
  answer(n: number): void { this.choices[n]?.pick(); }
  private bye(): void { this.choices = []; this.speech.until = this.on.now(); this.near = false; this.on.tell({ talk: null }); }

  /** The button, or a click on him. */
  talk(): void {
    if (this.choices.length || this.naming || !this.seesHim) return;
    const { says } = this.office.boss, no = (text: string): Choice => ({ text, pick: () => this.bye() }), rename: Choice = { text: 'Change the name on my door', pick: () => this.askName() };
    this.decor.rest();
    if (!this.met) this.ask(says.hello, [{ text: 'My own office? Yes, please!', pick: () => this.askName() }, no('Let me think about it')]);
    else if (!this.theme) this.offer();
    else if (this.saved.paid) this.ask(says.again, [{ text: 'A new theme, please!', pick: () => this.offer() }, rename, no('Not yet')]);
    else if (this.done) this.ask(says.perfect, [{ text: 'Take the photo!', pick: () => { this.bye(); this.on.photo(); } }, no('Not yet')]);
    else this.ask(says.working, [{ text: 'Show me the list', pick: () => { this.bye(); this.on.tell({ listOpen: true }); } }, rename, no('Nothing, thanks!')]);
  }
  private askName(): void { this.bye(); this.say(this.office.boss.says.name, Infinity); this.naming = true; this.tellOffice(); }
  /** Null if she changed her mind. */
  nameIt(name: string | null): void {
    if (!this.naming) return;
    const first = !this.met, clean = mendOwner(name);
    this.naming = false;
    this.speech.until = this.on.now();
    if (clean) { this.saved.name = clean; this.save(); this.on.chime([523, 659, 784]); }
    this.tellOffice();
    if (clean && first) this.offer();
  }
  private offer(): void {
    const next = nextTheme(this.saved.theme);
    this.ask(next.offer, [{ text: 'I’ll do it!', pick: () => this.start(next) }, { text: 'Not yet', pick: () => this.bye() }]);
  }
  private start(theme: Theme): void {
    this.bye();
    this.site.clearOut();
    Object.assign(this.saved, { theme: theme.id, paid: false });
    this.save();
    this.on.tell({ listOpen: true });
    this.on.chime([523, 659, 784]);
    this.say(this.office.boss.says.start);
    this.leading = true;
  }

  /** While she has a theme he comes along to her office. Otherwise he goes back to his own. */
  private stepBoss(dt: number): void {
    const { boss, site, office } = this, { stay } = CONFIG.office.boss, { at } = office.boss, inside = this.isIn(stay), both = this.isIn(0) && site.isMine([boss.at[0], 0, boss.at[1]]);
    if (inside || both) this.leading = false;
    const hers = !!this.theme && (this.leading || inside || both);
    const want = !this.met ? at.first : hers ? this.spotInHers() : at.his;
    if (Math.hypot(want[0] - boss.end[0], want[1] - boss.end[1]) > 0.3 && !this.choices.length && !this.naming) boss.walkTo(site.wayAround([boss.at[0], 0, boss.at[1]], [want[0], 0, want[1]]));
    boss.step(dt, [this.player.view.pos[0], this.player.view.pos[2]]);
    site.boss = boss.at;
  }
  private isIn(slack: number): boolean { return this.site.isMine(this.player.view.pos, slack); }
  /** By the door in her office, or somewhere close if she has put something there. */
  private spotInHers(): [number, number] {
    const { hers } = this.office.boss.at, { end } = this.boss, fine = (p: readonly [number, number]) => this.site.isMine([p[0], 0, p[1]], 0.3) && this.site.canStand([p[0], 0, p[1]]);
    return fine(hers) ? hers : fine(end) ? end : this.site.spotNear(hers) ?? hers;
  }

  // ---------- drawing on paper ----------
  /** What is on the paper she has selected, or undefined if it isn't paper. */
  get paper(): string | null | undefined { const i = this.decor.selected; return i && this.site.canDraw(i.kind as FurnitureId) ? this.site.art[i.id] ?? null : undefined; }
  keepDrawing(src: string): void { const i = this.decor.selected; if (!i) return; this.site.art[i.id] = src; this.save(); this.say('You made that? I want one for my house!'); }

  // ---------- each frame ----------
  override click(again: boolean): string | null {
    if (!this.decor.hold && this.onBoss()) {
      this.decor.select(null); this.pet.pick(false);
      if (this.away < CONFIG.office.reach) this.talk();
      else this.player.walkTo(...this.site.route(this.her.at, [this.boss.at[0], 0, this.boss.at[1]]));
      return null;
    }
    return super.click(again);
  }
  private onBoss(): boolean {
    const { view } = this.player, d = this.on.pointing(), end = this.site.wallAhead(view, d), [x, z] = this.boss.at, thing = this.site.pointed(view, d)?.far ?? Infinity;
    return [0.6, 1.1, 1.65].some((y) => { const far = passes(view.pos, d, [x, y, z], CONFIG.office.click / (y > 1.5 ? 1.3 : 1)); return far !== null && far < end && far < thing + 0.3; });
  }

  frame(dt: number, controls: Controls, how: IndoorsFrame): { bubble: Bubble; spot: SelectionSpot } {
    const talking = this.choices.length > 0, now = this.on.now(), { calm, paused } = how, { office } = this, { says } = office.boss, scene = this.scene!;
    if (talking || this.naming) this.lookAtHim(calm ? 1 : 1 - Math.exp(-dt * CONFIG.shop.turnTo));
    // What she holds stays in her office.
    const decorating = !!this.theme && this.isIn(0);
    if (decorating !== this.decorating) { if (!decorating) this.decor.rest(); this.decorating = decorating; this.tellOffice(); }
    this.step(dt, controls, { ...how, still: how.still || talking || this.naming }, null);
    if (!paused) this.stepBoss(dt);
    const near = !talking && !this.naming && !this.decor.hold && this.away < CONFIG.office.reach && this.seesHim && (!decorating || this.facesHim);
    if (near !== this.near) { this.near = near; this.on.tell({ near: near ? `Talk to ${office.boss.name}` : null }); }
    const lit = !this.decor.hold && controls.mouse.in && !controls.down && !paused && !talking && this.onBoss();
    if (lit) how.canvas.classList.add('over');
    const { clientHop } = CONFIG, jump = Math.sin(Math.min(1, Math.max(0, (now - this.speech.from) / clientHop.seconds)) * Math.PI) * clientHop.height * 0.5, happy = !!this.theme && this.done && (this.decorating || this.saved.paid);
    const hop = calm ? 0 : jump + (happy && !this.saved.paid && !this.boss.walking ? Math.abs(Math.sin(now * clientHop.joySpeed)) * clientHop.joyHeight : 0);
    this.body!.show(this.boss, { happy, hop, lit, now, calm });
    this.walls!.show(this.saved.name, this.saved.photos, this.site, this.site.items);
    scene.draw(dt, this.player.view.pos, now, calm);

    const idle = !this.met ? says.waiting : !this.theme ? says.ready : this.done && !this.saved.paid && this.decorating ? says.perfect : '';
    const text = now < this.speech.until ? this.speech.text : idle, hears = (talking || this.naming || this.away < CONFIG.office.hears) && this.seesHim, [x, z] = this.boss.at;
    return { bubble: { text: hears ? text : '', at: this.renderer.toScreen([x, this.body!.high + hop + CONFIG.office.bubble, z]) }, spot: this.selectionSpot() };
  }
  private lookAtHim(k: number): void {
    const { view } = this.player, [x, y, z] = this.headOf, dx = x - view.pos[0], dz = z - view.pos[2], off = Math.atan2(-dx, -dz) - view.yaw;
    view.yaw += Math.atan2(Math.sin(off), Math.cos(off)) * k;
    view.pitch += (Math.atan2(y - view.pos[1], Math.hypot(dx, dz)) - view.pitch) * k;
  }

  // ---------- the photo ----------
  /** Poses her, the boss and the panda in her office, and hangs the picture in the hallway. */
  takePhoto(look: Look): { src: string; title: string; earned: number } | null {
    const { theme, site, renderer, office } = this, scene = this.scene!, now = this.on.now();
    if (!theme || !this.done) return null;
    this.decor.rest();
    const { camera, ...wish } = office.photo, { size, room, apart, clear } = CONFIG.office.photo, taken: [number, number][] = [];
    // Everyone stands where there is room, near their own place in the picture.
    site.boss = null;
    const spot = (at: [number, number]): [number, number] => {
      const side = Math.sign(at[0] - camera.pos[0]), free = site.spotNear(at, (p) => Math.hypot(p[0] - at[0], p[1] - at[1]) < 1.1 && p[1] < clear.z - 0.5 && Math.sign(p[0] - camera.pos[0]) === side && taken.every((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) > apart)) ?? at;
      taken.push(free);
      return free;
    };
    const you = spot(wish.you), boss = spot(wish.boss), panda = this.pet.isWithYou ? spot(wish.panda) : null;
    site.boss = this.boss.at;
    const face = ([x, z]: [number, number]) => Math.atan2(camera.pos[0] - x, camera.pos[2] - z);
    // Things on the floor are left out only where somebody has to stand, or right in front of the camera.
    const inTheWay = (i: Item): boolean => {
      if (i.id < 0) return false;
      if ('on' in i.spot) { const { on } = i.spot, under = site.items.find((o) => o.id === on); return !!under && inTheWay(under); }
      const { zone, size: [w, h, d] } = FURNITURE[i.kind as FurnitureId];
      if (!('at' in i.spot) || (zone !== 'floor' && zone !== 'small') || h < 0.15) return false;
      const { at } = i.spot;
      if (h > clear.high && at[2] + Math.min(w, d) / 2 > clear.z && Math.abs(at[0] - camera.pos[0]) < clear.x) return true;
      return taken.some(([x, z]) => { const [a, , b] = M4.pt(M4.ry(-i.rot), [x - at[0], 0, z - at[2]]); return Math.abs(a) < w / 2 + room * 0.6 && Math.abs(b) < d / 2 + room * 0.6; });
    };
    const model = avatarModel(look, 'joy'), her = new Prop(model);
    her.setMatrix(M4.of(M4.move(you[0], 0, you[1]), M4.ry(face(you))));
    scene.scene.add(her);
    if (panda) this.pet.pose(scene.scene, [panda[0], 0, panda[1]], face(panda), true); else this.pet.hide();
    renderer.aimPhoto(camera);
    scene.wear(site.papers);
    scene.things.ghost(null);
    scene.showItems(now, true, 0, inTheWay);
    this.body!.show({ at: boss, facing: face(boss), walked: 0, pace: 0 }, { happy: true, hop: 0, lit: false, now, calm: true });
    this.walls!.show(this.saved.name, this.saved.photos, site, site.items.filter((i) => !inTheWay(i)));
    scene.draw(0, camera.pos, now, true, true);
    const src = renderer.snapshot(), small = renderer.smallSnapshot(...size);
    her.removeFromParent(); her.dispose(); disposeModel(model);

    const { photos, paid } = this.saved;
    this.saved.photos = [small, ...(paid ? photos.slice(1) : photos)].slice(0, CONFIG.office.kept); // another photo of the same office takes the place of the last one
    this.saved.paid = true;
    this.save();
    this.say(office.boss.says.paid);
    return { src, title: theme.photo, earned: paid ? 0 : theme.pay };
  }
}
