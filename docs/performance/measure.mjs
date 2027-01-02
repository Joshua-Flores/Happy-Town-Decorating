// Measures how much drawing costs from fixed views, and takes screenshots of them that can be compared before and after a change.
// First serve a production build: npm run build && npx vite preview --port 4400
// Then, from the project folder: node docs/performance/measure.mjs 4400 <folder for the results> [shots] [perf] [why] [old] [only=town,zoo]
// `shots` are screenshots and exact counts on a fixed clock, `perf` is the cost with effects on and off, and `why` is where the GPU time goes. `old` is the look from before milestone 13.
import fs from 'node:fs';
import { chromium } from '@playwright/test';
const [port, out, ...flags] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const only = flags.find((f) => f.startsWith('only='))?.slice(5).split(',');
const PI = Math.PI;
const walk = (at, yaw, pitch) => `(() => { const w = (g.inTown ? g.stroll : g.newYork.stroll).walker; w.place([${at}], ${yaw}); ${pitch === undefined ? '' : `w.pitch = ${pitch};`} })()`;
const stand = (at, yaw, pitch = -0.05) => `Object.assign(g.you.view, { pos: [${at[0]}, g.you.view.pos[1], ${at[1]}], yaw: ${yaw}, pitch: ${pitch} })`;
const night = `g.night.set({ lit: true, on: true }), g.night.level = 1`;
const VIEWS = {
  'lantern-street': { q: 'start=lantern-street' },
  'town': { q: '' },
  'town-park': { q: '', set: walk([-50, -2], PI) },
  'town-bridge': { q: '', set: walk([-50, 42], 0.35) },
  'zoo': { q: 'start=zoo' },
  'zoo-across': { q: 'start=zoo', set: stand([-17, 2], -PI / 2) },
  'city': { q: 'start=city' },
  'city-avenue': { q: 'start=city', set: walk([9.5, 21], 0.1) },
  'city-park': { q: 'start=city', set: walk([0, 70], PI, 0.05) },
  'city-night': { q: 'start=city', set: night },
  'city-avenue-night': { q: 'start=city', set: `${night}, ${walk([9.5, 21], 0.1)}` },
  'penthouse': { q: 'start=penthouse' },
  'penthouse-night': { q: 'start=penthouse', set: night },
  'job': { q: 'start=lantern-street', set: `g.startJob(), g.closeMenu()` },
};
const names = Object.keys(VIEWS).filter((n) => !only || only.includes(n));
const browser = await chromium.launch({ channel: 'chromium', args: ['--use-angle=metal', '--enable-gpu', '--enable-webgl-developer-extensions', '--enable-privileged-webgl-extension'] });
const open = async (view, clock, extra = '') => {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2, reducedMotion: 'reduce' });
  const page = await context.newPage();
  page.on('pageerror', (e) => console.log('PAGE ERROR', e.message));
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') console.log('console', m.text().slice(0, 300)); });
  if (clock) { await page.clock.install({ time: 1_000_000 }); }
  await page.addInitScript(() => {
    let s = 12345; Math.random = () => (s = (s * 16807) % 2147483647) / 2147483647;
    localStorage.setItem('happy-town.look', JSON.stringify({}));
    const seek = setInterval(() => {
      const app = document.querySelector('#hud')?.__vue_app__; if (!app) return;
      const p = app._context.provides; window.g = Object.getOwnPropertySymbols(p).map((k) => p[k]).find((v) => v?.endDrive); clearInterval(seek);
    }, 10);
  });
  await page.goto(`http://127.0.0.1:${port}/?${[view.q, extra, flags.includes('old') && 'new=0'].filter(Boolean).join('&')}`);
  if (clock) await page.clock.pauseAt(1_060_000);
  await page.evaluate(() => { const p = document.querySelector('#hud').__vue_app__._context.provides; window.g ??= Object.getOwnPropertySymbols(p).map((k) => p[k]).find((v) => v?.endDrive); });
  await page.evaluate((set) => { const g = window.g; g.closeMenu(); new Function('g', set ? `return (${set})` : '')(g); }, view.set);
  return { page, context };
};

if (flags.includes('shots')) {
  const counts = {};
  for (const name of names) {
    const { page, context } = await open(VIEWS[name], true);
    await page.clock.runFor(200);
    await new Promise((r) => setTimeout(r, 1500)); // real time, for pictures that load
    await page.clock.runFor(2000);
    const got = await page.evaluate(() => { const { renderer } = g; renderer.hurry = true; renderer.draw(); const src = renderer.canvas.toDataURL('image/png'), i = renderer.gl.info.render; return { src, calls: i.calls, triangles: i.triangles }; });
    fs.writeFileSync(`${out}/${name}.png`, Buffer.from(got.src.split(',')[1], 'base64'));
    counts[name] = { calls: got.calls, triangles: got.triangles };
    if (name === 'job') {
      await page.evaluate(() => { g.tray.slice(0, 6).forEach((t, i) => { g.player.view.yaw = (i - 3) * 0.3; g.renderer.aim(g.player.view); g.placeFromKeyboard(t.id); }); g.last = { ...g.last, happy: 100 }; });
      await page.clock.runFor(1500);
      const photo = await page.evaluate(() => { g.last = { ...g.last, happy: 100 }; const s = g.renderer.snapshot.bind(g.renderer); let png; g.renderer.snapshot = () => { png = g.renderer.canvas.toDataURL('image/png'); return s(); }; g.takePhoto(); const i = g.renderer.gl.info.render; return { png, calls: i.calls, triangles: i.triangles }; });
      if (!photo.png) console.log('NO PHOTO'); else { fs.writeFileSync(`${out}/photo.png`, Buffer.from(photo.png.split(',')[1], 'base64')); counts.photo = { calls: photo.calls, triangles: photo.triangles }; }
    }
    await context.close();
  }
  fs.writeFileSync(`${out}/counts.json`, JSON.stringify(counts, null, 1));
  console.table(counts);
}

