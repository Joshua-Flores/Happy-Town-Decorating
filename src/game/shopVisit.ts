import { CONFIG } from '../config';
import type { Shop } from '../data/shops';
import type { Store } from '../data/stores';
import type { WareId } from '../data/wares';
import type { Surface } from '../data/sounds';
import type { Vec3 } from '../engine/math';
import type { Renderer, View } from '../engine/renderer';
import type { Bubble, HudState } from './api';
import type { Controls } from './controls';
import { Player } from './movement';
import type { Leader } from './panda';
import type { Pet } from './pet';
import { keeperHigh, type ShopView } from './shopParts';
import { ShopScene } from './shopScene';
import { passes, ShopSite, type ShopFloor } from './shopSite';
import { StoreScene } from './storeScene';
import { StoreSite } from './storeSite';

type Target = WareId | 'keeper' | 'panda' | 'door';

/** Being inside a shop: walking around, looking at things, and talking to whoever works there. */
export class ShopVisit {
  readonly player: Player;
  readonly site: ShopFloor;
  private readonly build: () => ShopView;
  private scene: ShopView | null = null;
  private been = false;
  private thanked = 0;
  private speech = { text: '', from: -9, until: -9 };
  private joyUntil = -9;

  constructor(readonly shop: Shop | Store, private readonly renderer: Renderer, private readonly pet: Pet, private readonly on: {
    tell(change: Partial<HudState>): void;
    pointing(): Vec3;
    now(): number;
    chime(notes: number[]): void;
    browse(): void;
  }) {
    if ('plan' in shop) { this.site = new StoreSite(shop); this.build = () => new StoreScene(shop, renderer); }
    else { const site = new ShopSite(shop); this.site = site; this.build = () => new ShopScene(shop, renderer, site.shown); }
    this.player = new Player(this.site);
  }

  /** The shop is built the first time you go in. */
  enter(): void {
    const { shop: { keeper } } = this;
    this.scene ??= this.build();
    this.player.restart();
    this.pet.arrive(this.her, this.site, null);
    this.say(this.been ? keeper.says.again : keeper.says.hello);
    this.been = true;
  }
  private get her(): Leader { const { pos, yaw } = this.player.view; return { at: [pos[0], this.player.standsAt, pos[2]], yaw, inside: true }; }
  get sells(): WareId[] { return this.site.sells; }
  get exit(): Vec3 { return ('plan' in this.shop ? this.shop.plan : this.shop).exit.at; }
  /** What you are standing on. */
  get underfoot(): Surface { return this.site.underfoot(this.her.at); }
  /** What the button says while nothing else is going on. Upstairs there is nobody to talk to. */
  get near(): string | null { return this.player.standsAt < 1 ? `Talk to ${this.shop.keeper.name}` : null; }

  // ---------- the shopkeeper ----------
  private say(text: string, seconds = CONFIG.shop.hello): void { const now = this.on.now(); this.speech = { text, from: now, until: now + seconds }; }
  talk(): void {
    if (!this.near) return;
    const { name, says } = this.shop.keeper;
    this.player.stop();
    this.on.chime([587, 784]);
    this.say(says.ask, Infinity);
    this.on.tell({ near: null, talk: { title: name, choices: ['Show me everything!', 'Just looking, thanks!'] } });
  }
  private lookAtKeeper(k: number): void {
    const { view } = this.player, [x, z] = this.shop.keeper.at, dx = x - view.pos[0], dz = z - view.pos[2], off = Math.atan2(-dx, -dz) - view.yaw;
    view.yaw += Math.atan2(Math.sin(off), Math.cos(off)) * k;
    view.pitch += (Math.atan2(CONFIG.shop.lookAt - view.pos[1], Math.hypot(dx, dz)) - view.pitch) * k;
  }
  answer(n: number): void { this.bye(); if (n === 0) this.on.browse(); }
  bye(): void { this.speech.until = this.on.now(); this.on.tell({ talk: null, near: this.near }); }
  /** She bought something. */
  thank(): void { const { bought } = this.shop.keeper.says; this.say(bought[this.thanked++ % bought.length]); this.joyUntil = this.on.now() + CONFIG.shop.hello; }

  // ---------- pointing and clicking ----------
  private target(): Target | null {
    const { view } = this.player, { pos } = view, d = this.on.pointing(), { click } = CONFIG.shop, [kx, kz] = this.shop.keeper.at, end = this.site.seesTo(view, d);
    const found: { is: Target; far: number }[] = [], add = (is: Target, far: number | null) => { if (far !== null && far < end) found.push({ is, far }); }, thing = this.site.target(view, d);
    if (thing) found.push(thing);
    for (const y of [0.6, 1.1, 1.6]) add('keeper', passes(pos, d, [kx, y, kz], click.keeper / (y > 1.5 ? 1.3 : 1)));
    add('panda', this.pet.hit(view, d));
    return found.sort((a, b) => a.far - b.far)[0]?.is ?? null;
  }
  /** Returns what was clicked. A click on the floor takes you there. */
  click(): Target | null {
    const what = this.target(), picked = this.pet.isPicked, { view } = this.player;
    if (what !== 'panda') this.pet.pick(false);
    if (what) { this.player.stop(); return what; }
const path = picked ? null : this.site.path(view, this.on.pointing());
    if (path) this.player.walkTo(...path);
    return null;
  }

  frame(dt: number, controls: Controls, { still, talking, paused, calm, owned, canvas }: { /** She doesn't walk, because she is talking or something is open. */ still: boolean; talking: boolean; /** Nothing can be pointed at, and the panda waits. */ paused: boolean; calm: boolean; owned: readonly WareId[]; canvas: HTMLCanvasElement }): Bubble {
    const { player, renderer } = this, scene = this.scene!, now = this.on.now(), { clientHop } = CONFIG, { keeper } = this.shop;
    if (talking) this.lookAtKeeper(calm ? 1 : 1 - Math.exp(-dt * CONFIG.shop.turnTo));
    const before = this.near;
    player.step(dt, still ? controls.still : controls.steps(false), calm);
    if (this.near !== before && !talking) this.on.tell({ near: this.near });
    this.pet.step(paused ? 0 : dt, this.her, this.site, null);
    renderer.aim(player.view);
    const over = controls.mouse.in && !controls.down && !still ? this.target() : null;
    canvas.classList.remove('hold');
    canvas.classList.toggle('over', !!over);
    this.pet.draw(scene.scene, player.view, calm, over === 'panda');
    const hop = calm ? 0 : Math.sin(Math.min(1, Math.max(0, (now - this.speech.from) / clientHop.seconds)) * Math.PI) * clientHop.height * 0.5;
    scene.draw(dt, { eye: player.view.pos, lit: over === 'panda' || over === 'door' ? null : over, owned, happy: now < this.joyUntil, hop, calm });
    return { text: now < this.speech.until && this.near ? this.speech.text : '', at: renderer.toScreen([keeper.at[0], keeperHigh(keeper) + hop + CONFIG.shop.bubble, keeper.at[1]]) };
  }

  get view(): View { return this.player.view; }
}
