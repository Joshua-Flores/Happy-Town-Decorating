import { CONFIG } from '../config';
import { canWear, COLOR_OF, productOf, wearing, type ProductId } from '../data/clothes';
import { stores } from '../data/stores';
import { wareOf, type WareId } from '../data/wares';
import type { ColorId } from '../data/colors';
import { DECORATIONS } from '../data/decorations';
import { FURNITURE, type FurnitureId, type Food } from '../data/furniture';
import type { House } from '../data/house';
import { fashion } from '../data/fashion';
import { FIRST_LOOK, mendLook, surprise, type Frame, type Look, type Part } from '../data/looks';
import type { PandaPart } from '../data/panda';
import { bookOf, BOOKS, thingOf, type BookId } from '../data/books';
import { library } from '../data/library';
import { ride } from '../data/busRide';
import { city } from '../data/city';
import { office as building } from '../data/office';
import { surpriseDesign, type TowerDesign } from '../data/towerLights';
import { penthouse } from '../data/penthouse';
import { arrivalOf, MAPS, townMap } from '../data/maps';
import { shops } from '../data/shops';
import type { Surface, Touch } from '../data/sounds';
import type { DecorationId, Door, DoorTo, Level, Town } from '../data/types';
import { zoo, type AnimalId } from '../data/zoo';
import type { EffectName } from '../engine/effects';
import { LOOK } from '../engine/surfaces';
import { clamp, M4, type Vec3 } from '../engine/math';
import { Beat } from '../engine/pace';
import { Renderer, type View } from '../engine/renderer';
import { GROWN_UP } from '../models/avatar';
import { placeOf, ray, type Item, type ThingId } from './aiming';
import { around, fading, together, type Around } from './around';
import { zamboniJob } from '../data/zamboni';
import { TRICKS } from '../data/skateMoves';
import type { Bubble, DrawCost, GameApi, HudState, Picture, SelectionSpot, TrayItem, Trick, Used } from './api';
import { BusRide } from './busRide';
import { CityVisit } from './cityVisit';
import { Controls } from './controls';
import type { Passerby } from './crowd';
import { Day } from './day';
import { Decorator } from './decorator';
import { FashionVisit } from './fashionVisit';
import { Home, HomeBar } from './home';
import { BookBag } from './bookBag';
import { BookPictures } from './bookPictures';
import { LibraryVisit } from './libraryVisit';
import { Night } from './night';
import { Maker, type PandaPictureRequest, type PictureRequest } from './maker';
import { Player, StreetGround } from './movement';
import type { Leader, PandaGround } from './panda';
import { Pet } from './pet';
import { OfficeVisit } from './officeVisit';
import { takePhoto } from './photo';
import { buy, earn, loadPurse, pay, savePurse, type Purse } from './purse';
import { loadLook, saveLook, type HomeId } from './save';
import { score, type Score } from './scoring';
import { ShopVisit } from './shopVisit';
import { Sound, type From } from './sound';
import { StreetSite } from './streetSite';
import { Stroll, type StrollEvents } from './stroll';
import { pavingOf, townSurface } from './underfoot';
import { heightAt } from './walker';
import { World } from './world';
import { ZooVisit } from './zooVisit';

const calmQuery = matchMedia('(prefers-reduced-motion: reduce)');

export class Game implements GameApi {
  readonly clientName: string;
  readonly tray: TrayItem[];
  state: HudState;
  private readonly site: StreetSite;
  private readonly street: Decorator;
  private readonly ground: StreetGround;
  readonly player: Player;
  private readonly bar: HomeBar;
  private readonly homes: Record<HomeId, Home>;
  readonly renderer: Renderer;
  private readonly world: World;
  private readonly controls: Controls;
  private readonly maker: Maker;
  readonly stroll: Stroll;
  readonly pet: Pet;
  /** The shops she has been in, and the one she is in now. */
  private readonly visits = new Map<string, ShopVisit>();
  private shopping: ShopVisit | null = null;
  /** The zoo, once she has been there, and whether she is there now. */
  private zoo: ZooVisit | null = null;
  /** The office building, once she has been there. */
  private office: OfficeVisit | null = null;
  /** New York, once something of it is needed, and the way there. */
  private newYork: CityVisit | null = null;
  private bus: BusRide | null = null;
  private fashion: FashionVisit | null = null;
  private library: LibraryVisit | null = null;
  /** The books she has borrowed, and the pictures in all of them. */
  private readonly bag = new BookBag();
  private readonly books: BookPictures;
  readonly night = new Night();
  readonly day = new Day();
  readonly animals = zoo.homes;
  private readonly zooPaving = pavingOf(zoo);
  private purse: Purse = loadPurse();
  /** She got her money for this party. A new party can be paid again. */
  private paid = false;
  /** What she wore before she put on something from the shop. */
  private wornBefore: Partial<Look> = {};
  private readonly sound = new Sound();
  private readonly townSurface: (at: [number, number]) => Surface;
  private readonly around: (at: [number, number]) => Around;
  /** How happy the client is before you have done anything. */
  private readonly happyAtFirst: number;
  private quackAt = 0;
  private steps = 0;
  private readonly stateListeners = new Set<(s: HudState) => void>();
  private readonly bubbleListeners = new Set<(b: Bubble) => void>();
  private readonly spotListeners = new Set<(s: SelectionSpot) => void>();
  private last: Score;
  private now = 0;
  private previous = performance.now();
  private readonly beat = new Beat(2);
  readonly cost: DrawCost = { frames: 0, calls: 0, triangles: 0, cpu: 0 };
  private speech: { text: string; until: number };
  private hoppedAt = -9;
  private changedLookAt = -9;
  private cheerUntil = -9;
  private visited = false;
  private beenHome = false;
  /** When to uncover the screen after leaving, and what to do first. */
  private fade: { at: number; then: () => void } | null = null;

  constructor(private readonly canvas: HTMLCanvasElement, private readonly level: Level, private readonly town: Town, house: House) {
    const { client } = level;
    this.renderer = new Renderer(canvas);
    const saved = loadLook(this.purse.owned), look = saved ?? FIRST_LOOK;
    this.world = new World(level, town, this.renderer, look);
    this.maker = new Maker(town);
    this.books = new BookPictures(this.renderer, (bookPictures) => this.tell({ bookPictures }));
    this.ground = new StreetGround(level);
    this.townSurface = townSurface(town, level);
    this.around = around(town, level);
    this.player = new Player(this.ground);
    this.stroll = new Stroll(town, { level, gate: this.world.town, on: {
      progress: () => ({ visited: this.visited, done: this.last.happy >= CONFIG.happiness.done, paid: this.paid }),
      enter: () => this.startJob(),
      startOver: () => { this.site.startOver(); this.paid = false; this.rescore(); this.say(client.lines.hello); },
    } }, this.outside);
    this.pet = new Pet({ tell: (change) => this.tell(change), notes: (n) => this.sound.notes(n) });
    this.clientName = client.name;
    this.tray = level.tray.map((id) => ({ id, name: DECORATIONS[id].name, icon: DECORATIONS[id].icon }));
    this.speech = { text: client.lines.hello, until: Infinity };
    const tell = (change: Partial<HudState>) => this.tell(change), pointing = () => this.pointing(), now = () => this.now, touched = (how: Touch) => this.sound.play(how);
    this.site = new StreetSite(level);
    this.street = new Decorator(this.site, { tell, pointing, now, view: () => this.player.view, changed: () => void this.rescore(), placed: (kind, item) => this.placed(kind as DecorationId, item as Item<DecorationId> | null), touched });
    const owned = [...this.purse.owned, ...this.bag.borrowed.map(thingOf)];
    this.bar = new HomeBar(this.renderer, owned, tell);
    const indoors = { tell, pointing, now, touched, put: (kind: ThingId, at: Vec3 | null) => this.putDown(kind, at), morning: () => this.newDay(), up: () => this.focus(), look: () => this.state.look, bitten: (food: Food) => this.bitten(food), bookMoved: (id: FurnitureId, home: HomeId) => this.homes[home === 'house' ? 'penthouse' : 'house'].takeAway(id) };
    this.homes = {
      house: new Home('house', house, this.bar, this.renderer, this.pet, owned, this.day, indoors),
      penthouse: new Home('penthouse', penthouse.plan, this.bar, this.renderer, this.pet, owned, this.day, indoors, () => ({ city, traffic: this.city.traffic, at: penthouse.at, night: this.night }), this.night),
    };
    this.last = this.score();
    this.happyAtFirst = this.last.happy;
    this.state = { place: 'town', home: 'house', ...this.purse, shop: null, office: null, drawing: null, borrowed: this.bag.borrowed, shelf: null, reading: null, bookPictures: {}, animal: null, near: null, nearAlso: null, talk: null, faded: false, happy: this.last.happy, tasks: this.last.tasks, photoReady: false, holding: null, hint: null, selected: null, picking: false, used: this.bar.used, menuOpen: !!saved, making: saved ? null : 'you', look, panda: this.pet.state, listOpen: true, map: null, lights: null, fashion: null, night: this.night.choice, skating: false, driving: null, sleeping: null, eating: null, soundOn: true, effects: { ...this.renderer.effects.on }, photo: null };
    this.townView = this.stroll.walker.view(0);
    this.controls = new Controls(canvas, {
      look: (dx, dy) => (this.outdoors?.walker ?? this.you).lookBy(dx, dy),
      dragStart: () => this.you.stop(), // in town you can look around while you walk
      click: (again) => this.click(again),
      walkKey: () => { this.you.stop(); this.outdoors?.walker.stop(); },
      act: (key) => { if (this.state.driving && key !== 'e') return; if (this.state.skating && key === ' ') { this.trick('jump'); return; } if (this.outdoors || this.visiting || this.atOffice || this.riding) this.act(); else if (key === 'e') this.openPicker(); },
      spin: (a) => this.decor?.spin(a),
      cancel: () => { this.pet.pick(false); if (this.decor?.hold) this.decor.cancel(); else this.decor?.select(null); },
      map: () => this.openMap(),
      remove: () => this.deleteSelected(),
      number: (n) => { if (this.state.skating) { const trick = TRICKS[n]; if (trick) this.trick(trick.is); return; } const kind = level.tray[n], used = this.bar.used[n], thing = this.state.office?.things[n]; if (this.atOffice) { if (thing) this.decor?.choose(thing.id); } else if (this.state.place === 'home') { if (used) this.home.decor.choose(used.id, used.color); } else if (kind && this.state.place === 'job') this.street.choose(kind); },
      trayDrop: () => this.decor?.drop(),
      isHolding: () => !!this.decor?.hold,
      isPaused: () => this.state.menuOpen || !!this.state.map || !!this.state.lights || !!this.atFashion || this.state.picking || !!this.state.making || !!this.state.photo || this.state.faded || !!this.state.shop?.browsing || !!this.state.shop?.looking || !!this.state.animal || this.withBooks || !!this.state.talk || !!this.state.drawing || !!this.state.sleeping || !!this.state.eating || !!this.state.office?.naming || !!this.outdoors?.busy,
    });
    this.nameTheView();
    this.pet.arrive(this.walkerNow, this.townGround, null);
  }

