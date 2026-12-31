import type { Object3D } from 'three';
import { CONFIG } from '../config';
import type { City } from '../data/types';
import { M4 } from '../engine/math';
import { MeshBuilder } from '../engine/meshBuilder';
import { makeModel, Prop } from '../engine/toon';
import { fan, seatsOf, STANDS } from '../models/rink';
import { placed } from './solids';

const rnd = (n: number) => { const v = Math.sin(n * 78.233 + 4.1) * 43758.5; return v - Math.floor(v); };

/** Everybody in the stands. They sit in a few groups that are drawn in one go, mixed all over the stands, so that a cheer goes through them like a wave. */
export class Fans {
  private readonly groups: { calm: Prop; joy: Prop }[] = [];
  readonly count: number = 0;

  constructor(scene: Object3D, city: City) {
    const { full, groups } = CONFIG.city.fans, both = Array.from({ length: groups }, () => [new MeshBuilder(), new MeshBuilder()]);
    let n = 0;
    for (const t of city.things) {
      if (!(t.build in STANDS)) continue;
      for (const seat of seatsOf(STANDS[t.build as keyof typeof STANDS])) {
        if (rnd(++n) > full) continue;
        this.count++;
        both[Math.floor(rnd(n + 0.5) * groups)].forEach((g, joy) => g.with(M4.of(placed(t), M4.move(...seat)), (q) => fan(q, n, !!joy)));
      }
    }
    const prop = (g: MeshBuilder) => { const p = new Prop(makeModel(g, { line: 0, castShadow: false })); p.setMatrix(M4.id()); scene.add(p); return p; };
    for (const [calm, joy] of both) this.groups.push({ calm: prop(calm), joy: prop(joy) });
  }

  /** `cheer` is how many seconds they will still cheer. */
  live(cheer: number, now: number, calm: boolean): void {
    const { hop, beat, clap } = CONFIG.city.fans;
    this.groups.forEach(({ calm: sit, joy }, i) => {
      const late = (i / this.groups.length) * 0.5, up = cheer > 0 && cheer < clap - late;
      sit.visible = !up; joy.visible = up;
      const y = calm ? 0 : up ? Math.abs(Math.sin(now * beat + i * 1.3)) * hop : Math.max(0, Math.sin(now * 1.7 + i * 2.1)) * 0.012;
      (up ? joy : sit).setMatrix(M4.move(0, y, 0));
    });
  }
  /** All of them light up and get dark with the city. */
  get props(): Prop[] { return this.groups.flatMap((g) => [g.calm, g.joy]); }
}
