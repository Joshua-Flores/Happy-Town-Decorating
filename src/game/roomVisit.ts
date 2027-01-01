import type { Scene } from 'three';
import { CONFIG } from '../config';
import type { Shopkeeper } from '../data/shopkeeper';
import type { Surface } from '../data/sounds';
import type { Vec3 } from '../engine/math';
import type { Renderer, View } from '../engine/renderer';
import type { Bubble, HudState } from './api';
import type { Controls } from './controls';
import { Player } from './movement';
import type { Leader } from './panda';
import type { Pet } from './pet';
import { keeperHigh, type Seen } from './shopParts';
import { passes, type VisitFloor } from './shopSite';

type Target<Id extends string> = Id | 'keeper' | 'panda' | 'door';
export interface VisitEvents {
  tell(change: Partial<HudState>): void;
  pointing(): Vec3;
  now(): number;
  chime(notes: number[]): void;
}
/** One frame, as it comes from the game. */
export interface VisitFrame {
  /** She doesn't walk, because she is talking or something is open. */
  still: boolean;
  talking: boolean;
  /** Nothing can be pointed at, and the panda waits. */
  paused: boolean;
  calm: boolean;
  canvas: HTMLCanvasElement;
}

/** Being in a room where somebody works: walking around, looking at things, and talking to them. It is a shop, the furniture store or the library. */
export abstract class RoomVisit<Id extends string> {
  readonly player: Player;
  protected been = false;
  private speech = { text: '', from: -9, until: -9 };
  private joyUntil = -9;

  constructor(protected readonly keeper: Shopkeeper, private readonly floor: VisitFloor<Id>, protected readonly renderer: Renderer, private readonly pet: Pet, protected readonly on: VisitEvents) { this.player = new Player(floor); }

  /** What she can answer. The last one always ends the talk. */
  protected abstract get choices(): string[];
  abstract answer(n: number): void;
  /** Builds it, the first time you go in. */
  protected abstract build(): void;
  protected abstract get scene(): Scene;
  protected abstract draw(dt: number, seen: Omit<Seen, 'lit' | 'owned'> & { lit: Id | 'keeper' | null }): void;

  enter(): void {
    this.build();
    this.player.restart();
    this.pet.arrive(this.her, this.floor, null);
    this.say(this.been ? this.keeper.says.again : this.keeper.says.hello);
    this.been = true;
  }
  private get her(): Leader { const { pos, yaw } = this.player.view; return { at: [pos[0], this.player.standsAt, pos[2]], yaw, inside: true }; }
  /** What you are standing on. */
  get underfoot(): Surface { return this.floor.underfoot(this.her.at); }
  /** What the button says while nothing else is going on. Upstairs there is nobody to talk to. */
  get near(): string | null { return this.player.standsAt < 1 ? `Talk to ${this.keeper.name}` : null; }
  get view(): View { return this.player.view; }

  // ---------- who works there ----------
  protected say(text: string, seconds = CONFIG.shop.hello): void { const now = this.on.now(); this.speech = { text, from: now, until: now + seconds }; }
  /** Says something and looks happy. */
  protected cheer(text: string): void { this.say(text); this.joyUntil = this.on.now() + CONFIG.shop.hello; }
  talk(): void {
    if (!this.near) return;
    this.player.stop();
    this.on.chime([587, 784]);
    this.say(this.keeper.says.ask, Infinity);
    this.on.tell({ near: null, talk: { title: this.keeper.name, choices: this.choices } });
  }
  private lookAtKeeper(k: number): void {
    const { view } = this.player, [x, z] = this.keeper.at, dx = x - view.pos[0], dz = z - view.pos[2], off = Math.atan2(-dx, -dz) - view.yaw;
    view.yaw += Math.atan2(Math.sin(off), Math.cos(off)) * k;
    view.pitch += (Math.atan2(CONFIG.shop.lookAt - view.pos[1], Math.hypot(dx, dz)) - view.pitch) * k;
  }
  bye(): void { this.speech.until = this.on.now(); this.on.tell({ talk: null, near: this.near }); }

  // ---------- pointing and clicking ----------
  private target(): Target<Id> | null {
    const { view } = this.player, { pos } = view, d = this.on.pointing(), { click } = CONFIG.shop, [kx, kz] = this.keeper.at, end = this.floor.seesTo(view, d);
    const found: { is: Target<Id>; far: number }[] = [], add = (is: Target<Id>, far: number | null) => { if (far !== null && far < end) found.push({ is, far }); }, thing = this.floor.target(view, d);
    if (thing) found.push(thing);
    for (const y of [0.6, 1.1, 1.6]) add('keeper', passes(pos, d, [kx, y, kz], click.keeper / (y > 1.5 ? 1.3 : 1)));
    add('panda', this.pet.hit(view, d));
    return found.sort((a, b) => a.far - b.far)[0]?.is ?? null;
  }
  /** Returns what was clicked. A click on the floor takes you there. */
  click(): Target<Id> | null {
    const what = this.target(), picked = this.pet.isPicked, { view } = this.player;
    if (what !== 'panda') this.pet.pick(false);
    if (what) { this.player.stop(); return what; }
    const path = picked ? null : this.floor.path(view, this.on.pointing());
    if (path) this.player.walkTo(...path);
    return null;
  }

  frame(dt: number, controls: Controls, { still, talking, paused, calm, canvas }: VisitFrame): Bubble {
    const { player, renderer, keeper } = this, now = this.on.now(), { clientHop } = CONFIG;
    if (talking) this.lookAtKeeper(calm ? 1 : 1 - Math.exp(-dt * CONFIG.shop.turnTo));
    const before = this.near;
    player.step(dt, still ? controls.still : controls.steps(false), calm);
    if (this.near !== before && !talking) this.on.tell({ near: this.near });
    this.pet.step(paused ? 0 : dt, this.her, this.floor, null);
    renderer.aim(player.view);
    const over = controls.mouse.in && !controls.down && !still ? this.target() : null;
    canvas.classList.remove('hold');
    canvas.classList.toggle('over', !!over);
    this.pet.draw(this.scene, player.view, calm, over === 'panda');
    const hop = calm ? 0 : Math.sin(Math.min(1, Math.max(0, (now - this.speech.from) / clientHop.seconds)) * Math.PI) * clientHop.height * 0.5;
    this.draw(dt, { eye: player.view.pos, lit: over === 'panda' || over === 'door' ? null : over, happy: now < this.joyUntil, hop, calm });
    return { text: now < this.speech.until && this.near ? this.speech.text : '', at: renderer.toScreen([keeper.at[0], keeperHigh(keeper) + hop + CONFIG.shop.bubble, keeper.at[1]]) };
  }
}
