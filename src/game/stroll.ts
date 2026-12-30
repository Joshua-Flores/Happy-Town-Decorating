import { CONFIG } from '../config';
import { zoo } from '../data/zoo';
import type { Client, Level, Place, Town } from '../data/types';
import { V, type Vec3 } from '../engine/math';
import type { HudState } from './api';
import { Crowd, type InTheWay, type Passerby } from './crowd';
import type { Steps } from './movement';
import { solidsOf } from './solids';
import type { TownScene } from './townScene';
import { Walker } from './walker';

const isPerson = (n: Place | Passerby): n is Passerby => 'who' in n;

interface Choice { text: string; pick: () => void }

/** Being in town: walking around, meeting people, and going in through doors. */
export class Stroll {
  readonly walker: Walker;
  /** Everyone else who is out for a walk. */
  readonly crowd: Crowd;
  /** What the client is saying while you talk. */
  line: string | null = null;
  /** They said yes, so they cheer up while you go in. */
  cheered = false;
  /** The one at the ticket stand, while they talk. */
  host: Place | null = null;
  private beenToZoo = false;
  private near: Place | Passerby | null = null;
  /** Who she is talking to, or on her way to talk to. They wait for her. */
  private person: Passerby | null = null;
  private choices: Choice[] = [];
  /** Seconds since you started walking in through the gate. */
  private entering: number | null = null;

  constructor(private readonly town: Town, private readonly level: Level, private readonly scene: TownScene, private readonly on: {
    tell(change: Partial<HudState>): void;
    /** Whether you have been in to decorate, and whether the client has everything they want. */
    /** `paid` is whether you got your money for this party. */
    progress(): { visited: boolean; done: boolean; paid: boolean };
    enter(): void;
    goHome(): void;
    goShopping(shop: string): void;
    /** What she has to spend. */
    money(): number;
    /** Pays for a ticket, and goes in. */
    goToZoo(): void;
    goToOffice(): void;
    /** Makes the street the way it was at first, for a new party. */
    startOver(): void;
    chime(notes: number[]): void;
  }, random: () => number = Math.random) {
    this.walker = new Walker(town, solidsOf(town, level));
    this.crowd = new Crowd(town, (to, from) => this.walker.bump(to, from), random);
  }

  /** Where the line comes from when it isn't the client talking. */
  get speaker(): Passerby | null { return this.busy ? this.person : null; }
  /** Moves everyone else. `others` are in their way too, such as the panda. */
  stepCrowd(dt: number, others: InTheWay[]): void {
    if (this.person && !this.busy && !this.walker.goTo) this.person = null; // she went somewhere else
    this.crowd.step(dt, this.walker.at, others, this.person);
  }
  /** Who you point at, unless something is in front of them. */
  pointedAt(from: Vec3, d: Vec3): { person: Passerby; far: number } | null {
    const hit = this.crowd.hit(from, d);
    return hit && this.walker.sees(from, V.add(from, V.mul(d, hit.far))) ? hit : null;
  }

  get busy(): boolean { return this.choices.length > 0 || this.entering !== null; }

  step(dt: number, steps: Steps, calm: boolean): void {
    const { walker, scene } = this, { enter } = CONFIG.town, { inside } = this.level.door;
    if (this.entering === null) {
      walker.step(dt, steps);
      scene.moveGate(0, dt);
      if (!this.busy) this.lookAround();
      return;
    }
    // Walk in through the open gate while the screen fades, then the decorating starts.
    const before = this.entering, now = (this.entering = before + dt), walk = calm ? 0 : enter.walk;
    scene.moveGate(1, dt);
    if (before < walk && now >= walk || before === 0 && !walk) this.on.tell({ faded: true });
    if (now > (walk ? 0.25 : 0)) walker.goTo ??= inside;
    walker.step(dt, { forward: 0, side: 0, turn: 0, run: false, edge: 0 }, true);
    if (now < walk + enter.fade) return;
    this.entering = null;
    scene.setGate(0);
    this.on.enter();
  }

