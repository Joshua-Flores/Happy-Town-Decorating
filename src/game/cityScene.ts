import { Color, Fog, Scene } from 'three';
import { CONFIG } from '../config';
import type { Look } from '../data/looks';
import type { TowerDesign } from '../data/towerLights';
import type { Building, City, FacadeId } from '../data/types';
import { Lights, type Daylight } from '../engine/lights';
import { M4, type Mat4, type Vec3 } from '../engine/math';
import { MeshBuilder } from '../engine/meshBuilder';
import type { Renderer } from '../engine/renderer';
import { Sky } from '../engine/sky';
import { makeModel, Prop, type Model, type ModelOptions } from '../engine/toon';
import { personModel, townModel, skatingModels, walkingModels } from '../models';
import { KID } from '../models/avatar';
import type { Who } from '../models/people';
import { LOOK } from '../engine/surfaces';
import { buildingPlace, buildingTrim, buildingWalls, paintFacade, skyline } from '../models/buildings';
import { fallenLeaves } from '../models/cityParts';
import { richWall } from '../models/richWalls';
import { pigeon, pigeonWing } from '../models/city';
import { cityGround, daySky, nightSky } from '../models/cityGround';
import { hockeyLines } from '../models/rink';
import { around } from '../models/rinkShape';
import { downArrow, gateLeaf, zamboni, zamboniWheel, ZAMBONI } from '../models/zamboni';
import { IceSheet } from './iceSheet';
import type { Zamboni } from './zamboni';
import type { Passerby } from './crowd';
import { CrowdBodies } from './crowdBodies';
import { IceLines } from './iceLines';
import type { Pigeons } from './pigeons';
import { paintedWords, standSigns } from './signs';
import { placed } from './solids';
import { Birds, WalkMark } from './streetLife';
import { TowerGlow } from './towerGlow';
import type { Traffic } from './traffic';
import { Fans } from './fans';
import type { Stance } from './skateStance';
import { SkatingBody } from './skatingBody';
import { WalkingBody } from './walkingBody';
import { outdoorModel } from '../models/outdoors';
import { Meadow, under } from './meadow';
import { solidsOf } from './solids';
import { heightAt } from './walker';

/** The sun over New York. */
export const DAY = ((): Daylight => { const { sun, fill } = CONFIG.city.light, { city } = CONFIG.rich; return LOOK.rich ? { sun: { ...sun, strength: sun.strength * city.sun }, fill: { ...fill, strength: fill.strength * city.fill } } : { sun, fill }; })();
const made = (fn: (g: MeshBuilder) => void, o: ModelOptions = {}): Model => { const g = new MeshBuilder(); g.base = 'paint'; fn(g); return makeModel(g, o); };

/** Where the boards would be, in the middle of the gate for the Zamboni. */
function middleOfGate({ rink, zamboni: { at, facing } }: City): [number, number] { const f = [Math.sin(facing), Math.cos(facing)], edge = around(rink); let best: [number, number] = [0, 0], least = Infinity; for (let i = 0; i < 4000; i++) { const [x, z] = edge(i / 4000, 0.75), p: [number, number] = [x + rink.at[0], z + rink.at[1]], dx = p[0] - at[0], dz = p[1] - at[1], off = Math.abs(dx * f[1] - dz * f[0]); if (dx * f[0] + dz * f[1] > 0 && Math.hypot(dx, dz) < 9 && off < least) { least = off; best = p; } } return best; }

/** Somebody who always stands in the same spot. */
export interface Host { who: Extract<Who, 'doorman' | 'mapSeller'>; at: [number, number]; facing: number; happy: boolean }

/** One thing in the city that never moves. `small` things can't be seen from high up, and `hers` is the top of her own building. */
export interface Piece { model: Model; at: Mat4; small?: true; hers?: true }

