import { expect, test, type Page } from '@playwright/test';
import { CONFIG } from '../src/config';
import { bookIn, bookOf, BOOKS, thingOf, type BookId } from '../src/data/books';
import { FURNITURE } from '../src/data/furniture';
import { library } from '../src/data/library';
import { BOOK_TAB, hers, PICKER } from '../src/data/picker';
import { canPlace } from '../src/data/specials';
import { M4, type Vec3 } from '../src/engine/math';
import type { View } from '../src/engine/renderer';
import { BookBag } from '../src/game/bookBag';
import { LibrarySite } from '../src/game/librarySite';
import { LIBRARY_THINGS, libraryThing } from '../src/models/libraryThings';
import { visitGate } from './visit';

// ---------- without a browser ----------
test('every book is whole, and stands on a rack once', () => {
  expect(library.racks.flatMap((r) => r.books).sort()).toEqual(BOOKS.map((b) => b.id).sort());
  expect(new Set(BOOKS.map((b) => b.title)).size).toBe(BOOKS.length);
  for (const { id, title, by, about, pages, front, color } of BOOKS) {
    for (const t of [title, by, about]) expect(t.trim(), id).not.toBe('');
    expect(color, id).toMatch(/^#[0-9A-F]{6}$/i);
    expect(pages.length, id).toBeGreaterThan(4);
    expect(pages[front], id).toBeDefined();
    for (const [n, { text, picture }] of pages.entries()) {
      expect(text.length, `${id}, page ${n + 1}`).toBeGreaterThan(40);
      expect(text.length, `${id}, page ${n + 1} fits on a page`).toBeLessThan(290);
      expect(text, `${id}, page ${n + 1}`).not.toMatch(/['"]/); // curly ones only
      expect(picture.cast.length, `${id}, page ${n + 1}`).toBeGreaterThan(0);
    }
  }
});

test('everything in the library can be built', () => {
  for (const id of Object.keys(LIBRARY_THINGS) as (keyof typeof LIBRARY_THINGS)[]) { const { data } = libraryThing(id); expect(data.length, id).toBeGreaterThan(0); expect(data.every(Number.isFinite), id).toBe(true); }
});

test('she can walk to every rack, chair and the desk, and stays in the room', () => {
  const site = new LibrarySite(library), { x, z } = library.room, key = (p: Vec3) => p.map((v) => Math.round(v * 10)).join(), begin: Vec3 = [site.start.at[0], 0, site.start.at[1]], seen = new Map([[key(begin), begin]]), todo = [begin];
  while (todo.length) {
    const p = todo.pop()!;
    for (const [dx, dz] of [[0.1, 0], [-0.1, 0], [0, 0.1], [0, -0.1]]) { const q = site.step(p, [p[0] + dx, p[2] + dz]); if (!seen.has(key(q))) { seen.set(key(q), q); todo.push(q); } }
  }
  const spots = [...seen.values()], near = (a: number, c: number) => Math.min(...spots.map((p) => Math.hypot(p[0] - a, p[2] - c)));
  for (const [a, , c] of spots) expect(x[0] < a && a < x[1] && z[0] < c && c < z[1]).toBe(true);
  for (const { middle } of site.shown) expect(near(middle[0], middle[2])).toBeLessThan(0.9);
  for (const f of library.furniture.filter((f) => FURNITURE[f.kind].zone === 'floor')) expect(near(f.at[0], f.at[2]), f.kind).toBeLessThan(1.2);
  expect(near(library.returns[0], library.returns[2])).toBeLessThan(1);
  expect(near(library.exit.at[0], library.exit.at[2])).toBeLessThan(0.7);
});

test('pointing at the middle of a book finds that book, and not the one next to it', () => {
  const site = new LibrarySite(library);
  for (const { at: [x, z] } of library.racks) for (const from of [-1, 0, 1]) for (const { book, middle } of site.shown.filter((s) => Math.abs(s.middle[0] - x) < 1.5)) {
    const pos: Vec3 = [x + from, 1.35, z + 2], d = middle.map((m, i) => m - pos[i]), long = Math.hypot(...d), view: View = { pos, yaw: 0, pitch: 0, fov: 1 };
    expect(site.target(view, d.map((v) => v / long) as Vec3)?.is, `${book} from ${from}`).toBe(book);
  }
  expect(M4.pt(site.shown[0].at, [0, 0, 0])[1]).toBeGreaterThan(0.9); // on the ledge
});

test('three books at a time, remembered with her page, and whatever is broken is left out', () => {
  const kept = new Map<string, string>(), before = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v) } });
  try {
    const bag = new BookBag(), ids = BOOKS.map((b) => b.id), { most } = CONFIG.library;
    expect(bag.card).toBe(false);
    expect(ids.slice(0, most + 1).map((id) => bag.take(id))).toEqual([...Array<boolean>(most).fill(true), false]);
    expect(bag.take(ids[0])).toBe(false);
    bag.mark(ids[0], 3); bag.mark(ids[1], 2); bag.mark(ids[1], bookOf(ids[1]).pages.length); // finished, so it starts over
    const again = new BookBag();
    expect([again.borrowed, again.card, again.pageOf(ids[0]), again.pageOf(ids[1])]).toEqual([ids.slice(0, most), true, 3, 0]);
    expect([again.giveBack(ids[0]), again.giveBack(ids[0]), again.take(ids[most])]).toEqual([true, false, true]);
    expect(new BookBag().pageOf(ids[0])).toBe(3); // she can go on when she borrows it again
    for (const broken of ['nonsense', '[]', '5', '{"borrowed":"moon","marks":7}', '{"borrowed":["moon","moon","nothing",3],"marks":{"moon":99,"fox":-1,"x":2}}']) {
      kept.set('happy-town.library', broken);
      const mended = new BookBag();
      expect(mended.borrowed.every((id) => id === 'moon') && mended.borrowed.length < 2, broken).toBe(true);
      expect(mended.pageOf('moon') + mended.pageOf('fox'), broken).toBe(0);
    }
  } finally { if (before) Object.defineProperty(globalThis, 'localStorage', before); else delete (globalThis as { localStorage?: unknown }).localStorage; }
});

