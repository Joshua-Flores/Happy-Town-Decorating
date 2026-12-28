import { CONFIG } from '../config';
import { DECORATIONS, ZONE_HINTS } from '../data/decorations';
import type { DecorationId, Level, Spot } from '../data/types';
import type { EffectName } from '../engine/effects';
import { clamp, type Vec3 } from '../engine/math';
import { Renderer } from '../engine/renderer';
import { aim, hit, placeOf, ray, type Item } from './aiming';
import type { Bubble, GameApi, HudState, TrayItem } from './api';
import { Controls } from './controls';
import { Player, type Obstacle } from './movement';
import { takePhoto } from './photo';
import { score, type Score } from './scoring';
import { Sound } from './sound';
import { World } from './world';

const calmQuery = matchMedia('(prefers-reduced-motion: reduce)');

export class Game implements GameApi {
  readonly clientName: string;
  readonly tray: TrayItem[];
  state: HudState;
  items: Item[] = [];
  readonly player: Player;
  readonly renderer: Renderer;
  private readonly world: World;
  private readonly controls: Controls;
  private readonly sound = new Sound();
  private readonly stateListeners = new Set<(s: HudState) => void>();
  private readonly bubbleListeners = new Set<(b: Bubble) => void>();
  /** What you are carrying. `from` is where it was, if you picked it up off the street. */
  private hold: { kind: DecorationId; spin: number; from?: Item } | null = null;
  private last: Score;
  private nextId = 1;
  private now = 0;
  private previous = performance.now();
  private speech: { text: string; until: number };
  private hoppedAt = -9;

  constructor(private readonly canvas: HTMLCanvasElement, private readonly level: Level) {
    const { client } = level;
    this.renderer = new Renderer(canvas);
    this.world = new World(level, this.renderer);
    this.player = new Player(level);
    this.clientName = client.name;
    this.tray = level.tray.map((id) => ({ id, name: DECORATIONS[id].name, icon: DECORATIONS[id].icon }));
    this.speech = { text: client.lines.hello, until: Infinity };
    for (const { kind, spot, rot = 0 } of level.items) this.items.push({ id: this.nextId++, kind, spot, rot, born: -9 });
    this.last = this.score();
    this.state = { happy: this.last.happy, wishes: this.wishes(), holding: null, hint: null, listOpen: true, soundOn: true, effects: { ...this.renderer.effects.on }, photo: null };
    this.controls = new Controls(canvas, {
      look: (dx, dy) => this.player.lookBy(dx, dy),
      dragStart: () => { this.player.goTo = null; },
      click: () => this.click(),
      walkKey: () => { this.player.goTo = null; },
      spin: (a) => { if (this.hold) this.hold.spin += a; },
      cancel: () => this.putBack(),
      number: (n) => { const kind = level.tray[n]; if (kind) this.take(kind); },
      trayDrop: () => this.drop(),
      isHolding: () => !!this.hold,
      isPaused: () => !!this.state.photo,
    });
    canvas.setAttribute('aria-label', `${level.name}. Walk with W A S D, turn with the arrow keys or by dragging.`);
  }

  start(): void { requestAnimationFrame(this.frame); }

  // ---------- what the HUD can ask for ----------
  onState(fn: (s: HudState) => void): () => void { this.stateListeners.add(fn); return () => this.stateListeners.delete(fn); }
  onBubble(fn: (b: Bubble) => void): () => void { this.bubbleListeners.add(fn); return () => this.bubbleListeners.delete(fn); }
  focus(): void { this.controls.focus(); }

  pressTray(id: DecorationId, x: number, y: number): void { this.controls.pressTray(x, y); this.take(id); }

  placeFromKeyboard(id: DecorationId): void {
    Object.assign(this.controls.mouse, { x: innerWidth / 2, y: innerHeight * (DECORATIONS[id].zone === 'ground' ? 0.62 : 0.3) });
    this.take(id);
    this.drop();
  }

  toggleSound(): void { this.sound.on = !this.sound.on; this.tell({ soundOn: this.sound.on }); }

  setEffect(name: EffectName, on: boolean): void { this.renderer.effects.on[name] = on; this.tell({ effects: { ...this.renderer.effects.on } }); }

  clearStreet(): void { this.letGo(); this.items = []; this.rescore(); this.say(this.level.client.lines.cleared); }

  takePhoto(): void {
    if (this.last.happy < CONFIG.happiness.done) return;
    this.putBack();
    const src = takePhoto(this.level, this.world, this.renderer, this.items, this.now, calmQuery.matches);
    this.tell({ photo: { src, title: this.level.photo.title, earned: this.level.client.pay } });
    this.sound.notes([1200, 900], 0.8);
  }

  closePhoto(): void { this.tell({ photo: null }); this.focus(); }

  // ---------- picking up and placing ----------
  private take(kind: DecorationId, from?: Item): void {
    this.putBack();
    this.hold = { kind, spin: 0, from };
    this.tell({ holding: kind, hint: ZONE_HINTS[DECORATIONS[kind].zone] });
  }
  /** Changes your mind: something from the street goes back where it was. */
  private putBack(): void {
    const from = this.hold?.from;
    this.letGo();
    if (from) { this.items.push(from); this.rescore(); }
  }
  private letGo(): void { this.hold = null; this.tell({ holding: null, hint: null }); }

  private pointing(): Vec3 {
    const { mouse } = this.controls;
    return ray(this.player.view, mouse.x, mouse.y, this.canvas.clientWidth, this.canvas.clientHeight);
  }

  /** Hanging things face along the street, towards you. Ground things face you. */
  private facing(kind: DecorationId, spot: Spot, spin: number): number {
    const { pos, yaw } = this.player.view;
    return ('rope' in spot && DECORATIONS[kind].zone === 'hang' ? (Math.PI / 2) * (Math.sign(pos[0] - this.level.ropes[spot.rope].x) || 1) : yaw) + spin;
  }

