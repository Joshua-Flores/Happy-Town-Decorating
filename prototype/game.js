// Lantern Street: first-person decorating test. Tune the feel here.
const CONFIG = { eye: 1.35, walk: 3.1, run: 5.2, look: 0.0042, turn: 1.9, fov: 1.15, reach: 12, edgeTurn: 1.1 };
const KINDS = {
  lantern: { name: 'Red lantern', zone: 'hang', say: 'Ooh, red! Red is for good luck.', hit: [[0, -0.55, 0, 0.5]] },
  goat: { name: 'Goat lantern', zone: 'hang', say: '2027 is the Year of the Goat. Hello, goat!', hit: [[0, -0.6, 0, 0.5]] },
  crackers: { name: 'Firecrackers', zone: 'hang', say: 'Pop pop pop! Noise scares bad luck away.', hit: [[0, -0.4, 0, 0.3], [0, -0.9, 0, 0.3]] },
  ramen: { name: 'Ramen stand', zone: 'ground', r: 1.45, solid: 1.15, say: 'Long noodles are for a long life. Slurp!', hit: [[-0.8, 0.8, 0, 0.9], [0.8, 0.8, 0, 0.9], [0, 2.3, 0, 0.9]] },
  table: { name: 'Table', zone: 'ground', r: 1.3, solid: 0.95, say: 'My feet say thank you.', hit: [[0, 0.5, 0, 0.85], [-1.2, 0.3, 0, 0.35], [1.2, 0.3, 0, 0.35]] },
  tree: { name: 'Orange tree', zone: 'ground', r: 0.7, solid: 0.6, say: 'Oranges bring good fortune. And snacks.', hit: [[0, 0.3, 0, 0.5], [0, 1.35, 0, 0.75]] },
  dragon: { name: 'Dragon', zone: 'ground', r: 2.0, solid: 0, say: 'A dragon! Now it is a real party.', hit: [[-1.6, 1.4, 0, 0.6], [-0.5, 1.1, 0, 0.6], [0.6, 1.1, 0, 0.6], [1.6, 1.2, 0, 0.6]] },
  fireworks: { name: 'Fireworks', zone: 'sky', say: 'BOOM! Did you see that one?', hit: [] }
};
const SHELL = [['#FFCA30', '#FF4E80'], ['#FF5696', '#FFE26E'], ['#48E2D6', '#FFD648'], ['#FF4A38', '#FFDE64'], ['#B98CFF', '#FFE26E']].map((p) => p.map(rgb));
const $ = (id) => document.getElementById(id), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), calm = matchMedia('(prefers-reduced-motion: reduce)');
const ROPES = [-7.6, -3.8, 0, 3.8, 7.6], ropeAt = (i, z) => [ROPES[i], 4.02 - 0.62 * (1 - (z / 4.1) ** 2), z];
const MEI = [2.3, 0, -0.9];
let E3;
try { E3 = new Engine($('view')); } catch (e) { $('oops').hidden = false; throw e; }