  /** Town, for the panda to walk on. */
  private readonly townGround: PandaGround = { step: (from, to) => { const p = this.stroll.walker.bump(to, [from[0], from[2]]); return [p[0], heightAt(this.town, p), p[1]]; } };
  private get walkerNow(): Leader { const { walker } = this.stroll; return { at: walker.feet, yaw: walker.facing + Math.PI, inside: false }; }
  private get playerNow(): Leader { const { pos, yaw } = this.player.view; return { at: [pos[0], 0, pos[2]], yaw, inside: true }; }

  /** The zoo, while she is in it. */
  private get atZoo(): ZooVisit | null { return this.state.place === 'zoo' ? this.zoo : null; }
  /** The office building, while she is in it. */
  private get atOffice(): OfficeVisit | null { return this.state.place === 'office' ? this.office : null; }
  /** The library, while she is in it. */
  private get atLibrary(): LibraryVisit | null { return this.state.place === 'library' ? this.library : null; }
  /** She is choosing a book, or reading one. */
  private get withBooks(): boolean { return !!this.state.shelf || !!this.state.reading; }
  /** Somewhere you look around and nothing can be decorated. */
  private get visiting(): ShopVisit | ZooVisit | LibraryVisit | null { return this.shopping ?? this.atZoo ?? this.atLibrary; }
  private get inTown(): boolean { return this.state.place === 'town'; }
  /** The bus, while she is on it. */
  private get riding(): BusRide | null { return this.state.place === 'bus' ? this.bus : null; }
  /** New York, while she walks around there. */
  private get inCity(): CityVisit | null { return this.state.place === 'city' ? this.newYork : null; }
  /** The fashion house, while she is in it. */
  private get atFashion(): FashionVisit | null { return this.state.place === 'fashion' ? this.fashion : null; }
  private get city(): CityVisit { return (this.newYork ??= new CityVisit(city, this.renderer, this.pet, this.outside, this.night, () => this.paidForIce())); }
  /** Walking around outside and seen from behind, in either world. */
  private get outdoors(): Stroll | null { return this.inTown ? this.stroll : this.inCity?.stroll ?? null; }
  /** Her house or her penthouse, whichever she is in. */
  private get home(): Home { return this.homes[this.state.home]; }
  private get view(): View { return this.inTown ? this.townView : this.inCity?.view ?? this.you.view; }
  /** You, wherever you are decorating. */
  private get you(): Player { return (this.visiting ?? this.atOffice ?? this.riding)?.player ?? (this.state.place === 'home' ? this.home.player : this.player); }
  /** Null outdoors, on the bus, in shops and at the zoo, where there is nothing to decorate. In the office building it is there while she is in her own office. */
  private get decor(): Decorator | null { if (this.atOffice) return this.atOffice.isDecorating ? this.atOffice.decor : null; return this.outdoors || this.riding || this.visiting || this.atFashion ? null : this.state.place === 'home' ? this.home.decor : this.street; }
  private townView: View;
  private nameTheView(): void {
    this.canvas.setAttribute('aria-label', this.state.driving ? 'Driving the Zamboni. Drive with W A S D, turn with the arrow keys or by dragging. Clean all of the ice, and then park where it was. Press E to stop.' : this.state.skating ? 'On the ice. Skate with W A S D, turn with the arrow keys or by dragging. Do tricks with ' + TRICKS.map((t, i) => `${i + 1}: ${t.name}`).join(', ') + '. Press E to leave the ice.' : this.atFashion ? `${fashion.name}. Dress three models for a fashion show.` : this.riding ? 'On the bus. Look around by dragging or with the arrow keys. Press E to skip the ride.' : this.outdoors
      ? `${(this.inCity?.city ?? this.town).name}. Walk with W A S D, turn with the arrow keys or by dragging. Press E next to a person or a door.`
      : this.atZoo ? `${zoo.name}. Walk with W A S D, turn with the arrow keys or by dragging. Press E at a fence to learn about the animals, or next to a person to talk.`
      : this.atOffice ? `${building.name}. Walk with W A S D, turn with the arrow keys or by dragging. Press E to talk to ${building.boss.name}. In your own office, click something to move, turn or delete it.`
      : this.atLibrary ? `${library.name}. Walk with W A S D, turn with the arrow keys or by dragging. Click a book to look at it, or press E to talk to ${library.keeper.name}.`
      : this.shopping ? `${this.shopping.shop.name}. Walk with W A S D, turn with the arrow keys or by dragging. Click something to look at it, or press E to talk.`
      : `${this.state.place === 'home' ? (this.state.home === 'house' ? 'My House' : penthouse.plan.name) : this.level.name}. Walk with W A S D, turn with the arrow keys or by dragging. Click something to move, turn or delete it.`);
  }

  start(): void { requestAnimationFrame(this.frame); }

  // ---------- what the HUD can ask for ----------
  onState(fn: (s: HudState) => void): () => void { this.stateListeners.add(fn); return () => this.stateListeners.delete(fn); }
  onBubble(fn: (b: Bubble) => void): () => void { this.bubbleListeners.add(fn); return () => this.bubbleListeners.delete(fn); }
  onSelectionSpot(fn: (s: SelectionSpot) => void): () => void { this.spotListeners.add(fn); return () => this.spotListeners.delete(fn); }
  focus(): void { this.controls.focus(); }

  pressTray(id: ThingId, x: number, y: number, color?: ColorId): void { this.pet.pick(false); this.controls.pressTray(x, y); this.decor?.choose(id, color); }

  placeFromKeyboard(id: ThingId, color?: ColorId): void {
    const { decor } = this, zone = id in FURNITURE ? FURNITURE[id as FurnitureId].zone : DECORATIONS[id as DecorationId].zone, low = zone === 'ground' || zone === 'floor' || zone === 'small' || zone === 'flooring';
    if (!decor) return;
    Object.assign(this.controls.mouse, { x: innerWidth / 2, y: innerHeight * (low ? 0.62 : 0.3) });
    decor.cancel();
    decor.take(id, color);
    decor.drop();
  }

  openPicker(): void { if (this.state.place !== 'home') return; this.pet.pick(false); this.decor?.rest(); this.controls.stop(); this.you.stop(); this.tell({ picking: true }); }
  closePicker(): void { this.tell({ picking: false }); this.focus(); }
  pickThing({ id, color }: Used, x: number, y: number): void {
    this.closePicker();
    this.controls.pointAt(x, y);
    this.decor?.choose(id, color);
  }