const rich = new Map<FacadeId, ReturnType<typeof richWall> & { map: ReturnType<Renderer['texture']> }>();
/** The wall with depth in it, and glass that the sky is mirrored in. */
const deep = (id: FacadeId, renderer: Renderer) => { let w = rich.get(id); if (!w) { const made = richWall(id); rich.set(id, (w = { ...made, map: renderer.texture(made.canvas) })); } return { map: w.map, relief: w.relief }; };
const facades = new Map<string, ReturnType<Renderer['texture']>>();
const facade = (id: FacadeId, renderer: Renderer, dark = false) => { const key = `${id}/${dark}`; let t = facades.get(key); if (!t) facades.set(key, (t = renderer.texture(paintFacade(id, dark)))); return t; };
/** The painted walls of many buildings at once: one model for each kind of wall, so the whole city takes only a few steps to draw. The tallest tower is apart, because at night only her own lights are on there. */
export const wallsOf = (buildings: readonly Building[], renderer: Renderer, o: ModelOptions = {}): Model[] => [false, true].flatMap((spire) => { const some = buildings.filter((b) => (b.top === 'spire') === spire); return [...new Set(some.map((b) => b.facade))].map((id) => made((g) => some.filter((b) => b.facade === id).forEach((b) => buildingWalls(g, b)), { line: 0, ...(LOOK.rich ? deep(id, renderer) : { map: facade(id, renderer) }), ...(!spire && { nightMap: facade(id, renderer, true) }), ...o })); });

const inside = ({ x, z }: { x: [number, number]; z: [number, number] }, a: number, b: number) => a > x[0] && a < x[1] && b > z[0] && b < z[1];
/** Under every tree, and here and there on the sidewalks. */
function leafSpots({ things, edge }: City): { at: [number, number]; reach: number; many: number }[] {
  const { tree, apart, many } = CONFIG.rich.fallen, spots = things.filter((t) => outdoorModel(t.build).solid?.some((s) => s.crown)).map(({ at }) => ({ at, ...tree }));
  for (let x = edge.x[0]; x < edge.x[1]; x += apart) for (let z = edge.z[0]; z < edge.z[1]; z += apart) spots.push({ at: [x, z], reach: apart * 0.7, many });
  return spots;
}
/** How high the ground is where a leaf lies. Not in buildings, and not on the ice. */
const leafGround = (city: City, x: number, z: number): number | null => (city.buildings.some((b) => { const c = Math.cos(b.turn), n = Math.sin(b.turn), dx = x - b.at[0], dz = z - b.at[1]; return Math.abs(c * dx - n * dz) < b.wide / 2 && Math.abs(n * dx + c * dz) < b.deep / 2; }) || Math.hypot(Math.max(0, Math.abs(x - city.rink.at[0]) - 18), z - city.rink.at[1]) < 14 ? null : heightAt(city, [x, z]));

let pieces: Piece[] | null = null;
/** The ground, the buildings and everything on the street. It is made once, because the penthouse looks out over the same city. */
export function cityPieces(city: City, renderer: Renderer): Piece[] {
  if (pieces) return pieces;
  const { skyline: { from, to }, ground } = CONFIG.city, here = M4.id(), { edge } = city, far: Building[] = skyline({ x: [-from - 45, from + 45], z: [-to, to] }, (x, z) => {
    const outside = x < edge.x[0] - 14 || x > edge.x[1] + 14 || z < edge.z[0] - 40 || z > edge.z[1] + 12;
    return outside && !city.low.areas.some((a) => x > a.x[0] - 11 && x < a.x[1] + 11 && z > a.z[0] - 11 && z < a.z[1] + 11) && Math.hypot(x, z - 10) < to;
  });
  return (pieces = [
    ...cityGround(city, renderer, { z: [-ground, ground], wide: ground }).map((model) => ({ model, at: here })),
    ...wallsOf(city.buildings, renderer).map((model) => ({ model, at: here })),
    ...city.buildings.map((b) => ({ model: made((g) => buildingTrim(g, b)), at: here })),
    ...city.buildings.filter((b) => b.top === 'penthouse').map((b) => ({ model: made((g) => buildingTrim(g, b, false, true)), at: here, hers: true as const })),
    ...wallsOf(far, renderer, { castShadow: false }).map((model) => ({ model, at: here })),
    { model: made((g) => far.forEach((b) => buildingTrim(g, b, true)), { line: 0, castShadow: false }), at: here },
    ...(LOOK.rich ? [{ model: made((g) => fallenLeaves(g, leafSpots(city), (x, z) => leafGround(city, x, z), CONFIG.rich.fallen.long), { line: 0, castShadow: false }), at: here, small: true as const }] : []),
    ...city.things.map((t): Piece => { const model = townModel(t.build), { boundingSphere: ball } = model.geometry; return { model, at: M4.of(M4.move(0, heightAt(city, t.at), 0), placed(t)), ...(ball && ball.radius < 1.5 && { small: true as const }) }; }),
  ]);
}

