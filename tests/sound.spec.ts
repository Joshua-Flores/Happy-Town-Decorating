import { existsSync, readdirSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { CONFIG } from '../src/config';
import { house } from '../src/data/house';
import { lanternStreet } from '../src/data/levels/lantern-street';
import { LOOP_EDGE, LOOPS, MARIMBA, SOUNDS } from '../src/data/sounds';
import { town } from '../src/data/town';
import { around } from '../src/game/around';
import { HouseSite } from '../src/game/houseSite';
import { townSurface } from '../src/game/underfoot';
import { goIn, visitGate } from './visit';

type Ears = Window & { heard: string[]; bursts: { loud: number; at: number }[]; steps: { on: string; loud: number }[]; ducks: number[]; loops(): Record<string, number>; context(): string; peak(): number };

/** Writes down the name of every recording that starts, and measures how loud the game gets. */
async function listen(page: Page): Promise<() => Promise<string[]>> {
  await page.addInitScript(() => {
    const ears = window as unknown as Ears, files = new WeakMap<ArrayBuffer, string>(), names = new WeakMap<AudioBuffer, string>(), gains = new WeakMap<AudioNode, GainNode>(), meters: AnalyserNode[] = [];
    ears.heard = []; ears.bursts = []; ears.steps = []; ears.ducks = [];
    const loops = new Map<string, GainNode>();
    let context: BaseAudioContext | null = null;
    ears.loops = () => Object.fromEntries([...loops].map(([name, g]) => [name, g.gain.value]));
    ears.context = () => context?.state ?? 'none';
    const { arrayBuffer } = Response.prototype;
    Response.prototype.arrayBuffer = async function () { const b = await arrayBuffer.call(this), name = /sounds\/([\w-]+)\.(?:wav|mp3)/.exec(this.url)?.[1]; if (name) files.set(b, name); return b; };
    const { decodeAudioData } = BaseAudioContext.prototype;
    BaseAudioContext.prototype.decodeAudioData = async function (b: ArrayBuffer) { const name = files.get(b), out = await decodeAudioData.call(this, b); if (name) names.set(out, name); return out; };
    const { start } = AudioBufferSourceNode.prototype;
    AudioBufferSourceNode.prototype.start = function (...a: number[]) {
      const name = names.get(this.buffer!) ?? 'unknown';
      if (name.startsWith('fireworks')) ears.bursts.push({ loud: gains.get(this)!.gain.value, at: performance.now() / 1000 }); // apart, as they keep going by themselves
      else if (this.loop) loops.set(name, gains.get(this)!); // these and the ducks are apart too
      else if (name.startsWith('duck')) ears.ducks.push(gains.get(this)!.gain.value);
      else if (name.startsWith('step-')) ears.steps.push({ on: name.split('-')[1], loud: gains.get(this)!.gain.value });
      else ears.heard.push(name);
      start.apply(this, a as [number]);
    };
    const beep = OscillatorNode.prototype.start;
    OscillatorNode.prototype.start = function (...a: number[]) { ears.heard.push('beep'); beep.apply(this, a as [number]); };
    const { connect } = AudioNode.prototype;
    AudioNode.prototype.connect = function (this: AudioNode, to: AudioNode, ...rest: number[]) {
      if (this instanceof AudioBufferSourceNode && to instanceof GainNode) gains.set(this, to);
      if (to instanceof AudioDestinationNode) { context = this.context; const m = this.context.createAnalyser(); m.fftSize = 32768; connect.call(this, m as never); meters.push(m); }
      return connect.call(this, to as never, ...rest);
    } as typeof connect;
    ears.peak = () => Math.max(0, ...meters.map((m) => { const d = new Float32Array(m.fftSize); m.getFloatTimeDomainData(d); return Math.max(...d.map(Math.abs)); }));
  });
  /** What has been heard since the last time you asked, without the numbers. */
  return async () => {
    const heard = await page.evaluate(() => (window as unknown as Ears).heard.splice(0).map((n) => n.replace(/-\d$/, '')));
    await page.waitForTimeout(CONFIG.sound.again * 1000 + 30); // the same sound never starts twice at once, and this clicks faster than people do
    return heard;
  };
}

test('every sound has its recordings, and no recording is left over', () => {
  const files = [...[...Object.values(SOUNDS).flat(), ...MARIMBA.map(([n]) => n)].map((n) => `${n}.wav`), ...Object.keys(LOOPS).map((n) => `${n}.mp3`)];
  expect(files.filter((f) => !existsSync(`public/sounds/${f}`))).toEqual([]);
  expect(readdirSync('public/sounds').sort()).toEqual([...files].sort());
});

test('things in the house sound like what they are made of', async ({ page }) => {
  await visitGate(page);
  const heard = await listen(page);
  await page.goto('/?start=home');
  await page.waitForLoadState('networkidle'); // the recordings are here
  await page.getByRole('button', { name: 'Start decorating' }).click();
  expect(await heard()).toEqual(['tap']);
  const picker = page.locator('#picker');
  for (const [tab, thing, material] of [['Stuffed animals', 'Teddy bear', 'soft'], ['Beds and seats', 'Chair', 'wood'], ['Kitchen', 'Toaster', 'metal'], ['Food', 'Tea set', 'glass'], ['Walls', 'Hearts', 'paper'], ['Floors', 'Plain carpet', 'soft']]) {
    await page.keyboard.press('e');
    await picker.getByRole('button', { name: tab, exact: true }).click();
    await picker.getByRole('button', { name: thing, exact: true }).click();
    await page.mouse.click(480, tab === 'Walls' ? 240 : 480);
    expect(await heard(), thing).toEqual(['tap', 'choose', material]);
  }
  const peak = await page.evaluate(() => (window as unknown as Ears).peak());
  expect(peak).toBeGreaterThan(0.01);
  expect(peak).toBeLessThan(1);
});

test('choosing, moving, turning, deleting and wishes each have their own sound', async ({ page }) => {
  const heard = await listen(page), button = (name: string) => page.getByRole('button', { name, exact: true });
  await goIn(page);
  await button('Start decorating').click();
  const sounds = await heard();
  expect(sounds).toContain('tap');
  expect(sounds).toContain('marimba-c'); // talking to Aunt Mei
  expect(sounds).not.toContain('beep');

  await page.mouse.click(345, 460); // the ramen stand
  expect(await heard()).toEqual(['tap']);
  await button('Turn').click();
  expect(await heard()).toEqual(['turn']);
  await button('Move').click();
  expect(await heard()).toEqual(['lift']);
  await page.mouse.click(345, 460);
  expect(await heard()).toEqual(['wood', 'wish']); // ramen is one of her wishes
  await page.mouse.click(345, 460);
  await button('Delete').click();
  expect(await heard()).toEqual(['tap', 'gone']);

  const place = async (name: string, x: number, y: number) => { await button(name).click(); await page.mouse.click(x, y); return heard(); };
  expect(await place('Ramen stand', 345, 460)).toEqual(['choose', 'wood', 'wish']);
  expect(await place('Red lantern', 560, 180)).toEqual(['choose', 'paper']);
  expect(await place('Red lantern', 760, 170)).toEqual(['choose', 'paper', 'wish']);
  await place('Table', 560, 520); await place('Fireworks', 640, 160); await place('Dragon', 800, 480); await place('Goat lantern', 420, 190);
  expect((await place('Firecrackers', 900, 190)).slice(-2)).toEqual(['paper', 'happy']);
  expect(await page.evaluate(() => (window as unknown as Ears).peak())).toBeLessThan(1); // the loudest moment doesn't crackle
  await button('Take the photo').click();
  expect(await heard()).toEqual(['photo', 'tap']);

  await button('Keep decorating').click();
  await button('Menu').click();
  await button('Sound on').click();
  await heard();
  await button('Keep decorating').click();
  await place('Table', 700, 560);
  expect(await heard()).toEqual([]);
});

test('every burst of a firework is heard, and the first one is the loudest', async ({ page }) => {
  const { first, later } = CONFIG.sound.fireworks, button = (name: string) => page.getByRole('button', { name, exact: true });
  const bursts = () => page.evaluate(() => (window as unknown as Ears).bursts), forget = () => page.evaluate(() => { (window as unknown as Ears).bursts = []; });
  await listen(page);
  await goIn(page);
  await button('Start decorating').click();
  await button('Fireworks').click();
  await page.waitForTimeout(1500);
  expect(await bursts()).toEqual([]); // still in your hands
  await page.mouse.click(500, 60); // open sky, with nothing hanging in front
  await expect.poll(async () => (await bursts()).length, { timeout: 25_000 }).toBeGreaterThanOrEqual(3);
  const [a, b, c] = await bursts();
  expect(a.loud).toBeCloseTo(first);
  expect([b.loud, c.loud].every((l) => Math.abs(l - later) < 0.001)).toBe(true);
  expect(Math.min(b.at - a.at, c.at - b.at)).toBeGreaterThan(CONFIG.fireworks.loop - 0.2);
  expect(await page.evaluate(() => (window as unknown as Ears).heard)).not.toContain('beep');

  await page.mouse.click(500, 60);
  await button('Delete').click();
  await forget();
  await page.waitForTimeout(CONFIG.fireworks.loop * 1000 + 1000);
  expect(await bursts()).toEqual([]);
});

test('with reduced motion a firework hangs still and is heard once', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await listen(page);
  await goIn(page);
  await page.getByRole('button', { name: 'Start decorating', exact: true }).click();
  await page.getByRole('button', { name: 'Fireworks', exact: true }).click();
  await page.mouse.click(640, 160);
  const bursts = () => page.evaluate(() => (window as unknown as Ears).bursts.length);
  await expect.poll(bursts, { timeout: 15_000 }).toBe(1);
  await page.waitForTimeout(CONFIG.fireworks.loop * 1000 + 1000);
  expect(await bursts()).toBe(1);
});

