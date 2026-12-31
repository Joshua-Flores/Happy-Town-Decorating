import { expect, test, type Page } from '@playwright/test';
import { CONFIG } from '../src/config';
import { city } from '../src/data/city';
import { cityfolk } from '../src/data/cityfolk';
import { canDress, fashion, FASHION_MODELS, FASHION_THEMES, grants } from '../src/data/fashion';
import { PARTS, type Look, type Part } from '../src/data/looks';
import { FIRST_DESIGN, LIGHT_COLORS, mendDesign, PATTERNS, surpriseDesign, TOWER_PARTS } from '../src/data/towerLights';
import { townsfolk } from '../src/data/townsfolk';
import { onRunway, showSeconds, starOf } from '../src/game/fashionShow';
import { fashionTasks } from '../src/game/fashionVisit';
import { partsOf, Skater } from '../src/game/skater';
import { stanceOf } from '../src/game/skateStance';
import { solidsOf } from '../src/game/solids';
import { TRICKS } from '../src/data/skateMoves';
import { rinkSkaters } from '../src/data/skaters';
import { RinkFriends } from '../src/game/rinkFriends';
import { RINK } from '../src/models/rink';
import { outOf } from '../src/models/rinkShape';
import { M4 } from '../src/engine/math';
import { ICE_JOINTS } from '../src/models/avatar';
import { SIDES } from '../src/models/body';
import { DOTS, dotAt, paintDots } from '../src/game/towerPattern';
import { towerLamps } from '../src/models/towerLamps';
import { visitGate } from './visit';

const DT = 1 / 60, seeded = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

// ---------- the tower, without a browser ----------
test('every pattern lights every part of the tower in its own color, and moves unless it is Shine', () => {
  const size = (DOTS.wide + 1) * (DOTS.rows + DOTS.needle) * 4, picture = (t: number, design = FIRST_DESIGN) => { const p = new Uint8Array(size); paintDots(design, t, p); return p; };
  const wrong: string[] = [];
  for (const { id } of PATTERNS) {
    const design = { ...FIRST_DESIGN, pattern: id };
    expect(Buffer.from(picture(0, design)).equals(Buffer.from(picture(1.3, design))), id).toBe(id === 'still');
    for (let t = 0; t < 20; t += 0.37) for (const [x, row] of [[0, 0], [11, 9], [23, 20], [12, 25], [0, 30]]) if (dotAt(design, x, row, t).some((v) => !(v >= 0 && v <= 1))) wrong.push(`${id} ${x},${row} at ${t}`);
    // Never all dark: over a while, every part shines.
    for (const row of [3, 14, 25, 31]) { let most = 0; for (let t = 0; t < 12; t += 0.1) for (let x = 0; x < DOTS.wide; x++) most = Math.max(most, ...dotAt(design, x, row, t)); expect(most, `${id} row ${row}`).toBeGreaterThan(0.5); }
  }
  expect(wrong).toEqual([]);
  for (const { id } of LIGHT_COLORS) for (const { id: part } of TOWER_PARTS) expect(Buffer.from(picture(0, { ...FIRST_DESIGN, pattern: 'still', [part]: id })).equals(Buffer.from(picture(0, { ...FIRST_DESIGN, pattern: 'still' }))), `${part} ${id}`).toBe(FIRST_DESIGN[part] === id);
});

test('the lights fit on the tower, in every row of the picture', () => {
  const tower = city.buildings.find((b) => b.top === 'spire')!, { position, uv, color } = towerLamps(tower, DOTS, 0.3), rows = new Set<number>();
  expect(position.length / 3).toBe(uv.length / 2);
  expect(position.length / 3).toBe(color.length / 4);
  expect(uv.every((v) => v > 0 && v < 1)).toBe(true);
  for (let i = 0; i < uv.length; i += 2) { rows.add(Math.floor(uv[i + 1] * (DOTS.rows + DOTS.needle))); }
  expect(rows.size).toBe(DOTS.rows + DOTS.needle);
  expect(position.every((v, i) => i % 3 || Math.abs(v) < tower.wide / 2 + 0.2)).toBe(true);
});