/** The sky and the haze, for wherever New York can be seen: blue by day, and full of stars at night. */
export class Air {
  private readonly day: Sky;
  private readonly night: Sky;
  private readonly fog: Fog;
  private readonly back = new Color();

  constructor(scene: Scene, renderer: Renderer, { near, far }: { near: number; far: number }, reach: number) {
    const { haze, sky, night } = CONFIG.city;
    this.day = new Sky(renderer.texture(daySky(), true), sky, reach - 12);
    this.night = new Sky(renderer.texture(nightSky(), true), night.sky, reach - 12);
    scene.fog = this.fog = new Fog(haze.color, near, far);
    scene.background = this.back;
    for (const s of [this.day, this.night]) { s.setFlash([0, 0, 0]); s.rotation.y = sky.turn; scene.add(s); }
    this.around([0, 0, 0], 0);
  }
  /** `dark` is 0 by day and 1 at night. */
  around(eye: Vec3, dark: number): void {
    const { haze, night } = CONFIG.city;
    for (const s of [this.day, this.night]) s.position.set(...eye);
    this.night.veil(dark);
    this.back.set(haze.color).lerp(new Color(night.haze), dark);
    this.fog.color.copy(this.back);
  }
}

/** The tallest tower, wherever it stands. */
export const glowOn = (scene: Scene, buildings: readonly Building[], from: Mat4 = M4.id()): TowerGlow | null => { const b = buildings.find((t) => t.top === 'spire'); return b ? new TowerGlow(scene, b, M4.of(from, buildingPlace(b))) : null; };

/** Draws New York. */
export class CityScene {
  readonly scene = new Scene();
  private readonly air: Air;
  private readonly glow: TowerGlow | null;
  /** Everything with lamps or windows that light up when it gets dark. */
  private readonly lamps: Prop[] = [];
  private readonly lights: Lights;
  private readonly people: CrowdBodies;
  private readonly birds: Birds;
  private readonly mark: WalkMark;
  private readonly cars: Prop[];
  private readonly pigeons: { body: Prop; wings: Prop[] }[];
  /** You, and what you were wearing when you were drawn. */
  private you: { look: Look; body: WalkingBody } | null = null;
  /** The same on the ice, in white skates. */
  private readonly onIce = new Map<string, { look: Look; body: SkatingBody }>();
  private readonly meadow: Meadow;
  readonly fans: Fans;
  readonly ice: IceLines;
  readonly sheet: IceSheet;
  /** The Zamboni, its wheels, the two halves of its gate, and the arrow over where she has to go. */
  private readonly machine: { body: Prop; wheels: Prop[]; doors: { leaf: Prop; at: Mat4; side: number }[]; arrow: Prop };
  private opened = 0;

  /** The people who always stand in the same spot. */
  private readonly standing: Map<Who, Record<'calm' | 'happy', Prop>>;

