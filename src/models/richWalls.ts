import { DataTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping, RGBAFormat, type Texture } from 'three';
import { CONFIG } from '../config';
import type { FacadeId } from '../data/types';
import { hills, relief } from '../engine/surfacePictures';

// The walls of New York's tall buildings in the richer look. Windows are in the same places as in buildings.ts, so the same ones are lit at night.
type X = CanvasRenderingContext2D;
const ACROSS = 4, CELL = 128; // windows in a picture, and the size one is drawn at
const rnd = (n: number) => { const v = Math.sin(n * 12.9898 + 4.1) * 43758.5; return v - Math.floor(v); };
const pick = <T>(list: readonly T[], n: number): T => list[Math.floor(rnd(n) * list.length)];

/** Everything is painted twice: once in color, and once as how far it sticks out. Glass is marked there too. */
class Wall {
  constructor(readonly x: X, readonly depth: X) {}
  /** `high` goes from 0 to 1. */
  box(a: number, b: number, w: number, h: number, color: string | CanvasGradient, high: number, glass = false): void {
    this.x.fillStyle = color; this.x.fillRect(a, b, w, h);
    this.depth.fillStyle = `rgb(${Math.round(high * 255)} 0 ${glass ? 255 : 0})`; this.depth.fillRect(a, b, w, h);
  }
  /** Only in color: a shadow or a stain. */
  tint(a: number, b: number, w: number, h: number, color: string): void { this.x.fillStyle = color; this.x.fillRect(a, b, w, h); }
  /** A window of four panes that lies back in the wall. */
  pane(a: number, b: number, w: number, h: number, n: number, bar: string, cols = 2): void {
    const { x } = this, lit = rnd(n) > 0.86, cloth = rnd(n + 6), f = Math.min(3, w * 0.06), pw = (w - f * (cols + 1)) / cols, ph = (h - f * 3) / 2;
    this.box(a - 1.6, b - 1.6, w + 3.2, h + 3.2, '#6E5D58', 0.3); this.box(a, b, w, h, bar, 0.52);
    for (let r = 0; r < 2; r++) for (let c = 0; c < cols; c++) {
      const px = a + f + c * (pw + f), py = b + f + r * (ph + f), sky = x.createLinearGradient(0, py, 0, py + ph), [top, low] = lit ? ['#E9C98C', '#F4E0AE'] : pick([['#4C7796', '#9CC6DC'], ['#456E8C', '#8DBAD3'], ['#5A87A4', '#AFD3E3']], n + 2);
      sky.addColorStop(0, top); sky.addColorStop(1, low); this.box(px, py, pw, ph, sky, 0.36, true);
    }
    // Curtains on both sides, or a blind that is halfway down.
    x.save(); x.beginPath(); for (let r = 0; r < 2; r++) for (let c = 0; c < cols; c++) x.rect(a + f + c * (pw + f), b + f + r * (ph + f), pw, ph); x.clip();
    if (cloth > 0.55) { x.fillStyle = 'rgba(247,242,232,.82)'; for (const s of [0, 1]) { const at = s ? a + w : a, d = s ? -1 : 1; x.beginPath(); x.moveTo(at, b); x.lineTo(at + d * w * 0.36, b); x.quadraticCurveTo(at + d * w * 0.3, b + h * 0.6, at + d * w * 0.16, b + h); x.lineTo(at, b + h); x.fill(); } } else if (cloth < 0.22) this.tint(a, b, w, h * (0.25 + cloth), 'rgba(240,232,216,.85)');
    x.fillStyle = 'rgba(255,255,255,.2)'; x.beginPath(); x.moveTo(a + w * 0.5, b); x.lineTo(a + w * 0.82, b); x.lineTo(a + w * 0.36, b + h); x.lineTo(a + w * 0.04, b + h); x.fill();
    x.restore();
    this.tint(a, b, w, 3.4, 'rgba(38,30,48,.42)'); this.tint(a, b, 2.2, h, 'rgba(38,30,48,.26)'); // the wall throws a shadow on it
  }
  sill(a: number, b: number, w: number, color: string): void { this.box(a, b, w, 6.5, color, 1); this.tint(a, b + 6.5, w, 4, 'rgba(70,40,40,.3)'); }
}

