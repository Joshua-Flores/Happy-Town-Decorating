import { Scene } from 'three';
import { CONFIG } from '../config';
import type { AnimalId } from '../data/zoo';
import { Lights } from '../engine/lights';
import { M4, type Mat4, type Vec3 } from '../engine/math';
import { MeshBuilder } from '../engine/meshBuilder';
import type { Renderer } from '../engine/renderer';
import { makeModel, Prop, type ModelOptions } from '../engine/toon';
import { animalModels, animalPictureModel, personModel, townModel, zooModel } from '../models';
import { animalJoints, headOf, holdsIn } from '../models/animals';
import { townGround } from '../models/ground';
import { fence, GATE, HOME_SIGN, homeFloor, homeSign, poolEdge, zooGate } from '../models/zooThings';
import type { Passerby } from './crowd';
import { CrowdBodies } from './crowdBodies';
import { Meadow, under } from './meadow';
import { paintedWords, standSigns } from './signs';
import { drawn, type Critter, type HomeLife } from './zooAnimals';
import type { ZooSite } from './zooSite';
import type { Day } from './day';
import { TownAir } from './townAir';

const rnd = (n: number) => { const v = Math.sin(n * 12.9898) * 43758.5; return v - Math.floor(v); };

/** One animal in the scene. */
class AnimalBody {
  private readonly body: Prop;
  private readonly heads: { awake: Prop; asleep: Prop };
  private readonly limbs: Prop[];
  private readonly tail: Prop | null;
  private readonly holds: Prop | null;
  private readonly all: Prop[];

  constructor(scene: Scene, private readonly animal: Critter, private readonly home: Mat4) {
    const m = animalModels(animal.id, animal.other);
    this.body = new Prop(m.body); this.heads = { awake: new Prop(m.awake), asleep: new Prop(m.asleep) }; this.limbs = m.limbs.map((l) => new Prop(l));
    this.tail = m.tail && new Prop(m.tail); this.holds = m.holds && new Prop(m.holds);
    this.all = [this.body, this.heads.awake, this.heads.asleep, ...this.limbs, ...(this.tail ? [this.tail] : []), ...(this.holds ? [this.holds] : [])];
    scene.add(...this.all);
  }

  show(now: number, calm: boolean, lit: boolean): void {
    const { animal: a } = this, d = drawn(a, now, calm), j = animalJoints(a.id, d.stance, d.moves);
    const all = M4.of(this.home, M4.move(...d.at), M4.ry(d.facing), M4.rx(d.sway), M4.rz(d.roll), M4.scale(a.size)), put = (p: Prop, m: Mat4) => p.setMatrix(M4.mul(all, m));
    put(this.body, M4.mul(j.body, M4.scale(1 + d.breath, 1 + d.breath, 1)));
    put(this.heads.awake, j.head); put(this.heads.asleep, j.head);
    this.heads.awake.visible = !d.asleep; this.heads.asleep.visible = d.asleep;
    this.limbs.forEach((p, i) => put(p, j.limbs[i]));
    if (this.tail) put(this.tail, j.tail!);
    if (this.holds) { put(this.holds, j.holds!); this.holds.visible = holdsIn(a.id, a.pose) && a.doing > 1; }
    this.all.forEach((p) => p.highlight(lit));
  }
}
/** The middle of an animal, for pointing at it. */
export const middleOf = (a: Critter, home: Mat4): Vec3 => M4.pt(home, [a.at[0], a.at[1] + (a.stance.y + (a.stance.roll > 1 ? 0 : headOf(a.id)[1] * 0.5)) * a.size, a.at[2]]);

/** Draws the zoo. */
export class ZooScene {
  readonly scene = new Scene();
  private readonly air: TownAir;
  private readonly meadow: Meadow;
  private readonly lights: Lights;
  private readonly animals: { body: AnimalBody; id: AnimalId }[];
  private readonly signs: { id: AnimalId; prop: Prop }[] = [];
  private readonly people: CrowdBodies;
  private readonly keeper: { calm: Prop; happy: Prop };