  constructor(private readonly city: City, private readonly renderer: Renderer, private readonly traffic: Traffic, private readonly flock: Pigeons) {
    const { scene } = this, { haze, far } = CONFIG.city, stand = (p: Prop, m: Mat4): Prop => { p.setMatrix(m); scene.add(p); this.lamps.push(p); return p; };
    this.air = new Air(scene, renderer, haze, far);
    this.glow = glowOn(scene, city.buildings);
    for (const { model, at } of cityPieces(city, renderer)) stand(new Prop(model), at);
    standSigns(city.signs, renderer, stand);
    for (const n of city.notices) stand(paintedWords(renderer, n.text, n.picture, n.wide, n.wide * 0.255), M4.of(M4.move(...n.at), M4.ry(n.turn)));
    this.ice = new IceLines(scene, renderer, city.rink);
    this.sheet = new IceSheet(scene, renderer, city.rink);
    this.fans = new Fans(scene, city);
    const { gate } = CONFIG.city.zamboni, wheel = made(zamboniWheel), leaf = made(gateLeaf(gate.wide / 2)), { at: [px, pz], facing: way } = city.zamboni, across = [Math.cos(way), -Math.sin(way)], [ex, ez] = middleOfGate(city);
    this.machine = {
      body: stand(new Prop(made(zamboni)), M4.of(M4.move(px, 0, pz), M4.ry(way))), wheels: [0, 1, 2, 3].map(() => stand(new Prop(wheel), M4.id())), arrow: stand(new Prop(made(downArrow, { castShadow: false })), M4.id()),
      doors: [-1, 1].map((side) => ({ side, leaf: stand(new Prop(leaf), M4.id()), at: M4.of(M4.move(ex + across[0] * side * (gate.wide / 2), 0, ez + across[1] * side * (gate.wide / 2)), M4.ry(way + (side > 0 ? Math.PI : 0))) })),
    };
    this.lamps.push(...this.fans.props);
    stand(new Prop(made(hockeyLines, { line: 0, castShadow: false })), M4.move(city.rink.at[0], 0, city.rink.at[1]));
    this.birds = new Birds(city.things, stand);
    const taken = under(solidsOf(city, null));
    this.meadow = new Meadow(scene, { edge: city.edge, roads: [], plazas: [], bare: (x, z) => !city.lawns.some((l) => inside(l, x, z)) || taken(x, z) });
    this.mark = new WalkMark(stand);
    this.people = new CrowdBodies(scene);
    this.standing = new Map((['doorman', 'mapSeller'] as const).map((who) => [who, { calm: stand(new Prop(personModel(who, 'calm')), M4.id()), happy: stand(new Prop(personModel(who, 'happy')), M4.id()) }]));
    this.cars = traffic.cars.map((c) => stand(new Prop(townModel(c.kind)), M4.id()));
    const bird = made(pigeon, { line: CONFIG.outline.person }), wing = made(pigeonWing, { line: CONFIG.outline.person });
    this.pigeons = flock.all.map(() => ({ body: stand(new Prop(bird), M4.id()), wings: [0, 1].map(() => stand(new Prop(wing), M4.id())) }));
    this.lights = new Lights(scene, { at: [0, 0, 0], half: 60, tall: 50 }, DAY, 0);
  }

