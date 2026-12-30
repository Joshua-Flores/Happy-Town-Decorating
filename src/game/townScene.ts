import { CONFIG } from '../config';
import type { LampSpec, Level, Town } from '../data/types';
import { M4, type Mat4, type Vec3 } from '../engine/math';
import { MeshBuilder } from '../engine/meshBuilder';
import type { Renderer } from '../engine/renderer';
import { makeModel, Prop, type Model } from '../engine/toon';
import { townModel } from '../models';
import { townGround } from '../models/ground';
import type { SignPicture } from '../models/labels';
import { WALL } from '../models/street';
import { BIRD_KINDS, bridge, drop, footRing, gate, gateLeaf, jet, leafOf, pond, songbird, TOWN_MODELS, twig, type TownModel } from '../models/town';
import { paintedWords, standSigns } from './signs';
import { perches } from './perches';
import { placed } from './solids';

const LEAF = 1.6; // meters from the middle of the gate to its hinges
const made = (fn: (g: MeshBuilder) => void, line = CONFIG.outline.item): Model => { const g = new MeshBuilder(); fn(g); return makeModel(g, { line }); };
const rnd = (n: number) => { const v = Math.sin(n * 12.9898) * 43758.5; return v - Math.floor(v); };

/** Everything in town that isn't a party: ground, houses, trees, signs, ducks and water. */
export class TownScene {
  readonly lamps: LampSpec[] = [];
  private readonly leaves: Prop[];
  private readonly ducks: Prop[];
  private readonly birds: { prop: Prop; at: Vec3; way: number }[];
  private readonly water: { jet: Prop; drops: Prop[] };
  private readonly ring: Prop;
  private open = 0;

  constructor(private readonly town: Town, level: Level, private readonly renderer: Renderer) {
    const { scene } = renderer;
    scene.add(...townGround(town, renderer));
    for (const t of town.things) {
      const { lamp } = TOWN_MODELS[t.build] as TownModel, m = placed(t);
      this.stand(townModel(t.build), m);
      if (lamp) this.lamps.push({ ...lamp, at: M4.pt(m, lamp.at) });
    }
    this.border();
    this.stand(made((g) => pond(g, town.pond.half)), M4.move(town.pond.at[0], 0, town.pond.at[1]));
    this.stand(made((g) => bridge(g, town.bridge)), M4.move(town.bridge.at[0], 0, town.bridge.at[1]));

    standSigns(town.signs, renderer, (p, m) => this.put(p, m));
    for (const n of town.notices) this.words(n.text, n.picture, M4.of(M4.move(...n.at), M4.ry(n.turn)), n.wide, n.wide * 0.255);

    // The way into the party street.
    const { text, picture } = level.door;
    this.stand(made(gate), M4.move(-WALL, 0, 0));
    this.words(text, picture, M4.of(M4.move(-WALL - 0.07, 2.92, 0), M4.ry(-Math.PI / 2)), 2.3, 0.58);
    const leaf = made((g) => gateLeaf(g, LEAF - 0.03));
    this.leaves = [0, 1].map(() => this.stand(leaf, M4.id()));
    this.setGate(0);

    const duck = townModel('duck');
    this.ducks = town.ducks.map(() => this.stand(duck, M4.id()));
    const birds = Array.from({ length: BIRD_KINDS }, (_, kind) => made((g) => songbird(g, kind), CONFIG.outline.person));
    this.birds = town.things.filter((t) => t.birds).flatMap((t, n) => {
      const branch = made((g) => twig(g, leafOf(t.build)), CONFIG.outline.rope);
      return perches(t).map(({ at, way, seat }, i) => { this.stand(branch, M4.of(M4.move(...at), M4.ry(way))); return { prop: this.stand(birds[(i + n) % BIRD_KINDS], M4.id()), at: seat, way }; });
    });
    const drops = made(drop, 0);
    this.water = { jet: this.stand(made(jet, 0), M4.id()), drops: Array.from({ length: 22 }, () => this.stand(drops, M4.id())) };
    this.ring = this.stand(made(footRing, 0), M4.id());
    this.ring.visible = false;
  }

  /** Swings the gate open (1) or shut (0). */
  setGate(open: number): void {
    this.open = open;
    this.leaves.forEach((leaf, i) => leaf.setMatrix(M4.of(M4.move(-WALL, 0, i ? LEAF : -LEAF), M4.ry((i ? Math.PI : 0) + (i ? -1 : 1) * open * 1.9))));
  }
  moveGate(toward: 0 | 1, dt: number): void { if (this.open !== toward) this.setGate(Math.max(0, Math.min(1, this.open + Math.sign(toward - this.open) * dt * CONFIG.town.gateSpeed))); }

  /** The spot a click sent you to. */
  mark(at: [number, number] | null, y: number, now: number, calm: boolean): void {
    this.ring.visible = !!at;
    if (at) this.ring.setMatrix(M4.of(M4.move(at[0], y + 0.01, at[1]), M4.scale(calm ? 1 : 1 + Math.sin(now * 7) * 0.09)));
  }