// ---------- the street ----------
const scene = [];
const put = (mesh, m = M4.id(), opts) => scene.push({ model: E3.upload(mesh, opts), m });
{
  const paint = (fn, w = 512, h = 512) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); return c; };
  const rnd = (n) => { const v = Math.sin(n * 91.7) * 4375.5; return v - Math.floor(v); };
  const stones = paint((x, w, h) => {
    x.fillStyle = '#7C5A74'; x.fillRect(0, 0, w, h); let k = 1;
    for (let r = 0; r < 4; r++) for (let i = -1; i < 3; i++) {
      const sx = i * 256 + (r % 2) * 128 + 5, sy = r * 128 + 5, q = (r * 7 + ((i + 2) % 2) * 3 + r % 2) , t = rnd(q);
      x.fillStyle = `hsl(${322 + t * 16} ${17 + t * 9}% ${58 + t * 8}%)`; x.beginPath(); x.roundRect(sx, sy, 246, 118, 14); x.fill();
      x.fillStyle = 'rgba(255,214,190,.16)'; x.beginPath(); x.roundRect(sx + 8, sy + 6, 226, 30, 12); x.fill(); x.fillStyle = 'rgba(80,40,80,.10)'; x.beginPath(); x.roundRect(sx + 6, sy + 88, 232, 24, 10); x.fill();
      for (let n = 0; n < 5; n++) { k++; x.fillStyle = 'rgba(90,55,85,.16)'; x.beginPath(); x.ellipse(sx + 25 + rnd(q * 9 + n) * 195, sy + 22 + rnd(q * 5 + n * 3) * 72, 9, 4, rnd(n) * 3, 0, 7); x.fill(); }
    }
  });
  const ground = new Mesh(); ground.add([[-32, 0, -32], [32, 0, -32], [32, 0, 32], [-32, 0, 32]], [[0, 2, 1], [0, 3, 2]], [1, 1, 1], true, [[0, 0], [25, 0], [25, 25], [0, 25]]);
  put(ground, M4.id(), { kind: 4, tex: E3.texture(stones), line: 0 });
  const dome = new Mesh(); dome.ball(0, 0, 0, 90, 90, 90, [1, 1, 1], 32, 20); put(dome, M4.id(), { kind: 3, tex: E3.texture('art/sky.jpg', true), line: 0 });
  const tex = Object.fromEntries(Object.keys(SHOPS).map((k) => [k, E3.texture(`art/${k}.jpg`)]));
  const row = (order, side) => {
    let x = -9.7;
    for (const [k, tint, flip] of order) {
      const s = SHOPS[k], cx = x + s.w / 2, m = side < 0 ? M4.move(cx, 0, -5) : M4.of(M4.move(-cx, 0, 5), M4.ry(Math.PI)); x += s.w + 0.22;
      const body = new Mesh(); body.box(0, 0, -1.36, s.w, s.h, 2.7, [s.wall[0] * tint[0], s.wall[1] * tint[1], s.wall[2] * tint[2]]); s.extra(body);
      if (tint[0] !== 1 || tint[1] !== 1 || tint[2] !== 1) for (let i = 0; i < body.data.length; i += 15) for (let j = 0; j < 3; j++) body.data[i + 9 + j] *= tint[j];
      put(body, m); const front = new Mesh(); front.panel(s.w, s.h, 0.012, flip, tint); put(front, m, { kind: 1, tex: tex[k], line: 0 });
    }
  };
  const plain = [1, 1, 1];
  row([['teal', plain], ['ochre', plain], ['green', plain], ['blue', plain]], -1);
  row([['green', [1.0, 0.86, 0.94], true], ['blue', [1.05, 0.8, 0.92], true], ['ochre', [1, 0.8, 0.86], true], ['teal', [0.86, 0.96, 1.2], true]], 1);
  // curbs, poles, ropes
  const bits = new Mesh();
  for (const z of [-4.62, 4.62]) for (let i = 0; i < 13; i++) bits.box(-9.4 + i * 1.57, 0, z, 1.53, 0.09, 0.76, shade(C.stone, 0.94 + (i % 3) * 0.06));
  for (const x of ROPES) for (const z of [-4.1, 4.1]) { bits.cyl(x, 0, z, 0.065, 4.0, C.dark, 0.05, 10); bits.cyl(x, 0, z, 0.12, 0.16, shade(C.dark, 0.8), 0.09, 10); bits.ball(x, 4.08, z, 0.12, 0.12, 0.12, C.gold, 14, 10); }
  // garden walls that close off both ends, with trees behind
  for (const s of [-1, 1]) {
    for (let i = 0; i < 9; i++) { bits.box(s * 10.3, 0, -4.2 + i * 1.05, 0.5, 1.05, 1.02, shade(C.stone, 0.92 + (i % 2) * 0.1)); bits.box(s * 10.3, 1.05, -4.2 + i * 1.05, 0.66, 0.13, 1.04, shade(C.stone, 1.14)); }
    for (let i = 0; i < 16; i++) { const z = -5 + i * 0.68; bits.ball(s * 10.95, 1.35 + (i % 3) * 0.14, z, 0.55, 0.6, 0.5, i % 2 ? C.moss : C.leaf, 12, 8); }
    for (let i = 0; i < 6; i++) { const z = -7 + i * 2.8, h = 2.6 + (i * 37 % 10) * 0.12, x = s * (13 + (i % 2) * 1.6); bits.cyl(x, 0, z, 0.22, h, C.dark, 0.16, 9); for (const [a, b, c, r] of [[0, h + 0.7, 0, 1.25], [0.7, h + 0.1, 0.4, 1.0], [-0.6, h + 0.15, -0.5, 1.05], [0.1, h + 0.1, -0.8, 0.9]]) bits.ball(x + a, b, z + c, r, r * 0.86, r, (i + (a > 0)) % 2 ? C.moss : C.leaf, 14, 9); }
  }
  put(bits);
}
const ropeModels = ROPES.map((x, i) => { const g = new Mesh(); g.tube((t) => ropeAt(i, -4.1 + t * 8.2), 0.018, C.wood, 28, 6); return { model: E3.upload(g, { line: 0.006 }), m: M4.id() }; });
const models = {}; for (const k in MODELS) if (k !== 'person') models[k] = E3.upload(MODELS[k]());
const people = {}; const person = (who, mood) => (people[who + mood] = people[who + mood] || E3.upload(MODELS.person(who, mood), { line: 0.008 })); ['worried', 'happy', 'joy'].forEach((m) => person('mei', m));
const disc = E3.upload(new Mesh().add([[-1, 0, -1], [1, 0, -1], [1, 0, 1], [-1, 0, 1]], [[0, 2, 1], [0, 3, 2]], [0, 0, 0], true, [[-1, -1], [1, -1], [1, 1], [-1, 1]]), { kind: 2, line: 0 });
const shadow = (x, z, rx, rz = rx, a = 0, alpha = 1) => ({ model: disc, m: M4.of(M4.move(x, 0.012, z), M4.ry(a), M4.scale(rx, 1, rz)), alpha });