test('only books she has borrowed can stand in her house', () => {
  const tab = PICKER.find((t) => t.name === BOOK_TAB)!, moon = thingOf('moon');
  expect(hers(tab.groups, [])).toEqual([]);
  expect(hers(tab.groups, [moon]).flatMap((g) => g.things)).toEqual([moon]);
  expect([canPlace(moon, []), canPlace(moon, [moon]), canPlace('bed', [])]).toEqual([false, true, true]);
  expect([bookIn(moon), bookIn('bed')]).toEqual(['moon', null]);
});

// ---------- in the browser ----------
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
/** The game itself, for what can't be seen in the page. */
const ask = <T>(page: Page, what: string) => page.evaluate((what) => {
  const { provides } = (document.querySelector('#hud') as unknown as { __vue_app__: { _context: { provides: Record<string | symbol, unknown> } } }).__vue_app__._context;
  const game = Object.getOwnPropertySymbols(provides).map((k) => provides[k]).find((v) => (v as { endDrive: unknown })?.endDrive);
  return new Function('g', `return (${what})`)(game) as unknown;
}, what) as Promise<T>;
/** Clicks the middle of a book on its rack, or something else in the library. */
async function click(page: Page, at: Vec3): Promise<void> {
  const p = await ask<[number, number] | { x: number; y: number }>(page, `g.renderer.toScreen(${JSON.stringify(at)})`), [x, y] = Array.isArray(p) ? p : [p.x, p.y];
  await page.mouse.move(x, y);
  await page.mouse.click(x, y);
}
const middleOf = (id: BookId) => new LibrarySite(library).shown.find((s) => s.book === id)!.middle;
const titleOf = (id: BookId) => bookOf(id).title;
const stands = (page: Page, home: string) => ask<number>(page, `g.homes.${home}.site.items.filter((i) => i.kind === 'book-moon').length`);

