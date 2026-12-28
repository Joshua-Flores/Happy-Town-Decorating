import { CONFIG } from '../config';
import { DECORATIONS, SHELL_COLORS } from '../data/decorations';
import type { DecorationId, LampSpec, Level } from '../data/types';
import { Fireworks, type Shell } from '../engine/fireworks';
import { Lights, type Lamp } from '../engine/lights';
import { M4, type Mat4, type Vec3 } from '../engine/math';
import { MeshBuilder } from '../engine/meshBuilder';
import type { Renderer } from '../engine/renderer';
import { Sky } from '../engine/sky';
import { makeModel, Prop } from '../engine/toon';
import { decorationModel, personModel } from '../models';
import { C, rgb } from '../models/palette';
import type { Mood, Who } from '../models/people';
import { buildScenery } from '../models/street';
import { placeOf, ropePoint, type Item } from './aiming';

const SHELLS = SHELL_COLORS.map(([a, b]) => [rgb(a), rgb(b)] as const);

/** Turns the game's items into things in the scene. */
export class World {
  private readonly items = new Map<number, Prop>();
  private readonly ghosts = new Map<DecorationId, Prop>();
  private readonly people = new Map<string, Prop>();
  private readonly ropes: Prop[];
  private readonly lights: Lights;
  private readonly sky: Sky;
  private readonly fireworks: Fireworks;

  constructor(private readonly level: Level, private readonly renderer: Renderer) {
    const { scene } = renderer;
    scene.add(...buildScenery(level.scenery, renderer));
    this.ropes = level.ropes.map((r) => {
      const g = new MeshBuilder();
      g.tube((t) => ropePoint(r, -r.end + t * r.end * 2), 0.018, C.wood, 28, 6);
      return new Prop(makeModel(g, { line: CONFIG.outline.rope }));
    });
    scene.add(...this.ropes);
    this.lights = new Lights(scene, { x: level.walkTo.x + 5, z: level.walkTo.z + 3, height: 6 });
    this.sky = new Sky(renderer.texture(level.sky, true));
    scene.add(this.sky);
    this.fireworks = new Fireworks((p) => scene.add(p));
    for (const mood of ['worried', 'happy', 'joy'] as const) this.person(level.client.model, mood);
  }

  /** Adds, moves and removes props to match the items. */
  showItems(items: Item[], now: number, calm: boolean, hidden: (i: Item) => boolean = () => false): void {
    const live = new Set(items.map((i) => i.id));
    for (const [id, prop] of this.items) if (!live.has(id)) { prop.removeFromParent(); prop.dispose(); this.items.delete(id); }
    for (const i of items) {
      if (i.kind === 'fireworks') continue;
      let prop = this.items.get(i.id);
      if (!prop) { prop = new Prop(decorationModel(i.kind)); this.items.set(i.id, prop); this.renderer.scene.add(prop); }
      const at = M4.move(...placeOf(this.level, i.spot)), turn = M4.ry(i.rot);
      prop.visible = !hidden(i);
      prop.tint(null);
      prop.setMatrix(DECORATIONS[i.kind].zone === 'hang' ? M4.of(at, sway(i, now, calm), turn) : M4.of(at, turn, bounce(i, now, calm)));
    }
  }

  highlight(id: number): void { this.items.get(id)?.tint(CONFIG.hoverTint); }

  /** The see-through copy that shows where something will go. Null hides it. */
  showGhost(g: { kind: DecorationId; at: Vec3; rot: number; glow: number } | null): void {
    for (const p of this.ghosts.values()) p.visible = false;
    if (!g || g.kind === 'fireworks') return;
    let prop = this.ghosts.get(g.kind);
    if (!prop) { prop = new Prop(decorationModel(g.kind), { opacity: CONFIG.ghost.alpha }); this.ghosts.set(g.kind, prop); this.renderer.scene.add(prop); }
    prop.visible = true;
    prop.tint([g.glow, g.glow, g.glow * 0.4]);
    prop.setMatrix(M4.of(M4.move(...g.at), M4.ry(g.rot)));
  }