  private drop(): void {
    if (!this.hold) return;
    const { kind, spin } = this.hold, spot = aim(this.level, kind, this.player.view.pos, this.pointing());
    this.items.push({ id: this.nextId++, kind, spot, rot: this.facing(kind, spot, spin), born: this.now });
    this.letGo();
    const before = this.last, s = this.rescore(), full = CONFIG.happiness.done;
    this.sound.notes(s.happy >= full && before.happy < full ? [523, 659, 784, 1047] : s.granted > before.granted ? [659, 988] : [440]);
    if (kind === 'fireworks') this.sound.boom();
    const { lines } = this.level.client;
    this.say(s.happy >= full ? lines.perfect : lines.placed[kind]);
  }

  private click(): void {
    if (this.hold) { this.drop(); return; }
    const d = this.pointing(), p = this.player.view.pos, what = hit(this.level, this.items, p, d), { lines } = this.level.client;
    if (what === 'client') {
      const listOpen = !this.state.listOpen;
      this.tell({ listOpen });
      this.say(listOpen ? lines.listShown : lines.listHidden);
    } else if (what) {
      this.items = this.items.filter((i) => i !== what);
      this.rescore();
      this.sound.notes([330], 1.2);
      this.take(what.kind, what);
    } else if (d[1] < -0.03) {
      const t = Math.min(CONFIG.walkReach, -p[1] / d[1]);
      this.player.goTo = [p[0] + d[0] * t, p[2] + d[2] * t];
    }
  }

  // ---------- score and speech ----------
  private score(): Score { return score(this.level.client, this.items.map((i) => i.kind)); }
  private wishes(): HudState['wishes'] { return this.level.client.wishes.map((w, i) => ({ text: w.text, done: this.last.done[i] })); }
  private rescore(): Score { this.last = this.score(); this.tell({ happy: this.last.happy, wishes: this.wishes() }); return this.last; }
  private say(text: string): void { this.speech = { text, until: this.now + CONFIG.speechSeconds }; this.hoppedAt = this.now; }
  private tell(change: Partial<HudState>): void { this.state = { ...this.state, ...change }; this.stateListeners.forEach((fn) => fn(this.state)); }

  // ---------- each frame ----------
  private readonly frame = (ms: number): void => {
    requestAnimationFrame(this.frame);
    if (this.state.photo) { this.previous = ms; return; }
    const dt = Math.min(0.05, (ms - this.previous) / 1000), calm = calmQuery.matches, { level, world, player, controls } = this;
    this.previous = ms;
    this.now += dt;
    const { now } = this, at = level.clientAt;

    const obstacles: Obstacle[] = [[at[0], at[2], level.clientRoom]];
    for (const i of this.items) { const { solid } = DECORATIONS[i.kind]; if (solid && 'at' in i.spot) obstacles.push([i.spot.at[0], i.spot.at[2], solid + 0.3]); }
    player.step(dt, controls.steps(!!this.hold), obstacles, calm);
    this.renderer.aim(player.view);

    world.showItems(this.items, now, calm);
    const { cheerful, done } = CONFIG.happiness, { clientHop } = CONFIG, mood = this.last.happy >= done ? 'joy' : this.last.happy >= cheerful ? 'happy' : 'worried';
    const hop = clamp((now - this.hoppedAt) / clientHop.seconds, 0, 1);
    const up = calm ? 0 : Math.sin(hop * Math.PI) * clientHop.height + (mood === 'joy' ? Math.abs(Math.sin(now * clientHop.joySpeed)) * clientHop.joyHeight : 0);
    world.hidePeople();
    world.showPerson(level.client.model, mood, [at[0], up, at[2]], Math.atan2(player.view.pos[0] - at[0], player.view.pos[2] - at[2]), level.client.scale);
    world.light(this.items, dt);
    world.showFireworks([...this.items.filter((i) => i.kind === 'fireworks').map((i) => ({ ...i, at: placeOf(level, i.spot) })), ...this.preview()], now, calm);
    world.draw();

    const text = now < this.speech.until ? this.speech.text : '', bubble = { text, at: this.renderer.toScreen([at[0], 1.92 + up, at[2]]) };
    this.bubbleListeners.forEach((fn) => fn(bubble));
  };

  /** Shows what you are holding or pointing at. Returns the firework being aimed, if any. */
  private preview(): { id: number; at: Vec3; born: number }[] {
    const { controls, hold, world, now, level } = this, { classList } = this.canvas, { ghost, ropeTint } = CONFIG;
    classList.toggle('hold', !!hold);
    world.tintRopes(hold && DECORATIONS[hold.kind].zone === 'hang' ? [ropeTint.base + Math.sin(now * ropeTint.speed) * ropeTint.pulse, 0.34, 0.08] : null);
    world.showGhost(null);
    if (hold && !controls.down?.moved) {
      const spot = aim(level, hold.kind, this.player.view.pos, this.pointing()), at = placeOf(level, spot), { zone } = DECORATIONS[hold.kind];
      if (zone === 'sky') return [{ id: 0, at, born: now - 1.5 }];
      world.showGhost({ kind: hold.kind, at: [at[0], at[1] + (zone === 'ground' ? ghost.lift : 0), at[2]], rot: this.facing(hold.kind, spot, hold.spin), glow: ghost.glow + Math.sin(now * ghost.speed) * ghost.pulse });
    } else if (!hold && controls.mouse.in && !controls.down) {
      const what = hit(level, this.items, this.player.view.pos, this.pointing());
      classList.toggle('over', !!what);
      if (what && what !== 'client') world.highlight(what.id);
    }
    return [];
  }
}