test('every place in town and in the house knows what you walk on', () => {
  const on = townSurface(town, lanternStreet);
  for (const r of town.roads) for (const p of r.through) if (Math.abs(p[1] - town.bridge.at[1]) > town.bridge.length / 2) expect(on(p), `road at ${p}`).toBe('stone');
  for (const p of town.plazas) expect(on(p.at)).toBe('stone');
  expect(on(town.bridge.at)).toBe('bridge');
  expect(on([town.bridge.at[0], town.bridge.at[1] + town.bridge.length / 2 + 0.5])).toBe('stone'); // the path goes on after the bridge
  expect(on([-62, 26])).toBe('grass'); // the park
  expect(on([-55, 2.4])).toBe('grass'); // just off the main road
  expect(on(lanternStreet.door.inside)).toBe('stone');

  const site = new HouseSite(house, null);
  site.items = [];
  expect(site.underfoot([-3, 0, 1.5])).toBe('wood');
  expect(site.underfoot([3.5, 0, 1])).toBe('tile');
  expect(site.underfoot([-9, 0, 1])).toBe('grass'); // the panda's garden room
  expect(site.underfoot([3.5, 3, 1])).toBe('tile');
  expect(site.underfoot([0, 1.5, -0.5])).toBe('wood'); // the stairs
  site.papers.living.floor = 'pinkCarpet';
  expect(site.underfoot([-3, 0, 1.5])).toBe('carpet');
  expect(site.underfoot([-3, 3, 1.5])).toBe('wood'); // the bedroom above it
  site.items = [{ id: 1, kind: 'rugRainbow', spot: { at: [3.5, 0, 1] }, rot: Math.PI / 2, born: -9 }];
  expect(site.underfoot([3.5, 0, 1.8])).toBe('carpet'); // turned, so it is long this way
  expect(site.underfoot([4.3, 0, 1])).toBe('tile');
});