// ---------- state ----------
const START = [{ kind: 'ramen', at: [-3.1, 0, -2.6], rot: 0.12 }, { kind: 'tree', at: [0.1, 0, -3.5], rot: 0 }, { kind: 'lantern', rope: 2, z: -1.5 }, { kind: 'lantern', rope: 1, z: -0.6 }];
let items = [], nextId = 1, cam = { pos: [-0.4, CONFIG.eye, 3.5], yaw: -0.04, pitch: 0.04, fov: CONFIG.fov }, hold = null, hover = null, sound = true, speech = 'I made you a list. Can you make it feel like a party?', speakUntil = 9e9, hop = -9, goTo = null, last = { got: 0, happy: 0 }, photo = false, now = 0;
const spawn = (o) => { items.push({ id: nextId++, born: now, rot: 0, ...o }); };
const placeOf = (i) => (i.rope != null ? ropeAt(i.rope, i.z) : i.at);
function score() {
  const n = {}; items.forEach((i) => { n[i.kind] = (n[i.kind] || 0) + 1; });
  const wishes = [['Lots of red lanterns', (n.lantern || 0) >= 4], ['Hot ramen for everyone', !!n.ramen], ['Somewhere to sit', !!n.table], ['Fireworks!', !!n.fireworks]], got = wishes.filter((w) => w[1]).length;
  const extra = Math.max(0, items.length - Math.min(4, n.lantern || 0) - (n.ramen ? 1 : 0) - (n.table ? 1 : 0) - (n.fireworks ? 1 : 0));
  return { wishes, got, happy: Math.min(100, got * 17 + (wishes[0][1] ? 0 : Math.min(3, n.lantern || 0) * 3) + Math.min(32, extra * 8)) };
}
function refresh() {
  const s = score(), on = Math.round(s.happy / 10);
  [...$('bulbs').children].forEach((b, i) => b.classList.toggle('on', i < on)); [...$('wishes').children].forEach((l, i) => l.classList.toggle('on', s.wishes[i][1]));
  $('goal').hidden = s.happy >= 100; $('snap').hidden = s.happy < 100; $('meter').setAttribute('aria-label', `Auntie Mei is ${s.happy} percent happy`); return s;
}
function talk(text) { speech = text; speakUntil = now + 6; hop = now; }

// ---------- sound ----------
let ac; const audio = () => (ac = ac || new (window.AudioContext || window.webkitAudioContext)());
function notes(list, up = 1.4) { if (!sound) return; try { const a = audio(), t = a.currentTime; list.forEach((f, i) => { const o = a.createOscillator(), g = a.createGain(), s = t + i * 0.09; o.type = 'triangle'; o.frequency.setValueAtTime(f, s); o.frequency.exponentialRampToValueAtTime(f * up, s + 0.07); g.gain.setValueAtTime(0.0001, s); g.gain.exponentialRampToValueAtTime(0.13, s + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, s + 0.16); o.connect(g).connect(a.destination); o.start(s); o.stop(s + 0.18); }); } catch (e) {} }
function boom() { if (!sound) return; try { const a = audio(), s = a.currentTime + 0.6, o = a.createOscillator(), g = a.createGain(); o.frequency.setValueAtTime(120, s); o.frequency.exponentialRampToValueAtTime(36, s + 0.4); g.gain.setValueAtTime(0.0001, s); g.gain.exponentialRampToValueAtTime(0.28, s + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, s + 0.5); o.connect(g).connect(a.destination); o.start(s); o.stop(s + 0.55); } catch (e) {} }

