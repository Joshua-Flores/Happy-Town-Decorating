import type { Object3D } from 'three';
import { CONFIG } from '../config';
import { mendName, surprisePanda, type MyPanda, type PandaLook, type PandaPart } from '../data/panda';
import { V, type Vec3 } from '../engine/math';
import type { View } from '../engine/renderer';
import type { HudState, PandaState } from './api';
import type { HouseSite } from './houseSite';
import { Panda, posed, type Leader, type PandaGround } from './panda';
import { PandaProps } from './pandaProps';
import { loadPanda, savePanda } from './save';

/** Your panda, as the rest of the game sees it: its name and looks, whether it is with you, and what you can do with it. */
export class Pet {
  readonly panda = new Panda();
  private readonly mine: MyPanda = loadPanda();
  private readonly props: PandaProps;
  private picked = false;
  private told = '';

  constructor(private readonly on: { tell(change: Partial<HudState>): void; notes(notes: number[]): void }) { this.props = new PandaProps(this.mine.look); }

  get state(): PandaState { const { look, name, met, out } = this.mine; return { look, name, met, out, asleep: this.panda.mode === 'sleep', picked: this.picked }; }
  get name(): string { return this.mine.name; }
  get met(): boolean { return this.mine.met; }
  get isPicked(): boolean { return this.picked; }
  /** It goes along to the party, and into the photo. */
  get isWithYou(): boolean { return this.mine.out && !this.panda.gone; }
  private tell(): void { const { state } = this, now = JSON.stringify(state); if (now !== this.told) { this.told = now; this.on.tell({ panda: state }); } }
  private save(): void { savePanda(this.mine); this.tell(); }

  // ---------- coming along ----------
  /** She has just arrived somewhere. At home it is always there; anywhere else only when it is with her. */
  arrive(her: Leader, ground: PandaGround, home: { site: HouseSite; at: [number, number]; facing: number } | null): void {
    this.pick(false);
    if (this.mine.out) this.panda.join(her, ground);
    else if (home) this.panda.place(home.site.clearSpot([home.at[0], 0, home.at[1]]), home.facing, 'wait');
    else this.panda.gone = true;
    this.tell();
  }
  step(dt: number, her: Leader, ground: PandaGround, home: HouseSite | null): void {
    this.panda.step(dt, her, ground, home);
    if (this.panda.gone && this.picked) this.pick(false);
  }

  // ---------- pointing at it ----------
  /** How far away it is in that direction, or null. */
  hit({ pos }: View, d: Vec3): number | null {
    const { panda } = this;
    if (panda.gone || panda.mode === 'leave') return null;
    const { posture, facing } = { posture: panda.figure(true).posture, facing: panda.facing }, k = CONFIG.panda.size, [hy, hz] = posture.head;
    const balls: [number, number, number][] = [[posture.y * k, posture.z * k, 0.36], [hy * k, hz * k, 0.3]]; // height, forward, size
    const hits = balls.flatMap(([y, z, r]) => { const c: Vec3 = [panda.at[0] + Math.sin(facing) * z, panda.at[1] + y, panda.at[2] + Math.cos(facing) * z], q = V.sub(c, pos), t = V.dot(q, d); return t > 0 && V.dot(q, q) - t * t < r * r ? [t] : []; });
    return hits.length ? Math.min(...hits) : null;
  }
  pick(on: boolean): void { if (this.picked === on) return; this.picked = on; if (on) this.on.notes([620, 780]); this.tell(); }
  /** Points over and under it, for the buttons. */
  get ends(): [Vec3, Vec3] { const { at } = this.panda, high = this.panda.asleep ? 0.6 : 1.15; return [[at[0], at[1] + high, at[2]], at]; }

  // ---------- what you can do ----------
  cuddle(): void { this.panda.cuddle(); this.on.notes([523, 659, 880]); }
  feed(): void { this.panda.feed(); this.on.notes([392, 494]); this.tell(); }
  sleep(): void { this.panda.sleep(); this.pick(false); this.on.notes([523, 440, 349]); this.tell(); }
  /** She goes to sleep herself, so it does too, without a tune of its own. */
  rest(): void { this.pick(false); if (!this.met || this.panda.gone || this.panda.mode === 'sleep') return; this.panda.sleep(); this.tell(); }
  /** It is morning. If it goes where she goes, it comes back to her, `to` there. */
  rise(to: Vec3): void { if (this.panda.mode !== 'sleep') return; this.panda.wake(this.mine.out); if (this.mine.out) this.panda.comeTo(to); this.tell(); }
  wake(): void { this.panda.wake(this.mine.out); this.on.notes([440, 587]); this.tell(); }
  follow(): void { this.mine.out = true; this.panda.follow(); this.on.notes([587, 784]); this.save(); }
  /** At home it stays there. Anywhere else it walks off, and will be waiting at home. */
  goHome(to: [number, number] | null): void {
    this.mine.out = false;
    if (to) { this.panda.leave(to); this.pick(false); } else this.panda.stay();
    this.on.notes([784, 587]);
    this.save();
  }
  /** Leaving the house while it sleeps lets it sleep. */
  leaving(): void { this.pick(false); if (this.panda.mode === 'sleep') { this.mine.out = false; this.save(); } }

  // ---------- its looks ----------
  setPart(part: PandaPart, id: string): void { this.wear({ ...this.mine.look, [part]: id } as PandaLook); }
  surprise(): void { this.wear(surprisePanda()); }
  private wear(look: PandaLook): void { this.mine.look = look; this.props.wear(look); this.save(); }
  setName(name: string): void { this.mine.name = mendName(name); this.save(); }
  /** The first time, that is when it becomes yours and starts to follow you. */
  made(): void { this.pick(false); if (!this.mine.met) { this.mine.met = true; this.follow(); } this.panda.cheer(2.5); this.save(); }

  // ---------- drawing ----------
  hide(): void { this.props.hide(); }
  draw(scene: Object3D, { pos, yaw }: View, calm: boolean, lit: boolean): void {
    const { panda } = this, f = panda.figure(calm), close = Math.hypot(pos[0] - f.at[0], pos[2] - f.at[2]) < CONFIG.panda.hide && Math.abs(pos[1] - f.at[1]) < 2;
    if (panda.gone || close) { this.props.hide(); return; }
    this.props.show(scene, f, yaw);
    this.props.highlight(lit || this.picked);
  }
  /** Sitting still, while you change how it looks or for the photo. */
  pose(scene: Object3D, at: Vec3, facing: number, happy: boolean, size?: number): void { this.props.show(scene, posed(at, facing, 'sit', happy ? 'joy' : 'calm', size), 0); this.props.highlight(false); }
}