test('a broken save of the lights becomes a whole design, and a surprise is always another pattern', () => {
  for (const saved of [null, 3, 'x', [], { pattern: 'nope', top: 7 }]) expect(mendDesign(saved)).toEqual(FIRST_DESIGN);
  expect(mendDesign({ pattern: 'snow', top: 'lime' })).toEqual({ ...FIRST_DESIGN, pattern: 'snow', top: 'lime' });
  const random = seeded(4);
  let now = FIRST_DESIGN;
  for (let i = 0; i < 60; i++) { const next = surpriseDesign(now, random); expect(next.pattern).not.toBe(now.pattern); expect(mendDesign(next)).toEqual(next); now = next; }
});

// ---------- on the ice, without a browser ----------
const { rink } = city, outside = (s: Skater) => outOf(rink, s.at).far, skating = CONFIG.city.skating;
/** Skates around at random for a while, with keys, clicks and every trick. */
function skateAround(seconds: number, seed: number, each: (s: Skater, i: number) => void): void {
  const random = seeded(seed), s = new Skater(rink, rink.at, 0);
  let want: [number, number] | null = null;
  for (let i = 0; i < seconds * 60; i++) {
    if (i % 45 === 0) { want = random() < 0.6 ? [random() - 0.5, random() - 0.5] : null; if (random() < 0.3) s.glideTo([rink.at[0] + (random() - 0.5) * 80, rink.at[1] + (random() - 0.5) * 40]); if (random() < 0.3) s.do(TRICKS[Math.floor(random() * TRICKS.length)].is); }
    s.step(DT, want);
    each(s, i);
  }
}

test('skating for ten minutes she stays on the ice, never gets stuck, and every trick ends', () => {
  const bad: string[] = [], done = new Set<string>();
  let busy = 0;
  skateAround(600, 9, (s, i) => {
    if (!(outside(s) <= 1e-9)) bad.push(`off the ice at ${s.at}`);
    if (!(s.speed <= skating.speed + 0.01 && s.up >= 0)) bad.push(`too fast or too low at ${i}`);
    if (s.trick) done.add(s.trick.is);
    busy = s.trick ? busy + DT : 0;
    if (busy > 5) bad.push(`a trick that doesn't end at ${i}`);
  });
  expect(bad.slice(0, 5)).toEqual([]);
  expect(done.size).toBe(TRICKS.length);
  // From everywhere at the boards she gets to the middle again, and to every other side.
  for (let a = 0; a < 8; a++) for (let b = 0; b < 8; b++) {
    const spot = (k: number, far = 0.95): [number, number] => [rink.at[0] + Math.cos((k / 4) * Math.PI) * rink.half[0] * far, rink.at[1] + Math.sin((k / 4) * Math.PI) * rink.half[1] * far], to = a === b ? rink.at : spot(b), c = new Skater(rink, spot(a, 1), a);
    c.glideTo(to);
    for (let t = 0; t < 30 && c.goTo; t += DT) c.step(DT, null);
    expect(c.goTo, `${a} to ${b}`).toBeNull();
    expect(Math.hypot(c.at[0] - to[0], c.at[1] - to[1])).toBeLessThan(0.45);
  }
});

