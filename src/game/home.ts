import type { ColorId } from '../data/colors';
import type { FurnitureId } from '../data/furniture';
import type { House } from '../data/house';
import type { Renderer } from '../engine/renderer';
import type { HudState, Picture, SelectionSpot, Used } from './api';
import type { Controls } from './controls';
import { HouseScene, type Outlook } from './houseScene';
import { HouseSite } from './houseSite';
import { Indoors, type IndoorsEvents, type IndoorsFrame } from './indoors';
import type { Night } from './night';
import type { Pet } from './pet';
import { loadHouse, loadUsed, saveHouse, saveUsed, type HomeId } from './save';
import { ThingPictures } from './thingPictures';

/** The bar with the things she used last, and the pictures of them. Both of her homes have the same one. */
export class HomeBar {
  /** What is in the bar, and for each thing when it was last used. */
  used: Used[];
  private readonly usedAt = new Map<FurnitureId, number>();
  /** Pictures somebody asked for. */
  private readonly line: ThingPictures;

  constructor(renderer: Renderer, owned: readonly string[], private readonly tell: (change: Partial<HudState>) => void) {
    this.used = loadUsed(owned);
    this.line = new ThingPictures(renderer);
  }

  /** Things already in the bar stay where they are, so they are easy to find again. Something new goes in front, and what you haven't used for the longest time goes away. */
  remember(thing: Used): void {
    const { used, usedAt } = this, last = (u: Used) => usedAt.get(u.id) ?? 0;
    usedAt.set(thing.id, Math.max(0, ...usedAt.values()) + 1);
    if (used.some((u) => u.id === thing.id)) this.used = used.map((u) => (u.id === thing.id ? thing : u));
    else { const oldest = used.reduce((a, b) => (last(b) <= last(a) ? b : a)); this.used = [thing, ...used.filter((u) => u !== oldest)]; }
    saveUsed(this.used);
    this.tell({ used: this.used });
  }

  /** Asks for pictures for the bar, the picker and the store. */
  pictures(things: Picture[], done: (key: string, src: string) => void): void { this.line.ask(things, done); }
  /** Call just before a frame is drawn, because pictures are made on the same canvas. */
  drawPicture(): void { this.line.draw(); }
  /** Pictures are still being made. */
  get isBusy(): boolean { return this.line.isBusy; }
}

/** Being inside your house, or your penthouse. */
export class Home extends Indoors {
  /** `outlook` is what is outside, for a home with glass walls. The panda lives in the house, so anywhere else it only comes along. */
  constructor(readonly id: HomeId, house: House, private readonly bar: HomeBar, renderer: Renderer, pet: Pet, owned: readonly string[], on: IndoorsEvents, private readonly outlook: (() => Outlook) | null = null, private readonly night: Night | null = null) {
    super(house, new HouseSite(house, loadHouse(id, owned)), renderer, pet, on);
  }
  protected save(): void { saveHouse(this.id, this.site.saved); }
  protected placed(id: FurnitureId, { color, moved }: { color?: ColorId; moved: boolean }): void { if (!moved) this.bar.remember({ id, color }); }
  private get isPandaHome(): boolean { return this.id === 'house'; }
  /** The way out: the spot in front of the door. */
  get door(): [number, number] { const [x, , z] = this.house.exit.at; return [x, z]; }

  /** The house is built the first time you go in. */
  enter(): void { this.scene ??= new HouseScene(this.house, this.site, this.renderer, this.outlook?.()); this.player.restart(); this.pet.arrive(this.her, this.site, this.isPandaHome ? { site: this.site, ...this.house.panda } : null); }

  frame(dt: number, controls: Controls, how: IndoorsFrame): SelectionSpot {
    this.night?.step(dt, how.calm);
    this.step(dt, controls, how, this.isPandaHome ? this.site : null);
    this.scene!.nameBeds(this.pet.met ? this.pet.name : '');
    this.bar.drawPicture();
    this.scene!.draw(dt, this.player.view.pos, this.on.now(), how.calm);
    return this.selectionSpot();
  }
}