  private lookAround(): void {
    const [x, z] = this.walker.at, off = (p: Place) => Math.hypot(p.at[0] - x, p.at[1] - z);
    const near = this.town.places.filter((p) => off(p) < p.reach).sort((a, b) => off(a) - off(b))[0] ?? this.someoneNear();
    if (near === this.near) return;
    this.near = near;
    this.on.tell({ near: near && (isPerson(near) ? `Talk to ${near.who.name}` : near.button) });
  }

  /** The closest person in front of her. */
  private someoneNear(): Passerby | null {
    const { at: [x, z], facing } = this.walker, { reach } = CONFIG.town.people, ahead = [Math.sin(facing), Math.cos(facing)];
    const close = this.crowd.people.flatMap((p) => { const dx = p.at[0] - x, dz = p.at[1] - z, far = Math.hypot(dx, dz); return far < reach && dx * ahead[0] + dz * ahead[1] > far * 0.3 ? [{ p, far }] : []; });
    return close.sort((a, b) => a.far - b.far)[0]?.p ?? null;
  }

  /** The button that shows when you are close to a door or a person. */
  act(): void { if (this.near && !this.busy) { if (isPerson(this.near)) this.chat(this.near); else this.use(this.near); } }

  /** A click: on a person or a door it takes you there, and anywhere else you walk to that spot. */
  click(from: Vec3, d: Vec3): void {
    const { client } = this.level.door, someone = this.pointedAt(from, d);
    this.person = null;
    if (someone) { this.meet(someone.person); return; }
    const place = this.town.places.find((p) => { const c: Vec3 = p.leads.to === 'client' ? [client[0], 0.85, client[2]] : p.facing, q = V.sub(c, from), t = V.dot(q, d); return t > 0 && Math.sqrt(Math.max(0, V.dot(q, q) - t * t)) < (p.leads.to === 'client' ? 0.75 : 1.1); });
    if (place) {
      if (place === this.near) { this.use(place); return; }
      this.walker.walkTo(this.spotAt(place), () => this.use(place));
    } else if (d[1] < -0.02) {
      const t = Math.min(CONFIG.town.clickFar, -from[1] / d[1]);
      this.walker.walkTo([from[0] + d[0] * t, from[2] + d[2] * t]);
    }
  }
  private spotAt(p: Place): [number, number] {
    if (p.leads.to !== 'client') return p.at;
    const { client } = this.level.door;
    return this.inFrontOf([client[0], client[2]]);
  }
  /** Where she stops to talk to someone. */
  private inFrontOf([cx, cz]: [number, number]): [number, number] {
    const [x, z] = this.walker.at, dx = x - cx, dz = z - cz, l = Math.hypot(dx, dz) || 1, far = CONFIG.town.talkFrom;
    return [cx + (dx / l) * far, cz + (dz / l) * far];
  }

  /** Walks up to someone, who stops and waits. */
  private meet(p: Passerby): void {
    const close = Math.hypot(p.at[0] - this.walker.at[0], p.at[1] - this.walker.at[1]) < CONFIG.town.people.reach;
    if (close) { this.chat(p); return; }
    this.walker.walkTo(this.inFrontOf(p.at), () => this.chat(p));
    this.person = p;
  }
  /** They say one thing at a time, and she can ask for more until they have said everything. */
  private chat(p: Passerby): void {
    this.walker.stop();
    this.person = p;
    this.walker.meeting = [p.at[0], 1, p.at[1]];
    this.on.chime([587, 784]);
    this.tellMore(p, 1);
  }
  private tellMore(p: Passerby, told: number): void {
    const { name, says } = p.who, line = says[p.said++ % says.length], more: Choice = { text: 'Tell me more', pick: () => { this.on.chime([659, 784]); this.tellMore(p, told + 1); } };
    this.ask(name, line, [...(told < says.length ? [more] : []), { text: 'Bye!', pick: () => this.bye() }]);
  }