test('blades only slide forward, there is always one on the ice, and nothing jerks', () => {
  const bad: string[] = [];
  let last: { at: [number, number]; feet: number[][]; facing: number; up: number } | null = null;
  skateAround(240, 5, (s, i) => {
    const { feet, marks } = stanceOf(s, true), ends = feet.flatMap((m, k) => ICE_JOINTS.blade.z.map((z) => M4.pt(m, [SIDES[k] * ICE_JOINTS.hip[0], ICE_JOINTS.blade.y, z]))), low = Math.min(...ends.map((e) => e[1]));
    if (low < skating.ice - 1e-6) bad.push(`a blade in the ice at ${i}`);
    if (s.up === 0 && (low > skating.ice + 1e-6 || !marks.some(Boolean))) bad.push(`floating at ${i}`);
    if (feet.some((m) => m.some((v) => !Number.isFinite(v)))) bad.push(`nowhere at ${i}`);
    if (last) {
      const dx = s.at[0] - last.at[0], dz = s.at[1] - last.at[1];
      // Sideways: only the boards may push her that way.
      if (outside(s) < -0.01 && Math.abs(dx * Math.cos(s.facing) - dz * Math.sin(s.facing)) > 0.002) bad.push(`sideways at ${i}`);
      ends.forEach((e, k) => { const was = last!.feet[k], far = Math.hypot(e[0] - was[0] - dx, e[1] - was[1], e[2] - was[2] - dz); if (far > 0.13) bad.push(`a foot jumps ${far.toFixed(2)} at ${i} (${s.trick?.is} ${s.trick?.t.toFixed(2)})`); });
    }
    last = { at: [...s.at], feet: ends, facing: s.facing, up: s.up };
  });
  expect(bad.slice(0, 5)).toEqual([]);
});

test('she glides on after she lets go, leans into a curve, and a fast curve is wider than a slow one', () => {
  const s = new Skater(rink, [rink.at[0] - 8, rink.at[1]], Math.PI / 2);
  for (let t = 0; t < 1.6; t += DT) s.step(DT, [1, 0]);
  const from = s.at[0], fast = s.speed;
  for (let t = 0; t < 1; t += DT) s.step(DT, null);
  expect(s.at[0] - from).toBeGreaterThan(1.8);
  expect(s.speed).toBeGreaterThan(fast * 0.7);
  const wide = (speed: number) => { const c = new Skater(rink, rink.at, 0); c.speed = speed; for (let t = 0; t < 0.6; t += DT) c.step(DT, [Math.sin(c.facing + 1), Math.cos(c.facing + 1)]); expect(c.edge).toBeGreaterThan(0.05); return c.speed / c.curve; };
  expect(wide(4.5)).toBeGreaterThan(wide(1.5) * 2);
});

test('every trick is what it is called: spins turn on one spot, jumps fly and land backward, and all of them end facing forward', () => {
  for (const { is, kind } of TRICKS) {
    const s = new Skater(rink, [rink.at[0] - 4, rink.at[1]], Math.PI / 2), { main, held } = partsOf(is), quarter = Math.PI / 2;
    for (let t = 0; t < 1; t += DT) s.step(DT, [1, 0]);
    expect(s.do(is)).toBe(true);
    expect(s.do('spin'), 'one at a time').toBe(false);
    let high = 0, most = 0, was = 0, back = 0, spot: [number, number] | null = null, moved = 0;
    for (let n = 0; s.trick && n < 600; n++) {
      s.step(DT, null);
      if (!s.trick) break;
      high = Math.max(high, s.up); most = Math.max(most, (s.turned - was) / DT); was = s.turned;
      if (s.trick.t > main && s.trick.t < held) back = s.turned;
      if (kind === 'spin' && s.trick.t > 1.4 && s.trick.t < main) { spot ??= [...s.at]; moved = Math.max(moved, Math.hypot(s.at[0] - spot[0], s.at[1] - spot[1])); }
    }
    expect(s.trick, is).toBeNull();
    if (kind !== 'glide') { expect(Math.cos(back), `${is} lands backward`).toBeCloseTo(-1, 3); expect(Math.cos(was), `${is} ends forward`).toBeGreaterThan(0.95); }
    if (kind === 'jump') expect(high).toBeCloseTo(skating.tricks.jumps[is as 'jump'].high, 1); else expect(high).toBe(0);
    if (kind === 'spin') { expect(most).toBeGreaterThan(quarter * 6); expect(moved, `${is} stays on its spot`).toBeLessThan(0.25); }
  }
});

