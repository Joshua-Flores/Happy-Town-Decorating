import { CONFIG } from '../config';
import type { Look } from '../data/looks';
import type { Surface } from '../data/sounds';
import { townMap } from '../data/maps';
import type { City, Place, Solid } from '../data/types';
import { M4, type Vec3 } from '../engine/math';
import type { Renderer, View } from '../engine/renderer';
import { GROWN_UP } from '../models/avatar';
import type { Bubble } from './api';
import { together, type Heard } from './around';
import { CityScene, type Host } from './cityScene';
import type { Night } from './night';
import { RinkFriends } from './rinkFriends';
import { partsOf, Skater } from './skater';
import { stanceOf, type Stance } from './skateStance';
import type { TowerDesign } from '../data/towerLights';
import type { Steps } from './movement';
import type { Controls } from './controls';
import type { Passerby } from './crowd';
import type { Leader, PandaGround } from './panda';
import type { Pet } from './pet';
import { Pigeons } from './pigeons';
import { Stroll, type StrollEvents } from './stroll';
import { Traffic } from './traffic';
import { Zamboni } from './zamboni';
import { WASHER, ZAMBONI } from '../models/zamboni';
import { heightAt } from './walker';

/** The ice is a little higher than the ground next to it. */
const lower = (s: Stance): Stance => { const down = (m: Stance['trunk']) => M4.of(M4.move(0, -CONFIG.city.skating.ice + 0.01, 0), m); return { trunk: down(s.trunk), arms: s.arms.map(down), thighs: s.thighs.map(down), shins: s.shins.map(down), feet: s.feet.map(down), marks: [], stars: null }; };

/** Being in New York: walking around, meeting people, and everything that moves there. */
export class CityVisit {
  readonly stroll: Stroll;
  readonly traffic: Traffic;
  readonly pigeons: Pigeons;
  view: View;
  /** While she is on the ice. */
  skater: Skater | null = null;
  private stance: Stance | null = null;
  readonly friends: RinkFriends;
  /** It is always there, and `driving` is while she is on it. */
  readonly zamboni: Zamboni;
  driving = false;
  /** The other skaters while they wait for clean ice. */
  private readonly waiting: Skater[];
  private stances: { id: string; look: Look; stance: Stance }[] = [];
  /** For how many more seconds everybody in the stands cheers. */
  private cheer = 0;
  private scene: CityScene | null = null;
  private readonly trees: [number, number][];

  constructor(readonly city: City, private readonly renderer: Renderer, private readonly pet: Pet, private readonly on: StrollEvents, private readonly night: Night, /** The ice is clean and the Zamboni is parked. */ private readonly worked: () => void = () => {}, random: () => number = Math.random) {
    this.traffic = new Traffic(city);
    this.friends = new RinkFriends(city.rink, random);
    this.zamboni = new Zamboni(city.rink, city.zamboni);
    this.waiting = CONFIG.city.zamboni.waiting.map(([x, z]) => new Skater(city.rink, [city.rink.at[0] + x, city.rink.at[1] + z], 0));
    this.stroll = new Stroll(city, null, on, random, CONFIG.city.camera);
    this.stroll.crowd.carAt = (spot) => this.traffic.at(spot);
    this.pigeons = new Pigeons(city.pigeons, (to, from) => this.stroll.walker.bump(to, from), random);
    this.trees = city.things.flatMap((t) => (t.birds ? [t.at] : []));
    this.view = this.stroll.walker.view(0);
  }

