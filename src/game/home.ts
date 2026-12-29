import { CONFIG } from '../config';
import { FURNITURE, type FurnitureId } from '../data/furniture';
import type { House } from '../data/house';
import type { Surface, Touch } from '../data/sounds';
import { M4, type Vec3 } from '../engine/math';
import type { Renderer, View } from '../engine/renderer';
import { furnitureModel } from '../models';
import type { FurnitureModelId } from '../models/furniture';
import { FLOORINGS, paintPaper, WALLPAPERS } from '../models/papers';
import type { HudState, SelectionSpot } from './api';
import type { Controls } from './controls';
import { Decorator } from './decorator';
import { HouseScene } from './houseScene';
import { HouseSite } from './houseSite';
import { Player } from './movement';
import type { Leader } from './panda';
import type { Pet } from './pet';
import { loadHouse, saveHouse } from './save';

/** Being inside your house. It works like the party street, with the same Decorator. */
export class Home {
  readonly site: HouseSite;
  readonly decor: Decorator;
  readonly player: Player;
  private scene: HouseScene | null = null;
  private waiting: FurnitureId[] = [];
  private done: (id: FurnitureId, src: string) => void = () => {};
  private readonly made = new Map<FurnitureId, string>();

  constructor(private readonly house: House, private readonly renderer: Renderer, private readonly pet: Pet, private readonly on: {
    tell(change: Partial<HudState>): void;
    pointing(): Vec3;
    now(): number;
    touched(how: Touch): void;
    /** Something was put down, there. Wallpaper and floors are all around you, so they have no place. */
    put(kind: FurnitureId, at: Vec3 | null): void;
  }) {
    const site = (this.site = new HouseSite(house, loadHouse())), save = () => saveHouse(site.saved);
    this.player = new Player({ start: house.start, step: (from, to) => site.step(from, to) });
    this.decor = new Decorator(site, {
      tell: on.tell, pointing: on.pointing, now: on.now, view: () => this.player.view,
      changed: () => { if (!this.decor.hold) save(); }, // while you are moving something it is in your hands, and must not be forgotten
      placed: (kind, item) => { save(); on.put(kind as FurnitureId, item && site.ends(item as Parameters<HouseSite['ends']>[0])[1]); },
      touched: on.touched,
    });
  }

  /** The house is built the first time you go in. */
  enter(): void { this.scene ??= new HouseScene(this.house, this.site, this.renderer); this.player.restart(); this.pet.arrive(this.her, this.site, { site: this.site, ...this.house.panda }); }
  private get her(): Leader { const { pos, yaw } = this.player.view; return { at: [pos[0], this.player.standsAt, pos[2]], yaw, inside: true }; }
  /** Whether the panda is what you point at, and no wall is in front of it. */
  private onPanda(): boolean { const { view } = this.player, d = this.on.pointing(), far = this.pet.hit(view, d); return far !== null && far < this.site.wallAhead(view, d); }

  /** Returns 'door' or 'panda' if that is what was clicked. */
  click(again: boolean): string | null {
    if (!this.decor.hold && this.onPanda()) { this.decor.select(null); return 'panda'; }
    const picked = this.pet.isPicked;
    this.pet.pick(false);
    const what = this.decor.click(again);
    if (picked && what === 'nothing') return null; // the first click elsewhere only puts its buttons away
    if (what !== 'nothing') return what;
    const path = this.site.path(this.player.view, this.on.pointing());
    if (path) this.player.walkTo(...path);
    return null;
  }