  cancel(): void { this.decor?.cancel(); }
  moveSelected(): void { this.decor?.move(); }
  turnSelected(): void { this.decor?.turn(); }
  deleteSelected(): void { if (this.decor?.selected) { this.decor.remove(); this.focus(); } }
  paintSelected(color: ColorId | null): void { this.decor?.paint(color); }
  thingPictures(things: Picture[], done: (key: string, src: string) => void): void { this.bar.pictures(things, done); }

  draw(): void { const src = this.atOffice?.paper; if (src === undefined) return; this.controls.stop(); this.you.stop(); this.tell({ drawing: { src } }); }
  endDrawing(src: string | null): void { this.tell({ drawing: null }); if (src) { this.atOffice?.keepDrawing(src); this.sound.play('wish'); } this.focus(); }
  nameOffice(name: string | null): void { this.atOffice?.nameIt(name); this.focus(); }

  act(): void { if (this.atFashion) this.atFashion.skip(); else if (this.state.driving) this.endDrive(false); else if (this.state.skating) this.leaveIce(); else if (this.riding) this.riding.skip(); else if (this.atOffice) this.atOffice.talk(); else if (this.shopping) this.shopping.talk(); else if (this.atLibrary) this.atLibrary.talk(); else (this.atZoo ?? this.outdoors)?.act(); }
  actAlso(): void { if (!this.state.driving && !this.state.skating) this.outdoors?.actAlso(); }
  answer(n: number): void { (this.visiting ?? this.atOffice ?? this.atFashion ?? this.outdoors)?.answer(n); if (!this.state.shop?.browsing && !this.state.shelf) this.focus(); }

  /** The first time, the menu opens by itself to show how decorating works. */
  private startJob(): void {
    const first = !this.visited && !this.beenHome;
    this.visited = true;
    this.controls.stop();
    this.player.restart();
    this.blockTheWay();
    this.pet.arrive(this.playerNow, this.ground, null);
    this.tell({ place: 'job', near: null, faded: false, menuOpen: first });
    this.nameTheView();
  }

  /** What walking around outside asks of the game, in both worlds. */
  private readonly outside: StrollEvents = {
    tell: (change) => this.tell(change),
    chime: (notes) => this.sound.notes(notes),
    money: () => this.purse.money,
    owns: (id) => this.purse.owned.includes(id),
    buy: (id) => { const purse = buy(this.purse, wareOf(id)); if (purse) { this.keep(purse); this.sound.play('wish'); } },
    openMap: () => this.openMap(),
    go: (to) => this.goThrough(to),
  };
  private goThrough(door: Door): void {
    if (door.to === 'zoo') { const purse = pay(this.purse, zoo.ticket); if (!purse) return; this.keep(purse); this.sound.play('wish'); }
    const toCity = this.inTown;
    this.leaveFor(() => {
      if (door.to === 'shop') this.enterShop(door.shop);
      else ({ home: () => this.enterHome(), penthouse: () => this.enterHome('penthouse'), zoo: () => this.enterZoo(), office: () => this.enterOffice(), tower: () => this.openLights(), rink: () => this.enterRink(), zamboni: () => this.enterZamboni(), fashion: () => this.enterFashion(), library: () => this.enterLibrary(), bus: () => this.enterBus(toCity) })[door.to]();
    });
  }

  // ---------- the lights of the tower ----------
  /** Goes straight to choosing the lights. It gets dark for that, to see them. */
  openLights(): void {
    if (!this.inCity) this.enterCity();
    this.controls.stop();
    this.pet.pick(false);
    this.tell({ lights: this.night.design, near: null, faded: false });
    this.nothingOver();
  }
  setLights(change: Partial<TowerDesign>): void { if (this.state.lights) this.tell({ lights: { ...this.state.lights, ...change } }); }
  surpriseLights(): void { if (this.state.lights) { this.tell({ lights: surpriseDesign(this.state.lights) }); this.sound.notes([523, 659, 784]); } }
  endLights(keep: boolean): void {
    const { lights } = this.state;
    if (!lights) return;
    if (keep) { this.night.set({ design: lights, lit: true, on: true }); this.sound.play('happy'); this.city.admire(); } else this.city.stroll.leaveThrough({ to: 'tower' });
    this.tell({ lights: null, night: this.night.choice });
    this.focus();
  }
  setNight(on: boolean): void { if (this.night.lit) { this.night.set({ on }); this.tell({ night: on }); } this.focus(); }

  // ---------- sleeping ----------
  sleep(): void {
    if (this.state.place !== 'home' || this.state.sleeping || this.state.eating || this.fade) return;
    this.controls.stop();
    if (this.home.goToBed()) { this.sound.notes([659, 523, 440, 349]); this.spotListeners.forEach((fn) => fn(null)); }
  }
  wakeUp(): void { if (this.state.sleeping) this.home.wakeUp(); }
  /** It is morning in both worlds. */
  private newDay(): void {
    this.day.begin();
    this.night.set({ on: false });
    this.night.level = 0;
    this.tell({ night: this.night.choice });
    this.sound.notes([392, 523, 659, 784]);
  }

  // ---------- eating ----------
  eat(): void {
    if (this.state.place !== 'home' || this.state.sleeping || this.state.eating || this.fade) return;
    this.controls.stop();
    if (this.home.eat()) { this.sound.play('lift'); this.spotListeners.forEach((fn) => fn(null)); }
  }
  /** A crunch is a step in the grass, and everything soft is a small cushion. */
  private bitten({ crunchy, with: by }: Food): void { const { crunch, soft, sip } = CONFIG.eat.sound; if (crunchy) this.sound.play('step-grass', { loud: crunch, size: 0.2 }); else this.sound.play('soft', { loud: by === 'glass' ? sip : soft, size: 0.2 }); }

  // ---------- in the fashion house ----------
  enterFashion(): void {
    this.fashion ??= new FashionVisit(this.renderer, this.pet, {
      tell: (change) => this.tell(change), chime: (notes) => this.sound.notes(notes), granted: (all) => this.sound.play(all ? 'happy' : 'wish', { after: CONFIG.sound.wishAfter }), leave: () => this.leave(),
      finished: ({ src, title, earned }) => { this.keep(earn(this.purse, earned)); this.tell({ photo: { src, title, of: 'show', earned } }); this.sound.play('photo'); },
    });
    this.controls.stop();
    this.pet.pick(false);
    this.tell({ place: 'fashion', near: null, faded: false });
    this.nameTheView();
    this.nothingOver();
    this.fashion.enter();
  }
  pickModel(n: number): void { this.maker.spin = 0; this.atFashion?.pickModel(n); }
  dressModel(part: Part, id: string): void { this.atFashion?.wear(part, id); }
  frameModel(frame: Frame): void { this.atFashion?.look(frame); }
  startShow(): void { this.maker.close(); this.atFashion?.begin(); }

  // ---------- on the ice ----------
  enterRink(): void {
    if (!this.inCity) this.enterCity();
    this.controls.stop();
    this.pet.pick(false);
    this.city.startSkating();
    this.tell({ skating: true, near: 'Leave the ice', faded: false });
    this.nameTheView();
    this.nothingOver();
  }
  private leaveIce(): void { if (!this.fade) this.leaveFor(() => { this.city.stopSkating(); this.tell({ skating: false, faded: false }); this.nameTheView(); this.focus(); }); }
  trick(is: Trick): void { this.city.skater?.do(is); this.focus(); }

  // ---------- driving the Zamboni ----------
  enterZamboni(): void {
    if (!this.inCity) this.enterCity();
    this.controls.stop();
    this.pet.pick(false);
    this.city.startDriving();
    this.tell({ driving: { step: 'out', clean: this.city.zamboni.ice.done }, near: 'Stop driving', faded: false });
    this.nameTheView();
    this.nothingOver();
  }
  /** Off the Zamboni. Unless the ice is clean and it is parked, she hasn't earned anything. */
  endDrive(skate: boolean): void { if (!this.fade && this.state.driving) this.leaveFor(() => { this.city.stopDriving(); this.tell({ driving: null, faded: false }); if (skate) { this.enterRink(); this.focus(); return; } this.nameTheView(); this.focus(); }); }
  private paidForIce(): void { this.keep(earn(this.purse, zamboniJob.pay)); this.sound.play('wish'); }
  get ice(): GameApi['ice'] {
    if (!this.state.driving) return null;
    const { zamboni: { ice, at, facing, lastBit }, city: { zamboni: home } } = this.city, { cells, wide, deep } = ice;
    return { cells, wide, deep, at: ice.part(at), facing, home: ice.part(home.at), last: lastBit && ice.part(lastBit) };
  }

