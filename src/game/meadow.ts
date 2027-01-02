import type { InstancedMesh, Scene } from 'three';
import { CONFIG } from '../config';
import type { Solid, Town } from '../data/types';
import { touch } from '../device';
import { grass } from '../engine/grass';
import { disposeModel, makeModel, Prop, type Model } from '../engine/toon';
import { LOOK } from '../engine/surfaces';
import { smooth, toLine } from '../models/ground';
import { build } from '../models/palette';
import { wild } from '../models/wildflowers';

type Spot = [number, number];
/** Where grass grows: everywhere in `edge`, except on roads and plazas and where `bare` says so. */
export interface Land { edge: Town['edge']; roads: Town['roads']; plazas: Town['plazas']; bare: (x: number, z: number) => boolean }

/** Whether a spot is under something, or closer to it than `room`. */
export function under(solids: readonly Solid[], room = 0.06): (x: number, z: number) => boolean {
  return (x, z) => solids.some((s) => {
    const dx = x - s.at[0], dz = z - s.at[1];
    if ('r' in s) return Math.hypot(dx, dz) < s.r + room;
    const c = Math.cos(s.turn ?? 0), n = Math.sin(s.turn ?? 0);
    return Math.abs(c * dx - n * dz) < s.half[0] + room && Math.abs(n * dx + c * dz) < s.half[1] + room;
  });
}

const rnd = (n: number) => { const v = Math.sin(n * 12.9898 + 2.1) * 43758.5; return v - Math.floor(v); };
interface Patch { middle: Spot; blades: InstancedMesh | null; flowers: { prop: Prop; model: Model } | null }

/** Grass and wild flowers around her. They are planted square by square as she walks, always the same ones in the same place. */
export class Meadow {
  private readonly patches = new Map<string, Patch>();
  private readonly roads: { line: Spot[]; half: number }[];

  constructor(private readonly scene: Scene, private readonly land: Land) { this.roads = land.roads.map((r) => ({ line: smooth(r.through), half: r.width / 2 })); }

  around([x, , z]: readonly number[]): void {
    if (!LOOK.rich) return;
    const { grass: { reach, chunk }, wild: { reach: far } } = CONFIG.rich, first = !this.patches.size, n = Math.ceil(far / chunk), i0 = Math.floor(x / chunk), j0 = Math.floor(z / chunk);
    const missing: { key: string; i: number; j: number; away: number }[] = [];
    for (let i = i0 - n; i <= i0 + n; i++) for (let j = j0 - n; j <= j0 + n; j++) {
      const key = `${i}/${j}`, away = Math.hypot((i + 0.5) * chunk - x, (j + 0.5) * chunk - z);
      if (away < far && !this.patches.has(key)) missing.push({ key, i, j, away });
    }
    missing.sort((a, b) => a.away - b.away);
    // A few at a time, so walking stays smooth. Everything at once the first time, and when she is suddenly somewhere else.
    for (const { key, i, j } of missing.slice(0, first || (missing[0]?.away ?? far) < chunk * 1.5 ? Infinity : 2)) this.patches.set(key, this.plant(i, j));
    for (const [key, p] of this.patches) {
      const away = Math.hypot(p.middle[0] - x, p.middle[1] - z);
      if (away > far + chunk * 2) { this.dig(p); this.patches.delete(key); continue; }
      if (p.blades) p.blades.visible = LOOK.grass && away < reach + chunk * 0.71;
      if (p.flowers) p.flowers.prop.visible = away < far;
    }
  }

  private plant(i: number, j: number): Patch {
    const { grass: { chunk, perMeter, clear, touch: part }, wild: { each } } = CONFIG.rich, { edge: { x: [w, e], z: [n, s] }, plazas, bare } = this.land, middle: Spot = [(i + 0.5) * chunk, (j + 0.5) * chunk], seed = i * 374.7 + j * 91.3;
    const near = this.roads.map((r) => ({ half: r.half, line: r.line.filter(([x, z]) => Math.hypot(x - middle[0], z - middle[1]) < chunk * 0.71 + r.half + clear + 1.5) })).filter((r) => r.line.length);
    const grows = (x: number, z: number, room: number) => x > w - 8 && x < e && z > n - 8 && z < s + 8 && !plazas.some((p) => Math.hypot(x - p.at[0], z - p.at[1]) < p.r + room) && !near.some((r) => toLine(x, z, r.line) < r.half + room) && !bare(x, z);
    const spots: [number, number, number][] = [];
    for (let k = 0; k < chunk * chunk * perMeter * (touch ? part : 1); k++) { const a = seed + k * 1.37, x = (i + rnd(a)) * chunk, z = (j + rnd(a + 0.5)) * chunk; if (grows(x, z, clear)) spots.push([x, z, a]); }
    const blades = grass(spots), flowers = build((g) => { for (let k = 0; k < each; k++) { const a = seed + 500 + k * 2.3, x = (i + rnd(a)) * chunk, z = (j + rnd(a + 0.5)) * chunk; if (rnd(a + 0.9) < 0.6 && grows(x, z, clear + 0.35)) wild(g, x, z, a); } });
    if (blades) this.scene.add(blades);
    if (!flowers.data.length) return { middle, blades, flowers: null };
    const model = makeModel(flowers, { line: 0, castShadow: false }), prop = new Prop(model);
    this.scene.add(prop);
    return { middle, blades, flowers: { prop, model } };
  }

  private dig({ blades, flowers }: Patch): void {
    blades?.removeFromParent(); blades?.dispose();
    if (flowers) { flowers.prop.removeFromParent(); flowers.prop.dispose(); disposeModel(flowers.model); }
  }
}
