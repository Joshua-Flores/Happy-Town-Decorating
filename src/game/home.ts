import type { ColorId } from '../data/colors';
import { FURNITURE, type Food, type FurnitureId } from '../data/furniture';
import type { House } from '../data/house';
import type { Look } from '../data/looks';
import { bookIn } from '../data/books';
import { FIRST_THINGS } from '../data/picker';
import { CONFIG } from '../config';
import { M4, type Vec3 } from '../engine/math';
import type { Renderer, View } from '../engine/renderer';
import type { Item } from './aiming';
import type { HudState, Picture, SelectionSpot, Used } from './api';
import type { Controls } from './controls';
import type { Day } from './day';
import { Eating } from './eating';
import { EatingHands } from './eatingHands';
import { HouseScene, type Outlook } from './houseScene';
import { HouseSite } from './houseSite';
import { Indoors, type IndoorsEvents, type IndoorsFrame } from './indoors';
import type { Night } from './night';
import type { Pet } from './pet';
import { loadHouse, loadUsed, saveHouse, saveUsed, type HomeId } from './save';
import { Sleep } from './sleep';
import type { FoodId } from '../models/servings';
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

  /** Takes something out of the bar, because she doesn't have it anymore. */
  forget(id: FurnitureId): void {
    if (!this.used.some((u) => u.id === id)) return;
    const others = this.used.filter((u) => u.id !== id), next = FIRST_THINGS.find((t) => !others.some((u) => u.id === t));
    this.used = next ? [...others, { id: next }] : others;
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

export interface HomeEvents extends IndoorsEvents {
  /** She has slept, and it is a new day. */
  morning(): void;
  /** She is out of bed, or has finished eating. */
  up(): void;
  look(): Look;
  /** She has put down a library book. There is only one of it, so it is gone from wherever it was. */
  bookMoved(id: FurnitureId, home: HomeId): void;
  /** Something has just reached her mouth. */
  bitten(food: Food): void;
}

/** Being inside your house, or your penthouse. */
export class Home extends Indoors {
  protected override readonly on: HomeEvents;
  /** While she is in bed. */
  private sleeping: Sleep | null = null;
  /** While she eats: what, and how far she is. */
  private meal: { item: Item<FurnitureId>; eating: Eating; hands: EatingHands } | null = null;
  /** `outlook` is what is outside, for a home with glass walls. The panda lives in the house, so anywhere else it only comes along. */
  constructor(readonly id: HomeId, house: House, private readonly bar: HomeBar, renderer: Renderer, pet: Pet, owned: readonly string[], private readonly day: Day, on: HomeEvents, private readonly outlook: (() => Outlook) | null = null, private readonly night: Night | null = null) {
    super(house, new HouseSite(house, loadHouse(id, owned)), renderer, pet, on);
    this.on = on;
  }
  protected save(): void { saveHouse(this.id, this.site.saved); }
  protected placed(id: FurnitureId, { color, moved }: { color?: ColorId; moved: boolean }): void {
    if (moved) return;
    this.bar.remember({ id, color });
    if (bookIn(id)) { this.takeAway(id, true); this.on.bookMoved(id, this.id); }
  }
  /** Something isn't in this home anymore, or only the newest one of it is. */
  takeAway(id: FurnitureId, butNewest = false): void {
    const all = this.site.items.filter((i) => i.kind === id), gone = butNewest ? all.slice(0, -1) : all;
    if (!gone.length) return;
    if (this.decor.selected && gone.includes(this.decor.selected as Item<FurnitureId>)) this.decor.select(null);
    this.site.items = this.site.items.filter((i) => !gone.includes(i));
    this.save();
  }
  private get isPandaHome(): boolean { return this.id === 'house'; }
  /** The way out: the spot in front of the door. */
  get door(): [number, number] { const [x, , z] = this.house.exit.at; return [x, z]; }

  /** The house is built the first time you go in. */
  enter(): void { this.scene ??= new HouseScene(this.house, this.site, this.renderer, this.day, this.outlook?.()); this.player.restart(); this.pet.arrive(this.her, this.site, this.isPandaHome ? { site: this.site, ...this.house.panda } : null); }

  /** For the panda she is still where she stood, because it can't follow her into bed. */
  protected override get stands(): View { return this.sleeping?.from ?? this.player.view; }
  /** Into the bed she has selected. */
  goToBed(): boolean {
    const bed = this.decor.selected as Item<FurnitureId> | null, pillow = bed && !this.sleeping && !this.meal && this.site.pillow(bed);
    if (!pillow) return false;
    this.decor.rest();
    this.player.stop();
    this.pet.rest();
    this.sleeping = new Sleep({ ...this.player.view }, pillow);
    this.tellSleep();
    return true;
  }
  wakeUp(): void { if (this.sleeping?.wake()) this.atDawn(); }
  private atDawn(): void { this.day.dark = 0; this.pet.rise(this.her.at); this.on.morning(); this.tellSleep(); }
  private tellSleep(): void { const step = this.sleeping?.step; this.on.tell({ sleeping: step ? { step, seconds: CONFIG.sleep.steps[step] } : null }); }
  /** What she sees in bed, or null when she isn't in it. */
  private sleep(dt: number, calm: boolean): View | null {
    const { sleeping, night } = this;
    if (!sleeping) return null;
    const was = sleeping.isMorning;
    if (sleeping.pass(dt)) { if (!was && sleeping.isMorning) this.atDawn(); else this.tellSleep(); }
    this.day.dark = sleeping.dark;
    if (night) night.level = Math.max(night.on ? 1 : 0, sleeping.dark);
    const view = sleeping.view(calm);
    if (!sleeping.step) { this.sleeping = null; this.on.up(); }
    return view;
  }

  // ---------- eating ----------
  /** One serving of the food she has selected. */
  eat(): boolean {
    const item = this.decor.selected as Item<FurnitureId> | null, food = item && FURNITURE[item.kind].food;
    if (!item || !food || this.sleeping || this.meal || item.plate?.left === 0) return false;
    const left = (item.plate?.left ?? food.servings) - 1;
    this.decor.rest();
    this.player.stop();
    item.plate = { left, at: this.on.now(), away: true };
    this.meal = { item, eating: new Eating({ ...this.player.view }, food), hands: new EatingHands(this.scene!.scene, this.on.look(), { id: item.kind as FoodId, food, n: left, color: item.color }) };
    this.on.tell({ eating: { name: FURNITURE[item.kind].name, drink: food.with === 'glass' } });
    return true;
  }
  /** What she sees while she eats, or null when she doesn't. */
  private chew(dt: number, calm: boolean): View | null {
    const { meal } = this;
    if (!meal) return null;
    const { item, eating, hands } = meal;
    if (eating.pass(dt)) { this.on.bitten(eating.food); if (eating.food.with === 'hand' && !calm) hands.crumble(CONFIG.eat.crumbs.color); }
    const view = eating.view(calm);
    hands.draw(eating.pose, view, this.above(item), dt);
    if (eating.done) this.finish();
    return view;
  }
  private above(item: Item<FurnitureId>): Vec3 { return M4.pt(this.site.matrix(item), [0, FURNITURE[item.kind].size[1] * 0.6, 0]); }
  /** What is left stays selected, so that she can go on. */
  private finish(): void {
    const { item, hands } = this.meal!;
    hands.dispose();
    this.meal = null;
    item.plate = { ...item.plate!, at: this.on.now(), away: false };
    this.on.tell({ eating: null });
    this.decor.select(item);
    this.on.up();
  }
  /** Food she hasn't eaten from for a while is whole again. */
  private refill(): void { const now = this.on.now(); for (const i of this.site.items) if (i.plate && i !== this.meal?.item && now - i.plate.at > CONFIG.eat.again) { i.plate = undefined; i.born = now; if (this.decor.selected === i) this.decor.select(null); } }

  frame(dt: number, controls: Controls, how: IndoorsFrame): SelectionSpot {
    this.night?.step(dt, how.calm);
    this.refill();
    const lying = this.sleep(dt, how.calm) ?? this.chew(dt, how.calm), home = this.isPandaHome ? this.site : null;
    this.step(dt, controls, { ...how, lying }, home);
    if (this.sleeping?.step === 'night') for (let i = 1; i < CONFIG.sleep.panda; i++) this.pet.step(dt, this.her, this.site, home); // nobody sees it, and it has to be in bed before she wakes up
    this.scene!.nameBeds(this.pet.met ? this.pet.name : '');
    this.bar.drawPicture();
    this.scene!.draw(dt, this.player.view.pos, this.on.now(), how.calm);
    return this.selectionSpot();
  }
}