const WALLS: Record<FacadeId, (w: Wall, n: number) => void> = {
  brick: (w, n) => {
    w.box(0, 0, 128, 128, '#D2AE98', 0.5);
    for (let r = 0; r < 32; r++) for (let i = -1; i < 10; i++) { const m = n * 40 + r * 11 + ((i + 10) % 10); w.box(i * 12.8 + (r % 2) * 6.4 + 0.45, r * 4 + 0.45, 11.9, 3.1, pick(['#B4563F', '#BE6148', '#A84C39', '#C36B50', '#B65B44', '#9E4736'], m), 0.7 + rnd(m + 5) * 0.12); }
    w.box(28, 20, 72, 13, '#E8DAC3', 0.95); w.box(57, 17.5, 14, 16, '#F2E7D3', 1); w.tint(28, 32, 72, 2, 'rgba(70,40,40,.25)');
    w.pane(36, 34, 56, 66, n, '#F7EFE2'); w.sill(30, 100, 68, '#EFE3CF');
  },
  stone: (w, n) => {
    w.box(0, 0, 128, 128, '#B5A48C', 0.5);
    for (let r = 0; r < 8; r++) for (let i = -1; i < 4; i++) { const m = n * 23 + r * 7 + ((i + 4) % 4); w.box(i * 32 + (r % 2) * 16 + 0.6, r * 16 + 0.6, 30.8, 14.8, pick(['#DCCBAE', '#D6C4A6', '#E1D1B6', '#D2BFA1'], m), 0.74 + rnd(m) * 0.06); }
    for (const a of [18, 70]) { w.box(a, 15, 40, 92, '#E6D7BC', 0.9); w.box(a - 1, 11, 42, 7, '#EFE2CA', 1); w.tint(a, 18, 40, 2, 'rgba(80,60,50,.22)'); }
    w.pane(23, 22, 30, 78, n, '#F6EEDF', 1); w.pane(75, 22, 30, 78, n + 9, '#F6EEDF', 1); w.sill(12, 107, 104, '#F0E4CD');
  },
  glass: (w, n) => {
    const { x } = w;
    for (const [a, wide, k] of [[0, 64, 0], [64, 64, 7]]) {
      const sky = x.createLinearGradient(0, 0, 0, 100), c = pick([['#5E90AE', '#A9D0E0'], ['#6B9DB8', '#B5D8E5'], ['#4F829F', '#98C4D8'], ['#74A5BC', '#C0DEE8']], n + 3 + k); sky.addColorStop(0, c[0]); sky.addColorStop(1, c[1]);
      w.box(a, 0, wide, 100, sky, 0.4, true); w.box(a, 100, wide, 22, '#3F6C88', 0.42, true);
    }
    x.fillStyle = 'rgba(255,255,255,.17)'; const s = rnd(n + 8) * 60; x.beginPath(); x.moveTo(s, 0); x.lineTo(s + 34, 0); x.lineTo(s - 10, 128); x.lineTo(s - 44, 128); x.fill();
    if (rnd(n + 6) > 0.6) w.tint(6, 0, 56, 30 + rnd(n) * 40, 'rgba(236,238,236,.34)');
    for (const [a, b, c, d] of [[0, 0, 5, 128], [62, 0, 3, 128], [0, 122, 128, 6], [0, 99, 128, 2]]) { w.box(a, b, c, d, '#DCE5EA', 0.95); w.tint(a + (c < 9 ? c : 0), b + (c < 9 ? 0 : d), c < 9 ? 2 : c, c < 9 ? d : 2, 'rgba(20,40,60,.25)'); }
  },
  deco: (w, n) => {
    w.box(0, 0, 128, 128, '#E0CDA9', 0.6);
    for (const a of [0, 114]) { w.box(a, 0, 14, 128, '#EFE0C2', 1); for (const k of [3.5, 7, 10.5]) { w.box(a + k - 0.6, 0, 1.2, 128, '#CDB891', 0.72); } }
    w.tint(14, 0, 5, 128, 'rgba(90,60,50,.24)'); w.tint(109, 0, 5, 128, 'rgba(90,60,50,.12)');
    w.pane(24, 4, 38, 84, n, '#E9DCC0', 1); w.pane(66, 4, 38, 84, n + 5, '#E9DCC0', 1);
    // A carved golden panel under every window.
    w.box(22, 90, 84, 36, '#A97A42', 0.5); w.box(25, 93, 78, 30, '#C2924F', 0.62);
    for (const [q, light, dark] of [[w.x, '#E2BD7C', '#8F6434'], [w.depth, 'rgb(225 0 0)', 'rgb(110 0 0)']] as const) for (let i = 0; i < 5; i++) for (let k = 0; k < 3; k++) { q.fillStyle = k % 2 ? dark : light; q.beginPath(); q.arc(33 + i * 15.5, 120, 9 - k * 3, Math.PI, 0); q.fill(); if (!k) { q.beginPath(); q.arc(33 + i * 15.5, 101, 4, 0, 7); q.fill(); } }
  },
  grid: (w, n) => {
    w.box(0, 0, 128, 128, '#E9DFD2', 0.8); w.box(10, 12, 108, 104, '#D8CCBC', 0.62); w.tint(10, 12, 108, 5, 'rgba(80,66,70,.22)'); w.tint(10, 12, 4, 104, 'rgba(80,66,70,.14)');
    for (const y of [1, 120]) w.box(0, y, 128, 1, '#C6B9A8', 0.6); for (const a of [1, 126]) w.box(a, 0, 1, 128, '#C6B9A8', 0.6);
    w.pane(20, 24, 96, 86, n, '#F1EAE0', 3); w.sill(16, 110, 104, '#F2E9DD');
  },
};

