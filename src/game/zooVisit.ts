import { CONFIG } from '../config';
import type { AnimalHome, AnimalId, Zoo } from '../data/zoo';
import { V, type Vec3 } from '../engine/math';
import type { Renderer } from '../engine/renderer';
import type { Bubble, HudState } from './api';
import type { Controls } from './controls';
import { Crowd, type Passerby } from './crowd';
import { Player } from './movement';
import type { Leader } from './panda';
import type { Pet } from './pet';
import { HomeLife } from './zooAnimals';
import { middleOf, ZooScene } from './zooScene';
import { seenFrom, ZooSite } from './zooSite';
import { GROWN_UP } from '../models/avatar';
import type { Day } from './day';

type Close = AnimalHome | Passerby | 'keeper';
type Target = Passerby | AnimalId | 'keeper' | 'panda' | 'gate';
const isPerson = (c: unknown): c is Passerby => typeof c === 'object' && c !== null && 'who' in c && !('animal' in c);

/** Being in the zoo: walking around, looking at the animals, and talking to the zookeeper and the visitors. */
export class ZooVisit {
  readonly player: Player;
  readonly site: ZooSite;
  readonly crowd: Crowd;
  readonly lives: HomeLife[];
  private scene: ZooScene | null = null;
  private close: Close | null = null;
  private person: Passerby | 'keeper' | null = null;
  private choices: { text: string; pick: () => void }[] = [];
  private speech = { text: '', until: -9 };
  private said = 0;

  constructor(readonly zoo: Zoo, private readonly sky: string, private readonly renderer: Renderer, private readonly pet: Pet, private readonly day: Day, private readonly on: {
    tell(change: Partial<HudState>): void;
    pointing(): Vec3;
    now(): number;
    chime(notes: number[]): void;
    lookAt(id: AnimalId): void;
  }, random: () => number = Math.random) {
    this.site = new ZooSite(zoo);
    this.player = new Player(this.site);
    this.lives = zoo.homes.map((h) => new HomeLife(h, random));
    this.crowd = new Crowd({ roads: zoo.roads, people: zoo.visitors, places: [{ at: [0, zoo.exit.z] }] }, (to, from) => this.site.bump(to, from), random);
  }

  /** The zoo is built the first time you go in. */
  enter(): void {
    this.scene ??= new ZooScene(this.site, this.lives, this.sky, this.renderer, this.day);
    this.player.restart();
    this.pet.arrive(this.her, this.site, null);
    this.close = this.person = null;
    this.choices = [];
    this.speech = { text: this.zoo.keeper.says.welcome, until: this.on.now() + CONFIG.zoo.welcome };
  }
  private get her(): Leader { const { pos, yaw } = this.player.view; return { at: [pos[0], this.player.standsAt, pos[2]], yaw, inside: true }; }
  picture(id: AnimalId, done: (src: string) => void): void { this.scene?.picture(id, done); }

  // ---------- who and what is close ----------
  private lookAround(): void {
    const { pos, yaw } = this.player.view, { reach, ahead } = CONFIG.zoo, look = [-Math.sin(yaw), -Math.cos(yaw)];
    const off = ([x, z]: readonly [number, number], within: number) => { const dx = x - pos[0], dz = z - pos[2], l = Math.hypot(dx, dz); return l < within && (dx * look[0] + dz * look[1]) / l > ahead ? l : Infinity; };
    const someone = () => this.crowd.people.map((p) => ({ p, far: off(p.at, CONFIG.town.people.reach) })).filter((c) => c.far < Infinity).sort((a, b) => a.far - b.far)[0]?.p ?? null;
    const close: Close | null = off(this.zoo.keeper.at, reach.keeper) < Infinity ? 'keeper' : this.site.homeNear(pos, yaw) ?? someone();
    if (close === this.close) return;
    this.close = close;
    this.on.tell({ near: this.near });
  }
  private get near(): string | null { const { close } = this; return close === null ? null : close === 'keeper' ? `Talk to ${this.zoo.keeper.name}` : isPerson(close) ? `Talk to ${close.who.name}` : `Learn about the ${close.many}`; }
  /** The button that shows when she is close to something. */
  act(): void { const { close } = this; if (!close || this.choices.length) return; if (close === 'keeper' || isPerson(close)) this.talk(close); else this.on.lookAt(close.animal); }

  // ---------- talking ----------
  talk(to: Passerby | 'keeper'): void {
    this.player.stop();
    this.person = to;
    this.on.chime([587, 784]);
    this.tellMore(1);
  }
  private tellMore(told: number): void {
    const { person: p } = this, { keeper } = this.zoo;
    if (!p) return;
    const lines = p === 'keeper' ? keeper.says.more : p.who.says, line = lines[(p === 'keeper' ? this.said++ : p.said++) % lines.length];
    this.speech = { text: line, until: Infinity };
    this.choices = [...(told < lines.length ? [{ text: 'Tell me more', pick: () => { this.on.chime([659, 784]); this.tellMore(told + 1); } }] : []), { text: 'Bye!', pick: () => this.bye() }];
    this.on.tell({ near: null, talk: { title: p === 'keeper' ? keeper.name : p.who.name, choices: this.choices.map((c) => c.text) } });
  }
  answer(n: number): void { this.choices[n]?.pick(); }
  bye(): void { this.choices = []; this.person = null; this.close = null; this.speech.until = -9; this.on.tell({ talk: null }); }