test('you hear quiet steps while you walk, and none when you stand still', async ({ page }) => {
  await listen(page);
  await visitGate(page);
  const steps = () => page.evaluate(() => (window as unknown as Ears).steps.splice(0)), walk = async (key: string, ms: number) => { await page.keyboard.down(key); await page.waitForTimeout(ms); await page.keyboard.up(key); await page.waitForTimeout(400); return steps(); };
  await steps();
  await page.waitForTimeout(800);
  expect(await steps()).toEqual([]);
  const outside = await walk('w', 3000);
  expect(outside.length).toBeGreaterThanOrEqual(2);
  expect(outside.length).toBeLessThanOrEqual(8); // about two a second
  expect(outside.every((s) => Math.abs(s.loud - CONFIG.sound.steps.loud) < 0.001)).toBe(true);
  expect(outside.every((s) => s.on === 'stone' || s.on === 'grass')).toBe(true);
  await page.waitForTimeout(800);
  expect(await steps()).toEqual([]);

  await page.goto('/?start=home');
  await page.waitForLoadState('networkidle');
  await page.getByRole('button', { name: 'Start decorating' }).click();
  await steps();
  const inside = [...(await walk('w', 1500)), ...(await walk('s', 1500))];
  expect(inside.length).toBeGreaterThan(0);
  expect(inside.every((s) => s.on === 'wood')).toBe(true); // the hall
});

test('birds are fullest in the park, ducks stay by the pond, and the murmur by the party', () => {
  const hear = around(town, lanternStreet), { least } = CONFIG.sound.around.birds, home = hear([-96, -4]), park = hear(town.park.at), pond = hear(town.pond.at), gate = hear(lanternStreet.door.outside);
  expect(park.birds).toBe(1);
  expect(home.birds).toBeCloseTo(least);
  expect(pond.ducks).toBe(1);
  expect([home.ducks, gate.ducks, home.murmur, pond.murmur]).toEqual([0, 0, 0, 0]);
  expect(gate.murmur).toBeGreaterThan(0.4);
  expect(gate.murmur).toBeLessThan(CONFIG.sound.around.murmur.outside);
  // It grows with every step towards the gate.
  const road = [-40, -32, -25, -18, -14].map((x) => hear([x, 0]).murmur);
  expect(road).toEqual([...road].sort((a, b) => a - b));
  expect(new Set(road).size).toBeGreaterThan(3);
});

