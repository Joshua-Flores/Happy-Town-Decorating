import { CONFIG } from '../config';
import type { ColorId } from '../data/colors';
import { FURNITURE, type FurnitureId } from '../data/furniture';
import type { House } from '../data/house';
import type { Surface, Touch } from '../data/sounds';
import { M4, type Vec3 } from '../engine/math';
import type { Renderer, View } from '../engine/renderer';
import type { FurnitureModelId } from '../models/furniture';
import type { HudState, SelectionSpot } from './api';
import type { Controls } from './controls';
import { Decorator } from './decorator';
import { HouseScene } from './houseScene';
import type { HouseSite } from './houseSite';
import { Player } from './movement';
import type { Leader } from './panda';
import type { Pet } from './pet';

export interface IndoorsEvents {
  tell(change: Partial<HudState>): void;
  pointing(): Vec3;
  now(): number;
  touched(how: Touch): void;
  /** Something was put down, there. Wallpaper and floors are all around you, so they have no place. */
  put(kind: FurnitureId, at: Vec3 | null): void;
}
/** One frame, as it comes from the game. `still` is when she doesn't walk, because she is talking. */
export interface IndoorsFrame { paused: boolean; still?: boolean; /** What she sees from her bed, or while she eats. She doesn't walk then. */ lying?: View | null; calm: boolean; canvas: HTMLCanvasElement }

/** Being in rooms that can be decorated: your house, or the office. It works like the party street, with the same Decorator. */
export abstract class Indoors<S extends HouseSite = HouseSite> {
  readonly decor: Decorator;
  readonly player: Player;
  protected scene: HouseScene | null = null;

  constructor(protected readonly house: House, readonly site: S, protected readonly renderer: Renderer, protected readonly pet: Pet, protected readonly on: IndoorsEvents) {
    this.player = new Player({ start: house.start, step: (from, to) => site.step(from, to) });
    this.decor = new Decorator(site, {
      tell: on.tell, pointing: on.pointing, now: on.now, view: () => this.player.view,
      changed: () => { if (!this.decor.hold) this.save(); }, // while you are moving something it is in your hands, and must not be forgotten
      placed: (kind, item, how) => { this.save(); on.put(kind as FurnitureId, item && site.ends(item as Parameters<HouseSite['ends']>[0])[1]); this.placed(kind as FurnitureId, how); },
      touched: on.touched,
    });
  }
  protected abstract save(): void;
  protected abstract placed(kind: FurnitureId, how: { color?: ColorId; moved: boolean }): void;

  /** Where she stands. */
  protected get stands(): View { return this.player.view; }
  protected get her(): Leader { const { pos, yaw } = this.stands; return { at: [pos[0], this.player.standsAt, pos[2]], yaw, inside: true }; }
  /** Whether the panda is what you point at, and no wall is in front of it. */
  private onPanda(): boolean { const { view } = this.player, d = this.on.pointing(), far = this.pet.hit(view, d); return far !== null && far < this.site.wallAhead(view, d); }

  /** Returns 'door', 'panda', or anything else that was clicked and isn't yours to move. */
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

  /** Everything but drawing it. */
  protected step(dt: number, controls: Controls, { paused, still = false, lying = null, calm, canvas }: IndoorsFrame, home: HouseSite | null): void {
    const { player, decor, site, renderer } = this, scene = this.scene!, now = this.on.now();
    if (lying) Object.assign(player.view, lying); else player.step(dt, still ? controls.still : controls.steps(!!decor.hold), calm);
    const { view } = player;
    this.pet.step(paused ? 0 : dt, this.her, site, home);
    renderer.aim(view);
    scene.showItems(now, calm, lying ? player.standsAt : view.pos[1] - CONFIG.eye);
    const { ghost, lit, over: thing } = decor.look(controls.mouse, controls.down, paused || still), kind = ghost?.kind as FurnitureId | undefined, paper = !!kind && !(kind in FURNITURE_LIFT);
    const friend = !decor.hold && controls.mouse.in && !controls.down && !paused && !still && this.onPanda(), over = thing || friend;
    canvas.classList.toggle('hold', !!decor.hold && !paper);
    canvas.classList.toggle('over', over || paper);
    (friend && !decor.selected ? [] : lit).forEach((id) => scene.things.highlight(id));
    this.pet.draw(scene.scene, view, calm, friend);
    // Wallpaper and floors show on the whole room before you click.
    scene.wear(paper ? site.papersWith(kind, view, this.on.pointing(), ghost?.color) : site.papers);
    const at = ghost && kind && !paper ? M4.of(M4.move(0, FURNITURE_LIFT[kind as FurnitureModelId], 0), site.matrix(ghost as Parameters<HouseSite['matrix']>[0])) : null;
    scene.things.ghost(at && kind ? { kind, color: ghost?.color, plate: decor.hold?.from?.plate, at, now, on: decor.hold?.riders.map((r) => ({ kind: r.kind, color: r.color, plate: r.plate, at: M4.of(at, M4.move(...('at' in r.spot ? r.spot.at : ([0, 0, 0] as Vec3))), M4.ry(r.rot)) })) } : null);
  }

  protected selectionSpot(): SelectionSpot {
    const { selected } = this.decor;
    if (!selected && !this.pet.isPicked) return null;
    const [top, bottom] = (selected ? this.site.ends(selected as Parameters<HouseSite['ends']>[0]) : this.pet.ends).map((p) => this.renderer.toScreen(p));
    return top && bottom && { top, bottom };
  }

  get view(): View { return this.player.view; }
  /** What you are standing on. */
  get underfoot(): Surface { return this.site.underfoot(this.her.at); }
}

/** Things that have a see-through copy, and how far it floats. Wallpaper and floors have none. */
const FURNITURE_LIFT = Object.fromEntries(Object.entries(FURNITURE).filter(([, f]) => f.zone !== 'wallpaper' && f.zone !== 'flooring').map(([id, f]) => [id, f.zone === 'floor' || f.zone === 'small' ? CONFIG.ghost.lift : 0])) as Record<FurnitureModelId, number>;
