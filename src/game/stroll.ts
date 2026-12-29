import { CONFIG } from '../config';
import type { Client, Level, Place, Town } from '../data/types';
import { V, type Vec3 } from '../engine/math';
import type { HudState } from './api';
import type { Steps } from './movement';
import { solidsOf } from './solids';
import type { TownScene } from './townScene';
import { Walker } from './walker';

interface Choice { text: string; pick: () => void }

/** Being in town: walking around, meeting people, and going in through doors. */
export class Stroll {
  readonly walker: Walker;
  /** What the client is saying while you talk. */
  line: string | null = null;
  /** They said yes, so they cheer up while you go in. */
  cheered = false;
  private near: Place | null = null;
  private choices: Choice[] = [];
  /** Seconds since you started walking in through the gate. */
  private entering: number | null = null;

  constructor(private readonly town: Town, private readonly level: Level, private readonly scene: TownScene, private readonly on: {
    tell(change: Partial<HudState>): void;
    /** Whether you have been in to decorate, and whether the client has everything they want. */
    progress(): { visited: boolean; done: boolean };
    enter(): void;
    goHome(): void;
    chime(notes: number[]): void;
  }) {
    this.walker = new Walker(town, solidsOf(town, level));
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
    const near = this.town.places.filter((p) => off(p) < p.reach).sort((a, b) => off(a) - off(b))[0] ?? null;
    if (near === this.near) return;
    this.near = near;
    this.on.tell({ near: near?.button ?? null });
  }

  /** The button that shows when you are close to a door or a person. */
  act(): void { if (this.near && !this.busy) this.use(this.near); }

  /** A click: on a person or a door it takes you there, and anywhere else you walk to that spot. */
  click(from: Vec3, d: Vec3): void {
    const { client } = this.level.door;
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
    const { client } = this.level.door, [x, z] = this.walker.at, dx = x - client[0], dz = z - client[2], l = Math.hypot(dx, dz) || 1, far = CONFIG.town.talkFrom;
    return [client[0] + (dx / l) * far, client[2] + (dz / l) * far];
  }

  private use(p: Place): void {
    this.walker.stop();
    this.walker.meeting = p.facing;
    this.on.chime([587, 784]);
    if (p.leads.to === 'home') { this.walker.meeting = null; this.on.goHome(); return; }
    if (p.leads.to === 'soon') { this.ask(p.leads.title, null, [{ text: 'Okay', pick: () => this.bye() }], p.leads.text); return; }
    const { client } = this.level, { talk } = client, { visited, done } = this.on.progress(), go = () => this.goIn();
    if (visited) this.ask(client.name, done ? talk.done : talk.again, [{ text: 'Yes, let’s go in!', pick: go }, { text: 'Not now', pick: () => this.bye() }]);
    else this.ask(client.name, talk.hello, [{ text: 'Do you want help decorating?', pick: () => this.offer(client) }, { text: 'Bye!', pick: () => this.bye() }]);
  }
  private offer(client: Client): void {
    this.on.chime([659, 880]);
    this.cheered = true;
    this.ask(client.name, client.talk.yes, [{ text: 'Let’s go in!', pick: () => this.goIn() }, { text: 'Not yet', pick: () => { this.cheered = false; this.bye(); } }]);
  }

  private ask(title: string, line: string | null, choices: Choice[], text: string | null = null): void {
    this.line = line;
    this.choices = choices;
    this.on.tell({ near: null, talk: { title, text, choices: choices.map((c) => c.text) } });
  }
  answer(n: number): void { this.choices[n]?.pick(); }
  /** Stops talking. The last choice is always the one that says no. */
  bye(): void {
    this.line = null;
    this.choices = [];
    this.walker.meeting = null;
    this.near = null; // so the button comes back while you are still close
    this.on.tell({ talk: null });
  }
  private goIn(): void { this.bye(); this.entering = 0; this.on.chime([523, 659, 784]); }

  /** Puts you in front of your house, facing the road. */
  leaveHome(): void {
    const home = this.town.places.find((p) => p.leads.to === 'home');
    if (home?.leads.to === 'home') { const { out } = home.leads; this.walker.place(out, Math.atan2(out[0] - home.facing[0], out[1] - home.facing[2])); }
  }
  /** Puts you outside the gate, facing town. */
  comeOut(): void {
    const { outside, inside } = this.level.door;
    this.walker.place(outside, Math.atan2(outside[0] - inside[0], outside[1] - inside[1]));
  }
}
