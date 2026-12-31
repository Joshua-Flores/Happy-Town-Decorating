import { Scene } from 'three';
import { CONFIG } from '../config';
import type { Ride } from '../data/busRide';
import { Lights } from '../engine/lights';
import { clamp, M4, type Mat4, type Vec3 } from '../engine/math';
import { MeshBuilder } from '../engine/meshBuilder';
import type { Renderer } from '../engine/renderer';
import { makeModel, Prop, type ModelOptions } from '../engine/toon';
import { townModel } from '../models';
import { BRIDGE, bridgeDeck, bridgeTower, quay, roadSign } from '../models/bridge';
import { buildingTrim, skyline } from '../models/buildings';
import { BUS } from '../models/city';
import { cityGround } from '../models/cityGround';
import { rgb } from '../models/palette';
import { Air, glowOn, wallsOf } from './cityScene';
import type { Controls } from './controls';
import { Player } from './movement';
import type { Night } from './night';
import type { Pet } from './pet';
import { paintedWords } from './signs';
import { placed } from './solids';
import type { TowerGlow } from './towerGlow';

const PI = Math.PI;

/** Riding between Happy Town and New York, on the upper deck of the double-decker. She can look all around while it drives. */
export class BusRide {
  /** She sits still, and only looks. */
  readonly player = new Player({ start: { at: [0, 0], yaw: 0, pitch: 0 }, step: (from) => from });
  /** To New York, or back home. */
  private toCity = true;
  private t = 0;
  private over = false;
  private scene: Scene | null = null;
  private air!: Air;
  private glow: TowerGlow | null = null;
  private readonly lamps: Prop[] = [];
  private lights!: Lights;
  private bus!: Prop;
  private cars: Prop[] = [];

  constructor(private readonly ride: Ride, private readonly renderer: Renderer, private readonly pet: Pet, private readonly on: { /** The bus is there, or she doesn't want to wait for that. */ arrive(toCity: boolean): void }, private readonly night: Night) {}

  /** The road is built the first time she takes the bus. */
  enter(toCity: boolean): void {
    if (!this.scene) this.build((this.scene = new Scene()));
    Object.assign(this, { toCity, t: 0, over: false });
    this.player.restart();
    this.player.view.yaw = toCity ? 0 : PI;
    this.player.view.pitch = 0.05;
    this.sit();
  }
  skip(): void { if (!this.over) { this.over = true; this.on.arrive(this.toCity); } }

  private get long(): number { return this.ride.from - this.ride.to; }
  /** Seconds from start to stop. */
  get seconds(): number { const { speed, ease } = CONFIG.bus; return this.long / speed + ease; }
  /** How far it has come after `t` seconds. It starts and stops slowly. */
  gone(t: number): number {
    const { speed, ease } = CONFIG.bus, all = this.seconds, up = (s: number) => (speed * s * s) / (2 * ease);
    return t <= 0 ? 0 : t >= all ? this.long : t < ease ? up(t) : t > all - ease ? this.long - up(all - t) : up(ease) + (t - ease) * speed;
  }
  /** Where the bus is. Its nose is at +z, so on the way north it is turned around. */
  private get at(): Mat4 { const { ride: { from, to, lane }, toCity } = this, s = this.gone(this.t); return M4.of(M4.move(toCity ? lane : -lane, 0, toCity ? from - s : to + s), M4.ry(toCity ? PI : 0)); }
  private sit(calm = true): void { const { eye, sway } = CONFIG.bus, [x, y, z] = BUS.seat; this.player.view.pos = M4.pt(this.at, [x, y + eye + (calm ? 0 : Math.sin(this.t * sway.speed * 2 * PI) * sway.wide), z]); }

  frame(dt: number, controls: Controls, { paused, calm, canvas }: { paused: boolean; calm: boolean; canvas: HTMLCanvasElement }): void {
    const { player, renderer, pet, ride } = this, scene = this.scene!;
    if (!paused) this.t += dt;
    if (this.t > this.seconds - CONFIG.bus.fade) this.skip();
    player.step(dt, paused ? controls.still : { ...controls.steps(false), forward: 0, side: 0 }, true);
    this.sit(calm);
    canvas.classList.remove('hold', 'over');
    this.bus.setMatrix(this.at);
    // The panda has the seat next to her.
    if (pet.isWithYou) { const [x, y, z] = BUS.beside; pet.pose(scene, M4.pt(this.at, [x, y + 0.36, z]), this.toCity ? PI : 0, true); } else pet.hide();
    const far = ride.from - ride.to + 260, back = this.toCity ? -ride.lane : ride.lane;
    this.cars.forEach((p, i) => { const s = (((ride.cars[i].from + ride.to * -1 + 200 + this.t * CONFIG.city.traffic.speed) % far) + far) % far; p.setMatrix(M4.of(M4.move(back, 0, this.toCity ? ride.to - 200 + s : ride.from + 60 - s), M4.ry(this.toCity ? 0 : PI))); });
    renderer.aim(player.view);
    const { pos, yaw } = player.view, { ahead } = CONFIG.town.shadow;
    // When it is night in New York, it gets dark on the way there, and light again on the way back.
    const { light, night } = CONFIG.city, dark = this.night.on ? (this.toCity ? this.done : 1 - this.done) : 0;
    this.air.around(pos, dark);
    this.lights.blend(light, night.light, dark);
    for (const p of this.lamps) p.dusk(dark);
    this.glow?.show(this.night.design, dark, this.t, calm);
    this.lights.shadowsAround([pos[0] - Math.sin(yaw) * ahead, pos[2] - Math.cos(yaw) * ahead]);
    renderer.show(scene, CONFIG.bus.far);
    renderer.draw();
  }