  frame(dt: number, controls: Controls, paused: boolean, calm: boolean, canvas: HTMLCanvasElement): SelectionSpot {
    const { player, decor, site, renderer } = this, scene = this.scene!, now = this.on.now();
    player.step(dt, controls.steps(!!decor.hold), calm);
    const { view } = player;
    this.pet.step(paused ? 0 : dt, this.her, site, site);
    renderer.aim(view);
    scene.showItems(now, calm, view.pos[1] - CONFIG.eye);
    const { ghost, lit, over: thing } = decor.look(controls.mouse, controls.down, paused), kind = ghost?.kind as FurnitureId | undefined, paper = !!kind && !(kind in FURNITURE_LIFT);
    const friend = !decor.hold && controls.mouse.in && !controls.down && !paused && this.onPanda(), over = thing || friend;
    canvas.classList.toggle('hold', !!decor.hold && !paper);
    canvas.classList.toggle('over', over || paper);
    (friend && !decor.selected ? [] : lit).forEach((id) => scene.things.highlight(id));
    this.pet.draw(scene.scene, view, calm, friend);
    scene.nameBeds(this.pet.met ? this.pet.name : '');
    // Wallpaper and floors show on the whole room before you click.
    scene.wear(paper ? site.papersWith(kind, view, this.on.pointing()) : site.papers);
    const at = ghost && kind && !paper ? M4.of(M4.move(0, FURNITURE_LIFT[kind as FurnitureModelId], 0), site.matrix(ghost as Parameters<HouseSite['matrix']>[0])) : null;
    scene.things.ghost(at && kind ? { kind, at, now, on: decor.hold?.riders.map((r) => ({ kind: r.kind, at: M4.of(at, M4.move(...('at' in r.spot ? r.spot.at : ([0, 0, 0] as Vec3))), M4.ry(r.rot)) })) } : null);
    this.drawPicture();
    scene.draw(dt, view.pos);
    return this.selectionSpot();
  }

  private selectionSpot(): SelectionSpot {
    const { selected } = this.decor;
    if (!selected && !this.pet.isPicked) return null;
    const [top, bottom] = (selected ? this.site.ends(selected as Parameters<HouseSite['ends']>[0]) : this.pet.ends).map((p) => this.renderer.toScreen(p));
    return top && bottom && { top, bottom };
  }

  get view(): View { return this.player.view; }
  /** What you are standing on. */
  get underfoot(): Surface { return this.site.underfoot(this.her.at); }

  // ---------- pictures for the tray ----------
  /** They arrive one per frame, so the game never stutters. A new batch replaces whatever is still waiting. */
  pictures(ids: FurnitureId[], done: (id: FurnitureId, src: string) => void): void { this.waiting = [...ids]; this.done = done; }

  /** Call just before the frame is drawn, because pictures are made on the same canvas. */
  private drawPicture(): void {
    for (let id = this.waiting.shift(); id; id = this.waiting.shift()) {
      const had = this.made.get(id), src = had ?? this.picture(id);
      this.made.set(id, src);
      this.done(id, src);
      if (!had) return;
    }
  }
  private picture(id: FurnitureId): string {
    const { zone, size: [w, h, d] } = FURNITURE[id], { size, tilt, turn, roomy } = CONFIG.home.pictures;
    if (zone === 'wallpaper' || zone === 'flooring') {
      const small = document.createElement('canvas'), all = { ...WALLPAPERS, ...FLOORINGS };
      small.width = small.height = size;
      small.getContext('2d')!.drawImage(paintPaper(all[id as keyof typeof all]), 0, 0, size, size);
      return small.toDataURL('image/webp', 0.9);
    }
    // Wide enough for whichever is bigger, seen from this side: its width or its height.
    const wide = w * Math.cos(turn) + d * Math.sin(turn), high = h * Math.cos(tilt) + (d * Math.cos(turn) + w * Math.sin(turn)) * Math.sin(tilt), y = zone === 'wall' ? 0 : zone === 'ceiling' ? -h / 2 : h / 2;
    return this.renderer.portrait(furnitureModel(id as FurnitureModelId), { y, high: Math.max(wide, high) * roomy, turn: zone === 'wall' ? turn * 0.6 : turn, tilt: zone === 'floor' || zone === 'small' ? tilt : 0.1 }, size);
  }
}

/** Things that have a see-through copy, and how far it floats. Wallpaper and floors have none. */
const FURNITURE_LIFT = Object.fromEntries(Object.entries(FURNITURE).filter(([, f]) => f.zone !== 'wallpaper' && f.zone !== 'flooring').map(([id, f]) => [id, f.zone === 'floor' || f.zone === 'small' ? CONFIG.ghost.lift : 0])) as Record<FurnitureModelId, number>;