test('guests arrive as you decorate, and your house is quiet', async ({ page }) => {
  const { birds, murmur } = CONFIG.sound.around, button = (name: string) => page.getByRole('button', { name, exact: true });
  const loops = () => page.evaluate(() => (window as unknown as Ears).loops()), loud = async (name: string) => (await loops())[name] ?? 0;
  await listen(page);
  await goIn(page);
  await expect.poll(() => loud('birds')).toBeGreaterThan(0);
  await button('Start decorating').click();
  await expect.poll(() => loud('birds')).toBeCloseTo(birds.loud * birds.atParty, 3);
  expect(await loud('murmur')).toBe(0); // nobody is here yet

  const place = async (name: string, x: number, y: number) => { await button(name).click(); await page.mouse.click(x, y); };
  await place('Red lantern', 560, 180); await place('Red lantern', 760, 170);
  await expect.poll(() => loud('murmur')).toBeGreaterThan(0.01);
  await page.waitForTimeout(1500);
  const some = await loud('murmur');
  expect(some).toBeLessThan(murmur.loud * 0.9);
  await place('Table', 560, 520); await place('Fireworks', 640, 160); await place('Dragon', 800, 480); await place('Goat lantern', 420, 190); await place('Firecrackers', 900, 190);
  await expect(button('Take the photo')).toBeVisible();
  await expect.poll(() => loud('murmur')).toBeCloseTo(murmur.loud, 3);

  // Another tab: everything stops, and goes on when you are back.
  const look = (hidden: boolean) => page.evaluate((h) => { Object.defineProperty(document, 'hidden', { value: h, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }, hidden), context = () => page.evaluate(() => (window as unknown as Ears).context());
  expect(await context()).toBe('running');
  await look(true);
  await expect.poll(context).toBe('suspended');
  await look(false);
  await expect.poll(context).toBe('running');

  await page.goto('/?start=home');
  await page.waitForLoadState('networkidle');
  await button('Start decorating').click();
  await page.waitForTimeout(1500);
  expect(Object.values(await loops()).filter((l) => l > 0.001)).toEqual([]);
});

test('the long sounds go round without a gap or a click', async ({ page }) => {
  await page.goto('/');
  for (const [name, seconds] of Object.entries(LOOPS)) {
    const { long, seam, usual, quiet } = await page.evaluate(async ([name, seconds, edge]) => {
      const file = await (await fetch(`sounds/${name}.mp3`)).arrayBuffer(), buffer = await new OfflineAudioContext(2, 1, 44100).decodeAudioData(file), out = new OfflineAudioContext(1, 44100 * (seconds + 2), 44100), source = out.createBufferSource();
      Object.assign(source, { buffer, loop: true, loopStart: edge, loopEnd: edge + seconds });
      source.connect(out.destination);
      source.start(0, edge);
      const d = (await out.startRendering()).getChannelData(0), at = seconds * 44100;
      const jump = (from: number, to: number) => { let most = 0; for (let i = from; i < to; i++) most = Math.max(most, Math.abs(d[i] - d[i - 1])); return most; };
      const level = (from: number, to: number) => { let sum = 0; for (let i = from; i < to; i++) sum += d[i] ** 2; return Math.sqrt(sum / (to - from)); };
      return { long: buffer.duration, seam: jump(at - 100, at + 100), usual: jump(at - 40000, at - 200), quiet: level(at - 2205, at + 2205) / level(at - 44100, at + 44100) };
    }, [name, seconds, LOOP_EDGE] as const);
    expect(long, name).toBeGreaterThanOrEqual(seconds + LOOP_EDGE);
    expect(seam, name).toBeLessThanOrEqual(usual * 1.1);
    expect(quiet, name).toBeGreaterThan(0.3);
  }
});

test('ducks quack when you walk towards the pond, and not at the gate', async ({ page }) => {
  const { loud, wait } = CONFIG.sound.around.ducks, ducks = () => page.evaluate(() => (window as unknown as Ears).ducks);
  await listen(page);
  await visitGate(page);
  await page.waitForTimeout(wait[1] * 1000);
  expect(await ducks()).toEqual([]);
  await page.keyboard.down('w'); // west along the main road, past the top of the park
  await page.waitForTimeout(8000);
  await page.keyboard.up('w');
  await expect.poll(async () => (await ducks()).length, { timeout: wait[1] * 1000 + 3000 }).toBeGreaterThan(0);
  for (const d of await ducks()) { expect(d).toBeGreaterThan(0); expect(d).toBeLessThan(loud); }
});