test('she reads a book in the library, page by page, to the end', async ({ page }) => {
  const problems: string[] = [];
  page.on('pageerror', (e) => problems.push(e.message));
  await visitGate(page);
  await page.goto('/?start=library');
  await button(page, 'Keep looking').click();
  await expect(page.locator('#say')).toContainText('Welcome to the library!');
  await click(page, middleOf('fox'));
  const card = page.getByRole('dialog', { name: titleOf('fox') }), { pages } = bookOf('fox'), firstWords = (n: number) => pages[n].text.split('\n\n')[0];
  await expect(card.getByText(`by ${bookOf('fox').by}`)).toBeVisible();
  await button(page, 'Read it').click();
  await expect(page.getByText(firstWords(0))).toBeVisible();
  const picture = page.locator('.book > .left img');
  await expect(picture).toBeVisible();
  const src = await picture.getAttribute('src');
  await button(page, 'Next page').click();
  await expect(page.locator('.leaf')).toBeVisible(); // it really turns
  await expect(page.locator('.leaf')).toBeHidden();
  await expect(page.locator('.book > .right').getByText(firstWords(1))).toBeVisible();
  expect(await picture.getAttribute('src')).not.toBe(src);
  await page.keyboard.press('ArrowLeft');
  await expect(page.locator('.book > .right').getByText(firstWords(0))).toBeVisible();
  for (let n = 1; n <= pages.length; n++) { await page.keyboard.press('ArrowRight'); if (n < pages.length) await expect(page.locator('.book > .right').getByText(firstWords(n))).toBeVisible(); }
  await expect(page.getByRole('heading', { name: 'The end' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(card.getByText(`by ${bookOf('fox').by}`)).toBeVisible();
  await button(page, 'Not now').click();
  await expect(button(page, 'Menu')).toBeVisible();
  expect(problems).toEqual([]);
});

test('she borrows three books, puts one in her house, reads it there and brings it back', async ({ page }) => {
  const problems: string[] = [];
  page.on('pageerror', (e) => problems.push(e.message));
  await visitGate(page);
  await page.goto('/?start=library');
  await button(page, 'Keep looking').click();
  await expect(button(page, 'My books')).toBeHidden();
  await click(page, middleOf('moon'));
  await button(page, 'Take it home').click();
  await expect(page.locator('#say')).toContainText('library card');
  await page.keyboard.press('e');
  await button(page, 'Show me all the books').click();
  for (const id of ['robot', 'tiger'] as const) {
    if (!(await page.locator('#shelf').isVisible())) { await page.keyboard.press('e'); await button(page, 'Show me all the books').click(); }
    await page.locator('#shelf').getByRole('button', { name: titleOf(id) }).click();
    await button(page, 'Take it home').click();
  }
  await click(page, middleOf('lions'));
  await expect(page.getByText(library.keeper.says.full)).toBeVisible(); // three is all
  await expect(button(page, 'Take it home')).toBeHidden();
  await button(page, 'Not now').click();

  // At home they are in the bar, and there is only one of each.
  await page.goto('/?start=home');
  await button(page, 'Start decorating').click();
  await expect(page.locator('#housetray').getByRole('button', { name: titleOf('moon') })).toBeVisible();
  await ask(page, `g.placeFromKeyboard('book-moon')`);
  await ask(page, `g.placeFromKeyboard('book-moon')`);
  expect(await stands(page, 'house')).toBe(1);
  await ask(page, `g.decor.select(g.homes.house.site.items.find((i) => i.kind === 'book-moon'))`);
  await button(page, 'Read').click();
  await button(page, 'Next page').click();
  await button(page, 'Close the book').first().click();
  await button(page, 'My books').click();
  await expect(page.locator('#shelf .books button')).toHaveCount(3);
  await page.locator('#shelf').getByRole('button', { name: titleOf('moon') }).click();
  await expect(button(page, 'Give it back')).toBeHidden(); // only in the library
  await button(page, 'Read it').click();
  await expect(page.locator('.book > .right').getByText(bookOf('moon').pages[1].text.split('\n\n')[0])).toBeVisible(); // where she was
  await page.keyboard.press('Escape');

  // Back in the library, she puts it in the box.
  await page.goto('/?start=library');
  await button(page, 'Keep looking').click();
  expect(await stands(page, 'house')).toBe(1);
  await ask(page, `Object.assign(g.library.player.view, { pos: [1.3, g.library.player.view.pos[1], -0.6], yaw: -0.4, pitch: -0.1 })`);
  await page.waitForTimeout(200);
  await click(page, library.returns);
  await page.locator('#shelf').getByRole('button', { name: titleOf('moon') }).click();
  await button(page, 'Give it back').click();
  await expect(page.locator('#shelf .books button')).toHaveCount(2); // she can bring back more
  await button(page, 'Close').click();
  await expect(page.locator('#say')).toContainText('Thank you!');
  expect(await stands(page, 'house')).toBe(0);
  await page.goto('/?start=home');
  await button(page, 'Start decorating').click();
  expect(await stands(page, 'house')).toBe(0);
  await expect(page.locator('#housetray').getByRole('button', { name: titleOf('moon') })).toBeHidden();
  expect(problems).toEqual([]);
});

test('a book stands in one of her homes at a time, and the library’s door leads back to the steps', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('happy-town.library', '{"borrowed":["moon"]}'));
  await visitGate(page);
  await page.goto('/?start=home');
  await button(page, 'Start decorating').click();
  await ask(page, `g.placeFromKeyboard('book-moon')`);
  expect(await stands(page, 'house')).toBe(1);
  await ask(page, 'g.enterHome("penthouse")');
  await ask(page, `g.placeFromKeyboard('book-moon')`);
  expect([await stands(page, 'house'), await stands(page, 'penthouse')]).toEqual([0, 1]);

  await ask(page, 'g.enterCity()');
  await ask(page, 'g.outdoors.walker.place([-27, -32.9], Math.PI)');
  await button(page, 'Go into the library').click();
  await expect(button(page, 'Talk to Ms. Okafor')).toBeVisible();
  await button(page, 'Back to the city').click();
  await expect(button(page, 'Go into the library')).toBeVisible();
});