  /** Goes straight onto the bus: to New York, or back to Happy Town. */
  enterBus(toCity: boolean): void {
    this.bus ??= new BusRide(ride, this.renderer, this.pet, { arrive: (there) => this.leaveFor(() => { if (there) { this.enterCity(); this.city.stroll.offerMap(); } else this.backInTown({ to: 'bus' }); }) }, this.night);
    this.controls.stop();
    this.pet.pick(false);
    this.bus.enter(toCity);
    this.tell({ place: 'bus', near: 'Skip the ride', faded: false });
    this.nameTheView();
    this.nothingOver();
  }
  /** Goes straight to New York, next to the bus. */
  enterCity(from: 'bus' | 'penthouse' | 'fashion' | 'library' = 'bus'): void {
    this.controls.stop();
    this.city.stroll.leaveThrough({ to: from });
    this.city.enter();
    this.tell({ place: 'city', near: null, faded: false });
    this.nameTheView();
    this.nothingOver();
  }
  /** Puts away the speech bubble and the buttons that float next to things. */
  private nothingOver(): void { this.bubbleListeners.forEach((fn) => fn({ text: '', at: null })); this.spotListeners.forEach((fn) => fn(null)); }

  /** Goes straight into your house, or your penthouse. */
  enterHome(id: HomeId = 'house'): void {
    const first = !this.visited && !this.beenHome;
    this.beenHome = true;
    this.controls.stop();
    this.homes[id].enter();
    this.tell({ place: 'home', home: id, near: null, faded: false, menuOpen: first && !this.state.making });
    this.nameTheView();
    this.bubbleListeners.forEach((fn) => fn({ text: '', at: null }));
  }

  /** Goes straight into a shop. */
  enterShop(id: string): void {
    const shop = [...shops, ...stores].find((s) => s.id === id)!;
    const visit = this.visits.get(id) ?? new ShopVisit(shop, this.renderer, this.pet, this.day, { tell: (change) => this.tell(change), pointing: () => this.pointing(), now: () => this.now, chime: (notes) => this.sound.notes(notes), browse: () => this.browse(true), owned: () => this.purse.owned });
    this.visits.set(id, visit);
    this.shopping = visit;
    this.controls.stop();
    visit.enter();
    this.tell({ place: 'shop', near: visit.near, faded: false, shop: { name: shop.name, keeper: shop.keeper.name, sells: visit.sells, browsing: false, looking: null } });
    this.nameTheView();
    this.spotListeners.forEach((fn) => fn(null));
  }

  /** Goes straight into the zoo. The ticket is paid at the gate. */
  enterZoo(): void {
    this.zoo ??= new ZooVisit(zoo, this.level.sky, this.renderer, this.pet, this.day, { tell: (change) => this.tell(change), pointing: () => this.pointing(), now: () => this.now, chime: (notes) => this.sound.notes(notes), lookAt: (id) => this.lookAtAnimal(id) });
    this.controls.stop();
    this.zoo.enter();
    this.tell({ place: 'zoo', near: null, faded: false, animal: null });
    this.nameTheView();
    this.spotListeners.forEach((fn) => fn(null));
  }
  /** Goes straight into the office building. */
  enterOffice(): void {
    this.office ??= new OfficeVisit(building, this.renderer, this.pet, this.day, {
      tell: (change) => this.tell(change), pointing: () => this.pointing(), now: () => this.now, touched: (how) => this.sound.play(how), put: (kind, at) => this.putDown(kind, at),
      chime: (notes) => this.sound.notes(notes), granted: (all) => this.sound.play(all ? 'happy' : 'wish', { after: CONFIG.sound.wishAfter }), photo: () => this.takePhoto(),
    });
    this.controls.stop();
    this.tell({ place: 'office', near: null, faded: false });
    this.office.enter();
    this.nameTheView();
    this.spotListeners.forEach((fn) => fn(null));
  }
  lookAtAnimal(id: AnimalId | null): void {
    if (!this.atZoo) return;
    this.controls.stop();
    this.you.stop();
    this.pet.pick(false);
    if (id) this.sound.play('choose');
    this.tell({ animal: id });
    if (!id) this.focus();
  }
  animalPicture(id: AnimalId, done: (src: string) => void): void { this.zoo?.picture(id, done); }

  // ---------- books ----------
  /** Goes straight into the library. */
  enterLibrary(): void {
    this.library ??= new LibraryVisit(this.renderer, this.pet, this.night, { tell: (change) => this.tell(change), pointing: () => this.pointing(), now: () => this.now, chime: (notes) => this.sound.notes(notes), shelf: (of) => this.showBooks(of), borrowed: () => this.bag.borrowed, pictures: () => this.state.bookPictures });
    this.books.want(BOOKS.map((b) => ({ book: b.id, page: b.front })));
    this.controls.stop();
    this.library.enter();
    this.tell({ place: 'library', near: this.library.near, faded: false });
    this.nameTheView();
    this.nothingOver();
  }
  private tellBooks(change: Partial<Pick<HudState, 'shelf' | 'reading' | 'borrowed'>>): void {
    this.controls.stop();
    this.you.stop();
    this.outdoors?.walker.stop();
    this.pet.pick(false);
    this.tell(change);
    if (!this.withBooks) this.focus();
  }
  showBooks(of: 'all' | 'mine' | null): void {
    if (of) { this.decor?.rest(); this.books.want(BOOKS.filter((b) => of === 'all' || this.bag.has(b.id)).map((b) => ({ book: b.id, page: b.front }))); }
    this.tellBooks({ shelf: of && { of, looking: null } });
  }
  lookAtBook(id: BookId | null): void {
    const of = this.state.shelf?.of ?? null;
    if (id) { this.sound.play('choose'); this.books.want([{ book: id, page: bookOf(id).front }]); }
    this.tellBooks({ shelf: id || of ? { of, looking: id } : null });
  }
  borrowBook(id: BookId): void {
    const first = !this.bag.card;
    if (!this.atLibrary || !this.bag.take(id)) return;
    this.bar.remember({ id: thingOf(id) });
    this.sound.play('wood');
    this.atLibrary.lend(first);
    this.tellBooks({ borrowed: this.bag.borrowed, shelf: null });
  }
  returnBook(id: BookId): void {
    if (!this.atLibrary || !this.bag.giveBack(id)) return;
    const thing = thingOf(id), { shelf } = this.state;
    for (const home of Object.values(this.homes)) home.takeAway(thing);
    this.bar.forget(thing);
    this.sound.play('wood');
    this.atLibrary.takeBack();
    // With more to bring back she goes on choosing.
    this.tellBooks({ borrowed: this.bag.borrowed, shelf: shelf?.of === 'mine' && this.bag.borrowed.length ? { of: 'mine', looking: null } : null });
  }
  readBook(id: BookId): void { if (this.state.sleeping || this.state.eating) return; this.decor?.rest(); this.sound.play('paper'); this.open(id, this.bag.pageOf(id)); }
  /** With the pictures on this page and the next ones, and the one before it. */
  private open(book: BookId, page: number): void {
    this.books.want([page, page + 1, page - 1, page + 2, bookOf(book).front].map((p) => ({ book, page: p })));
    this.tellBooks({ reading: { book, page } });
  }
  turnTo(page: number): void {
    const { reading } = this.state;
    if (!reading || page === reading.page || page < 0 || page > bookOf(reading.book).pages.length) return;
    this.sound.play('paper');
    this.bag.mark(reading.book, page);
    this.open(reading.book, page);
  }
  closeBook(): void { if (!this.state.reading) return; this.sound.play('soft'); this.tellBooks({ reading: null }); }

  // ---------- in a shop ----------
  private tellShop(change: Partial<NonNullable<HudState['shop']>>): void {
    if (!this.state.shop) return;
    this.controls.stop();
    this.you.stop();
    this.pet.pick(false);
    const shop = { ...this.state.shop, ...change };
    this.tell({ shop });
    if (!shop.browsing && !shop.looking) this.focus();
  }
  browse(open: boolean): void { this.tellShop({ browsing: open, looking: null }); }
  lookAt(id: WareId | null): void { if (id) this.sound.play('choose'); this.tellShop({ looking: id }); }
  buy(id: WareId): void {
    const purse = buy(this.purse, wareOf(id));
    if (!purse) return;
    this.keep(purse);
    this.shopping?.thank();
    this.sound.play('wish');
  }
  putOn(id: ProductId, on: boolean): void {
    const product = productOf(id)!, { part } = product, { look } = this.state, color = COLOR_OF[part];
    if (!this.purse.owned.includes(id) || (look[part] === id) === on) return;
    this.sound.play('soft');
    if (on) { if (!productOf(look[part])) Object.assign(this.wornBefore, { [part]: look[part], [color]: look[color] }); this.wear(wearing(look, product, product.color)); }
    else this.wear({ ...look, [part]: this.wornBefore[part] ?? FIRST_LOOK[part], [color]: this.wornBefore[color] ?? FIRST_LOOK[color] });
  }
  private keep(purse: Purse): void { this.purse = purse; savePurse(purse); this.tell({ ...purse }); }