  tintRopes(color: Vec3 | null): void { this.ropes.forEach((r) => r.tint(color)); }

  hidePeople(): void { for (const p of this.people.values()) p.visible = false; }

  showPerson(who: Who, mood: Mood, at: Vec3, facing: number, scale: number): void {
    const p = this.person(who, mood), m: Mat4 = M4.of(M4.move(...at), M4.ry(facing), M4.scale(scale));
    p.visible = true;
    p.setMatrix(m);
  }

  /** Lights lanterns, food stands and the street's own lamps. */
  light(items: Item[], dt: number, { extra = [], hidden = () => false, instant = false }: { extra?: LampSpec[]; hidden?: (i: Item) => boolean; instant?: boolean } = {}): void {
    const lamps: Lamp[] = [...extra, ...this.level.lamps].map((l, n) => ({ ...l, id: `${extra.length ? 'photo' : 'street'}${n}` }));
    for (const i of items) {
      const l = DECORATIONS[i.kind].light;
      if (l && !hidden(i)) lamps.push({ ...l, id: `item${i.id}`, at: M4.pt(M4.of(M4.move(...placeOf(this.level, i.spot)), M4.ry(i.rot)), l.at) });
    }
    this.lights.update(lamps, this.renderer.camera.position, dt, instant);
  }

  /** `still` freezes every burst at its fullest, for the photo and for people who prefer less motion. */
  showFireworks(items: { id: number; at: Vec3; born: number }[], now: number, still: boolean): void {
    const flash: Vec3 = [0, 0, 0], { loop, rise, flash: bright, flashFade, stillAge, stillFlash } = CONFIG.fireworks;
    const shells = items.map((i): Shell => {
      const life = now - i.born, n = Math.max(0, Math.floor(life / loop)), age = still ? stillAge : life - n * loop, [inner, outer] = SHELLS[(i.id + n) % SHELLS.length];
      if (age < rise) {
        const u = age / rise;
        return { at: [i.at[0], 1.5 + (i.at[1] - 1.5) * (1 - (1 - u) ** 2), i.at[2]], inner: [1, 0.85, 0.55], outer: [1, 0.85, 0.55], age: 0.012 };
      }
      const u = (age - rise) / (loop - rise), f = still ? stillFlash : bright * Math.exp(-u * flashFade);
      for (let c = 0; c < 3; c++) flash[c] += inner[c] * f;
      return { at: i.at, inner, outer, age: u };
    });
    this.fireworks.update(shells, this.renderer.pixelHeight);
    this.lights.setFlash(flash);
    this.sky.setFlash(flash);
  }

  draw(): void {
    this.sky.position.copy(this.renderer.camera.position);
    this.renderer.draw();
  }

  private person(who: Who, mood: Mood): Prop {
    const key = who + mood;
    let p = this.people.get(key);
    if (!p) { p = new Prop(personModel(who, mood)); p.visible = false; this.people.set(key, p); this.renderer.scene.add(p); }
    return p;
  }
}

function bounce(i: Item, now: number, calm: boolean): Mat4 {
  const a = (now - i.born) / CONFIG.bounce.seconds;
  if (a > 1 || calm) return M4.id();
  const s = Math.sin(a * Math.PI * 2.5) * (1 - a) * CONFIG.bounce.size;
  return M4.scale(1 + s, 1 - s, 1 + s);
}

function sway(i: Item, now: number, calm: boolean): Mat4 {
  if (calm) return M4.id();
  const a = now - i.born;
  return M4.of(M4.rx(Math.sin(now * 1.1 + i.id * 1.7) * 0.03 + Math.sin(a * 7) * Math.exp(-a * 1.8) * 0.35), M4.rz(Math.sin(now * 0.8 + i.id) * 0.02));
}