  /** Ducks, birds and water. They hold still for people who prefer less motion. */
  live(now: number, calm: boolean): void {
    const t = calm ? 0 : now, { ducks, fountain: [x, z] } = this.town;
    ducks.forEach((d, i) => {
      const a = (t / d.round + d.from) * Math.PI * 2, way = Math.sign(d.round);
      this.ducks[i].setMatrix(M4.of(M4.move(d.at[0] + Math.cos(a) * d.r, 0.01 + Math.sin(t * 1.7 + i) * 0.012, d.at[1] + Math.sin(a) * d.r), M4.ry(-a + (way < 0 ? Math.PI : 0)), M4.rz(Math.sin(t * 2.1 + i * 2) * 0.05)));
    });
    const { size, turn: [soon, late], hop, sing } = CONFIG.town.birds;
    this.birds.forEach(({ prop, at: [bx, by, bz], way }, i) => {
      // Each has its own rhythm. With every hop it looks another way, mostly out of the tree, and in between it sings now and then.
      const every = soon + rnd(i + 60) * (late - soon), beat = t / every + rnd(i + 80), n = Math.floor(beat), since = (beat - n) * every, k = Math.min(1, since / hop.seconds), look = (m: number) => way + (rnd(i * 7 + m) - 0.5) * 2.6;
      const puff = rnd(i * 3 + n) < 0.5 && k === 1 ? Math.max(0, Math.sin(since * sing.speed)) * sing.big : 0;
      prop.setMatrix(M4.of(M4.move(bx, by + Math.sin(k * Math.PI) * hop.high * (calm ? 0 : 1), bz), M4.ry(calm ? way : look(n - 1) + (look(n) - look(n - 1)) * k), M4.scale(size * (1 + puff * 0.6), size * (1 + puff), size * (1 + puff * 0.6))));
    });
    this.water.jet.setMatrix(M4.of(M4.move(x, 2.2, z), M4.scale(1, 0.72 + Math.sin(t * 5) * 0.07, 1)));
    this.water.drops.forEach((p, i) => {
      // Half fall from the top bowl to the middle one, and half from there into the pool.
      const low = i % 2, life = (t * (1.05 + rnd(i) * 0.25) + rnd(i + 30)) % 1, a = i * 2.4 + Math.floor(t + rnd(i + 30)) * 0.7, from = low ? 1.0 : 0.15, out = (low ? 0.72 : 0.5) * life, y = low ? 1.7 + 0.5 * life - 1.75 * life * life : 2.95 + 0.25 * life - 1.5 * life * life;
      p.setMatrix(M4.of(M4.move(x + Math.cos(a) * (from + out), y, z + Math.sin(a) * (from + out)), M4.scale(1, 1 + life * 0.6, 1)));
    });
  }

  private put(p: Prop, m: Mat4): Prop { p.setMatrix(m); this.renderer.scene.add(p); return p; }
  private stand(model: Model, m: Mat4): Prop { return this.put(new Prop(model), m); }
  private words(text: string, picture: SignPicture, m: Mat4, wide: number, high: number): void { this.put(paintedWords(this.renderer, text, picture, wide, high), m); }

  /** The hedge around town, with woods behind it. */
  private border(): void {
    const { edge: { x: [w, e], z: [n, s] }, openings } = this.town, hedge = townModel('hedge'), kinds = ['oak', 'pine', 'oak', 'blossom', 'oak'] as const;
    const open = (x: number, z: number, room: number) => openings.some((o) => x > o.x[0] - room && x < o.x[1] + room && z > o.z[0] - room && z < o.z[1] + room);
    const along = (from: Vec3, to: Vec3, turn: number, out: [number, number]) => {
      const long = Math.hypot(to[0] - from[0], to[2] - from[2]), count = Math.round(long / 4), at = (t: number, away: number): [number, number] => [from[0] + (to[0] - from[0]) * t + out[0] * away, from[2] + (to[2] - from[2]) * t + out[1] * away];
      for (let i = 0; i < count; i++) { const [x, z] = at((i + 0.5) / count, 0); if (!open(x, z, 0)) this.stand(hedge, M4.of(M4.move(x, 0, z), M4.ry(turn))); }
      for (let i = 0; i < count * 1.3; i++) {
        const seed = i + turn * 50 + from[0], [x, z] = at((i + rnd(seed) * 0.7) / (count * 1.3), 2.4 + rnd(seed + 9) * 6.5);
        if (!open(x, z, 13)) this.stand(townModel(kinds[Math.floor(rnd(seed + 5) * kinds.length)]), M4.of(M4.move(x, 0, z), M4.ry(seed), M4.scale(1 + rnd(seed + 3) * 0.6)));
      }
    };
    along([w, 0, n], [e, 0, n], 0, [0, -1]); along([w, 0, s], [e, 0, s], 0, [0, 1]);
    along([w, 0, n], [w, 0, s], Math.PI / 2, [-1, 0]); along([e, 0, n], [e, 0, s], Math.PI / 2, [1, 0]);
  }
}
