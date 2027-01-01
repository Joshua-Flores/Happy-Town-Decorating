import { CONFIG } from '../config';
import { bookOf, isBook, type BookId } from '../data/books';

const KEY = 'happy-town.library';

/** The books she has borrowed, and how far she is in each book. It is remembered in the browser. */
export class BookBag {
  borrowed: readonly BookId[] = [];
  /** She has a library card, which she gets with her first book. */
  card = false;
  /** The page she is on, for every book she has started and not finished. */
  private marks: Partial<Record<BookId, number>> = {};

  /** Anything this version of the game doesn't know is left out. */
  constructor() {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null') as { borrowed?: unknown; card?: unknown; marks?: unknown } | null;
      if (!saved || typeof saved !== 'object') return;
      this.borrowed = [...new Set((Array.isArray(saved.borrowed) ? saved.borrowed : []).filter(isBook))].slice(0, CONFIG.library.most);
      this.card = saved.card === true || this.borrowed.length > 0;
      this.marks = Object.fromEntries(Object.entries(saved.marks ?? {}).filter(([id, page]) => isBook(id) && Number.isInteger(page) && (page as number) > 0 && (page as number) < bookOf(id).pages.length));
    } catch { /* starts from the beginning */ }
  }
  private save(): void { try { localStorage.setItem(KEY, JSON.stringify({ borrowed: this.borrowed, card: this.card, marks: this.marks })); } catch { /* not remembered next time */ } }

  get isFull(): boolean { return this.borrowed.length >= CONFIG.library.most; }
  has(id: BookId): boolean { return this.borrowed.includes(id); }
  take(id: BookId): boolean { if (this.isFull || this.has(id)) return false; this.borrowed = [...this.borrowed, id]; this.card = true; this.save(); return true; }
  giveBack(id: BookId): boolean { if (!this.has(id)) return false; this.borrowed = this.borrowed.filter((b) => b !== id); this.save(); return true; }

  pageOf(id: BookId): number { return this.marks[id] ?? 0; }
  /** When she has finished a book, it starts from the beginning next time. */
  mark(id: BookId, page: number): void { const { [id]: _, ...others } = this.marks; this.marks = page > 0 && page < bookOf(id).pages.length ? { ...others, [id]: page } : others; this.save(); }
}