// ---------- pointing and placing ----------
const mouse = { x: innerWidth / 2, y: innerHeight / 2, in: false };
function ray(x, y) {
  const cv = $('view'), t = Math.tan(cam.fov / 2), a = cv.clientWidth / cv.clientHeight, d = [(x / cv.clientWidth * 2 - 1) * t * a, (1 - y / cv.clientHeight * 2) * t, -1];
  return V.norm(M4.pt(M4.of(M4.ry(cam.yaw), M4.rx(cam.pitch)), d));
}
function aim(kind, d) {
  const k = KINDS[kind], p = cam.pos;
  if (k.zone === 'sky') { const e = V.norm([d[0], Math.max(0.3, d[1]), d[2]]); return { at: V.add(p, V.mul(e, 34)) }; }
  if (k.zone === 'hang') {
    let best = null;
    ROPES.forEach((x, i) => { for (let s = 0; s <= 44; s++) { const z = -3.7 + s / 44 * 7.4, q = V.sub(V.add(ropeAt(i, z), [0, -0.5, 0]), p), l = Math.hypot(...q), w = Math.acos(clamp(V.dot(q, d) / l, -1, 1)) + l * 0.006; if (l > 1.2 && (!best || w < best.w)) best = { w, rope: i, z }; } });
    return { rope: best.rope, z: best.z };
  }
  const reach = Math.min(CONFIG.reach, d[1] < -0.02 ? -p[1] / d[1] : 99), flat = V.norm([d[0], 0, d[2]]), dist = Math.max(k.r + 0.7, reach * Math.hypot(d[0], d[2]));
  const keep = k.r * 0.72 + 0.55; let gx = p[0] + flat[0] * dist, gz = p[2] + flat[2] * dist; const mx = gx - MEI[0], mz = gz - MEI[2], ml = Math.hypot(mx, mz) || 0.01;
  if (ml < keep) { gx = MEI[0] + mx / ml * keep; gz = MEI[2] + mz / ml * keep; }
  return { at: [clamp(gx, -9.6 + k.r, 9.6 - k.r), 0, clamp(gz, -4.2 + k.r * 0.45, 4.2 - k.r * 0.45)] };
}
function hit(d) {
  let best = null; const test = (c, r, who) => { const q = V.sub(c, cam.pos), t = V.dot(q, d), m = Math.sqrt(Math.max(0, V.dot(q, q) - t * t)); if (t > 0.2 && m < r && (!best || t < best.t)) best = { t, who }; };
  for (const i of items) { const m = M4.of(M4.move(...placeOf(i)), M4.ry(i.rot)); for (const h of KINDS[i.kind].hit) test(M4.pt(m, h), h[3], i); }
  test([MEI[0], 0.8, MEI[2]], 0.55, 'mei'); return best && best.who;
}
function take(kind, from) {
  hold = { kind, from, spin: 0 }; hover = null; document.querySelectorAll('#tray button').forEach((b) => b.classList.toggle('on', b.dataset.k === kind));
  const z = KINDS[kind].zone; $('hint').hidden = false; $('hint').textContent = z === 'hang' ? 'Point at a rope, then click to hang it' : z === 'sky' ? 'Point at the sky, then click to launch it' : 'Point at the ground, then click to put it down';
}
function letGo() { hold = null; $('hint').hidden = true; document.querySelectorAll('#tray button').forEach((b) => b.classList.remove('on')); }
function drop() {
  if (!hold) return; const { kind, spin } = hold, spot = aim(kind, ray(mouse.x, mouse.y));
  spawn({ kind, rot: (KINDS[kind].zone === 'hang' ? Math.PI / 2 * Math.sign(cam.pos[0] - ROPES[spot.rope] || 1) : cam.yaw) + spin, ...spot }); letGo();
  const s = refresh(), won = s.happy >= 100 && last.happy < 100; notes(won ? [523, 659, 784, 1047] : s.got > last.got ? [659, 988] : [440]); if (kind === 'fireworks') boom(); last = s;
  talk(s.happy >= 100 ? 'It is perfect! Quick, take a photo!' : KINDS[kind].say);
}
function pick(i) { items = items.filter((o) => o !== i); last = refresh(); notes([330], 1.2); take(i.kind, 'street'); }