  draw(eye: Vec3, yaw: number, { her, look, people, lit, hosts, goTo, now, calm, dark, design, stance, friends, cheer, drive }: { /** The Zamboni, whether she drives it, and how much time has passed. */ drive: { it: Zamboni; on: boolean; dt: number }; her: { feet: Vec3; facing: number; walked: number; pace: number }; look: Look; people: Passerby[]; lit: Passerby | null; /** Where the doorman and the map seller stand, where they look, and whether they smile. */ hosts: Host[]; goTo: [number, number] | null; now: number; calm: boolean; /** 0 by day and 1 at night. */ dark: number; design: TowerDesign | null; /** How she stands on the ice, while she is on it. */ stance: Stance | null; /** The other skaters. */ friends: { id: string; look: Look; stance: Stance }[]; /** For how many more seconds everybody in the stands cheers. */ cheer: number }): void {
    const { scene, standing, city } = this, { step: stride, shadow: { ahead }, walk } = CONFIG.town, { size, fly, peck } = CONFIG.city.pigeons;
    if (this.you?.look !== look) { this.you?.body.dispose(); this.you = { look, body: new WalkingBody(scene, walkingModels(look), KID) }; }
    this.you!.body.show(her.feet, her.facing, her.walked, her.pace / walk, now, calm, stride);
    this.you!.body.visible = !stance;
    this.drive(drive, now, calm);
    this.skate('her', stance, look);
    for (const f of friends) this.skate(f.id, f.stance, f.look);
    this.fans.live(cheer, now, calm);
    this.people.show(people, lit, eye, now, calm);
    for (const { who, at, facing, happy } of hosts) for (const mood of ['calm', 'happy'] as const) { const p = standing.get(who)![mood]; p.visible = (mood === 'happy') === happy; p.setMatrix(M4.of(M4.move(at[0], 0, at[1]), M4.ry(facing))); }
    this.traffic.cars.forEach((c, i) => { const { at, facing } = c.place; this.cars[i].setMatrix(M4.of(M4.move(at[0], -city.low.deep, at[1]), M4.ry(facing))); });
    this.flock.all.forEach((p, i) => {
      const { body, wings } = this.pigeons[i], up = !!p.flight && p.flight.t > 0, beat = (now / peck.every + i * 0.37) % 1, down = !up && !calm && beat < 0.3 ? Math.abs(Math.sin((beat / 0.3) * Math.PI * 2)) * peck.deep : 0;
      const m = M4.of(M4.move(...p.feet), M4.ry(p.facing), M4.scale(size), M4.rx(up ? -0.15 : down));
      body.setMatrix(m);
      wings.forEach((w, k) => { w.visible = up; if (up) w.setMatrix(M4.of(m, M4.move((k ? 1 : -1) * 0.05, 0.18, 0), M4.scale(k ? 1 : -1, 1, 1), M4.rz(calm ? 0.2 : Math.sin(now * fly.flap + i) * 0.9))); });
    });
    this.birds.live(now, calm);
    this.mark.show(goTo, goTo ? (stance ? CONFIG.city.skating.lines.y : heightAt(city, goTo)) : 0, now, calm);
    this.air.around(eye, dark);
    this.meadow.around(her.feet);
    this.lights.blend(DAY, CONFIG.city.night.light, dark);
    for (const p of this.lamps) p.dusk(dark);
    this.ice.dim(dark);
    this.sheet.dim(dark);
    this.glow?.show(design, dark, now, calm);
    this.lights.shadowsAround([eye[0] - Math.sin(yaw) * ahead, eye[2] - Math.cos(yaw) * ahead]);
    this.renderer.show(scene, CONFIG.city.far);
    this.renderer.draw();
  }

  /** The Zamboni, with her on it when she drives. */
  private drive({ it, on, dt }: { it: Zamboni; on: boolean; dt: number }, now: number, calm: boolean): void {
    const { body, wheels, doors, arrow } = this.machine, { doors: { open, ease }, hands, arrow: { high, hop, speed } } = CONFIG.city.zamboni, { at, tip } = it.stands, { wheel: { r, front, back }, seat } = ZAMBONI;
    const m = M4.of(M4.move(...at), M4.ry(it.facing), M4.rx(tip));
    body.setMatrix(m);
    wheels.forEach((w, i) => { const { x, z } = i < 2 ? front : back; w.setMatrix(M4.of(m, M4.move(i % 2 ? x : -x, r, z), M4.ry(i < 2 ? it.steer : 0), M4.rx(it.rolled / r))); });
    this.opened += ((on ? 1 : 0) - this.opened) * (calm ? 1 : 1 - Math.exp(-dt * ease));
    for (const { leaf, at: hinge, side } of doors) leaf.setMatrix(M4.of(hinge, M4.ry(-side * open * this.opened)));
    const { target } = it;
    arrow.visible = on && !!target;
    if (target) arrow.setMatrix(M4.of(M4.move(target[0], high + (calm ? 0 : Math.abs(Math.sin(now * speed)) * hop), target[1]), M4.ry(calm ? 0 : now * 1.6)));
    if (!on) return;
    const turn = it.steer * 0.5;
    this.you!.body.pose(M4.pt(m, [seat[0], seat[1] - KID.hip[1] + 0.1, seat[2]]), it.facing, { lean: 0.06, legs: [-1.42, -1.42], arms: [-0.12, -0.12], reach: [hands + turn, hands - turn] });
  }

  /** Somebody on the ice. */
  private skate(id: string, stance: Stance | null, look: Look): void {
    let one = this.onIce.get(id);
    if (!stance) { if (one) one.body.visible = false; return; }
    if (one?.look !== look) { one?.body.dispose(); this.onIce.set(id, (one = { look, body: new SkatingBody(this.scene, skatingModels(look)) })); }
    one.body.show(stance);
  }
}