  constructor(private readonly site: ZooSite, lives: HomeLife[], sky: string, private readonly renderer: Renderer, private readonly day: Day) {
    const { scene } = this, { zoo } = site;
    scene.fog = renderer.scene.fog;
    const put = (p: Prop, m: Mat4): Prop => { p.setMatrix(m); scene.add(p); return p; }, made = (fn: (g: MeshBuilder) => void, o: ModelOptions = {}) => { const g = new MeshBuilder(); fn(g); return new Prop(makeModel(g, o)); };
    const where = ({ at: [x, z], turn = 0, scale = 1 }: { at: [number, number]; turn?: number; scale?: number }) => M4.of(M4.move(x, 0, z), M4.ry(turn), M4.scale(scale));
    const homes = under(site.homes.map(({ m }) => ({ at: [m[12], m[14]], half: zoo.homeHalf, turn: Math.atan2(m[8], m[0]), high: 0 }))), land = { edge: { x: [-zoo.r, zoo.r] as [number, number], z: [-zoo.r, zoo.r] as [number, number] }, roads: zoo.roads, plazas: zoo.plazas };
    scene.add(...townGround(land, renderer, homes));
    this.meadow = new Meadow(scene, { ...land, bare: homes });
    for (const t of zoo.things) put(new Prop(zooModel(t.build)), where(t));
    for (const { home, m, sign } of site.homes) {
      const half = zoo.homeHalf;
      put(made((g) => homeFloor(g, half, home.floor, home.pool), { line: 0, castShadow: false }), m);
      if (home.pool) put(made((g) => poolEdge(g, home.pool!.half, home.floor)), M4.of(m, M4.move(home.pool.at[0], 0, home.pool.at[1])));
      put(made((g) => fence(g, half, home.fence)), m);
      for (const t of home.things) put(new Prop(zooModel(t.build)), M4.of(m, where(t)));
      // The sign stands turned towards the path.
      const at = M4.of(M4.move(sign[0], 0, sign[1]), M4.ry(Math.atan2(-sign[0], -sign[1]) + (home.inside ? Math.PI : 0)));
      const board = put(made((g) => homeSign(g, home.fence)), at);
      put(paintedWords(renderer, home.name, 'zoo', HOME_SIGN.wide, HOME_SIGN.high), M4.of(at, M4.move(0, HOME_SIGN.at, 0), M4.rx(HOME_SIGN.tilt), M4.move(0, 0, 0.004)));
      this.signs.push({ id: home.animal, prop: board });
    }
    standSigns(zoo.signs, renderer, put);
    put(made((g) => zooGate(g, false)), M4.of(M4.move(0, 0, zoo.exit.z + 0.4), M4.ry(Math.PI)));
    put(paintedWords(renderer, 'Way out', 'home', 2.4, 0.6), M4.of(M4.move(0, GATE.sign, zoo.exit.z + 0.26), M4.ry(Math.PI)));
    this.border();

    this.animals = lives.flatMap((l, i) => l.animals.map((a) => ({ id: a.id, body: new AnimalBody(scene, a, site.homes[i].m) })));
    this.people = new CrowdBodies(scene);
    this.keeper = { calm: put(new Prop(personModel('zookeeper', 'calm')), M4.id()), happy: put(new Prop(personModel('zookeeper', 'happy')), M4.id()) };
    this.lights = new Lights(scene, { at: [0, 0, 0], half: zoo.r + 5, tall: zoo.r * 0.62 + 5 }, CONFIG.light, 0);
    this.air = new TownAir(scene, renderer, sky);
  }

  /** A hedge around the zoo with woods behind it, and an opening for the gate. */
  private border(): void {
    const { zoo } = this.site, hedge = townModel('hedge'), kinds = ['oak', 'pine', 'oak', 'blossom', 'pine'] as const, r = zoo.r + 2.6, n = Math.round((r * Math.PI * 2) / 3.9);
    const add = (model: typeof hedge, m: Mat4) => { const p = new Prop(model); p.setMatrix(m); this.scene.add(p); };
    for (let i = 0; i < n; i++) { const a = ((i + 0.5) / n) * Math.PI * 2; if (Math.abs(Math.sin(a) * r) > zoo.exit.wide * 0.9 || Math.cos(a) < 0) add(hedge, M4.of(M4.move(Math.sin(a) * r, 0, Math.cos(a) * r), M4.ry(a))); }
    for (let i = 0; i < 56; i++) { const a = ((i + rnd(i) * 0.6) / 56) * Math.PI * 2, d = r + 2.4 + rnd(i + 9) * 7; if (Math.abs(Math.sin(a) * d) > 4 || Math.cos(a) < 0) add(townModel(kinds[Math.floor(rnd(i + 5) * kinds.length)]), M4.of(M4.move(Math.sin(a) * d, 0, Math.cos(a) * d), M4.ry(i), M4.scale(1.05 + rnd(i + 3) * 0.6))); }
  }

  draw(eye: Vec3, yaw: number, { people, lit, happy, now, calm }: { people: Passerby[]; lit: Passerby | AnimalId | 'keeper' | null; happy: boolean; now: number; calm: boolean }): void {
    const { keeper, site: { zoo: { keeper: { at } } } } = this;
    for (const { body, id } of this.animals) body.show(now, calm, lit === id);
    for (const { id, prop } of this.signs) prop.highlight(lit === id);
    this.people.show(people, lit && typeof lit === 'object' ? lit : null, eye, now, calm);
    const stand = M4.of(M4.move(at[0], 0, at[1]), M4.ry(Math.atan2(eye[0] - at[0], eye[2] - at[1])));
    keeper.happy.visible = happy; keeper.calm.visible = !happy;
    for (const p of [keeper.happy, keeper.calm]) { p.setMatrix(stand); p.highlight(lit === 'keeper'); }
    this.air.around(eye, this.day.morning);
    this.meadow.around(eye);
    this.lights.blend(CONFIG.light, CONFIG.day.light, this.day.morning);
    const { ahead } = CONFIG.town.shadow;
    this.lights.shadowsAround([eye[0] - Math.sin(yaw) * ahead, eye[2] - Math.cos(yaw) * ahead]);
    this.renderer.show(this.scene);
    this.drawPicture();
    this.renderer.draw();
  }

  // ---------- pictures for the card ----------
  private wanted: { id: AnimalId; done: (src: string) => void } | null = null;
  private readonly pictures = new Map<AnimalId, string>();
  picture(id: AnimalId, done: (src: string) => void): void { const have = this.pictures.get(id); if (have) done(have); else this.wanted = { id, done }; }
  /** It is made in a corner of the canvas, so this comes just before everything else is drawn. */
  private drawPicture(): void {
    if (!this.wanted) return;
    const { id, done } = this.wanted, { size, space, tilt } = CONFIG.zoo.picture, model = animalPictureModel(id), box = (model.geometry.computeBoundingBox(), model.geometry.boundingBox!);
    const high = Math.max(box.max.y - box.min.y, box.max.x * 2, -box.min.x * 2) * space, y = (box.max.y + box.min.y) / 2;
    this.wanted = null;
    const src = this.renderer.portrait(model, { y, high, turn: 0, tilt }, size);
    this.pictures.set(id, src);
    done(src);
  }
}
