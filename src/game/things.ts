import { CONFIG } from '../config';
import { M4, type Mat4 } from '../engine/math';
import type { Scene } from 'three';
import type { ColorId } from '../data/colors';
import { Prop, type Model } from '../engine/toon';
import type { Item, Plate, ThingId } from './aiming';

/** What something looks like. */
type Looks = Pick<Item, 'kind' | 'color' | 'plate'>;
const same = ({ kind, color, plate }: Looks): string => `${kind}/${color ?? ''}${plate ? `/${plate.left}/${plate.away}` : ''}`;

/** Shows a set of placed items, and the see-through copy of the one you are about to place. */
export class Things {
  private readonly shown = new Map<number, { looks: string; prop: Prop }>();
  private readonly ghosts = new Map<string, Prop>();

  constructor(private readonly scene: Scene, private readonly model: (kind: ThingId, color?: ColorId, plate?: Plate) => Model | null, private readonly matrix: (i: Item, now: number, calm: boolean) => Mat4) {}

  /** Adds, moves and removes props to match the items. */
  show(items: Item[], now: number, calm: boolean, hidden: (i: Item) => boolean = () => false): void {
    const live = new Map(items.map((i) => [i.id, same(i)]));
    for (const [id, { looks, prop }] of this.shown) if (live.get(id) !== looks) { prop.removeFromParent(); prop.dispose(); this.shown.delete(id); }
    for (const i of items) {
      let prop = this.shown.get(i.id)?.prop;
      if (!prop) {
        const model = this.model(i.kind, i.color, i.plate);
        if (!model) continue;
        prop = new Prop(model); this.shown.set(i.id, { looks: same(i), prop }); this.scene.add(prop);
      }
      prop.visible = !hidden(i);
      prop.highlight(false);
      prop.setMatrix(this.matrix(i, now, calm));
    }
  }

  highlight(id: number): void { this.shown.get(id)?.prop.highlight(true); }

  /** Null hides it. `on` is what stands on it. */
  ghost(g: Looks & { at: Mat4; now: number; on?: (Looks & { at: Mat4 })[] } | null): void {
    for (const p of this.ghosts.values()) p.visible = false;
    if (g) [g, ...(g.on ?? [])].forEach((thing, n) => this.showGhost(`${n}/${same(thing)}`, thing, thing.at, g.now));
  }
  private showGhost(key: string, { kind, color, plate }: Looks, at: Mat4, now: number): void {
    let prop = this.ghosts.get(key);
    if (!prop) {
      const model = this.model(kind, color, plate);
      if (!model) return;
      prop = new Prop(model, { opacity: CONFIG.ghost.alpha }); this.ghosts.set(key, prop); this.scene.add(prop);
    }
    const { ghost } = CONFIG, glow = ghost.glow + Math.sin(now * ghost.speed) * ghost.pulse;
    prop.visible = true;
    prop.tint([glow, glow, glow * 0.4]);
    prop.setMatrix(at);
  }
}

/** The little squash when something lands. */
export function bounce(i: Item, now: number, calm: boolean): Mat4 {
  const a = (now - i.born) / CONFIG.bounce.seconds;
  if (a > 1 || calm) return M4.id();
  const s = Math.sin(a * Math.PI * 2.5) * (1 - a) * CONFIG.bounce.size;
  return M4.scale(1 + s, 1 - s, 1 + s);
}
/** Hanging things swing when you hang them up, and a little all the time. */
export function sway(i: Item, now: number, calm: boolean): Mat4 {
  if (calm) return M4.id();
  const a = now - i.born;
  return M4.of(M4.rx(Math.sin(now * 1.1 + i.id * 1.7) * 0.03 + Math.sin(a * 7) * Math.exp(-a * 1.8) * 0.35), M4.rz(Math.sin(now * 0.8 + i.id) * 0.02));
}