  leave(): void {
    if (this.inTown || this.riding || this.fade) return;
    const { place, home } = this.state, shop = this.shopping?.shop.id;
    this.decor?.rest();
    this.you.stop();
    if (place === 'home' && home === 'house') this.pet.leaving(); else this.pet.pick(false);
    if (place === 'home' && home === 'penthouse') { this.leaveFor(() => this.enterCity('penthouse')); return; }
    if (this.state.driving) { this.endDrive(false); return; }
    if (this.state.skating) { this.leaveIce(); return; }
    if (this.atFashion) { this.maker.close(); this.leaveFor(() => { this.enterCity('fashion'); this.tell({ fashion: null }); this.rescore(); this.focus(); }); return; }
    if (this.atLibrary) { this.leaveFor(() => { this.enterCity('library'); this.focus(); }); return; }
    this.inCity?.stroll.bye();
    this.leaveFor(() => this.backInTown(place === 'job' ? null : shop ? { to: 'shop', shop } : { to: place === 'zoo' || place === 'office' ? place : place === 'city' ? 'bus' : 'home' }));
  }
  /** Outside in Happy Town, in front of the door she came out of. Without one, she comes from the party. */
  private backInTown(door: DoorTo | null): void {
    if (door) this.stroll.leaveThrough(door); else this.stroll.comeOut();
    this.shopping = null;
    this.pet.arrive(this.walkerNow, this.townGround, null);
    this.tell({ place: 'town', near: null, faded: false, shop: null, office: null, drawing: null, animal: null });
    this.rescore();
    this.nameTheView();
    this.focus();
  }
  /** Covers the screen, then goes somewhere else. */
  private leaveFor(then: () => void): void {
    this.controls.stop();
    this.tell({ faded: true, photo: null, menuOpen: false, map: null, near: null, nearAlso: null, talk: null, shelf: null, reading: null });
    this.fade = { at: this.now + CONFIG.town.enter.fade, then };
  }

  // ---------- the map ----------
  openMap(): void {
    const { outdoors, state } = this;
    if (!outdoors || !this.purse.owned.includes(townMap.id) || state.map || this.withBooks || state.menuOpen || state.talk || state.faded || state.lights || state.making) return;
    this.pet.pick(false); this.controls.stop(); outdoors.walker.stop();
    const { at, facing } = outdoors.walker;
    this.tell({ map: { world: (this.inCity?.city ?? this.town).id, at: [at[0], at[1]], facing } });
  }
  closeMap(): void { this.tell({ map: null }); this.focus(); }
  travel(name: string): void {
    const { outdoors, inCity, fade } = this, { map, skating, driving } = this.state, spot = map && MAPS[map.world].spots.find((s) => s.name === name);
    if (!outdoors || !spot || fade) return;
    this.leaveFor(() => {
      if (skating) inCity?.stopSkating();
      if (driving) inCity?.stopDriving();
      const { at, facing } = arrivalOf(inCity?.city ?? this.town, spot);
      outdoors.arrive(at, facing);
      if (inCity) inCity.enter(); else this.pet.arrive(this.walkerNow, this.townGround, null);
      this.tell({ skating: false, driving: null, faded: false });
      this.nameTheView();
      this.focus();
    });
  }

  openMenu(): void { this.pet.pick(false); this.decor?.rest(); this.controls.stop(); this.you.stop(); this.outdoors?.walker.stop(); this.tell({ menuOpen: true }); }
  closeMenu(): void { this.tell({ menuOpen: false }); this.focus(); }

  openMaker(): void { this.maker.open(); this.tell({ menuOpen: false, making: 'you' }); }
  closeMaker(): void {
    this.maker.close();
    if (this.state.making === 'panda') { this.pet.made(); this.sound.notes([523, 659, 784]); this.tell({ making: null }); this.focus(); return; }
    saveLook(this.state.look);
    this.tell({ making: null, menuOpen: true });
  }

  // ---------- your panda ----------
  cuddlePanda(): void { this.pet.cuddle(); this.focus(); }
  feedPanda(): void { this.pet.feed(); this.focus(); }
  napPanda(): void { if (this.pet.state.asleep) this.pet.wake(); else this.pet.sleep(); this.focus(); }
  callPanda(come: boolean): void { if (come) this.pet.follow(); else this.pet.goHome(this.state.place === 'home' && this.state.home === 'house' ? null : this.wayHome()); this.focus(); }
  /** From a party it leaves through the gate, in town it goes the way your house is, and in New York to the bus. */
  private wayHome(): [number, number] { if (this.shopping) { const [x, , z] = this.shopping.exit; return [x, z]; } if (this.atZoo) return [0, zoo.exit.z]; if (this.atLibrary) { const [x, , z] = library.exit.at; return [x, z]; } if (this.atOffice) { const [x, , z] = building.plan.exit.at; return [x, z]; } if (this.state.place === 'home') return this.home.door; if (this.inCity) return city.places.find((p) => p.leads.to === 'bus')!.at; if (!this.inTown) return [-60, 0]; const door = this.town.places.find((p) => p.leads.to === 'home')!; return door.at; }
  changePanda(): void { this.decor?.rest(); this.pet.pick(false); this.controls.stop(); this.you.stop(); this.outdoors?.walker.stop(); this.maker.open(); this.maker.frame = 'panda'; this.tell({ making: 'panda' }); }
  setPanda(part: PandaPart, id: string): void { this.pet.setPart(part, id); this.changedLookAt = this.now; }
  namePanda(name: string): void { this.pet.setName(name); }
  surprisePanda(): void { this.pet.surprise(); this.changedLookAt = this.now; this.cheerUntil = this.now + CONFIG.maker.cheer; this.sound.notes([523, 659, 784]); }
  pandaPictures(batch: PandaPictureRequest[], done: (key: string, src: string) => void): void { this.maker.pandaPictures(batch, done); }
  /** The first click says hi, and after that it shows what you can do. */
  private clickPanda(): void { if (!this.pet.met) { this.changePanda(); return; } this.outdoors?.walker.stop(); this.pet.pick(!this.pet.isPicked); }
  setLook(part: Part, id: string): void { if (canWear(part, id, this.purse.owned)) this.wear(mendLook({ ...this.state.look, [part]: id })); }
  surpriseLook(): void { this.wear(surprise((part, id) => canWear(part, id, this.purse.owned))); this.cheerUntil = this.now + CONFIG.maker.cheer; this.sound.notes([523, 659, 784]); }
  spinLook(by: number): void { this.maker.spin += by; }
  frameLook(frame: Frame): void { this.maker.frame = frame; }
  pictures(batch: PictureRequest[], done: (key: string, src: string) => void): void { this.maker.pictures(batch, done); }
  private wear(look: Look): void { this.world.setLook(look); saveLook(look); this.changedLookAt = this.now; this.tell({ look }); }

  toggleList(): void { this.tell({ listOpen: !this.state.listOpen }); }

  toggleSound(): void { this.sound.on = !this.sound.on; this.tell({ soundOn: this.sound.on }); }
  /** On the ice no button makes a sound. */
  tap(): void { if (!this.state.skating) this.sound.play('tap'); }

  readonly rich = LOOK.rich;
  setEffect(name: EffectName, on: boolean): void { this.renderer.effects.on[name] = on; this.tell({ effects: { ...this.renderer.effects.on } }); }

  /** Decorating it again from nothing is a new party. */
  clearStreet(): void { this.paid = false; this.street.rest(); this.site.items = []; this.rescore(); this.say(this.level.client.lines.cleared); }

  takePhoto(): void {
    if (this.atOffice) { this.officePhoto(this.atOffice); return; }
    if (this.last.happy < CONFIG.happiness.done) return;
    this.pet.pick(false);
    this.pet.hide();
    this.street.rest();
    const src = takePhoto(this.level, this.world, this.renderer, this.site.items, this.now, calmQuery.matches, this.pet.isWithYou ? this.pet : null);
    this.controls.stop();
    const earned = this.paid ? 0 : this.level.client.pay;
    this.paid = true;
    if (earned) this.keep(earn(this.purse, earned));
    this.tell({ photo: { src, title: this.level.photo.title, of: 'party', earned } });
    this.sound.play('photo');
  }
  private officePhoto(office: OfficeVisit): void {
    this.pet.pick(false);
    const photo = office.takePhoto(this.state.look);
    if (!photo) return;
    this.controls.stop();
    this.you.stop();
    if (photo.earned) this.keep(earn(this.purse, photo.earned));
    this.tell({ photo: { ...photo, of: 'office' } });
    this.sound.play('photo');
  }

