import type { WorldMap } from '../data/maps';
import type { Building, City, Outdoors } from '../data/types';
import { smooth } from './ground';

// The paper map, painted from the same data as the world itself, so that a new street or house is on it without drawing anything.
type Spot = readonly [number, number];
const INK = '#35204A', CREAM = '#FFF3DE', GLASS = '#CDEBFA', LAWN = '#8CCB6A', LAWN_DARK = '#79BC5B', PAVED = '#F2E6D3', STREET = '#A39BB5', SAND = '#F4DFB6', WATER = '#74C8E4', TAU = Math.PI * 2;
const rnd = (n: number) => { const v = Math.sin(n * 91.7) * 4375.5; return v - Math.floor(v); };

/** How the world lies on the paper. A world that is much longer than wide is turned to fit the screen, with north on the left. */
export interface Layout { wide: number; high: number; /** Pixels in a meter. */ scale: number; turned: boolean; to(at: Spot): [number, number]; /** The way something faces on the paper, in radians clockwise from up. */ way(facing: number): number }
export function layoutOf({ area: { x, z } }: WorldMap, room: { wide: number; high: number }): Layout {
  const a = x[1] - x[0], b = z[1] - z[0], straight = Math.min(room.wide / a, room.high / b), side = Math.min(room.wide / b, room.high / a), turned = side > straight * 1.15, scale = Math.max(straight, turned ? side : 0);
  return {
    turned, scale, wide: (turned ? b : a) * scale, high: (turned ? a : b) * scale,
    to: ([p, q]) => (turned ? [(q - z[0]) * scale, (x[1] - p) * scale] : [(p - x[0]) * scale, (q - z[0]) * scale]),
    way: (f) => (turned ? Math.PI / 2 - f : Math.PI - f),
  };
}

const HOUSES: Record<string, { wall: string; roof: string; door: string; wide: number; high: number }> = {
  myHouse: { wall: '#FFF3DE', roof: '#3AA79B', door: '#FFC83D', wide: 11, high: 7 }, cottageRose: { wall: '#F6C6BC', roof: '#B4566A', door: '#3AA79B', wide: 7.6, high: 4.4 }, cottageMint: { wall: '#BFE0C6', roof: '#5A7FA0', door: '#F2994A', wide: 7, high: 4.4 },
  cottageSun: { wall: '#FBE0A0', roof: '#C8743E', door: '#7B5BA6', wide: 8, high: 4.2 }, townhouseSky: { wall: '#AFCDEB', roof: '#5B5F96', door: '#D8434F', wide: 6.4, high: 7 }, townhousePlum: { wall: '#D3BDE8', roof: '#6B4C86', door: '#FFC83D', wide: 6.8, high: 7 },
};
const STONES: Record<string, string> = { brownstoneRed: '#B4604C', brownstoneBrown: '#97654C', brownstoneCream: '#D9B48C', brownstoneRose: '#C27B78' };
const TREES: Record<string, [string, string]> = { oak: ['#3E9A5B', '#57B36C'], blossom: ['#F29CBD', '#F9BED4'], pine: ['#2C7A58', '#3C9169'] };
const WALLS: Record<Building['facade'], { wall: string; window: string }> = { brick: { wall: '#D5806A', window: '#FFF0C9' }, stone: { wall: '#EFDDC0', window: '#8FC4E0' }, glass: { wall: '#8CCDEE', window: '#D9F1FB' }, deco: { wall: '#EBCF9F', window: '#7FB2D2' }, grid: { wall: '#F8EFE6', window: '#A3C8DE' } };

