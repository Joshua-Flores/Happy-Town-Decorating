import { CONFIG } from '../config';
import { zoo } from '../data/zoo';
import { townMap } from '../data/maps';
import { penthouse } from '../data/penthouse';
import type { Client, Door, DoorTo, Level, Outdoors, Place } from '../data/types';
import type { WareId } from '../data/wares';
import { V, type Vec3 } from '../engine/math';
import type { HudState } from './api';
import { Crowd, type InTheWay, type Passerby } from './crowd';
import type { Steps } from './movement';
import { solidsOf } from './solids';
import type { TownScene } from './townScene';
import { Walker, type WalkCamera } from './walker';

const isPerson = (n: Place | Passerby): n is Passerby => 'who' in n;

interface Choice { text: string; pick: () => void }

export interface StrollEvents {
  tell(change: Partial<HudState>): void;
  chime(notes: number[]): void;
  /** What she has to spend, and whether she has bought this. */
  money(): number;
  owns(id: WareId): boolean;
  /** Pays for a home. She has enough. */
  buy(id: WareId): void;
  /** Unfolds the map. */
  openMap(): void;
  /** Goes in through a door. Whoever stands there has said yes. */
  go(to: Door): void;
}
export interface PartyEvents {
  /** Whether you have been in to decorate, whether the client has everything they want, and whether you got your money for this party. */
  progress(): { visited: boolean; done: boolean; paid: boolean };
  enter(): void;
  /** Puts everything on the street away, for a new party. */
  startOver(): void;
}

/** Being outdoors, in Happy Town or in New York: walking around, meeting people, and going in through doors. */
export class Stroll {
  readonly walker: Walker;
  /** Everyone else who is out for a walk. */
  readonly crowd: Crowd;
  /** What the client is saying while you talk. */
  line: string | null = null;
  /** They said yes, so they cheer up while you go in. */
  cheered = false;
  /** The door where somebody is talking to her: the zookeeper, the doorman, or whoever sells the map. */
  host: Place | null = null;
  private beenToZoo = false;
  /** She has been asked whether she wants a map. */
  private offered = false;
  private near: Place | Passerby | null = null;
  /** Who she is talking to, or on her way to talk to. They wait for her. */
  private person: Passerby | null = null;
  private choices: Choice[] = [];
  /** Seconds since you started walking in through the gate. */
  private entering: number | null = null;

  /** `party` is the street that a client wants decorated, with its gate. */
  constructor(private readonly town: Outdoors, private readonly party: { level: Level; gate: Pick<TownScene, 'moveGate' | 'setGate'>; on: PartyEvents } | null, private readonly on: StrollEvents, random: () => number = Math.random, camera?: WalkCamera) {
    this.walker = new Walker(town, solidsOf(town, party?.level ?? null), camera);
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
    const { walker, party } = this, { enter } = CONFIG.town;
    if (this.entering === null || !party) {
      walker.step(dt, steps);
      party?.gate.moveGate(0, dt);
      if (!this.busy) this.lookAround();
      return;
    }
    // Walk in through the open gate while the screen fades, then the decorating starts.
    const before = this.entering, now = (this.entering = before + dt), walk = calm ? 0 : enter.walk;
    party.gate.moveGate(1, dt);
    if (before < walk && now >= walk || before === 0 && !walk) this.on.tell({ faded: true });
    if (now > (walk ? 0.25 : 0)) walker.goTo ??= party.level.door.inside;
    walker.step(dt, { forward: 0, side: 0, turn: 0, run: false, edge: 0 }, true);
    if (now < walk + enter.fade) return;
    this.entering = null;
    party.gate.setGate(0);
    party.on.enter();
  }

  private lookAround(): void {
    const [x, z] = this.walker.at, off = (p: Place) => Math.hypot(p.at[0] - x, p.at[1] - z);
    const near = this.town.places.filter((p) => off(p) < p.reach).sort((a, b) => off(a) - off(b))[0] ?? this.someoneNear();
    if (near === this.near) return;
    this.near = near;
    this.on.tell({ near: near && (isPerson(near) ? `Talk to ${near.who.name}` : near.button), nearAlso: (near && !isPerson(near) && near.also?.button) || null });
  }

  /** The closest person in front of her. */
  private someoneNear(): Passerby | null {
    const { at: [x, z], facing } = this.walker, { reach } = CONFIG.town.people, ahead = [Math.sin(facing), Math.cos(facing)];
    const close = this.crowd.people.flatMap((p) => { const dx = p.at[0] - x, dz = p.at[1] - z, far = Math.hypot(dx, dz); return far < reach && dx * ahead[0] + dz * ahead[1] > far * 0.3 ? [{ p, far }] : []; });
    return close.sort((a, b) => a.far - b.far)[0]?.p ?? null;
  }

  /** The button that shows when you are close to a door or a person. */
  act(): void { if (this.near && !this.busy) { if (isPerson(this.near)) this.chat(this.near); else this.use(this.near); } }

  /** The second button, at a place where she can do two things. */
  actAlso(): void { if (this.near && !this.busy && !isPerson(this.near) && this.near.also) { this.walker.stop(); this.on.chime([587, 784]); this.on.go(this.near.also.leads); } }