if (flags.includes('why')) {
  const rows = {};
  for (const name of names) {
    const { page, context } = await open(VIEWS[name], false);
    await page.waitForTimeout(2000);
    rows[name] = await page.evaluate(async () => {
      const sleep = (ms) => new Promise((r) => setTimeout(r, ms)), R = g.renderer, gl = R.gl.getContext(), px = new Uint8Array(4), out = {}, r2 = (v) => +v.toFixed(2);
      const real = R.draw.bind(R); let inDraw = 0, n = 0; R.draw = () => { const t = performance.now(); real(); inDraw += performance.now() - t; n++; };
      const a = g.cost.cpu, f = g.cost.frames; inDraw = n = 0; await sleep(3000); const frames = g.cost.frames - f; out.liveCpu = r2((g.cost.cpu - a) / frames); out.liveDraw = r2(inDraw / n); R.draw = real;
      window.requestAnimationFrame = () => 0; await sleep(100);
      const view = { pos: R.camera.position.toArray(), yaw: R.camera.rotation.y, pitch: R.camera.rotation.x, fov: R.camera.fov * Math.PI / 180 };
      const run = (shadow = true) => { R.aim(view); const all = [], js = []; for (let i = 0; i < 70; i++) { R.hurry = shadow; if (!shadow) R.shadows.due = performance.now() + 20; const t0 = performance.now(); real(); js.push(performance.now() - t0); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); all.push(performance.now() - t0); } const m = (v) => v.slice(20).sort((a, b) => a - b)[25]; return `${r2(m(all))} (js ${r2(m(js))})`; };
      const geos = new Set(); R.showing.traverse((o) => o.geometry && geos.add(o.geometry)); R.showing.children.forEach((p) => { if (p.model) { geos.add(p.model.geometry); if (p.model.far) geos.add(p.model.far); } });
      const few = (on) => geos.forEach((x) => x.setDrawRange(0, on ? 3 : Infinity));
      out.full = run(); out.noShadow = run(false);
      R.sharpest = 0.2; out.tiny = run(); out.tinyNoShadow = run(false); few(true); out.tinyFewTriangles = run(); R.sharpest = Infinity; out.fewTriangles = run(); few(false);
      R.effects.on.ao = false; out.noAo = run(); R.effects.on.bloom = false; R.sharpest = 1.5; out.noEffectsSameSize = run(); R.effects.on.ao = true; out.noBloom = run();
      return out;
    });
    await context.close();
  }
  fs.writeFileSync(`${out}/why.json`, JSON.stringify(rows, null, 1)); console.log(JSON.stringify(rows, null, 1));
}

if (flags.includes('perf')) {
  const rows = {};
  for (const name of names) for (const [label, extra] of [['on', ''], ['off', 'ao=0&bloom=0']]) {
    const { page, context } = await open(VIEWS[name], false, extra);
    await page.waitForTimeout(2000);
    const r = await page.evaluate(async () => {
      const sleep = (ms) => new Promise((r) => setTimeout(r, ms)), gl = g.renderer.gl.getContext(), px = new Uint8Array(4);
      const a = { ...g.cost }, t = performance.now(); await sleep(4000); const b = { ...g.cost }, n = b.frames - a.frames;
      const live = { fps: n / ((performance.now() - t) / 1000), calls: (b.calls - a.calls) / n, triangles: (b.triangles - a.triangles) / n, cpu: (b.cpu - a.cpu) / n };
      // As fast as it goes: `js` is the drawing part on this thread, `all` is until the GPU is done too.
      const raf = window.requestAnimationFrame; window.requestAnimationFrame = () => 0; await sleep(100);
      const js = [], all = [], once = (shadow) => { g.renderer.hurry = shadow; const t0 = performance.now(); g.renderer.draw(); const t1 = performance.now(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); js.push(t1 - t0); all.push(performance.now() - t0); };
      for (let i = 0; i < 110; i++) once(true);
      const mid = (v) => v.slice(30).sort((a, b) => a - b)[Math.floor((v.length - 30) / 2)];
      // GPU time by itself.
      const ext = gl.getExtension('EXT_disjoint_timer_query_webgl2'); let gpu = null;
      if (ext) { const times = []; for (let i = 0; i < 15; i++) { const q = gl.createQuery(); gl.beginQuery(ext.TIME_ELAPSED_EXT, q); g.renderer.hurry = true; g.renderer.draw(); gl.endQuery(ext.TIME_ELAPSED_EXT); gl.flush(); for (let k = 0; k < 200 && !gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE); k++) await sleep(2); times.push(gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6); gl.deleteQuery(q); } gpu = times.sort((a, b) => a - b)[7]; }
      const info = gl.getExtension('WEBGL_debug_renderer_info');
      return { ...live, js: mid(js), all: mid(all), gpu, size: `${g.renderer.canvas.width}x${g.renderer.canvas.height}`, who: info && gl.getParameter(info.UNMASKED_RENDERER_WEBGL) };
    });
    rows[`${name} ${label}`] = { fps: +r.fps.toFixed(1), calls: Math.round(r.calls), triangles: Math.round(r.triangles), cpu: +r.cpu.toFixed(2), js: +r.js.toFixed(2), all: +r.all.toFixed(2), gpu: r.gpu && +r.gpu.toFixed(2), size: r.size };
    console.log(name, label, JSON.stringify(rows[`${name} ${label}`]), r.who);
    await context.close();
  }
  fs.writeFileSync(`${out}/perf.json`, JSON.stringify(rows, null, 1));
  console.table(rows);
}
await browser.close();