test('the rink is as big as a real one, and people can walk all the way around it but not through it', () => {
  expect(RINK.half).toEqual([30.5, 13]); // 61 by 26 meters
  for (const k of [0, 1] as const) { expect(rink.half[k]).toBeLessThan(RINK.half[k]); expect(rink.half[k]).toBeGreaterThan(RINK.half[k] - 0.7); }
  const walls = solidsOf(city, null), hit = ([x, z]: [number, number]) => walls.some((o) => ('r' in o ? Math.hypot(x - o.at[0], z - o.at[1]) < o.r : Math.abs(x - o.at[0]) < o.half[0] && Math.abs(z - o.at[1]) < o.half[1])), bad: string[] = [];
  const ice = { at: rink.at, half: RINK.half, corner: RINK.corner };
  // `off` meters outside the ice, all the way around.
  const spot = (a: number, off: number): [number, number] => { let near = 0, far = 60; for (let i = 0; i < 40; i++) { const mid = (near + far) / 2; if (outOf(ice, [rink.at[0] + Math.cos(a) * mid, rink.at[1] + Math.sin(a) * mid]).far < off) near = mid; else far = mid; } return [rink.at[0] + Math.cos(a) * near, rink.at[1] + Math.sin(a) * near]; };
  for (let a = 0; a < Math.PI * 2; a += 0.02) { if (!hit(spot(a, 0.2))) bad.push(`a hole at ${a}`); if (hit(spot(a, 0.36)) && !hit(spot(a, 0.6))) bad.push(`too big at ${a}`); }
  expect(bad).toEqual([]);
});

test('three others skate for ten minutes without leaving the ice, getting stuck, or falling by themselves', () => {
  const people = new RinkFriends(rink, seeded(3)), bad: string[] = [], still = people.all.map(() => 0), tricks = people.all.map(() => 0), been = people.all.map(() => new Set<number>());
  expect(people.all.length).toBe(3);
  expect(new Set([...rinkSkaters.map((s) => s.name), ...cityfolk.map((c) => c.name)]).size).toBe(rinkSkaters.length + cityfolk.length);
  let was = people.all.map((f) => f.skater.trick), close = 0;
  for (let i = 0; i < 600 * 60; i++) {
    if (people.step(DT, null)) bad.push(`a crash without her at ${i}`);
    people.all.forEach(({ who, skater: s }, k) => {
      if (outside(s) > 1e-9) bad.push(`${who.name} is off the ice`);
      if (s.fall) bad.push(`${who.name} fell`);
      still[k] = s.speed < 0.3 ? still[k] + DT : 0;
      if (still[k] > 6) bad.push(`${who.name} is stuck at ${s.at.map(Math.round)}`);
      if (s.trick && !was[k]) tricks[k]++;
      been[k].add(Math.floor((Math.atan2(s.at[1] - rink.at[1], s.at[0] - rink.at[0]) / Math.PI + 1) * 4));
      for (const o of people.all.slice(k + 1)) if (Math.hypot(s.at[0] - o.skater.at[0], s.at[1] - o.skater.at[1]) < 0.5) close++;
    });
    was = people.all.map((f) => f.skater.trick);
  }
  expect([...new Set(bad)].slice(0, 5)).toEqual([]);
  expect(close / 60, 'seconds inside each other').toBeLessThan(1);
  for (const n of tricks) expect(n).toBeGreaterThan(15);
  for (const b of been) expect(b.size, 'they go all the way around').toBeGreaterThanOrEqual(8);
});