  // ---------- pointing and clicking ----------
  private target(): Target | null {
    const { pos } = this.player.view, d = this.on.pointing(), { click } = CONFIG.zoo, { keeper, exit } = this.zoo, [kx, kz] = keeper.at;
    const near = (middle: Vec3, r: number) => { const q = V.sub(middle, pos), t = V.dot(q, d); return t > 0 && t < click.far && Math.sqrt(Math.max(0, V.dot(q, q) - t * t)) < r ? t : null; };
    const found: { is: Target; far: number }[] = [], add = (is: Target, far: number | null) => { if (far !== null) found.push({ is, far }); };
    this.site.homes.forEach(({ home, m, sign }, i) => { this.lives[i].animals.forEach((a) => add(home.animal, near(middleOf(a, m), 0.42 * a.size))); add(home.animal, near([sign[0], 1.05, sign[1]], click.sign)); });
    for (const y of [0.5, 1.0, 1.5]) add('keeper', near([kx, y, kz], click.keeper));
    add('panda', this.pet.hit(this.player.view, d));
    const someone = this.crowd.hit(pos, d);
    if (someone) add(someone.person, someone.far);
    const t = (exit.z - pos[2]) / d[2], x = pos[0] + d[0] * t, y = pos[1] + d[1] * t;
    if (t > 0 && Math.abs(x) < exit.wide / 2 && y > 0.2 && y < exit.high) add('gate', t);
    return found.sort((a, b) => a.far - b.far)[0]?.is ?? null;
  }
  /** Returns what was clicked, when the game has to do something about it. A click on the ground takes you there. */
  click(): 'gate' | 'panda' | null {
    const what = this.target(), picked = this.pet.isPicked, d = this.on.pointing(), { pos } = this.player.view;
    if (what !== 'panda') this.pet.pick(false);
    if (what) this.player.stop();
    if (what === 'panda' || what === 'gate') return what;
    if (what === 'keeper' || isPerson(what)) this.talk(what);
    else if (what) this.on.lookAt(what);
    else if (!picked && d[1] < -0.03) { const t = Math.min(CONFIG.walkReach, -pos[1] / d[1]); this.player.walkTo([pos[0] + d[0] * t, pos[2] + d[2] * t]); }
    return null;
  }

  private headOf(p: Passerby | 'keeper'): Vec3 { const { keeper } = this.zoo; return p === 'keeper' ? [keeper.at[0], GROWN_UP.high + 0.1, keeper.at[1]] : [p.at[0], p.high, p.at[1]]; }
  private turnTo([x, y, z]: Vec3, k: number): void {
    const { view } = this.player, dx = x - view.pos[0], dz = z - view.pos[2], off = Math.atan2(-dx, -dz) - view.yaw;
    view.yaw += Math.atan2(Math.sin(off), Math.cos(off)) * k;
    view.pitch += (Math.atan2(y - 0.2 - view.pos[1], Math.hypot(dx, dz)) - view.pitch) * k;
  }

  frame(dt: number, controls: Controls, { still, paused, calm, canvas }: { /** She doesn't walk, because she is talking or something is open. */ still: boolean; /** Nothing can be pointed at, and everyone waits. */ paused: boolean; calm: boolean; canvas: HTMLCanvasElement }): Bubble {
    const { player, renderer, person } = this, now = this.on.now(), talking = this.choices.length > 0, { panda } = this.pet, on = paused ? 0 : dt;
    if (talking && person) this.turnTo(this.headOf(person), calm ? 1 : 1 - Math.exp(-dt * CONFIG.zoo.turnTo));
    player.step(dt, still ? controls.still : controls.steps(false), calm);
    if (!still && !talking) this.lookAround();
    const { pos } = player.view, her: [number, number] = [pos[0], pos[2]];
    this.pet.step(on, this.her, this.site, null);
    this.crowd.step(on, her, panda.gone ? [] : [{ at: [panda.at[0], panda.at[2]] }], isPerson(person) ? person : null);
    this.lives.forEach((l, i) => { const h = this.site.homes[i], p = seenFrom(h, her); l.step(on, [p[0], 0, p[1]], calm); });
    renderer.aim(player.view);
    const over = controls.mouse.in && !controls.down && !still ? this.target() : null;
    canvas.classList.remove('hold');
    canvas.classList.toggle('over', !!over);
    this.pet.draw(this.scene!.scene, player.view, calm, over === 'panda');
    this.scene!.draw(pos, player.view.yaw, { people: this.crowd.people, lit: over === 'panda' || over === 'gate' ? null : over, happy: now < this.speech.until && !talking, now, calm });
    // The welcome is only heard close to the zookeeper.
    const at = this.headOf(person ?? 'keeper'), hears = talking || Math.hypot(at[0] - pos[0], at[2] - pos[2]) < CONFIG.zoo.hears;
    return { text: hears && now < this.speech.until ? this.speech.text : '', at: renderer.toScreen([at[0], at[1] + CONFIG.zoo.bubble, at[2]]) };
  }
}
