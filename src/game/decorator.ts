import type { ColorId } from '../data/colors';
import type { BookId } from '../data/books';
import type { Touch } from '../data/sounds';
import type { Vec3 } from '../engine/math';
import type { View } from '../engine/renderer';
import type { Item, ThingId } from './aiming';
import type { HudState } from './api';

/** Somewhere you can decorate. It knows where things can go; the Decorator knows how choosing and placing works. */
export interface Site {
  items: Item[];
  name(kind: ThingId): string;
  hint(kind: ThingId): string;
  canTurn(kind: ThingId): boolean;
  /** Whether she can pick a color for it. */
  canPaint?(kind: ThingId): boolean;
  /** Whether she can draw a picture on it. */
  canDraw?(kind: ThingId): boolean;
  /** Whether it is a bed she can sleep in. */
  canSleep?(kind: ThingId): boolean;
  /** Which library book it is, if it is one. */
  canRead?(kind: ThingId): BookId | null;
  /** Whether it is something to eat or drink, and whether any is left. */
  canEat?(item: Item): 'eat' | 'drink' | 'gone' | null;
  /** One press of R or the Turn button, in radians. */
  readonly turnStep: number;
  /** Where something would go if you clicked now, and which way it would face. `spin` is how far you have turned it yourself. */
  aim(kind: ThingId, spin: number, view: View, d: Vec3): Pick<Item, 'spot' | 'rot'>;
  /** What you are pointing at. A string is something that can't be moved, such as a person. */
  hit(view: View, d: Vec3): Item | string | null;
  /** The part of `rot` that came from you turning it, so that moving something keeps it. */
  spun(item: Item, view: View): number;
  /** Things that aren't kept as items, such as wallpaper. True if it was dealt with. */
  use?(kind: ThingId, view: View, d: Vec3, color?: ColorId): boolean;
  /** Called after something has been turned, to keep it inside. */
  settle?(item: Item): void;
  /** Puts something down on the floor because what it stood on is going away. */
  setDown?(item: Item): void;
}

/** What you are about to place. `from` is where it was, if you are moving it, and `riders` are the things standing on it. */
interface Hold { kind: ThingId; color?: ColorId; spin: number; from?: Item; riders: Item[] }

/** Choosing, placing, moving, turning and deleting. The same everywhere you decorate. */
export class Decorator {
  hold: Hold | null = null;
  /** What you clicked. */
  selected: Item | null = null;
  private justPlaced = false;

  constructor(readonly site: Site, private readonly on: {
    tell(change: Partial<HudState>): void;
    view(): View;
    pointing(): Vec3;
    now(): number;
    /** Something came or went. */
    changed(): void;
    /** `item` is null for things that aren't kept as items, such as wallpaper. `moved` if it was there already. */
    placed(kind: ThingId, item: Item | null, how: { color?: ColorId; moved: boolean }): void;
    /** What your hands just did, for its sound. */
    touched(how: Touch): void;
  }) {}

  private get nextId(): number { return Math.max(0, ...this.site.items.map((i) => i.id)) + 1; }

  /** Choosing the same thing again lets go of it. */
  choose(kind: ThingId, color?: ColorId): void {
    const again = this.hold?.kind === kind && this.hold.color === color && !this.hold.from;
    this.cancel();
    if (!again) this.take(kind, color);
    this.on.touched(again ? 'tap' : 'choose');
  }
  take(kind: ThingId, color?: ColorId, spin = 0, from?: Item, riders: Item[] = []): void {
    this.select(null);
    this.hold = { kind, color, spin, from, riders };
    this.on.tell({ holding: kind, hint: this.site.hint(kind) });
  }
  private letGo(): void { this.hold = null; this.on.tell({ holding: null, hint: null }); }

  /** Something you were moving goes back where it was. */
  cancel(): void {
    const { from, riders = [] } = this.hold ?? {};
    this.letGo();
    if (from) { this.site.items.push(from, ...riders); this.on.changed(); }
  }
  /** Lets go of everything, for when you leave or a menu opens. */
  rest(): void { this.cancel(); this.select(null); }