  closePhoto(): void { this.tell({ photo: null }); if (this.atFashion) { this.atFashion.next(); return; } this.focus(); }

  // ---------- choosing, placing and changing ----------
  private pointing(): Vec3 {
    const { mouse } = this.controls;
    return ray(this.view, mouse.x, mouse.y, this.canvas.clientWidth, this.canvas.clientHeight);
  }

  /** Where something is from where you stand, for your ears. */
  private from(at: Vec3): From {
    const { pos, yaw } = this.view, dx = at[0] - pos[0], dz = at[2] - pos[2];
    return { pan: (dx * Math.cos(yaw) - dz * Math.sin(yaw)) / Math.max(1, Math.hypot(dx, dz)), far: Math.hypot(dx, at[1] - pos[1], dz) };
  }
  private putDown(kind: ThingId, at: Vec3 | null): void {
    if (kind in FURNITURE) { const { material, size } = FURNITURE[kind as FurnitureId]; this.sound.play(material, at ? { size: Math.max(...size), from: this.from(at) } : {}); return; }
    const { material } = DECORATIONS[kind as DecorationId];
    if (material) this.sound.play(material, { from: at && this.from(at) });
  }

  /** A firework is heard in the very frame that it bursts, from where it is: loudest right under it, and not at all from the other end of town. With reduced motion they hang still, so only the first burst is heard. */
  private hearFireworks(dt: number, calm: boolean): void {
    const { loop, rise } = CONFIG.fireworks, { first, later } = CONFIG.sound.fireworks;
    for (const i of this.site.items) {
      if (i.kind !== 'fireworks') continue;
      const age = this.now - i.born - rise, burst = Math.floor(age / loop);
      if (burst < 0 || burst === Math.floor((age - dt) / loop) || (calm && burst > 0)) continue;
      const { pan, far } = this.from(placeOf(this.level, i.spot));
      const much = fading(far, CONFIG.sound.fireworks);
      if (much) this.sound.play('fireworks', { loud: (burst ? later : first) * much, from: { pan, far: 0 } });
    }
  }

  /** A step is heard every `long` meters. `lands` is how far into that the foot comes down, from 0 to 1. */
  private hearSteps(walked: number, long: number, lands: number, on: () => Surface): void {
    const steps = Math.floor(walked / long - lands);
    if (steps === this.steps + 1) this.sound.play(`step-${on()}`, { loud: CONFIG.sound.steps.loud });
    this.steps = steps; // after going somewhere else this jumps, and nothing is heard
  }
  /** Where you see through her eyes, a foot lands when the view is at its lowest. */
  private hearOwnSteps(on: () => Surface): void { this.hearSteps(this.you.walked, (Math.PI * 2) / CONFIG.bob.stride, 0.75, on); }

  /** Birds, ducks and guests, each from where they are. More guests come the more you decorate, so a street you haven't touched is silent. Indoors it is quiet. */
  private hearAround(at: [number, number] | null | 'zoo' | 'city'): void {
    const { birds, ducks, murmur } = CONFIG.sound.around, { done } = CONFIG.happiness, guests = clamp((this.last.happy - this.happyAtFirst) / (done - this.happyAtFirst), 0, 1);
    const side = ([x, z]: [number, number]) => this.from([x, 0, z]).pan;
    this.hearZamboni(at === 'city' ? this.city.motor : null);
    if (at === 'zoo') {
      const [x, , z] = this.you.view.pos, here = together(this.zoo!.site.homes.flatMap((h) => (h.home.birds ? [h.at] : [])), [x, z], birds.zoo);
      this.sound.hum('birds', birds.loud * here.much, side(here.at));
      this.sound.hum('murmur', 0);
      return;
    }
    if (at === 'city') { const { much, at: tree } = this.city.birds; this.sound.hum('birds', birds.loud * much, side(tree)); this.sound.hum('murmur', 0); return; }
    if (!at) {
      this.sound.hum('birds', 0);
      this.sound.hum('murmur', this.state.place === 'job' ? murmur.loud * guests : 0);
      return;
    }
    const here = this.around(at);
    this.sound.hum('birds', birds.loud * here.birds.much, side(here.birds.at));
    this.sound.hum('murmur', murmur.loud * here.murmur.much * guests, here.murmur.much ? side(here.murmur.at) : 0);
    if (this.now < this.quackAt) return;
    const [soon, late] = ducks.wait, first = !this.quackAt, duck = here.ducks[Math.floor(Math.random() * here.ducks.length)];
    this.quackAt = this.now + soon + Math.random() * (late - soon);
    if (duck?.much && !first) this.sound.play(Math.random() < ducks.laugh ? 'duck-laugh' : 'duck', { loud: ducks.loud * duck.much, from: { pan: side(duck.at), far: 0 } });
  }

  /** She sits right on top of it, so it is never to one side. */
  private hearZamboni(motor: number | null): void {
    const { loud, idle, wheels, rate: [low, high] } = CONFIG.sound.around.zamboni, k = motor ?? 0;
    this.sound.hum('zamboni', motor === null ? 0 : loud * (idle + (1 - idle) * k), 0, low + (high - low) * k);
    this.sound.hum('zamboni-wheels', wheels * k);
  }

  private placed(kind: DecorationId, item: Item<DecorationId> | null): void {
    const { lines } = this.level.client, before = this.last, s = this.rescore(), full = CONFIG.happiness.done;
    this.putDown(kind, item && placeOf(this.level, item.spot));
    if (s.happy >= full && before.happy < full) this.sound.play('happy', { after: CONFIG.sound.wishAfter });
    else if (s.granted > before.granted) this.sound.play('wish', { after: CONFIG.sound.wishAfter });
    this.say(s.happy >= full ? lines.perfect : lines.placed[kind]);
  }

  private click(again: boolean): void {
    if (this.shopping) {
      const what = this.shopping.click();
      if (what === 'door') this.leave(); else if (what === 'panda') this.clickPanda(); else if (what === 'keeper') this.shopping.talk(); else if (what) this.lookAt(what);
      return;
    }
    if (this.atLibrary) {
      const what = this.atLibrary.click();
      if (what === 'door') this.leave(); else if (what === 'panda') this.clickPanda(); else if (what === 'keeper') this.atLibrary.talk(); else if (what === 'returns') { if (this.bag.borrowed.length) { this.sound.play('choose'); this.showBooks('mine'); } else this.atLibrary.talk(); } else if (what) this.lookAtBook(what);
      return;
    }
    if (this.atZoo) { const what = this.atZoo.click(); if (what === 'gate') this.leave(); else if (what === 'panda') this.clickPanda(); return; }
    if (this.atOffice) { const what = this.atOffice.click(again); if (what === 'door') this.leave(); else if (what === 'panda') this.clickPanda(); return; }
    if (this.state.place === 'home') { const what = this.home.click(again); if (what === 'door') this.leave(); else if (what === 'panda') this.clickPanda(); return; }
    if (this.riding) return; // a drag looks around, and there is nothing to click
    if (this.state.driving) { this.city.driveTo(this.view.pos, this.pointing()); return; }
    if (this.overPanda()) { this.decor?.select(null); this.clickPanda(); return; }
    const picked = this.pet.isPicked;
    this.pet.pick(false);
    if (this.state.skating) { this.city.glide(this.view.pos, this.pointing()); return; }
    if (this.outdoors) { this.outdoors.click(this.view.pos, this.pointing()); return; }
    const what = this.street.click(again), d = this.pointing(), p = this.player.view.pos, { lines } = this.level.client;
    if (what === 'client') {
      this.tap();
      this.toggleList();
      this.say(this.state.listOpen ? lines.listShown : lines.listHidden);
    } else if (what === 'nothing' && !picked && d[1] < -0.03) {
      const t = Math.min(CONFIG.walkReach, -p[1] / d[1]);
      this.player.walkTo([p[0] + d[0] * t, p[2] + d[2] * t]);
    }
  }

  /** Outside your house, whether you point at the panda. */
  private overPanda(): boolean {
    const d = this.pointing(), far = this.decor?.hold ? null : this.pet.hit(this.view, d);
    return far !== null && far < (this.outdoors?.pointedAt(this.view.pos, d)?.far ?? Infinity);
  }
  /** Whoever the mouse is on in town. */
  private get pointedAt(): Passerby | null { const { mouse, down } = this.controls; return mouse.in && !down && !this.state.menuOpen && !this.state.talk ? this.outdoors?.pointedAt(this.view.pos, this.pointing())?.person ?? null : null; }
  private get hovering(): boolean { const { mouse, down } = this.controls; return mouse.in && !down && !this.state.menuOpen && !this.state.talk && this.overPanda(); }

