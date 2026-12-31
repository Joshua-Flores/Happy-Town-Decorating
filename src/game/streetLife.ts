import { CONFIG } from '../config';
import type { Outdoors } from '../data/types';
import { M4, type Mat4, type Vec3 } from '../engine/math';
import { MeshBuilder } from '../engine/meshBuilder';
import { makeModel, Prop, type Model } from '../engine/toon';
import { BIRD_KINDS, footRing, leafOf, songbird, twig } from '../models/town';
import { perches } from './perches';

const made = (fn: (g: MeshBuilder) => void, line: number): Model => { const g = new MeshBuilder(); fn(g); return makeModel(g, { line }); };
const rnd = (n: number) => { const v = Math.sin(n * 12.9898) * 43758.5; return v - Math.floor(v); };
export type Stand = (p: Prop, m: Mat4) => Prop;

/** The birds in the trees that have them, each on its own twig. */
export class Birds {
  private readonly birds: { prop: Prop; at: Vec3; way: number }[];

  constructor(things: Outdoors['things'], stand: Stand) {
    const kinds = Array.from({ length: BIRD_KINDS }, (_, kind) => made((g) => songbird(g, kind), CONFIG.outline.person));
    this.birds = things.filter((t) => t.birds).flatMap((t, n) => {
      const branch = made((g) => twig(g, leafOf(t.build)), CONFIG.outline.rope);
      return perches(t).map(({ at, way, seat }, i) => { stand(new Prop(branch), M4.of(M4.move(...at), M4.ry(way))); return { prop: stand(new Prop(kinds[(i + n) % BIRD_KINDS]), M4.id()), at: seat, way }; });
    });
  }

  /** They hold still for people who prefer less motion. */
  live(now: number, calm: boolean): void {
    const t = calm ? 0 : now, { size, turn: [soon, late], hop, sing } = CONFIG.town.birds;
    this.birds.forEach(({ prop, at: [bx, by, bz], way }, i) => {
      // Each has its own rhythm. With every hop it looks another way, mostly out of the tree, and in between it sings now and then.
      const every = soon + rnd(i + 60) * (late - soon), beat = t / every + rnd(i + 80), n = Math.floor(beat), since = (beat - n) * every, k = Math.min(1, since / hop.seconds), look = (m: number) => way + (rnd(i * 7 + m) - 0.5) * 2.6;
      const puff = rnd(i * 3 + n) < 0.5 && k === 1 ? Math.max(0, Math.sin(since * sing.speed)) * sing.big : 0;
      prop.setMatrix(M4.of(M4.move(bx, by + Math.sin(k * Math.PI) * hop.high * (calm ? 0 : 1), bz), M4.ry(calm ? way : look(n - 1) + (look(n) - look(n - 1)) * k), M4.scale(size * (1 + puff * 0.6), size * (1 + puff), size * (1 + puff * 0.6))));
    });
  }
}

/** The ring on the ground at the spot a click sent her to. */
export class WalkMark {
  private readonly ring: Prop;
  constructor(stand: Stand) { this.ring = stand(new Prop(made(footRing, 0)), M4.id()); this.ring.visible = false; }
  show(at: [number, number] | null, y: number, now: number, calm: boolean): void {
    this.ring.visible = !!at;
    if (at) this.ring.setMatrix(M4.of(M4.move(at[0], y + 0.01, at[1]), M4.scale(calm ? 1 : 1 + Math.sin(now * 7) * 0.09)));
  }
}