// ---------- controls ----------
const view = $('view'); let down = null; const keys = {};
view.addEventListener('pointerdown', (e) => { if (photo) return; view.focus({ preventScroll: true }); view.setPointerCapture(e.pointerId); down = { x: e.clientX, y: e.clientY, moved: false }; Object.assign(mouse, { x: e.clientX, y: e.clientY, in: true }); });
view.addEventListener('pointermove', (e) => {
  Object.assign(mouse, { x: e.clientX, y: e.clientY, in: true });
  if (!down) return;
  if (!down.moved && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6) { down.moved = true; down.px = e.clientX; down.py = e.clientY; goTo = null; }
  if (down.moved) { cam.yaw -= (e.clientX - down.px) * CONFIG.look; cam.pitch = clamp(cam.pitch - (e.clientY - down.py) * CONFIG.look, -1.1, 1.2); down.px = e.clientX; down.py = e.clientY; view.classList.add('turn'); }
});
view.addEventListener('pointerup', () => {
  if (!down) return; const click = !down.moved; down = null; view.classList.remove('turn'); if (!click) return;
  if (hold) { drop(); return; }
  const d = ray(mouse.x, mouse.y), w = hit(d);
  if (w === 'mei') { $('list').hidden = !$('list').hidden; talk($('list').hidden ? 'Click me if you need the list again.' : 'Here is my list, dear.'); }
  else if (w) pick(w); else if (d[1] < -0.03) { const t = Math.min(14, -cam.pos[1] / d[1]); goTo = [cam.pos[0] + d[0] * t, cam.pos[2] + d[2] * t]; }
});
view.addEventListener('pointercancel', () => { down = null; view.classList.remove('turn'); }); view.addEventListener('pointerleave', () => { if (!down) mouse.in = false; });
view.addEventListener('contextmenu', (e) => { e.preventDefault(); letGo(); });
view.addEventListener('wheel', (e) => { e.preventDefault(); if (hold) hold.spin += Math.sign(e.deltaY) * Math.PI / 12; }, { passive: false });
addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey || photo) return; const k = e.key.toLowerCase(), names = Object.keys(KINDS);
  if (/^(w|a|s|d|arrow\w+|shift)$/.test(k)) { keys[k] = true; if (k !== 'shift') { goTo = null; } if (k.startsWith('arrow')) e.preventDefault(); }
  else if (k === 'r' && hold) hold.spin += Math.PI / 6; else if (k === 'escape') letGo(); else if (/^[1-8]$/.test(k)) take(names[k - 1], 'key');
});
addEventListener('keyup', (e) => { delete keys[e.key.toLowerCase()]; }); addEventListener('blur', () => { for (const k in keys) delete keys[k]; });