test('when she bumps into somebody both fall and both get up, and a slow touch only pushes them apart', () => {
  /** She comes at the first of them at this speed, from this side. */
  const meet = (speed: number, side: number, seed: number) => {
    const people = new RinkFriends(rink, seeded(seed)), [friend] = people.all, s = new Skater(rink, [rink.at[0], rink.at[1]], 0), o = friend.skater, a = o.facing + side;
    o.at = [rink.at[0] + 3, rink.at[1]]; o.speed = 0; people.all.slice(1).forEach((f, i) => { f.skater.at = [rink.at[0] - 20 - i * 3, rink.at[1]]; });
    s.at = [o.at[0] - Math.sin(a) * 0.65, o.at[1] - Math.cos(a) * 0.65]; s.facing = a; s.speed = speed;
    return { people, friend, s, o };
  };
  const bad: string[] = [];
  for (let k = 0; k < 24; k++) {
    const { people, friend, s, o } = meet(1.5 + (k % 4) * 1.6, (k / 24) * Math.PI * 2, k + 1);
    if (k % 3 === 0) s.do(TRICKS[k % TRICKS.length].is);
    let crashes = 0, down = 0, last: number[][] | null = null;
    for (let i = 0; i < 60 * 6; i++) {
      const at: [number, number] = [...s.at];
      s.step(DT, null);
      if (people.step(DT, s)) { crashes++; expect([s.fall!.kind, o.fall!.kind].sort()).toEqual(['belly', 'bottom']); expect(friend.who.says).toContain(people.talking!.line); expect(s.do('spin'), 'no tricks on her bottom').toBe(false); }
      for (const [who, one] of [['she', s], ['the other', o]] as const) {
        const stance = stanceOf(one, false), blades = stance.feet.flatMap((m, j) => ICE_JOINTS.blade.z.map((z) => M4.pt(m, [SIDES[j] * ICE_JOINTS.hip[0], ICE_JOINTS.blade.y, z]))), hips = M4.pt(stance.trunk, ICE_JOINTS.hip);
        if (outside(one) > 1e-9) bad.push(`${who} slid off the ice (${k})`);
        if (blades.some((b) => b[1] < skating.ice - 1e-6) || hips[1] < skating.ice) bad.push(`${who} is in the ice at ${i} (${k})`);
        if (stance.trunk.some((v) => !Number.isFinite(v))) bad.push(`${who} is nowhere (${k})`);
        if (one.fall && one.fall.t > 1.4 && one.fall.t < 2.7 && hips[1] > 0.55) bad.push(`${who} is not down at ${i} (${k}): ${hips[1].toFixed(2)}`);
        if (one === s) { if (last && blades.some((b, j) => Math.hypot(b[0] - last![j][0], b[1] - last![j][1], b[2] - last![j][2]) > 0.32)) bad.push(`her feet jump at ${i} (${k}), ${s.fall?.kind} ${s.fall?.t.toFixed(2)}`); last = blades; }
      }
      if (s.fall) down = Math.max(down, s.fall.t);
      if (Math.hypot(s.at[0] - at[0], s.at[1] - at[1]) > 0.35) bad.push(`she jumps at ${i} (${k})`);
    }
    if (crashes !== 1) bad.push(`${crashes} crashes (${k})`);
    if (s.fall || o.fall || down < skating.fall.end - 0.1) bad.push(`somebody doesn't get up (${k})`);
  }
  expect(bad.slice(0, 8)).toEqual([]);
  const { people, s, o } = meet(0.2, 0, 1);
  s.at = [o.at[0] - 0.3, o.at[1]];
  expect(people.step(DT, s)).toBe(false);
  expect(s.fall ?? o.fall).toBeNull();
  expect(Math.hypot(s.at[0] - o.at[0], s.at[1] - o.at[1])).toBeGreaterThan(0.55);
});