  /** The city is built the first time she comes. */
  enter(): void {
    this.scene ??= new CityScene(this.city, this.renderer, this.traffic, this.pigeons);
    this.pet.arrive(this.her, this.ground, null);
    this.view = this.stroll.walker.view(0);
  }
  /** Onto the ice, a few meters inside the gate so that the boards aren't in the picture, and off it again. */
  startSkating(): void { const { at, half } = this.city.rink, { walker } = this.stroll; walker.place([at[0], at[1] - half[1] + CONFIG.city.skating.start], 0); this.skater = new Skater(this.city.rink, walker.at, walker.facing); this.stance = stanceOf(this.skater, false); this.scene!.ice.lift('her'); this.scene!.sheet.visible = false; this.view = walker.view(0); }
  stopSkating(): void { this.skater = this.stance = null; this.stroll.leaveThrough({ to: 'rink' }); this.scene!.sheet.visible = this.zamboni.halfway; }
  /** A click on the ice: she glides there. */
  glide(from: Vec3, d: Vec3): void { if (d[1] < -0.02) { const t = Math.min(CONFIG.city.skating.reach, (0.1 - from[1]) / d[1]); this.skater?.glideTo([from[0] + d[0] * t, from[2] + d[2] * t]); } }
  private skate(dt: number, { forward, side, turn }: Steps, calm: boolean): void {
    const skater = this.skater!, { walker } = this.stroll, sin = Math.sin(walker.yaw), cos = Math.cos(walker.yaw);
    const before = skater.trick, was = before?.t ?? 0, fell = !!skater.fall;
    skater.step(dt, forward || side ? [-sin * forward + cos * side, -cos * forward - sin * side] : null);
    walker.glide(dt, skater.at, skater.facing, Math.min(1, skater.speed / 2), turn);
    this.stance = stanceOf(skater, calm);
    this.scene!.ice.draw('her', this.stance.marks);
    // They cheer for every trick, and most of all when she gets up again.
    if ((before && was < partsOf(before.is).main && before.t >= partsOf(before.is).main) || (fell && !skater.fall)) this.cheer = CONFIG.city.fans.clap;
  }
  /** Onto the Zamboni. If she stopped halfway, what she cleaned is still clean. */
  startDriving(): void {
    const { zamboni, stroll: { walker } } = this, { ice, sheet } = this.scene!, fresh = !zamboni.halfway;
    zamboni.start();
    ice.clear();
    if (fresh) sheet.soil();
    sheet.visible = true;
    this.driving = true;
    walker.place(zamboni.at, zamboni.facing); walker.pitch = CONFIG.city.zamboni.camera.pitch;
    this.view = walker.view(9, CONFIG.city.zamboni.camera);
    this.told = '';
  }
  /** She hops off and looks back at it, with the ice behind it. */
  stopDriving(): void {
    const { walker } = this.stroll, { at } = this.city.zamboni;
    this.driving = false; this.zamboni.rest(); this.stroll.leaveThrough({ to: 'zamboni' });
    walker.parked = [this.parked]; walker.place(walker.at, Math.atan2(at[0] - walker.at[0], at[1] - walker.at[1])); this.view = walker.view(0);
    this.scene!.sheet.visible = this.zamboni.halfway; this.pet.arrive(this.her, this.ground, null);
  }
  driveTo(from: Vec3, d: Vec3): void { if (d[1] < -0.02) { const t = Math.min(CONFIG.city.zamboni.reach, (0.1 - from[1]) / d[1]); this.zamboni.driveTo([from[0] + d[0] * t, from[2] + d[2] * t]); } }
  /** How hard its motor works, from 0 when it stands still to 1 at full speed. Null when it is off: nobody drives it, or it is parked and the job is done. */
  motor: number | null = null;
  /** What the screen was told last. */
  private told = '';
  private drive(dt: number, { forward, side, turn }: Steps): void {
    const { zamboni, on } = this, { walker } = this.stroll, { sheet } = this.scene!, sin = Math.sin(walker.yaw), cos = Math.cos(walker.yaw), before = zamboni.step, dirty = zamboni.ice.left;
    const thin = zamboni.move(dt, forward || side ? [-sin * forward + cos * side, -cos * forward - sin * side] : null), { step, ice } = zamboni;
    // The camera stays where it is while she drives towards it, or she would go around in circles.
    walker.glide(dt, zamboni.at, zamboni.facing, zamboni.speed > 0 && forward >= 0 ? Math.min(1, zamboni.speed / 2) : 0, turn);
    if (dirty) { sheet.sweep(zamboni.at, zamboni.facing, thin); if (!ice.left) sheet.finish(); }
    const news = `${step} ${ice.done}`;
    if (news !== this.told) { this.told = news; on.tell({ driving: { step, clean: ice.done }, ...(step === 'paid' && { near: null }) }); }
    if (step === before) return;
    if (step === 'park') { this.cheer = CONFIG.city.fans.clap; on.chime([523, 659, 784]); }
    if (step === 'paid') { this.cheer = CONFIG.city.fans.clap * 1.6; this.worked(); }
  }
  /** Just after she has lit the tower, she stands at the park, where she can see all of it. */
  admire(): void { const { walker } = this.stroll, { at, pitch } = CONFIG.city.night.after; this.stroll.leaveThrough({ to: 'tower' }); walker.place(at, Math.PI); walker.pitch = pitch; this.view = walker.view(0); }