interface RichWall { canvas: HTMLCanvasElement; relief: Texture }
export function richWall(id: FacadeId): RichWall {
  const { size, steep, stains } = CONFIG.rich.walls, board = () => { const canvas = document.createElement('canvas'); canvas.width = canvas.height = size; const x = canvas.getContext('2d', { willReadFrequently: true })!; x.scale(size / (ACROSS * CELL), size / (ACROSS * CELL)); return { canvas, x }; }, color = board(), depth = board(), wall = new Wall(color.x, depth.x);
  for (let r = 0; r < ACROSS; r++) for (let i = 0; i < ACROSS; i++) { for (const { x } of [color, depth]) { x.save(); x.beginPath(); x.rect(i * CELL, r * CELL, CELL, CELL); x.clip(); x.translate(i * CELL, r * CELL); } WALLS[id](wall, r * 17 + i * 31 + 1); color.x.restore(); depth.x.restore(); }
  // Rain and time: a little darker in streaks that run down.
  const image = color.x.getImageData(0, 0, size, size), d = depth.x.getImageData(0, 0, size, size).data;
  for (let y = 0, k = 0; y < size; y++) for (let x = 0; x < size; x++, k += 4) if (!d[k + 2]) { const u = x / size, v = y / size, t = 1 - stains + (hills(u, v, 64, 7, 71) * 0.6 + hills(u, v, 150, 150, 72) * 0.4) * stains * 1.7; image.data[k] *= t; image.data[k + 1] *= t; image.data[k + 2] *= t; }
  color.x.putImageData(image, 0, 0);
  const at = (u: number, v: number) => (Math.round(v * size) * size + Math.round(u * size)) * 4, slopes = new DataTexture(relief(size, (u, v) => { const k = at(u, v), glass = d[k + 2] > 128; return { high: d[k] / 255 + (glass ? 0 : hills(u, v, 220, 220, 73) * 0.05), tone: 0.3 + hills(u, v, 3, 3, 74) * 0.4, rough: glass ? 0.06 : 0.9 }; }, steep), size, size, RGBAFormat);
  slopes.wrapS = slopes.wrapT = RepeatWrapping; slopes.minFilter = LinearMipmapLinearFilter; slopes.magFilter = LinearFilter; slopes.generateMipmaps = true; slopes.anisotropy = 8; slopes.needsUpdate = true;
  return { canvas: color.canvas, relief: slopes };
}