// ---------- HUD ----------
$('bulbs').innerHTML = Array.from({ length: 10 }, (_, i) => `<i style="margin-top:${(0.6 + 3.2 * (1 - ((i - 4.5) / 4.5) ** 2) / 1.6).toFixed(1)}%"><img src="art/i-lantern.png" alt=""></i>`).join('');
$('wishes').innerHTML = score().wishes.map(([t]) => `<li><svg viewBox="0 0 28 28" aria-hidden="true"><rect x="3" y="4" width="21" height="21" rx="5" fill="none" stroke="#2B1B3D" stroke-width="3"/><path d="M8 14 L13 20 L24 5" stroke="#1F8A66" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg><span>${t}</span></li>`).join('');
$('tray').innerHTML = Object.entries(KINDS).map(([k, v]) => `<button data-k="${k}">${k === 'fireworks' ? '<svg viewBox="0 0 66 66" aria-hidden="true">' + Array.from({ length: 14 }, (_, i) => `<path d="M33 24V7" transform="rotate(${i * 360 / 14} 33 33)" stroke="${i % 2 ? '#FFCA30' : '#FF5696'}" stroke-width="4" stroke-linecap="round"/><circle cx="33" cy="4" r="2.4" fill="#fff" transform="rotate(${i * 360 / 14} 33 33)"/>`).join('') + '</svg>' : `<img src="art/i-${k}.png" alt="" draggable="false">`}<span>${v.name}</span></button>`).join('');
document.querySelectorAll('#tray button').forEach((b) => {
  let start = null;
  b.addEventListener('pointerdown', (e) => { start = [e.clientX, e.clientY]; b.releasePointerCapture?.(e.pointerId); take(b.dataset.k, 'tray'); });
  b.addEventListener('click', (e) => { if (e.detail === 0) { mouse.x = innerWidth / 2; mouse.y = innerHeight * (KINDS[b.dataset.k].zone === 'ground' ? 0.62 : 0.3); take(b.dataset.k, 'key'); drop(); } });
  addEventListener('pointerup', (e) => { if (start && hold && e.target === view && Math.hypot(e.clientX - start[0], e.clientY - start[1]) > 40) { Object.assign(mouse, { x: e.clientX, y: e.clientY, in: true }); drop(); } start = null; });
});
addEventListener('pointermove', (e) => { if (hold && e.target === view) Object.assign(mouse, { x: e.clientX, y: e.clientY, in: true }); });
$('gotit').onclick = () => { $('help').hidden = true; view.focus(); };
$('mute').onclick = () => { sound = !sound; $('mute').textContent = sound ? 'Sound on' : 'Sound off'; $('mute').setAttribute('aria-pressed', !sound); };
$('clear').onclick = () => { items = []; letGo(); last = refresh(); talk('A fresh start! What goes first?'); };

