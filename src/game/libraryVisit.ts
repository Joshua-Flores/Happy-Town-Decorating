import type { Scene } from 'three';
import type { BookId } from '../data/books';
import { library } from '../data/library';
import type { Renderer } from '../engine/renderer';
import { LibraryScene, type LibrarySeen } from './libraryScene';
import { LibrarySite, type LibraryTarget } from './librarySite';
import type { Night } from './night';
import type { Pet } from './pet';
import { RoomVisit, type VisitEvents } from './roomVisit';

/** Being in the library: looking at the books, and talking to the librarian. */
export class LibraryVisit extends RoomVisit<LibraryTarget> {
  private built: LibraryScene | null = null;
  private readonly site: LibrarySite;
  private gave = 0;
  private took = 0;

  constructor(renderer: Renderer, pet: Pet, private readonly night: Night, private readonly events: VisitEvents & { shelf(of: 'all' | 'mine'): void; borrowed(): readonly BookId[]; /** The pictures on the covers, as far as they are made. */ pictures(): Readonly<Record<string, string>> }) {
    const site = new LibrarySite(library);
    super(library.keeper, site, renderer, pet, events);
    this.site = site;
  }

  protected build(): void { this.built ??= new LibraryScene(library, this.renderer, this.site.shown, this.night); }
  protected get scene(): Scene { return this.built!.scene; }
  protected draw(dt: number, seen: Omit<LibrarySeen, 'borrowed'>): void { this.night.step(dt, seen.calm); this.built!.dress(this.events.pictures()); this.built!.draw(dt, { ...seen, borrowed: this.events.borrowed() }); }

  protected get choices(): string[] { return ['Show me all the books', ...(this.events.borrowed().length ? ['I’m bringing a book back'] : []), 'Just looking, thanks!']; }
  answer(n: number): void {
    const last = this.choices.length - 1;
    this.bye();
    if (n === 0) this.events.shelf('all'); else if (n < last) this.events.shelf('mine');
  }
  /** She takes a book home. The first time ever she also gets a card. */
  lend(first: boolean): void { const { card, bought } = library.keeper.says; this.cheer(first ? card : bought[this.took++ % bought.length]); }
  takeBack(): void { const { back } = library.keeper.says; this.cheer(back[this.gave++ % back.length]); }
}
