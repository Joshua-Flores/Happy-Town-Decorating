import type { ColorId } from '../data/colors';
import type { FurnitureId } from '../data/furniture';
import type { House } from '../data/house';
import type { Renderer } from '../engine/renderer';
import type { Picture, SelectionSpot, Used } from './api';
import type { Controls } from './controls';
import { HouseScene } from './houseScene';
import { HouseSite } from './houseSite';
import { Indoors, type IndoorsEvents, type IndoorsFrame } from './indoors';
import type { Pet } from './pet';
import { loadHouse, loadUsed, saveHouse, saveUsed } from './save';
import { ThingPictures } from './thingPictures';

/** Being inside your house. */
export class Home extends Indoors {
  /** What is in the bar, and for each thing when it was last used. */
  used: Used[];
  private readonly usedAt = new Map<FurnitureId, number>();
  /** Pictures somebody asked for. */
  private readonly line: ThingPictures;

  constructor(house: House, renderer: Renderer, pet: Pet, owned: readonly string[], on: IndoorsEvents) {
    super(house, new HouseSite(house, loadHouse(owned)), renderer, pet, on);
    this.used = loadUsed(owned);
    this.line = new ThingPictures(renderer);
  }
  protected save(): void { saveHouse(this.site.saved); }
  protected placed(id: FurnitureId, { color, moved }: { color?: ColorId; moved: boolean }): void { if (!moved) this.remember({ id, color }); }

  /** Things already in the bar stay where they are, so they are easy to find again. Something new goes in front, and what you haven't used for the longest time goes away. */
  private remember(thing: Used): void {
    const { used, usedAt } = this, last = (u: Used) => usedAt.get(u.id) ?? 0;
    usedAt.set(thing.id, Math.max(0, ...usedAt.values()) + 1);
    if (used.some((u) => u.id === thing.id)) this.used = used.map((u) => (u.id === thing.id ? thing : u));
    else { const oldest = used.reduce((a, b) => (last(b) <= last(a) ? b : a)); this.used = [thing, ...used.filter((u) => u !== oldest)]; }
    saveUsed(this.used);
    this.on.tell({ used: this.used });
  }

  /** The house is built the first time you go in. */
  enter(): void { this.scene ??= new HouseScene(this.house, this.site, this.renderer); this.player.restart(); this.pet.arrive(this.her, this.site, { site: this.site, ...this.house.panda }); }

  frame(dt: number, controls: Controls, how: IndoorsFrame): SelectionSpot {
    this.step(dt, controls, how, this.site);
    this.scene!.nameBeds(this.pet.met ? this.pet.name : '');
    this.drawPicture();
    this.scene!.draw(dt, this.player.view.pos, this.on.now(), how.calm);
    return this.selectionSpot();
  }

  /** Asks for pictures for the bar, the picker and the store. */
  pictures(things: Picture[], done: (key: string, src: string) => void): void { this.line.ask(things, done); }
  /** Call just before a frame is drawn, because pictures are made on the same canvas. */
  drawPicture(): void { this.line.draw(); }
  /** Pictures are still being made. */
  get isBusy(): boolean { return this.line.isBusy; }
}