  // ---------- score and speech ----------
  private score(): Score { return score(this.level.client, this.site.items.map((i) => i.kind)); }
  private rescore(): Score {
    this.last = this.score();
    const { happy, tasks } = this.last, photoReady = happy >= CONFIG.happiness.done;
    // The photo button is on the list, so unfold it the moment the job is done.
    this.tell({ happy, tasks, photoReady, listOpen: this.state.listOpen || (photoReady && !this.state.photoReady) });
    return this.last;
  }
  private say(text: string): void { this.speech = { text, until: this.now + CONFIG.speechSeconds }; this.hoppedAt = this.now; }
  private tell(change: Partial<HudState>): void { this.state = { ...this.state, ...change }; this.stateListeners.forEach((fn) => fn(this.state)); }

  // ---------- each frame ----------
  /** A menu, a card or the character maker is open, so `CONFIG.frames.menus` frames are enough. Pictures for it come one per frame, so those are finished first. */
  private get isResting(): boolean {
    const { menuOpen, map, making, picking, shop, animal, drawing, office, place } = this.state;
    if (this.books.waiting) return false;
    if (!(this.withBooks || menuOpen || map || making || picking || shop?.browsing || shop?.looking || animal || drawing || office?.naming)) return false;
    return !((making || place === 'shop') && this.maker.isBusy) && !((place === 'home' || place === 'shop' || place === 'office') && this.bar.isBusy);
  }
  private readonly frame = (ms: number): void => {
    requestAnimationFrame(this.frame);
    if (this.state.photo) { this.previous = ms; return; }
    const { most, menus } = CONFIG.frames, resting = this.isResting;
    if (!this.beat.ready(ms, resting ? menus : most)) return;
    this.renderer.resting = resting;
    const began = performance.now(), { cost } = this;
    this.step(ms, resting);
    const { calls, triangles } = this.renderer.drawn;
    cost.frames++; cost.calls += calls; cost.triangles += triangles; cost.cpu += performance.now() - began;
  };
  /** One frame: everything moves on, and then it is drawn. */
  private step(ms: number, resting: boolean): void {
    const dt = Math.min(0.05, (ms - this.previous) / 1000), calm = calmQuery.matches, { level, world, player, controls } = this;
    this.previous = ms;
    this.now += dt;
    const { now } = this, at = level.clientAt;
    if (this.fade && now >= this.fade.at) { const { then } = this.fade; this.fade = null; then(); }
    if (!resting) this.day.step(dt);
    this.world.morning = this.state.place === 'job' && !this.state.making ? 0 : this.day.morning;
    // All the covers in the library are made at once, before she sees them. Any other time it is one picture per frame.
    if (this.books.waiting && this.atLibrary && !this.withBooks) { this.renderer.aim(this.view); while (this.books.waiting) this.books.drawOne(); } else this.books.drawOne();
    if (this.state.making) { this.makerFrame(dt, calm); return; }
    if (this.inTown) { this.townFrame(dt, calm); return; }
    if (this.inCity) { this.cityFrame(this.inCity, dt, calm); return; }
    if (this.riding) { this.riding.frame(dt, controls, { paused: this.state.menuOpen, calm, canvas: this.canvas }); this.hearAround(null); return; }
    if (this.atFashion) {
      const { menuOpen, faded, look, fashion: at } = this.state, { clientWidth, clientHeight } = this.canvas;
      if (at?.step === 'dress') this.maker.drawPicture(this.renderer);
      const bubble = this.atFashion.frame(dt, { paused: menuOpen || faded, calm, now, her: look, spin: this.maker.spin, aspect: clientWidth / clientHeight });
      this.hearAround(null);
      this.bubbleListeners.forEach((fn) => fn(bubble));
      return;
    }
    if (this.shopping) {
      const { menuOpen, faded, talk, shop } = this.state, open = !!shop?.browsing || !!shop?.looking, paused = menuOpen || faded || open;
      this.maker.drawPicture(this.renderer);
      this.bar.drawPicture();
      const bubble = this.shopping.frame(dt, controls, { still: paused || !!talk, talking: !!talk, paused, calm, canvas: this.canvas });
      this.hearOwnSteps(() => this.shopping?.underfoot ?? 'wood');
      this.hearAround(null);
      this.bubbleListeners.forEach((fn) => fn(paused ? { text: '', at: null } : bubble));
      const spot = this.pandaSpot();
      this.spotListeners.forEach((fn) => fn(spot));
      return;
    }
    if (this.atLibrary) {
      const { menuOpen, faded, talk } = this.state, paused = menuOpen || faded || this.withBooks, bubble = this.atLibrary.frame(dt, controls, { still: paused || !!talk, talking: !!talk, paused, calm, canvas: this.canvas });
      this.hearOwnSteps(() => this.library!.underfoot);
      this.hearAround(null);
      this.bubbleListeners.forEach((fn) => fn(paused ? { text: '', at: null } : bubble));
      const spot = this.pandaSpot();
      this.spotListeners.forEach((fn) => fn(spot));
      return;
    }
    if (this.atZoo) {
      const { menuOpen, faded, talk, animal } = this.state, paused = menuOpen || faded || !!animal, bubble = this.atZoo.frame(dt, controls, { still: paused || !!talk, paused, calm, canvas: this.canvas });
      this.hearOwnSteps(() => { const [x, , z] = this.you.view.pos; return this.zooPaving([x, z]) ? 'stone' : 'grass'; });
      this.hearAround('zoo');
      this.bubbleListeners.forEach((fn) => fn(paused ? { text: '', at: null } : bubble));
      const spot = this.pandaSpot();
      this.spotListeners.forEach((fn) => fn(spot));
      return;
    }
    if (this.atOffice) {
      const { menuOpen, faded, talk, drawing } = this.state, paused = menuOpen || faded || !!drawing;
      this.bar.drawPicture();
      const { bubble, spot } = this.atOffice.frame(dt, controls, { paused, still: !!talk, calm, canvas: this.canvas });
      this.hearOwnSteps(() => this.office!.underfoot);
      this.hearAround(null);
      this.bubbleListeners.forEach((fn) => fn(paused ? { text: '', at: null } : bubble));
      this.spotListeners.forEach((fn) => fn(paused ? null : spot));
      return;
    }
    if (this.state.place === 'home') {
      const spot = this.home.frame(dt, controls, { paused: this.state.menuOpen || this.state.picking || this.state.faded || this.withBooks, still: !!this.state.sleeping || !!this.state.eating, calm, canvas: this.canvas });
      this.hearOwnSteps(() => this.home.underfoot);
      this.hearAround(null);
      this.spotListeners.forEach((fn) => fn(spot));
      const hello = this.pet.met || this.state.home !== 'house' || this.withBooks || this.state.menuOpen || this.state.picking || this.state.faded || this.state.sleeping || this.state.eating || this.state.holding ? '' : 'Hi! Click me!', bubble = { text: hello, at: this.renderer.toScreen(this.pet.ends[0]) };
      this.bubbleListeners.forEach((fn) => fn(bubble));
      return;
    }

    const { items } = this.site;
    this.blockTheWay();
    player.step(dt, controls.steps(!!this.street.hold), calm);
    this.hearOwnSteps(() => level.underfoot);
    this.hearAround(null);
    this.renderer.aim(player.view);
    this.pet.step(this.state.menuOpen ? 0 : dt, this.playerNow, this.ground, null);

    world.things.show(items, now, calm);
    this.pet.draw(this.renderer.scene, player.view, calm, this.hovering);
    const { clientHop } = CONFIG, mood = this.clientMood();
    const hop = clamp((now - this.hoppedAt) / clientHop.seconds, 0, 1);
    const up = calm ? 0 : Math.sin(hop * Math.PI) * clientHop.height + (mood === 'joy' ? Math.abs(Math.sin(now * clientHop.joySpeed)) * clientHop.joyHeight : 0);
    world.hidePeople();
    world.showPerson(level.client.model, mood, [at[0], up, at[2]], Math.atan2(player.view.pos[0] - at[0], player.view.pos[2] - at[2]), level.client.scale);
    world.light(items, dt);
    world.showFireworks([...items.filter((i) => i.kind === 'fireworks').map((i) => ({ ...i, at: placeOf(level, i.spot) })), ...this.preview()], now, calm);
    this.hearFireworks(dt, calm);
    world.draw();

    const text = now < this.speech.until ? this.speech.text : '', bubble = { text, at: this.renderer.toScreen([at[0], 1.92 + up, at[2]]) };
    this.bubbleListeners.forEach((fn) => fn(bubble));
    const spot = this.selectionSpot();
    this.spotListeners.forEach((fn) => fn(spot));
  }