  /** A click: on a person or a door it takes you there, and anywhere else you walk to that spot. */
  click(from: Vec3, d: Vec3): void {
    const client = this.party?.level.door.client ?? [0, 0, 0], someone = this.pointedAt(from, d);
    this.person = null;
    if (someone) { this.meet(someone.person); return; }
    const place = this.town.places.find((p) => { const c: Vec3 = p.leads.to === 'client' ? [client[0], 0.85, client[2]] : p.facing, q = V.sub(c, from), t = V.dot(q, d); return t > 0 && Math.sqrt(Math.max(0, V.dot(q, q) - t * t)) < (p.leads.to === 'client' ? 0.75 : 1.1); });
    if (place) {
      if (place === this.near) { this.use(place); return; }
      // Where she can do two things, she walks up to it and then chooses.
      this.walker.walkTo(this.spotAt(place), place.also ? null : () => this.use(place));
    } else if (d[1] < -0.02) {
      const t = Math.min(CONFIG.town.clickFar, -from[1] / d[1]);
      this.walker.walkTo([from[0] + d[0] * t, from[2] + d[2] * t]);
    }
  }
  private spotAt(p: Place): [number, number] {
    if (p.leads.to !== 'client' || !this.party) return p.at;
    const { client } = this.party.level.door;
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
    const { leads } = p;
    if (leads.to === 'zoo') { this.tickets(p, leads); return; }
    if (leads.to === 'penthouse') { this.doorman(p, leads); return; }
    if (leads.to === 'map') { this.mapSeller(p); return; }
    if (leads.to !== 'client') { this.walker.meeting = null; this.on.go(leads); return; }
    if (!this.party) return;
    const { level: { client }, on } = this.party, { talk } = client, { visited, done, paid } = on.progress(), go = () => this.goIn();
    if (visited) this.ask(client.name, done ? talk.done : talk.again, [{ text: 'Yes, let’s go in!', pick: go }, ...(paid ? [{ text: 'Let’s have a new party!', pick: () => this.again(client) }] : []), { text: 'Not now', pick: () => this.bye() }]);
    else this.ask(client.name, talk.hello, [{ text: 'Do you want help decorating?', pick: () => this.offer(client) }, { text: 'Bye!', pick: () => this.bye() }]);
  }
  private tickets(p: Place, door: Door): void {
    const { ticket, keeper: { name, says } } = zoo, enough = this.on.money() >= ticket;
    this.host = p;
    const buy = () => { this.beenToZoo = true; this.on.chime([523, 659, 784]); this.bye(); this.on.go(door); };
    this.ask(name, !enough ? says.short : this.beenToZoo ? says.again : says.ticket, [...(enough ? [{ text: `One ticket, please! ($${ticket})`, pick: buy }] : []), { text: enough ? 'Not now' : 'Okay, bye!', pick: () => this.bye() }]);
  }
  private mapSeller(p: Place): void {
    const { id, price, seller: { name, says } } = townMap, short = price - this.on.money(), look = { text: 'Look at the map', pick: () => { this.bye(); this.on.openMap(); } };
    this.host = p;
    this.offered = true;
    if (this.on.owns(id)) { this.ask(name, says.again, [look, { text: 'Bye!', pick: () => this.bye() }]); return; }
    if (short > 0) { this.ask(name, says.short.replace('$$', () => `$${short}`), [{ text: 'Okay, bye!', pick: () => this.bye() }]); return; }
    this.ask(name, says.sale, [{ text: `One map, please! ($${price})`, pick: () => { this.on.buy(id); this.ask(name, says.bought, [look, { text: 'Later', pick: () => this.bye() }]); } }, { text: 'Not now', pick: () => this.bye() }]);
  }
  /** She gets off the bus, and is asked once whether she wants a map, if she can pay for it. */
  offerMap(): void {
    const p = this.town.places.find((q) => q.leads.to === 'map');
    if (p && !this.offered && !this.on.owns(townMap.id) && this.on.money() >= townMap.price) this.use(p);
  }
  /** Sells her the penthouse, and after that lets her up. */
  private doorman(p: Place, door: Door): void {
    const { id, price, doorman: { name, says } } = penthouse, short = price - this.on.money(), up = () => { this.bye(); this.on.go(door); };
    this.host = p;
    if (this.on.owns(id)) { this.ask(name, says.again, [{ text: 'Up to my penthouse!', pick: up }, { text: 'Not now', pick: () => this.bye() }]); return; }
    const buy = () => { this.on.buy(id); this.ask(name, says.bought, [{ text: 'Let’s go up!', pick: up }, { text: 'Later', pick: () => this.bye() }]); };
    if (short > 0) this.ask(name, says.short.replace('$$', () => `$${short}`), [{ text: 'Okay, bye!', pick: () => this.bye() }]);
    else this.ask(name, says.sale, [{ text: `Yes, I’ll buy it! ($${price})`, pick: buy }, { text: 'Not now', pick: () => this.bye() }]);
  }
  private again(client: Client): void {
    this.on.chime([659, 880]);
    this.ask(client.name, client.talk.fresh, [{ text: 'Yes, start over!', pick: () => { this.party?.on.startOver(); this.goIn(); } }, { text: 'Not yet', pick: () => this.bye() }]);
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
  leaveThrough(door: DoorTo): void {
    this.near = null; // so the button comes back when the door is still close
    for (const { leads, at } of this.town.places) if ('out' in leads && leads.to === door.to && (leads.to !== 'shop' || door.to !== 'shop' || leads.shop === door.shop)) { const { out } = leads; this.walker.place(out, Math.atan2(out[0] - at[0], out[1] - at[1])); }
  }
  /** Puts you anywhere, facing this way. */
  arrive(at: [number, number], facing: number): void { this.near = this.person = null; this.walker.place(at, facing); }
  /** Puts you outside the gate, facing town. */
  comeOut(): void {
    if (!this.party) return;
    const { outside, inside } = this.party.level.door;
    this.walker.place(outside, Math.atan2(outside[0] - inside[0], outside[1] - inside[1]));
  }
}