// ---------- the fashion show, without a browser ----------
test('every wish of every theme can be granted, with what she can put on the models', () => {
  const says = FASHION_THEMES.map((t) => t.offer);
  expect(new Set(says).size).toBe(says.length);
  for (const theme of FASHION_THEMES) {
    expect(fashionTasks(theme, FASHION_MODELS.map((m) => m.look)).every((t) => !t.done), `${theme.id} starts with nothing done`).toBe(true);
    // One wish after the other, and none of them takes an earlier one away.
    const looks = FASHION_MODELS.map((m) => ({ ...m.look }) as Record<Part, string>), sees = () => fashionTasks(theme, looks as unknown as Look[]);
    for (const w of theme.wishes) for (const [part, ids] of Object.entries(w.any) as [Part, string[]][]) for (const id of ids) { expect(PARTS[part].some((c) => c.id === id), `${part} ${id}`).toBe(true); expect(canDress(part, id), `${part} ${id}`).toBe(true); }
    for (let round = 0; round < 3; round++) for (const w of theme.wishes) for (let i = 0; i < 3; i++) {
      if (sees().find((t) => t.text === w.text)!.done || grants(w, looks[i] as unknown as Look)) continue;
      const before = sees().filter((t) => t.done).map((t) => t.text), options = (Object.entries(w.any) as [Part, string[]][]).map(([part, ids]) => ({ ...looks[i], [part]: ids[0] })).filter((l) => grants(w, l as unknown as Look));
      const good = options.find((l) => { const had = looks[i]; looks[i] = l; const fine = sees().every((t) => t.done || !before.includes(t.text)); looks[i] = had; return fine; });
      if (good) looks[i] = good;
    }
    expect(sees().every((t) => t.done), theme.id).toBe(true);
  }
  const hat = { text: '', any: { hatColor: ['pink'] }, count: 1 };
  expect(grants(hat, { ...FASHION_MODELS[0].look, hat: 'none', hatColor: 'pink' })).toBe(false); // the color of no hat doesn't count
  expect(grants(hat, { ...FASHION_MODELS[0].look, hat: 'cap', hatColor: 'pink' })).toBe(true);
  for (const id of fashion.guests) expect([...cityfolk, ...townsfolk].some((p) => p.id === id), id).toBe(true);
});

test('the models walk one after the other, stay on the runway, and never touch each other', () => {
  const end = showSeconds(3), out = [false, false, false], posed = [false, false, false], bad: string[] = [];
  expect(end).toBeLessThan(35);
  for (let t = 0; t <= end; t += DT) {
    const all = [0, 1, 2].map((n) => onRunway(n, t));
    all.forEach((p, n) => { if (!p) return; out[n] = true; posed[n] ||= p.posing === 1; if (Math.abs(p.at[0]) > 1) bad.push(`${n} off the runway at ${t}`); all.slice(n + 1).forEach((q) => { if (q && Math.hypot(p.at[0] - q.at[0], p.at[1] - q.at[1]) < 0.75) bad.push(`${n} bumps into somebody at ${t}`); }); });
    if (!all[starOf(t, 3)]) bad.push(`nobody to look at after ${t}`);
  }
  expect(bad.slice(0, 5)).toEqual([]);
  expect(out).toEqual([true, true, true]);
  expect(posed).toEqual([true, true, true]);
  expect([0, 1, 2].map((n) => onRunway(n, end + 0.1))).toEqual([null, null, null]);
});

