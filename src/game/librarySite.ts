import { CONFIG } from '../config';
import type { BookId } from '../data/books';
import type { Library } from '../data/library';
import { M4, type Mat4, type Vec3 } from '../engine/math';
import type { View } from '../engine/renderer';
import { RACK_BOOK, TAKES } from '../models/libraryThings';
import { blockAt, blocksOf, passes, RoomFloor, type VisitFloor } from './shopSite';

/** What can be clicked in the library: a book, or the box where books go back. */
export type LibraryTarget = BookId | 'returns';
/** A book on a rack: where it stands, and where its middle is. */
export interface OnRack { book: BookId; at: Mat4; middle: Vec3 }

const LEAN = -0.3, LEDGE = 0.925, APART = 0.53;
const onRacks = (library: Library): OnRack[] => library.racks.flatMap(({ at: [x, z], turn, books }) => books.map((book, i) => {
  const at = M4.of(M4.move(x, 0, z), M4.ry(turn), M4.move((i - (books.length - 1) / 2) * APART, LEDGE, 0.1), M4.rx(LEAN));
  return { book, at, middle: M4.pt(at, [0, RACK_BOOK.high / 2, 0]) };
}));

/** The floor of the library. */
export class LibrarySite extends RoomFloor implements VisitFloor<LibraryTarget> {
  readonly shown: OnRack[];

  constructor(private readonly library: Library) {
    const { things, racks, furniture, keeper } = library, block = ([x, z]: readonly [number, number], turn: number, takes?: [number, number]) => (takes ? [blockAt(x, z, turn, ...takes)] : []);
    super(library.start, library.room, library.exit, [
      ...things.flatMap(({ kind, at, turn }) => block([at[0], at[2] + (kind === 'ladder' ? TAKES.ladder![1] / 2 : 0)], turn, TAKES[kind])),
      ...racks.flatMap((r) => block(r.at, r.turn, TAKES.rack)), ...blocksOf(furniture), blockAt(...keeper.at, 0, 0.5, 0.5),
    ], 'wood');
    this.shown = onRacks(library);
  }

  target(view: View, d: Vec3): { is: LibraryTarget | 'door'; far: number } | null {
    const { click, returns } = CONFIG.library, found: { is: LibraryTarget | 'door'; far: number; off: number }[] = [], door = this.doorAt(view, d);
    // Books stand close together, so the one you point closest to wins.
    for (const { book, middle } of this.shown) { const far = passes(view.pos, d, middle, click); if (far !== null) found.push({ is: book, far, off: Math.hypot(...middle.map((m, i) => view.pos[i] + d[i] * far - m)) }); }
    found.sort((a, b) => a.off - b.off).splice(1);
    const box = passes(view.pos, d, this.library.returns, returns);
    if (box !== null) found.push({ is: 'returns', far: box, off: 0 });
    if (door !== null) found.push({ is: 'door', far: door, off: 0 });
    return found.sort((a, b) => a.far - b.far)[0] ?? null;
  }
}