// ---------- each frame ----------
const FLASH = [0, 0, 0];
function shells(list, t, still) {
  FLASH.fill(0);
  return list.filter((i) => i.kind === 'fireworks').flatMap((i) => {
    const age = t - i.born, LOOP = 3.6, n = Math.max(0, Math.floor(age / LOOP)), a = still ? 1.35 : age - n * LOOP, col = SHELL[(i.id + n) % SHELL.length];
    if (a < 0.6) { const u = a / 0.6, y = 1.5 + (i.at[1] - 1.5) * (1 - (1 - u) ** 2); return [{ at: [i.at[0], y, i.at[2]], c1: [1, 0.85, 0.55], c2: [1, 0.85, 0.55], t: 0.012 }]; }
    const u = (a - 0.6) / (LOOP - 0.6), f = still ? 0.12 : 0.55 * Math.exp(-u * 11); for (let j = 0; j < 3; j++) FLASH[j] += col[0][j] * f;
    return [{ at: i.at, c1: col[0], c2: col[1], t: u }];
  });
}
function bounce(i, t) { const a = (t - i.born) / 0.45; if (a > 1 || calm.matches) return M4.id(); const s = Math.sin(a * Math.PI * 2.5) * (1 - a) * 0.22; return M4.scale(1 + s, 1 - s, 1 + s); }
function sway(i, t) { if (calm.matches) return M4.id(); const a = t - i.born; return M4.of(M4.rx(Math.sin(t * 1.1 + i.id * 1.7) * 0.03 + Math.sin(a * 7) * Math.exp(-a * 1.8) * 0.35), M4.rz(Math.sin(t * 0.8 + i.id) * 0.02)); }
function drawList(list, t, hidden = () => false) {
  const out = [], lights = [];
  for (const i of list) {
    const k = KINDS[i.kind]; if (k.zone === 'sky' || hidden(i)) continue; const p = placeOf(i);
    if (k.zone === 'hang') { out.push({ model: models[i.kind], m: M4.of(M4.move(...p), sway(i, t), M4.ry(i.rot)) }); if (i.kind !== 'crackers') lights.push({ at: [p[0], p[1] - 0.7, p[2]], r: 6.2, c: i.kind === 'goat' ? [0.85, 0.66, 0.42] : [1.0, 0.5, 0.24] }); out.push(shadow(p[0], p[2], 0.42, 0.42, 0, 0.45)); }
    else { out.push({ model: models[i.kind], m: M4.of(M4.move(...p), M4.ry(i.rot), bounce(i, t)) }); const r = { ramen: [1.75, 0.95], table: [1.65, 1.05], tree: [0.75, 0.75], dragon: [2.3, 0.55] }[i.kind]; out.push(shadow(p[0], p[2], ...r, i.rot)); if (i.kind === 'ramen') lights.push({ at: V.add(p, [Math.sin(i.rot) * 0.9, 1.6, Math.cos(i.rot) * 0.9]), r: 3.6, c: [0.8, 0.55, 0.28] }); }
  }
  return { out, lights };
}
const STREETLIGHT = [-7.2, -2.4, 2.4, 7.0].flatMap((x) => [-4.3, 4.3].map((z) => ({ at: [x, 1.7, z], r: 3.4, c: [0.42, 0.27, 0.12] })));
let prev = performance.now(), vel = [0, 0], stride = 0;
function frame(ms) {
  requestAnimationFrame(frame); if (photo) { prev = ms; return; }
  const dt = Math.min(0.05, (ms - prev) / 1000); prev = ms; now += dt;
  // walk
  const f = (keys.w || keys.arrowup ? 1 : 0) - (keys.s || keys.arrowdown ? 1 : 0), s = (keys.d ? 1 : 0) - (keys.a ? 1 : 0), turn = (keys.arrowleft ? 1 : 0) - (keys.arrowright ? 1 : 0), sp = keys.shift ? CONFIG.run : CONFIG.walk;
  cam.yaw += turn * CONFIG.turn * dt;
  if (hold && mouse.in && !down) { const e = innerWidth * 0.06, x = mouse.x < e ? 1 - mouse.x / e : mouse.x > innerWidth - e ? -(1 - (innerWidth - mouse.x) / e) : 0; cam.yaw += x * CONFIG.edgeTurn * dt; }
  let want = [0, 0]; const sy = Math.sin(cam.yaw), cy = Math.cos(cam.yaw);
  if (f || s) { const l = Math.hypot(f, s); want = [(-sy * f + cy * s) / l * sp, (-cy * f - sy * s) / l * sp]; }
  else if (goTo) { const dx = goTo[0] - cam.pos[0], dz = goTo[1] - cam.pos[2], l = Math.hypot(dx, dz); if (l < 0.25) goTo = null; else want = [dx / l * sp, dz / l * sp]; }
  const ease = 1 - Math.exp(-dt * 12); vel = [vel[0] + (want[0] - vel[0]) * ease, vel[1] + (want[1] - vel[1]) * ease];
  let nx = clamp(cam.pos[0] + vel[0] * dt, -9.5, 9.5), nz = clamp(cam.pos[2] + vel[1] * dt, -4.0, 4.0);
  for (const [x, z, r] of [[MEI[0], MEI[2], 0.55], ...items.filter((i) => KINDS[i.kind].solid).map((i) => [i.at[0], i.at[2], KINDS[i.kind].solid + 0.3])]) { const dx = nx - x, dz = nz - z, l = Math.hypot(dx, dz) || 0.01; if (l < r) { nx = x + dx / l * r; nz = z + dz / l * r; } }
  const moved = Math.hypot(nx - cam.pos[0], nz - cam.pos[2]); if (goTo && moved < 0.002 && Math.hypot(...vel) > 1) goTo = null; stride += moved;
  cam.pos = [nx, CONFIG.eye + (calm.matches ? 0 : Math.sin(stride * 4.6) * 0.022 * Math.min(1, Math.hypot(...vel) / 2)), nz];
  // draw
  const s1 = last.happy, mood = s1 >= 100 ? 'joy' : s1 >= 45 ? 'happy' : 'worried', { out, lights } = drawList(items, now), h = clamp((now - hop) / 0.5, 0, 1), up = calm.matches ? 0 : Math.sin(h * Math.PI) * 0.2 + (mood === 'joy' ? Math.abs(Math.sin(now * 5)) * 0.09 : 0);
  out.push({ model: person('mei', mood), m: M4.of(M4.move(MEI[0], up, MEI[2]), M4.ry(Math.atan2(cam.pos[0] - MEI[0], cam.pos[2] - MEI[2])), M4.scale(1.12)) }, shadow(MEI[0], MEI[2], 0.42));
  const over = $('view'); over.classList.toggle('hold', !!hold);
  const list = items.slice(), ropeTint = hold && KINDS[hold.kind].zone === 'hang' ? [0.45 + Math.sin(now * 5) * 0.12, 0.34, 0.08] : [0, 0, 0];
  if (hold && !(down && down.moved)) {
    const spot = aim(hold.kind, ray(mouse.x, mouse.y)), g = { kind: hold.kind, id: 0, ...spot }, p = placeOf(g), k = KINDS[hold.kind], glow = 0.1 + Math.sin(now * 6) * 0.05;
    if (k.zone === 'sky') { list.push({ ...g, born: now - 1.5 }); }
    else { const rot = (k.zone === 'hang' ? Math.PI / 2 * Math.sign(cam.pos[0] - ROPES[spot.rope] || 1) : cam.yaw) + hold.spin; out.push({ model: models[hold.kind], m: M4.of(M4.move(p[0], p[1] + (k.zone === 'ground' ? 0.06 : 0), p[2]), M4.ry(rot)), alpha: 0.82, tint: [glow, glow, glow * 0.4] }); if (k.zone === 'ground') out.push(shadow(p[0], p[2], k.r, k.r * 0.7, rot)); }
  } else if (!hold && mouse.in && !down) {
    const w = hit(ray(mouse.x, mouse.y)); over.classList.toggle('over', !!w); if (w && w !== 'mei') { const n = out.find((o) => o.model === models[w.kind] && Math.hypot(o.m[12] - placeOf(w)[0], o.m[14] - placeOf(w)[2]) < 0.05); if (n) n.tint = [0.14, 0.12, 0.05]; }
  }
  const sparks = shells(list, now, calm.matches);
  E3.render(cam, [...scene, ...ropeModels.map((r) => ({ ...r, tint: ropeTint })), ...out], [...STREETLIGHT, ...lights], sparks, FLASH, now);
  // speech bubble follows her
  const b = $('say'), q = E3.screen([MEI[0], 1.92 + up, MEI[2]]), show = q && now < speakUntil && speech; b.hidden = !show;
  if (show) { if (b.textContent !== speech) b.textContent = speech; const w = b.offsetWidth, hh = b.offsetHeight; b.style.transform = `translate(${clamp(q[0] - w / 2, 8, innerWidth - w - 8)}px,${clamp(q[1] - hh - 8, 110, innerHeight - 220)}px)`; b.style.visibility = q[0] < -80 || q[0] > innerWidth + 80 ? 'hidden' : 'visible'; }
}
// ---------- the photo: the only time you see yourself ----------
$('snap').onclick = () => {
  letGo(); const c = { pos: [-8.9, 1.5, 0.15], yaw: -Math.PI / 2, pitch: 0.13, fov: 0.98 }, a = [-6.05, 0, -0.42], b = [-6.0, 0, 0.55];
  const { out, lights } = drawList(items, now, (i) => i.at && i.at[0] < -5.2 && Math.abs(i.at[2]) < 1.9), face = (p) => Math.atan2(c.pos[0] - p[0], c.pos[2] - p[2]);
  out.push({ model: person('girl', 'joy'), m: M4.of(M4.move(...a), M4.ry(face(a))) }, { model: person('mei', 'joy'), m: M4.of(M4.move(...b), M4.ry(face(b)), M4.scale(1.1)) }, shadow(a[0], a[2], 0.4), shadow(b[0], b[2], 0.42));
  // bring the fireworks into the shot
  const fw = items.filter((i) => i.kind === 'fireworks').map((i, n) => ({ ...i, at: [30, 13 + (n % 2) * 4, (n % 2 ? 1 : -1) * (5 + n * 4)] }));
  const sparks = shells(fw, now, true); E3.render(c, [...scene, ...ropeModels, ...out], [{ at: [-7.6, 2.0, 0], r: 4, c: [0.42, 0.33, 0.26] }, ...lights, ...STREETLIGHT], sparks, FLASH, now);
  $('shot').src = E3.cv.toDataURL('image/jpeg', 0.92); photo = true; $('photo').hidden = false; notes([1200, 900], 0.8); $('again').focus();
};
$('again').onclick = () => { photo = false; $('photo').hidden = true; view.focus(); };

// ---------- go ----------
const boot = (d) => { (d && d.items ? d.items : START).forEach((o) => spawn({ ...o, born: -9 })); if (d && d.cam) cam = { ...cam, ...d.cam }; last = refresh(); requestAnimationFrame(frame); };
const hot = window.claude && window.claude.hot; hot?.snapshot?.(() => ({ items: items.map(({ kind, at, rope, z, rot }) => ({ kind, at, rope, z, rot })), cam: { pos: cam.pos, yaw: cam.yaw, pitch: cam.pitch } }));
hot?.ready ? hot.ready(boot) : boot(hot?.data);