// ---------- in the game ----------
const problemsOf = (page: Page): string[] => { const all: string[] = []; page.on('pageerror', (e) => all.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') all.push(m.text()); }); return all; };
const saved = (page: Page, key: string) => page.evaluate((k) => JSON.parse(localStorage.getItem(`happy-town.${k}`) ?? 'null'), key);

test('she lights the tower, it becomes night, and after that she can switch', async ({ page }) => {
  const problems = problemsOf(page), button = (name: string) => page.getByRole('button', { name, exact: true });
  await visitGate(page);
  await page.goto('/?start=city');
  await button('Start exploring').click();
  await expect(button('Make it night')).toHaveCount(0); // not before she has lit it
  await page.goto('/?start=tower');
  await button('Start exploring').click();
  await button('Not now').click();
  expect(await saved(page, 'tower')).toBeNull();
  await page.goto('/?start=tower');
  await button('Start exploring').click();
  await button('Hearts').click();
  await page.getByRole('group', { name: 'Needle' }).getByRole('button', { name: 'Rainbow' }).click();
  await button('Light it up!').click();
  expect(await saved(page, 'tower')).toMatchObject({ lit: true, on: true, design: { pattern: 'hearts', needle: 'rainbow' } });
  await button('Make it day').click();
  await expect(button('Make it night')).toBeVisible();
  await page.goto('/?start=penthouse'); // remembered, and there is a switch in the penthouse too
  await button('Start decorating').click();
  await button('Make it night').click();
  await expect(button('Make it day')).toBeVisible();
  expect(problems).toEqual([]);
});

test('she skates, does every trick without a sound, and leaves the ice', async ({ page }) => {
  test.setTimeout(90_000);
  const problems = problemsOf(page), button = (name: string) => page.getByRole('button', { name, exact: true });
  await page.addInitScript(() => { const all: string[] = ((window as unknown as { heard: string[] }).heard = []), start = AudioBufferSourceNode.prototype.start, tone = OscillatorNode.prototype.start; AudioBufferSourceNode.prototype.start = function (...a) { if (!this.loop) all.push('sound'); return start.apply(this, a as []); }; OscillatorNode.prototype.start = function (...a) { all.push('tone'); return tone.apply(this, a as []); }; });
  await visitGate(page);
  await page.goto('/?start=rink');
  await button('Keep skating').click();
  await page.waitForTimeout(600);
  await page.evaluate(() => { (window as unknown as { heard: string[] }).heard.length = 0; });
  const heard = () => page.evaluate(() => (window as unknown as { heard: string[] }).heard);
  await page.keyboard.down('w');
  for (const { name } of TRICKS) await button(name).click();
  await page.keyboard.up('w');
  await page.keyboard.press('8');
  await page.keyboard.press(' ');
  await page.mouse.click(500, 420);
  expect(await heard()).toEqual([]);
  await button('Leave the ice').click();
  await expect(button('Go ice skating')).toBeVisible();
  await button('Go ice skating').click();
  await expect(button('Leave the ice')).toBeVisible();
  await button('Back to the city').click(); // the button at the top does the same
  await expect(button('Go ice skating')).toBeVisible();
  expect(problems).toEqual([]);
});

test('she dresses three models, they walk, and she is paid once', async ({ page }) => {
  const problems = problemsOf(page), button = (name: string) => page.getByRole('button', { name, exact: true }), group = (name: string) => page.getByRole('group', { name, exact: true });
  await visitGate(page);
  await page.goto('/?start=fashion');
  await button('Keep going').click();
  await button('Yes! What’s the theme?').click();
  await button('Let’s dress them!').click();
  await expect(button('0 of 3 wishes')).toBeDisabled();
  await group('Top').getByRole('button', { name: 'Heart shirt' }).click();
  await group('Bottom').getByRole('button', { name: 'Tutu' }).click();
  await group('Bottom color').getByRole('button', { name: 'Pink' }).click();
  await button('Suki').click();
  await group('Top').getByRole('button', { name: 'Heart shirt' }).click();
  await group('Top color').getByRole('button', { name: 'Pink' }).click();
  await expect(button('2 of 3 wishes')).toBeDisabled();
  await page.reload(); // what they wear is remembered
  await button('Keep going').click();
  await button('Yes! What’s the theme?').click();
  await button('Let’s dress them!').click();
  await button('Wren').click();
  await group('Top color').getByRole('button', { name: 'Pink' }).click();
  await button('Start the show!').click();
  await button('Skip to the end').click();
  await expect(page.locator('#photo')).toContainText(`You earned $${fashion.pay}`);
  expect(await saved(page, 'purse')).toMatchObject({ money: fashion.pay });
  expect((await saved(page, 'fashion')).shows).toBe(1);
  await button('Another show').click();
  await button('Yes! What’s the theme?').click();
  await expect(page.getByRole('status')).toContainText(FASHION_THEMES[1].name);
  await button('Not now').click();
  await expect(button('Go into the fashion house')).toBeVisible();
  expect(problems).toEqual([]);
});