  /** What you and the panda have to walk around on the street. */
  private blockTheWay(): void {
    const { clientAt: at, clientRoom } = this.level;
    this.ground.obstacles = [[at[0], at[2], clientRoom]];
    for (const i of this.site.items) { const { solid } = DECORATIONS[i.kind]; if (solid && 'at' in i.spot) this.ground.obstacles.push([i.spot.at[0], i.spot.at[2], solid + 0.3]); }
  }

  private clientMood(): 'joy' | 'happy' | 'worried' { const { cheerful, done } = CONFIG.happiness; return this.last.happy >= done ? 'joy' : this.last.happy >= cheerful ? 'happy' : 'worried'; }

  private townFrame(dt: number, calm: boolean): void {
    const { stroll, world, renderer, controls, level, now } = this, { walker } = stroll, { town } = CONFIG, { client: at } = level.door;
    const { menuOpen, map } = this.state, paused = menuOpen || !!map || this.withBooks;
    if (map) this.maker.drawPicture(renderer);
    if (!paused) stroll.step(dt, stroll.busy ? controls.still : controls.steps(false), calm);
    if (!this.inTown) return; // just went in
    const { every } = CONFIG.sound.steps;
    this.hearSteps(walker.walked, (town.step.long / 2) * every, 0.5 / every, () => this.townSurface(walker.at)); // a foot lands when her legs are furthest apart
    this.townView = walker.view(dt);
    this.hearAround(walker.at);
    renderer.aim(this.townView);
    const friend = this.hovering, someone = friend ? null : this.pointedAt;
    this.canvas.classList.remove('hold');
    this.canvas.classList.toggle('over', friend || !!someone);
    this.pet.step(paused ? 0 : dt, this.walkerNow, this.townGround, null);
    this.pet.draw(renderer.scene, this.townView, calm, friend);
    const { panda } = this.pet;
    stroll.stepCrowd(paused ? 0 : dt, [{ at: [at[0], at[2]] }, ...(panda.gone ? [] : [{ at: [panda.at[0], panda.at[2]] as [number, number] }])]);

    const feet = walker.feet, away = Math.hypot(feet[0] - at[0], feet[2] - at[2]), hears = away < town.hearFrom, mood = stroll.cheered && this.clientMood() === 'worried' ? 'happy' : this.clientMood();
    world.things.show(this.site.items, now, calm);
    world.things.ghost(null);
    world.tintRopes(null);
    world.hidePeople();
    world.showWalker(feet, walker.facing, walker.walked, walker.pace / town.walk, now, calm);
    world.showCrowd(stroll.crowd.people, someone, now, calm);
    const up = calm || mood !== 'joy' ? 0 : Math.abs(Math.sin(now * CONFIG.clientHop.joySpeed)) * CONFIG.clientHop.joyHeight;
    world.showPerson(level.client.model, mood, [at[0], up, at[2]], hears ? Math.atan2(feet[0] - at[0], feet[2] - at[2]) : -Math.PI / 2, level.client.scale);
    for (const { leads, facing: [x, , z], at: [tx, tz] } of this.town.places) if (leads.to === 'zoo') { const close = Math.hypot(feet[0] - x, feet[2] - z) < town.hearFrom; world.showPerson('zookeeper', close && !stroll.host ? 'happy' : 'calm', [x, 0, z], close ? Math.atan2(feet[0] - x, feet[2] - z) : Math.atan2(tx - x, tz - z), 1); }
    world.town.live(now, calm);
    world.town.mark(paused || stroll.busy ? null : walker.goTo, walker.goTo ? heightAt(this.town, walker.goTo) : 0, now, calm);
    const { ahead } = town.shadow;
    world.light(this.site.items, dt, { inTown: { at: walker.at, shadows: [feet[0] - Math.sin(walker.yaw) * ahead, feet[2] - Math.cos(walker.yaw) * ahead] } });
    world.showFireworks(this.site.items.filter((i) => i.kind === 'fireworks').map((i) => ({ ...i, at: placeOf(level, i.spot) })), now, calm);
    this.hearFireworks(dt, calm);
    world.draw();

    const text = paused || this.state.faded ? '' : stroll.line ?? (hears && !this.visited && !stroll.busy ? level.client.talk.waiting : ''), { speaker } = stroll;
    const bubble = { text, at: renderer.toScreen(speaker ? [speaker.at[0], speaker.height + speaker.high + town.people.bubble, speaker.at[1]] : stroll.host ? [stroll.host.facing[0], GROWN_UP.high + town.people.bubble + 0.1, stroll.host.facing[2]] : [at[0], 1.95 + up, at[2]]) };
    this.bubbleListeners.forEach((fn) => fn(bubble));
    const spot = this.pandaSpot();
    this.spotListeners.forEach((fn) => fn(spot));
  }

  private cityFrame(visit: CityVisit, dt: number, calm: boolean): void {
    const { every } = CONFIG.sound.steps, { menuOpen, map, faded, look, lights } = this.state, { walker } = visit.stroll;
    if (map) this.maker.drawPicture(this.renderer);
    const bubble = visit.frame(dt, this.controls, { paused: menuOpen || !!map || !!lights || this.withBooks, lights, calm, canvas: this.canvas, look, now: this.now, pointed: () => { const panda = this.hovering; return { panda, person: panda ? null : this.pointedAt }; } });
    this.hearSteps(walker.walked, (CONFIG.town.step.long / 2) * every, 0.5 / every, () => visit.underfoot);
    this.hearAround('city');
    this.bubbleListeners.forEach((fn) => fn(menuOpen || map || faded || lights || this.withBooks ? { text: '', at: null } : bubble));
    const spot = this.pandaSpot();
    this.spotListeners.forEach((fn) => fn(spot));
  }

  private makerFrame(dt: number, calm: boolean): void {
    const { maker, world, renderer, canvas, town, now } = this, { hop } = CONFIG.maker, a = clamp((now - this.changedLookAt) / hop.seconds, 0, 1), up = calm ? 0 : Math.sin(a * Math.PI) * hop.size;
    renderer.aim(maker.view(dt, calm, canvas.clientWidth / canvas.clientHeight));
    world.things.show(this.site.items, now, calm);
    world.town.live(now, calm);
    world.town.mark(null, 0, now, calm);
    world.things.ghost(null);
    world.tintRopes(null);
    world.hidePeople();
    if (this.state.making === 'panda') this.pet.pose(renderer.scene, town.maker.at, maker.facing, now < this.cheerUntil, CONFIG.panda.size * (1 + up));
    else { this.pet.hide(); world.showPerson('you', now < this.cheerUntil ? 'joy' : 'calm', town.maker.at, maker.facing, [1 - up, 1 + up, 1 - up]); }
    world.light(this.site.items, dt, { inTown: { at: [town.maker.at[0], town.maker.at[2]], shadows: [town.maker.at[0], town.maker.at[2]] } });
    this.hearAround([town.maker.at[0], town.maker.at[2]]);
    world.showFireworks([], now, calm);
    maker.drawPicture(renderer);
    world.draw();
  }

  private pandaSpot(): SelectionSpot {
    if (!this.pet.isPicked) return null;
    const [top, bottom] = this.pet.ends.map((p) => this.renderer.toScreen(p));
    return top && bottom && { top, bottom };
  }

  private selectionSpot(): SelectionSpot {
    const item = this.street.selected as Item<DecorationId> | null;
    if (!item) return this.pandaSpot();
    const [x, y, z] = placeOf(this.level, item.spot), { hit: parts } = DECORATIONS[item.kind];
    const top = this.renderer.toScreen([x, y + Math.max(...parts.map((h) => h[1] + h[3])), z]), bottom = this.renderer.toScreen([x, y + Math.min(...parts.map((h) => h[1] - h[3])), z]);
    return top && bottom && { top, bottom };
  }

  /** Shows what you are placing, pointing at or have selected. Returns the firework being aimed, if any. */
  private preview(): { id: number; at: Vec3; born: number }[] {
    const { controls, world, now, level, street } = this, { classList } = this.canvas, { ghost: float, ropeTint } = CONFIG;
    const { ghost, lit, over } = street.look(controls.mouse, controls.down, this.state.menuOpen), zone = street.hold && DECORATIONS[street.hold.kind as DecorationId].zone;
    classList.toggle('hold', !!street.hold);
    classList.toggle('over', over || this.hovering);
    world.tintRopes(zone === 'hang' ? [ropeTint.base + Math.sin(now * ropeTint.speed) * ropeTint.pulse, 0.34, 0.08] : null);
    lit.forEach((id) => world.things.highlight(id));
    const at = ghost && placeOf(level, ghost.spot);
    world.things.ghost(ghost && at && zone !== 'sky' ? { kind: ghost.kind, at: M4.of(M4.move(at[0], at[1] + (zone === 'ground' ? float.lift : 0), at[2]), M4.ry(ghost.rot)), now } : null);
    return at && zone === 'sky' ? [{ id: 0, at, born: now - 1.5 }] : [];
  }
}