  // ---------- building it ----------
  private build(scene: Scene): void {
    const { ride, renderer } = this, { water: { from, to, deep }, towers } = ride, { far, haze } = CONFIG.bus, wide = 520;
    const put = (p: Prop, m: Mat4 = M4.id()): Prop => { p.setMatrix(m); scene.add(p); this.lamps.push(p); return p; }, made = (fn: (g: MeshBuilder) => void, o: ModelOptions = {}) => { const g = new MeshBuilder(); fn(g); return makeModel(g, o); };
    this.air = new Air(scene, renderer, haze, far);
    this.glow = glowOn(scene, ride.buildings);
    // Land on both sides of the water, with one road over all of it. Around Happy Town it is green, and in New York it is paved.
    const lane = (z: [number, number]) => ({ deep: 0, areas: [{ x: [-6.6, 6.6] as [number, number], z }] }), sheet = (y: number, z0: number, z1: number, color: string): void => { put(new Prop(made((g) => g.add([[-wide / 2, y, z1], [wide / 2, y, z1], [wide / 2, y, z0], [-wide / 2, y, z0]], [[0, 2, 1], [0, 3, 2]], rgb(color), true), { line: 0, castShadow: false, under: 6 }))); };
    const slab = (z: [number, number], green: boolean) => cityGround({ low: lane(z), squares: [], crossings: [], lawns: green ? [{ x: [-wide / 2, -6.6], z }, { x: [6.6, wide / 2], z }] : [] }, renderer, { z, wide: wide / 2 });
    for (const m of [...slab([from, 90], true), ...slab([-640, to], false)]) put(new Prop(m));
    for (const m of cityGround({ low: lane([to, from]), squares: [], crossings: [], lawns: [] }, renderer, { z: [to, from], wide: BRIDGE.half })) put(new Prop(m));
    sheet(-deep, from + 4, to - 4, '#58B4E0');
    put(new Prop(made((g) => { for (let i = 0; i < 90; i++) { const a = Math.sin(i * 91.7) * 43758.5, b = Math.sin(i * 37.3) * 9134.1, x = (a - Math.floor(a) - 0.5) * 240, z = to + (b - Math.floor(b)) * (from - to); g.box(x, -deep + 0.01, z, 2.2 + (i % 4), 0.02, 0.16, rgb(i % 3 ? '#8FD2EE' : '#D6F1FA')); } }, { line: 0, castShadow: false })));
    put(new Prop(made((g) => { quay(g, from, deep, wide); quay(g, to, deep, wide); })));
    put(new Prop(made((g) => bridgeDeck(g, from, to, towers))));
    const tower = made((g) => bridgeTower(g, deep));
    for (const z of towers) put(new Prop(tower), M4.move(0, 0, z));
    for (const t of ride.things) put(new Prop(townModel(t.build)), placed(t));
    // The city, and more of it behind and beside that.
    const more = skyline({ x: [-190, 190], z: [-620, to - 18] }, (x, z) => Math.abs(x) > 40 && !(Math.abs(x) < 60 && z > to - 26));
    for (const m of [...wallsOf(ride.buildings, renderer), ...wallsOf(more, renderer, { castShadow: false })]) put(new Prop(m));
    for (const b of ride.buildings) put(new Prop(made((g) => buildingTrim(g, b))));
    put(new Prop(made((g) => more.forEach((b) => buildingTrim(g, b, true)), { line: 0, castShadow: false })));
    put(new Prop(made(roadSign)), M4.move(0, 0, ride.sign.at));
    put(paintedWords(renderer, ride.sign.text, 'city', 7.6, 1.8), M4.move(0, 5.5, ride.sign.at + 0.08));
    this.bus = put(new Prop(townModel('doubleDecker')));
    this.cars = ride.cars.map((c) => put(new Prop(townModel(c.kind))));
    this.lights = new Lights(scene, { at: [0, 0, 0] as Vec3, half: 60, tall: 50 }, CONFIG.city.light, 0);
  }
  /** How much of the way is done, from 0 to 1. */
  get done(): number { return clamp(this.gone(this.t) / this.long, 0, 1); }
}