  /** For the panda to walk on. */
  readonly ground: PandaGround = { step: (from, to) => { const p = this.stroll.walker.bump(to, [from[0], from[2]]); return [p[0], heightAt(this.city, p), p[1]]; } };
  get her(): Leader { const { walker } = this.stroll; if (this.skater || this.driving) { const { at } = this.city.places.find((p) => p.leads.to === (this.driving ? 'zamboni' : 'rink'))!; return { at: [at[0], 0, at[1]], yaw: Math.PI, inside: false }; } return { at: walker.feet, yaw: walker.facing + Math.PI, inside: false }; }
  /** What she walks on. */
  get underfoot(): Surface { const [x, z] = this.stroll.walker.at; return this.city.lawns.some((a) => x > a.x[0] && x < a.x[1] && z > a.z[0] && z < a.z[1]) ? 'grass' : 'stone'; }
  /** The birds in the park. */
  get birds(): Heard { return together(this.trees, this.stroll.walker.at, CONFIG.sound.around.birds); }

  /** `lit` is whoever the mouse is on. */
  frame(dt: number, controls: Controls, { paused, calm, canvas, look, now, pointed, lights }: { paused: boolean; calm: boolean; canvas: HTMLCanvasElement; look: Look; now: number; /** Worked out once the camera has moved. */ pointed: () => { panda: boolean; person: Passerby | null }; /** What the tower looks like while she is choosing. */ lights: TowerDesign | null }): Bubble {
    const { stroll, traffic, pigeons, pet, renderer, city } = this, { walker, crowd } = stroll, { panda } = pet, on = paused ? 0 : dt, { town } = CONFIG;
    walker.moving = traffic.solids; walker.parked = this.driving ? [] : [this.parked];
    this.night.step(dt, calm, lights ? true : this.night.on);
    if (!paused) { if (this.driving) this.drive(dt, controls.steps(false)); else if (this.skater) this.skate(dt, controls.steps(false), calm); else stroll.step(dt, stroll.busy ? controls.still : controls.steps(false), calm); }
    this.motor = !this.driving || this.zamboni.step === 'paid' ? null : paused ? 0 : Math.min(1, Math.abs(this.zamboni.speed) / CONFIG.city.zamboni.speed.top);
    this.cheer -= on;
    if (on && !this.driving && (this.skater || Math.hypot(walker.at[0] - city.rink.at[0], walker.at[1] - city.rink.at[1]) < CONFIG.city.haze.far)) this.friends.step(on, this.skater);
    if (this.skater && !paused) this.stance = stanceOf(this.skater, calm);
    this.stances = this.friends.all.map(({ who, skater }, i) => ({ id: who.id, look: who.look, stance: this.driving ? lower(stanceOf(this.waiting[i], calm)) : stanceOf(skater, calm) }));
    if (on && !this.driving) { this.scene!.ice.fade(on); for (const f of this.stances) this.scene!.ice.draw(f.id, f.stance.marks); }
    this.view = lights ? this.towerView(canvas.clientWidth / canvas.clientHeight) : walker.view(dt, this.driving ? CONFIG.city.zamboni.camera : undefined);
    renderer.aim(this.view);
    const { panda: friend, person } = this.driving ? { panda: false, person: null } : pointed(), pets: [number, number][] = panda.gone ? [] : [[panda.at[0], panda.at[2]]];
    canvas.classList.remove('hold');
    canvas.classList.toggle('over', friend || !!person);
    pet.step(on, this.her, this.ground, null);
    // The panda rides along, on top of the snow.
    if (this.driving && pet.isWithYou) { const { at, tip } = this.zamboni.stands, { facing } = this.zamboni; pet.pose(this.scene!.scene, M4.pt(M4.of(M4.move(...at), M4.ry(facing), M4.rx(tip)), ZAMBONI.panda), facing, true); } else pet.draw(this.scene!.scene, this.view, calm, friend);
    stroll.stepCrowd(on, pets.map((at) => ({ at })));
    traffic.step(on, [walker.at, ...pets, ...crowd.people.map((p) => p.at)]);
    pigeons.step(on, [walker.at, ...pets]);

    // The doorman and the map seller look at her when she is close, and at the street otherwise.
    const { feet } = walker, close = (p: Place) => Math.hypot(feet[0] - p.facing[0], feet[2] - p.facing[2]) < town.hearFrom;
    const hosts = city.places.flatMap((p): Host[] => { const { leads: { to }, facing: [x, , z], at } = p; return to !== 'penthouse' && to !== 'map' ? [] : [{ who: to === 'map' ? 'mapSeller' : 'doorman', at: [x, z], facing: close(p) ? Math.atan2(feet[0] - x, feet[2] - z) : Math.atan2(at[0] - x, at[1] - z), happy: close(p) && stroll.host !== p }]; });
    this.scene!.draw(this.view.pos, this.view.yaw, { her: { feet, facing: walker.facing, walked: walker.walked, pace: walker.pace }, look, people: crowd.people, lit: person, hosts, drive: { it: this.zamboni, on: this.driving, dt: on }, goTo: paused || stroll.busy ? null : this.driving ? this.zamboni.goTo : this.skater ? this.skater.goTo : walker.goTo, now, calm, dark: this.night.level, design: lights ?? (this.night.lit ? this.night.design : null), stance: this.stance, friends: this.stances, cheer: this.cheer });
    const { speaker } = stroll, { bubble } = town.people, over: Vec3 | null = speaker ? [speaker.at[0], speaker.height + speaker.high + bubble, speaker.at[1]] : stroll.host ? [stroll.host.facing[0], GROWN_UP.high + bubble + 0.1, stroll.host.facing[2]] : null;
    const { talking } = this.friends;
    if (talking && this.skater && talking.left < CONFIG.city.skating.fall.says - 1.6) return { text: talking.line, at: renderer.toScreen([talking.friend.skater.at[0], GROWN_UP.high, talking.friend.skater.at[1]]) };
    // Until she has a map, she hears that there is one.
    const seller = this.skater || this.driving || stroll.busy || this.on.owns(townMap.id) ? undefined : city.places.find((p) => p.leads.to === 'map' && close(p));
    if (seller) return { text: townMap.seller.says.waiting, at: renderer.toScreen([seller.facing[0], GROWN_UP.high + bubble + 0.1, seller.facing[2]]) };
    return { text: stroll.line ?? '', at: over && renderer.toScreen(over) };
  }

  /** Nobody can walk through the Zamboni where it is parked. */
  private get parked(): Solid { const { at, facing } = this.city.zamboni; return { at, half: [WASHER.half, -WASHER.from], high: 2, turn: facing }; }

  /** From up in the air above the square, with the tower to the left of the choices. */
  private towerView(aspect: number): View {
    const { pos, pitch, fov, across } = CONFIG.city.night.tower.view, wide = Math.max(1, 1.5 / aspect);
    return { pos: [pos[0], pos[1], pos[2]], pitch, fov: Math.min(1.5, fov * Math.sqrt(wide)), yaw: -Math.atan((1 - across * 2) * Math.tan(fov / 2) * aspect) };
  }
}