  private use(p: Place): void {
    this.walker.stop();
    this.person = null;
    this.walker.meeting = p.facing;
    this.on.chime([587, 784]);
    if (p.leads.to === 'home') { this.walker.meeting = null; this.on.goHome(); return; }
    if (p.leads.to === 'shop') { this.walker.meeting = null; this.on.goShopping(p.leads.shop); return; }
    if (p.leads.to === 'office') { this.walker.meeting = null; this.on.goToOffice(); return; }
    if (p.leads.to === 'zoo') { this.tickets(p); return; }
    const { client } = this.level, { talk } = client, { visited, done, paid } = this.on.progress(), go = () => this.goIn();
    if (visited) this.ask(client.name, done ? talk.done : talk.again, [{ text: 'Yes, let’s go in!', pick: go }, ...(paid ? [{ text: 'Let’s have a new party!', pick: () => this.again(client) }] : []), { text: 'Not now', pick: () => this.bye() }]);
    else this.ask(client.name, talk.hello, [{ text: 'Do you want help decorating?', pick: () => this.offer(client) }, { text: 'Bye!', pick: () => this.bye() }]);
  }
  private tickets(p: Place): void {
    const { ticket, keeper: { name, says } } = zoo, enough = this.on.money() >= ticket;
    this.host = p;
    const buy = () => { this.beenToZoo = true; this.on.chime([523, 659, 784]); this.bye(); this.on.goToZoo(); };
    this.ask(name, !enough ? says.short : this.beenToZoo ? says.again : says.ticket, [...(enough ? [{ text: `One ticket, please! ($${ticket})`, pick: buy }] : []), { text: enough ? 'Not now' : 'Okay, bye!', pick: () => this.bye() }]);
  }
  private again(client: Client): void {
    this.on.chime([659, 880]);
    this.ask(client.name, client.talk.fresh, [{ text: 'Yes, start over!', pick: () => { this.on.startOver(); this.goIn(); } }, { text: 'Not yet', pick: () => this.bye() }]);
  }
  private offer(client: Client): void {
    this.on.chime([659, 880]);
    this.cheered = true;
    this.ask(client.name, client.talk.yes, [{ text: 'Let’s go in!', pick: () => this.goIn() }, { text: 'Not yet', pick: () => { this.cheered = false; this.bye(); } }]);
  }

  private ask(title: string, line: string, choices: Choice[]): void {
    this.line = line;
    this.choices = choices;
    this.on.tell({ near: null, talk: { title, choices: choices.map((c) => c.text) } });
  }
  answer(n: number): void { this.choices[n]?.pick(); }
  /** Stops talking. The last choice is always the one that says no. */
  bye(): void {
    this.line = null;
    this.host = null;
    this.choices = [];
    this.person = null;
    this.walker.meeting = null;
    this.near = null; // so the button comes back while you are still close
    this.on.tell({ talk: null });
  }
  private goIn(): void { this.bye(); this.entering = 0; this.on.chime([523, 659, 784]); }

  /** Puts you in front of the door you came out of, facing away from it. */
  leaveThrough(door: { to: 'home' | 'zoo' | 'office' } | { to: 'shop'; shop: string }): void {
    this.near = null; // so the button comes back when the door is still close
    for (const { leads, at } of this.town.places) if (leads.to !== 'client' && leads.to === door.to && (leads.to !== 'shop' || door.to !== 'shop' || leads.shop === door.shop)) { const { out } = leads; this.walker.place(out, Math.atan2(out[0] - at[0], out[1] - at[1])); }
  }
  /** Puts you outside the gate, facing town. */
  comeOut(): void {
    const { outside, inside } = this.level.door;
    this.walker.place(outside, Math.atan2(outside[0] - inside[0], outside[1] - inside[1]));
  }
}