export function paintMap(canvas: HTMLCanvasElement, world: Outdoors, map: WorldMap, layout: Layout, sharp: number): void {
  const { to, wide, high, scale: m } = layout, x = canvas.getContext('2d')!;
  canvas.width = Math.round(wide * sharp); canvas.height = Math.round(high * sharp);
  x.setTransform(sharp, 0, 0, sharp, 0, 0);
  x.lineJoin = x.lineCap = 'round';
  const city = 'rink' in world ? (world as City) : null, ink = Math.max(0.9, m * 0.24);
  const line = (c: string, w: number, pts: Spot[], dash: number[] = []) => { x.strokeStyle = c; x.lineWidth = w; x.setLineDash(dash); x.beginPath(); pts.forEach(([a, b]) => x.lineTo(a, b)); x.stroke(); x.setLineDash([]); };
  const round = (c: string, cx: number, cy: number, rx: number, ry = rx) => { x.fillStyle = c; x.beginPath(); x.ellipse(cx, cy, rx, ry, 0, 0, TAU); x.fill(); };
  /** Filled, with a line of ink around it. */
  const inked = (c: string, path: () => void) => { x.beginPath(); path(); x.strokeStyle = INK; x.lineWidth = ink * 2; x.stroke(); x.fillStyle = c; x.fill(); };
  const poly = (pts: Spot[]) => () => { pts.forEach(([a, b]) => x.lineTo(a, b)); x.closePath(); };
  /** A part of the world as a box on the paper: left, top, wide and high. */
  const boxOf = ({ x: a, z: b }: { x: readonly number[]; z: readonly number[] }): [number, number, number, number] => { const [p, q] = to([a[0], b[0]]), [r, s] = to([a[1], b[1]]); return [Math.min(p, r), Math.min(q, s), Math.abs(r - p), Math.abs(s - q)]; };
  const patch = (c: string, area: Parameters<typeof boxOf>[0], r = 0) => { x.fillStyle = c; x.beginPath(); x.roundRect(...boxOf(area), r * m); x.fill(); };
  const grassy = (n: number, on: (at: [number, number]) => boolean) => { x.strokeStyle = LAWN_DARK; x.lineWidth = Math.max(1, m * 0.3); for (let i = 0; i < n; i++) { const { x: a, z: b } = map.area, at: [number, number] = [a[0] + rnd(i + 1) * (a[1] - a[0]), b[0] + rnd(i + 500) * (b[1] - b[0])]; if (!on(at)) continue; const [p, q] = to(at), s = m * 0.8; x.beginPath(); x.moveTo(p - s, q - s); x.lineTo(p - s * 0.3, q); x.moveTo(p + s * 0.1, q - s * 1.4); x.lineTo(p, q); x.moveTo(p + s, q - s * 0.8); x.lineTo(p + s * 0.3, q); x.stroke(); } };

  // ---------- the ground ----------
  if (city) {
    x.fillStyle = PAVED; x.fillRect(0, 0, wide, high);
    // The city goes on behind the tower, where she can't walk.
    for (let i = 0; i < 8; i++) { const a = map.area.x[0] + 1 + i * 15.8; if (Math.abs(a + 7) > 24) { patch('#E4D3CB', { x: [a, a + 13.6], z: [map.area.z[0] + 1, -78] }, 0.6); const [l, t, w, h] = boxOf({ x: [a, a + 13.6], z: [map.area.z[0] + 1, -78] }); x.fillStyle = '#EFE3DA'; for (let p = 0; p < 5; p++) for (let q = 0; q < 3; q++) x.fillRect(l + w * (0.08 + p * 0.18), t + h * (0.14 + q * 0.28), w * 0.1, h * 0.16); } }
    for (const s of city.squares) patch('#F7DAD0', s, 1);
    for (const l of city.lawns) patch(LAWN, l, 1.6);
    grassy(260, ([a, b]) => city.lawns.some((l) => a > l.x[0] + 1 && a < l.x[1] - 1 && b > l.z[0] + 1.5 && b < l.z[1] - 0.5));
    for (const a of city.low.areas) patch(STREET, a);
    for (const { x: a, z: b } of city.low.areas) { const across = a[1] - a[0] > b[1] - b[0], p = (a[0] + a[1]) / 2, q = (b[0] + b[1]) / 2; line(CREAM, m * 0.4, across ? [to([map.area.x[0], q]), to([map.area.x[1], q])] : [to([p, b[0]]), to([p, b[1]])], [m * 2, m * 2.4]); }
    for (const { x: a, z: b, along } of city.crossings) { const across = along === 'z', n = across ? a : b; patch(STREET, { x: a, z: b }); for (let p = n[0] + 0.5; p < n[1] - 0.3; p += 1.5) patch('#FFFFFF', across ? { x: [p, p + 0.8], z: b } : { x: a, z: [p, p + 0.8] }); }
  } else {
    x.fillStyle = LAWN; x.fillRect(0, 0, wide, high);
    grassy(420, () => true);
    // Lantern Street behind its gate, and the zoo behind its own.
    patch('#C9A6D8', { x: [-10, map.area.x[1]], z: [-7, 7] }); patch('#F2C6D6', { x: [-10, map.area.x[1]], z: [-4, 4] });
    patch('#C98B52', { x: [-78, -25], z: [58.6, map.area.z[1] + 9] }, 3); patch('#A9D86F', { x: [-77.2, -25.8], z: [59.4, map.area.z[1] + 9] }, 2.4);
    line(SAND, m * 2.6, smooth([[-51.7, 50], [-51.7, 62], [-60, 67], [-72, 67.5]]).map(to)); line(SAND, m * 2.6, smooth([[-51.7, 62], [-43, 67], [-31, 67.5]]).map(to));
    // The roads, with a darker edge.
    const roads = world.roads.map((r) => ({ w: r.width, at: smooth(r.through).map(to) }));
    for (const [c, more] of [['#D9BE8C', 0.9], [SAND, 0]] as const) { for (const r of roads) line(c, (r.w + more) * m, r.at); for (const p of world.plazas) round(c, ...to(p.at), (p.r + more / 2) * m); }
  }
  if (world.pond) { const { at, half } = world.pond, [p, q] = to(at); round('#5CB4D2', p, q, half[0] * m + ink, half[1] * m + ink); round(WATER, p, q, half[0] * m, half[1] * m); for (const [a, b] of [[-6, -1], [-3.4, 2], [5, -2], [6.6, 1.4]]) line('#D9F2FA', m * 0.35, [[p + (a - 1) * m, q + b * m], [p + (a + 1) * m, q + b * m]]); }
  if (world.bridge) { const { at: [a, b], length: l, width: w } = world.bridge; inked('#C98B52', () => x.rect(...boxOf({ x: [a - w / 2, a + w / 2], z: [b - l / 2, b + l / 2] }))); for (let k = -l / 2 + 1; k < l / 2; k += 1.4) line('#9A6236', m * 0.2, [to([a - w / 2, b + k]), to([a + w / 2, b + k])]); }
  if (city) {
    const { at: [a, b], half: [p, q], corner } = city.rink, stadium = (o: number) => () => x.roundRect(...boxOf({ x: [a - p - o, a + p + o], z: [b - q - o, b + q + o] }), (corner + o) * m);
    inked('#4F92D6', stadium(1)); x.beginPath(); stadium(0)(); x.fillStyle = '#E9F8FF'; x.fill();
    x.save(); x.clip();
    for (const [at, c, w] of [[0, '#E2606A', 0.5], [-7.6, '#5B93D6', 0.5], [7.6, '#5B93D6', 0.5], [-27, '#E2606A', 0.3], [27, '#E2606A', 0.3]] as const) line(c, w * m, [to([a + at, b - q]), to([a + at, b + q])]);
    for (const [i, j, c] of [[0, 0, '#5B93D6'], [-20, -6.5, '#E2606A'], [20, -6.5, '#E2606A'], [-20, 6.5, '#E2606A'], [20, 6.5, '#E2606A']] as const) { const [s, t] = to([a + i, b + j]); x.strokeStyle = c; x.lineWidth = 0.3 * m; x.beginPath(); x.arc(s, t, 4.4 * m, 0, TAU); x.stroke(); round(c, s, t, 0.5 * m); }
    x.restore();
  }

  // ---------- everything that stands on it, from the back to the front ----------
  const standing: { y: number; draw: () => void }[] = [], stand = (y: number, draw: () => void) => standing.push({ y, draw });
  const panes = (l: number, t: number, w: number, h: number, size: number, c: string) => { const nx = Math.max(1, Math.round(w / size)), ny = Math.max(1, Math.round(h / size)), dx = w / nx, dy = h / ny; x.fillStyle = c; for (let i = 0; i < nx; i++) for (let k = 0; k < ny; k++) x.fillRect(l + (i + 0.24) * dx, t + (k + 0.22) * dy, dx * 0.52, dy * 0.58); };
  const tinted = (c: string, l: number, t: number, w: number, h: number) => { x.globalCompositeOperation = 'multiply'; x.fillStyle = c; x.fillRect(l, t, w, h); x.globalCompositeOperation = 'source-over'; };
  const awning = (l: number, t: number, w: number, c: string) => { const n = Math.max(3, Math.round(w / (m * 1.6))), d = w / n; for (let i = 0; i < n; i++) { x.fillStyle = i % 2 ? '#FFF8EE' : c; x.beginPath(); x.roundRect(l + i * d, t, d + 0.4, m * 1.9, [0, 0, d / 2, d / 2]); x.fill(); } };
  const flag = (px: number, py: number, h: number) => line(INK, ink * 1.6, [[px, py], [px, py - h]]);

  for (const b of world.buildings ?? []) {
    const flip = Math.abs(Math.sin(b.turn)) > 0.5, w = flip ? b.deep : b.wide, d = flip ? b.wide : b.deep, [l, t0, wd, dp] = boxOf({ x: [b.at[0] - w / 2, b.at[0] + w / 2], z: [b.at[1] - d / 2, b.at[1] + d / 2] }), up = Math.min(4, b.high * 0.05) * m, t = t0 - up, h = dp + up, { wall, window } = WALLS[b.facade], gap = 0.5 * m;
    stand(t0 + dp, () => {
      const mid = l + wd / 2;
      if (b.top === 'spire') {
        // The tallest tower: every part is smaller than the one under it, and the point is gold.
        inked('#FFC83D', poly([[mid - m * 1.3, t - m * 2], [mid, t - m * 13], [mid + m * 1.3, t - m * 2]]));
        const parts: [number, number, number][] = [[0.42, 0, 0.3], [0.68, 0.22, 0.4], [1, 0.52, 0.48]];
        for (const [k, from, long] of parts) { const pw = wd * k, pt = t - m * 3 + (h + m * 3) * from, ph = (h + m * 3) * long; inked('#F1D9A8', () => x.rect(mid - pw / 2, pt, pw, ph)); panes(mid - pw / 2 + gap, pt + gap, pw - gap * 2, ph - gap * 2, m * 3, '#7FA6CC'); x.fillStyle = '#D9A441'; x.fillRect(mid - pw / 2, pt, pw, m * 0.9); }
        return;
      }
      if (b.top === 'mast') flag(mid, t, m * 5);
      if (b.top === 'dome') inked('#7FC2A8', () => x.arc(mid, t, Math.min(wd, h) * 0.24, Math.PI, 0));
      if (b.top === 'tank') { inked('#A06A42', () => x.rect(mid + wd * 0.12, t - m * 2.6, m * 2.8, m * 2.6)); inked('#7A4B32', poly([[mid + wd * 0.12 - m * 0.4, t - m * 2.6], [mid + wd * 0.12 + m * 1.4, t - m * 4.2], [mid + wd * 0.12 + m * 3.2, t - m * 2.6]])); }
      if (b.top === 'garden') for (let i = 0; i < 4; i++) round(i % 2 ? '#57B36C' : '#3E9A5B', l + wd * (0.2 + i * 0.2), t, m * 1.5);
      inked(wall, () => x.roundRect(l + ink, t, wd - ink * 2, h - ink, m * 0.5));
      if (b.tint) { x.save(); x.clip(); tinted(b.tint, l, t, wd, h); x.restore(); }
      x.fillStyle = b.trim ?? '#FFF6E6'; x.fillRect(l + ink, t, wd - ink * 2, m * 0.9);
      const shop = b.street === 'shop', low = shop ? m * 3.4 : m * 0.8;
      panes(l + ink + gap, t + m * 1.3, wd - ink * 2 - gap * 2, h - low - m * 1.6, m * 3.2, window);
      if (shop) { x.fillStyle = b.front ?? '#4C7C9A'; x.fillRect(l + ink, t + h - ink - m * 3.2, wd - ink * 2, m * 3.2); x.fillStyle = GLASS; x.fillRect(l + ink + gap, t + h - ink - m * 1.7, wd - ink * 2 - gap * 2, m * 1.3); awning(l + ink, t + h - ink - m * 3.4, wd - ink * 2, b.front ?? '#4C7C9A'); }
      if (b.top === 'penthouse') { inked('#FFC83D', () => x.roundRect(l + wd * 0.18, t - m * 2.8, wd * 0.64, m * 2.8, m * 0.4)); panes(l + wd * 0.18, t - m * 2.6, wd * 0.64, m * 2.4, m * 2.4, '#FFFFFF'); }
    });
  }

  const house = ([px, py]: Spot, o: (typeof HOUSES)[string]) => {
    const w = o.wide * m, h = o.high * m, base = py + h * 0.4, l = px - w / 2, t = base - h, tall = o.high > 6.5 && o.wide < 9;
    stand(base, () => {
      inked(o.wall, () => x.rect(l, t, w, h));
      x.fillStyle = o.door; x.beginPath(); x.roundRect(px - m * 0.75, base - m * 2.4, m * 1.5, m * 2.4, [m * 0.7, m * 0.7, 0, 0]); x.fill();
      x.fillStyle = GLASS; for (const s of [-1, 1]) { x.fillRect(px + s * w * 0.31 - m * 0.65, base - m * 2.3, m * 1.3, m * 1.3); if (tall) x.fillRect(px + s * w * 0.22 - m * 0.65, base - m * 5.6, m * 1.3, m * 1.4); }
      inked(o.roof, poly([[l - m * 0.8, t + m * 0.3], [px, t - m * (tall ? 2.6 : 3)], [l + w + m * 0.8, t + m * 0.3]]));
    });
  };
  /** A shop with a sloping awning, or something bigger with a flat roof. */
  const store = ([px, py]: Spot, w0: number, h0: number, wall: string, front: string) => { const w = w0 * m, h = h0 * m, base = py + h * 0.4, l = px - w / 2; stand(base, () => { inked(wall, () => x.roundRect(l, base - h, w, h, m * 0.4)); x.fillStyle = front; x.fillRect(l, base - h, w, m * 1.1); x.fillStyle = GLASS; x.fillRect(l + w * 0.08, base - m * 2.6, w * 0.32, m * 1.9); x.fillRect(l + w * 0.6, base - m * 2.6, w * 0.32, m * 1.9); x.fillStyle = INK; x.fillRect(px - m * 0.7, base - m * 2.7, m * 1.4, m * 2.7); awning(l - m * 0.3, base - m * 4.4, w + m * 0.6, front); }); };

  for (const t of world.things) {
    const at = to(t.at), [px, py] = at, s = (t.scale ?? 1) * m, { build: is } = t;
    if (is in TREES) {
      const [c, light] = TREES[is];
      stand(py + s, () => {
        line('#8C5936', s * 0.75, [[px, py + s * 0.9], [px, py - s]]);
        if (is === 'pine') { for (const [y, w] of [[-0.6, 2.1], [-2.2, 1.7], [-3.7, 1.25]]) inked(c, poly([[px - w * s, py + y * s], [px, py + (y - 2.3) * s], [px + w * s, py + y * s]])); return; }
        inked(c, () => x.arc(px, py - s * 2.3, s * 2.1, 0, TAU)); round(light, px - s * 0.6, py - s * 2.9, s * 1.0);
      });
    } else if (is in HOUSES) house(at, HOUSES[is]);
    else if (is in STONES) { const w = 7.4 * m, h = 9 * m, l = px - w / 2, base = py + h / 2; stand(base, () => { inked(STONES[is], () => x.rect(l + ink, base - h, w - ink * 2, h)); x.fillStyle = '#FFF0DA'; x.fillRect(l + ink, base - h, w - ink * 2, m * 0.9); panes(l + ink, base - h + m * 1.3, w - ink * 2, h - m * 4, m * 2.4, '#FFF0C9'); x.fillStyle = INK; x.fillRect(px - m * 0.8, base - m * 2.4, m * 1.6, m * 2.4); }); }
    else if (is === 'shop') store(at, 9, 6, '#FBE3EC', '#D9558C');
    else if (is === 'furnitureStore') store(at, 9.6, 6, '#DDF0EE', '#2F8F94');
    else if (is === 'officeTower') { const w = 9.6 * m, h = 14 * m, base = py + m * 3.4, l = px - w / 2; stand(base, () => { inked('#6FB4DC', () => x.roundRect(l, base - h, w, h, m * 0.5)); panes(l + m * 0.5, base - h + m, w - m, h - m * 4, m * 2.6, '#E3F5FC'); x.fillStyle = '#FFC83D'; x.fillRect(px - m * 1.3, base - m * 2.7, m * 2.6, m * 2.7); }); }
    else if (is === 'zooGate') stand(py + m, () => { for (const q of [-3.4, 3.4]) inked('#C98B52', () => x.rect(px + (q - 0.7) * m, py - m * 4, m * 1.4, m * 5)); inked('#3E9A5B', () => x.roundRect(px - m * 4.8, py - m * 6, m * 9.6, m * 2.4, m)); });
    else if (is === 'fountain') stand(py, () => { inked('#E8DCEB', () => x.arc(px, py, m * 2.6, 0, TAU)); round(WATER, px, py, m * 2); round('#FFFFFF', px, py, m * 0.7); });
    else if (is === 'library') { const w = 24 * m, l = px - w / 2, base = py + m * 6; stand(base, () => { inked('#F6EAD4', () => x.rect(l, base - m * 9, w, m * 9)); inked('#EBD9B8', poly([[l - m, base - m * 9], [px, base - m * 14], [l + w + m, base - m * 9]])); x.fillStyle = '#D9C29A'; for (let i = 0; i < 7; i++) x.fillRect(l + w * (0.06 + i * 0.137), base - m * 8, m * 1.4, m * 7); }); }
    else if (is === 'theatre') { const [l, tp, wd, hg] = boxOf({ x: [t.at[0] - 9, t.at[0] + 9], z: [t.at[1] - 5.6, t.at[1] + 5.6] }); stand(tp + hg, () => { inked('#8A4FA8', () => x.roundRect(l + ink, tp, wd - ink * 2, hg - ink, m * 0.6)); x.fillStyle = '#FFC83D'; const n = 9; for (let i = 0; i < n; i++) round(i % 2 ? '#FFFFFF' : '#FFC83D', l + wd * ((i + 0.5) / n), tp + hg * 0.52, m * 0.5); x.fillStyle = '#E8536A'; x.fillRect(l + wd * 0.1, tp + hg * 0.66, wd * 0.8, hg * 0.28); }); }
    else if (is === 'fashionHouse') { const [l, tp, wd, hg] = boxOf({ x: [t.at[0] - 8.6, t.at[0] + 8.6], z: [t.at[1] - 7.6, t.at[1] + 7.6] }); stand(tp + hg, () => { inked('#FBE3EC', () => x.roundRect(l + ink, tp, wd - ink * 2, hg - ink, m * 0.6)); panes(l + m, tp + m * 1.6, wd - m * 2, hg - m * 6, m * 3.4, '#E89ABF'); x.fillStyle = INK; x.fillRect(l + wd / 2 - m * 1.4, tp + hg - ink - m * 3, m * 2.8, m * 3); awning(l + ink, tp + hg - ink - m * 4.4, wd - ink * 2, '#E4639A'); }); }
    else if (is === 'bigApple') stand(py + m * 2, () => { inked('#E03A2E', () => { x.arc(px - m, py - m * 0.6, m * 2, 0, TAU); x.moveTo(px + m * 3, py - m * 0.6); x.arc(px + m, py - m * 0.6, m * 2, 0, TAU); }); round('#E03A2E', px, py - m * 0.4, m * 1.7); line('#7A4B32', m * 0.5, [[px, py - m * 2], [px + m * 0.4, py - m * 3.6]]); round('#57B36C', px + m * 1.6, py - m * 3.3, m * 1.1, m * 0.6); });
    else if (is === 'parkArch') stand(py + m * 2.4, () => { inked('#E8C98F', () => { x.roundRect(px - m * 4, py - m * 4.6, m * 8, m * 7, [m, m, 0, 0]); }); x.fillStyle = PAVED; x.beginPath(); x.roundRect(px - m * 1.8, py - m * 1.6, m * 3.6, m * 4, [m * 1.8, m * 1.8, 0, 0]); x.fill(); });
    else if (is === 'doubleDecker') stand(py + m * 1.6, () => { inked('#DE3B3A', () => x.roundRect(px - m * 3.6, py - m * 2.6, m * 7.2, m * 4, m * 0.6)); x.fillStyle = CREAM; x.fillRect(px - m * 3.6, py - m * 0.8, m * 7.2, m * 0.45); x.fillStyle = GLASS; for (let i = 0; i < 4; i++) { x.fillRect(px + (-3.1 + i * 1.65) * m, py - m * 2.1, m * 1.2, m); x.fillRect(px + (-3.1 + i * 1.65) * m, py - m * 0.1, m * 1.2, m * 0.8); } for (const q of [-2, 2]) round(INK, px + q * m, py + m * 1.4, m * 0.8); });
    else if (is === 'standLong' || is === 'standShort') { const l = is === 'standLong' ? 21 : 8.5; stand(-1e4, () => { inked('#4F86CB', () => x.roundRect(...boxOf({ x: [t.at[0] - l, t.at[0] + l], z: [t.at[1] - 1.7, t.at[1] + 1.7] }), m * 0.5)); for (let i = 0; i < l * 1.5; i++) round(['#E8536A', '#FFC83D', '#8CCB5E', '#F487B0', '#FFFFFF'][i % 5], ...to([t.at[0] - l + 1 + i * 1.3, t.at[1] + (i % 2 ? 0.7 : -0.7)]), m * 0.5); }); }
    else if (is.startsWith('cafeTable')) { const c = is === 'cafeTableRed' ? '#E8536A' : is === 'cafeTableBlue' ? '#4F92D6' : '#F2B53C'; stand(py, () => { inked(c, () => x.arc(px, py, m * 1.3, 0, TAU)); round('#FFFFFF', px, py, m * 0.5); }); }
    else if (is === 'flowers' || is === 'flowerBed') stand(-1e4, () => { for (let i = 0; i < 5; i++) round(['#F487B0', '#FFD04A', '#FFFFFF', '#E8536A', '#B58AE0'][i], px + Math.cos(i * 1.26) * m * 1.1, py + Math.sin(i * 1.26) * m * 0.8, m * 0.42); });
    else if (is === 'mapStand') stand(py + m, () => { inked('#C98B52', () => x.rect(px - m * 0.9, py - m * 0.4, m * 1.8, m * 1.4)); inked('#E03A2E', () => x.rect(px - m * 1.2, py - m * 1.3, m * 2.4, m * 0.9)); });
  }
  if (!city) {
    // Woods all around the town, and trees in the zoo.
    const { edge } = world, woods = (a: number, b: number) => (a > edge.x[1] + 4 && Math.abs(b) > 11) || b < edge.z[0] - 1 || (b > edge.z[1] + 1 && (a < -81 || a > -22)) || a < edge.x[0] - 1;
    const tree = (a: number, b: number, k: number, r: number) => { const [p, q] = to([a, b]), c = ['#4FA35F', '#439657', '#5BB06B'][k % 3]; stand(q + r * m, () => { line('#8C5936', m * 0.7, [[p, q + m * 1.4], [p, q]]); inked(c, () => x.arc(p, q - r * m * 0.6, r * m, 0, TAU)); }); };
    let n = 0;
    for (let b = map.area.z[0] - 1; b < map.area.z[1] + 3; b += 4.6) for (let a = map.area.x[0] - 1; a < map.area.x[1] + 3; a += 4.8) { n++; const p = a + (rnd(n) - 0.5) * 3 + (Math.round(b / 4.6) % 2) * 2.4, q = b + (rnd(n + 300) - 0.5) * 2; if (woods(p, q)) tree(p, q, n, 2.2 + rnd(n + 700) * 0.7); }
    [[-73, 62.4], [-66, 71.2], [-38, 71.4], [-30.4, 62.2]].forEach(([a, b], i) => tree(a, b, i, 1.9));
    { const [p, q] = to([-66, 63]); round('#5CB4D2', p, q, m * 3.6, m * 1.8); round(WATER, p, q, m * 3.2, m * 1.4); }
    { const [p, q] = to([-38, 63]); round('#E9C98A', p, q, m * 3.8, m * 1.8); }
    // Lanterns over the party street.
    for (const side of [-1, 1]) stand(side * 7 * m + to([0, 0])[1], () => { const from = to([-9, side * 6]), end = to([map.area.x[1], side * 6]); line(INK, ink, [from, end]); for (let i = 0; i < 7; i++) { const p = from[0] + ((i + 0.5) / 7) * (end[0] - from[0]); round(INK, p, from[1] + m, m * 1.15 + ink); round(i % 2 ? '#FFC83D' : '#E03A2E', p, from[1] + m, m * 1.15); } });
  }
  for (const { draw } of standing.sort((a, b) => a.y - b.y)) draw();

  // It has been folded: along each fold one side is a little lighter and the other a little darker.
  for (const k of [0.25, 0.5, 0.75]) { const p = wide * k, d = wide * 0.022; for (const [a, c] of [[-d, 'rgba(53,32,74,.06)'], [d, 'rgba(255,255,255,.14)']] as const) { const g = x.createLinearGradient(p, 0, p + a, 0); g.addColorStop(0, c); g.addColorStop(1, c.replace(/[\d.]+\)$/, '0)')); x.fillStyle = g; x.fillRect(Math.min(p, p + a), 0, d, high); } }
}