  select(item: Item | null): void {
    if (item === this.selected) return;
    this.selected = item;
    this.tellSelected();
  }
  private tellSelected(): void {
    const { site, selected: i } = this;
    this.on.tell({ selected: i && { name: site.name(i.kind), canTurn: site.canTurn(i.kind), canPaint: !!site.canPaint?.(i.kind), canDraw: !!site.canDraw?.(i.kind), canSleep: !!site.canSleep?.(i.kind), book: site.canRead?.(i.kind) ?? null, food: site.canEat?.(i) ?? null, color: i.color ?? null } });
  }

  private lift(item: Item, riders: Item[]): void {
    this.select(null);
    this.site.items = this.site.items.filter((i) => i !== item && !riders.includes(i));
    this.on.changed();
  }
  private ridersOf(item: Item): Item[] { return this.site.items.filter((i) => 'on' in i.spot && i.spot.on === item.id); }

  move(): void {
    const item = this.selected;
    if (!item) return;
    const riders = this.ridersOf(item), spin = this.site.spun(item, this.on.view());
    this.take(item.kind, item.color, spin, item, riders); // in your hands first, so it is never nowhere
    this.lift(item, riders);
    this.on.touched('lift');
  }
  remove(): void {
    const item = this.selected;
    if (!item) return;
    this.ridersOf(item).forEach((r) => this.site.setDown?.(r));
    this.lift(item, []);
    this.on.touched('gone');
  }
  /** Null gives it back its own color. */
  paint(color: ColorId | null): void {
    const { selected } = this;
    if (!selected || !this.site.canPaint?.(selected.kind)) return;
    selected.color = color ?? undefined;
    this.tellSelected();
    this.on.changed();
    this.on.touched('tap');
  }
  spin(by: number): void {
    const { hold, selected } = this, what = hold ?? selected;
    if (hold) hold.spin += by;
    else if (selected && this.site.canTurn(selected.kind)) { selected.rot += by; this.site.settle?.(selected); this.on.changed(); }
    if (what && this.site.canTurn(what.kind)) this.on.touched('turn');
  }
  turn(): void { this.spin(this.site.turnStep); }

  /** What to show this frame: the see-through copy, what is lit up, and whether the mouse is over something. */
  look(mouse: { in: boolean }, down: { moved: boolean } | null, paused: boolean): { ghost: Omit<Item, 'id' | 'born'> | null; lit: number[]; over: boolean } {
    const { hold, selected } = this, lit = selected ? [selected.id] : [];
    if (hold) return { ghost: down?.moved ? null : { kind: hold.kind, color: hold.color, ...this.site.aim(hold.kind, hold.spin, this.on.view(), this.on.pointing()) }, lit, over: false };
    if (!mouse.in || down || paused) return { ghost: null, lit, over: false };
    const what = this.site.hit(this.on.view(), this.on.pointing());
    return { ghost: null, lit: what && typeof what !== 'string' ? [...lit, what.id] : lit, over: !!what };
  }

  drop(): void {
    if (!this.hold) return;
    const { kind, color, spin, from, riders } = this.hold, view = this.on.view(), d = this.on.pointing();
    const item: Item | null = this.site.use?.(kind, view, d, color) ? null : { id: from?.id ?? this.nextId, kind, color, ...this.site.aim(kind, spin, view, d), born: this.on.now(), plate: from?.plate };
    if (item) this.site.items.push(item, ...riders);
    this.letGo();
    this.justPlaced = true;
    this.on.placed(kind, item, { color, moved: !!from });
  }

  /** Returns what else was clicked: the name of something that can't be moved, or 'nothing'. */
  click(again: boolean): string | null {
    if (this.hold) { this.drop(); return null; }
    if (again && this.justPlaced) return null; // a double click places one thing, and doesn't then select it
    this.justPlaced = false;
    const what = this.site.hit(this.on.view(), this.on.pointing());
    if (what && typeof what !== 'string') { this.select(what); this.on.touched('tap'); return null; }
    if (what) { this.select(null); return what; }
    if (this.selected) { this.select(null); return null; }
    return 'nothing';
  }
}
