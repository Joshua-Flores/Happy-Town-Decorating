// Wallpapers and floors. Each is painted once on a square picture that repeats, `meters` wide.
type Paint = (x: CanvasRenderingContext2D, s: number) => void;
export interface Paper { meters: number; paint: Paint }

const rnd = (n: number) => { const v = Math.sin(n * 78.233 + 3.1) * 43758.5; return v - Math.floor(v); };
const fill = (x: CanvasRenderingContext2D, s: number, c: string) => { x.fillStyle = c; x.fillRect(0, 0, s, s); };
const dot = (x: CanvasRenderingContext2D, c: string, a: number, b: number, r: number, ry = r, turn = 0) => { x.fillStyle = c; x.beginPath(); x.ellipse(a, b, r, ry, turn, 0, 7); x.fill(); };
/** Repeats a drawing at two staggered spots, the way wallpaper does. */
const twice = (s: number, fn: (a: number, b: number, i: number) => void) => { fn(s * 0.25, s * 0.25, 0); fn(s * 0.75, s * 0.75, 1); };
const heart = (x: CanvasRenderingContext2D, c: string, a: number, b: number, r: number) => { x.fillStyle = c; x.beginPath(); for (let i = 0; i <= 40; i++) { const t = (i / 40) * Math.PI * 2; x.lineTo(a + (r * 16 * Math.sin(t) ** 3) / 17, b - (r * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))) / 17); } x.fill(); };
const star = (x: CanvasRenderingContext2D, c: string, a: number, b: number, r: number) => { x.fillStyle = c; x.beginPath(); for (let i = 0; i < 10; i++) { const t = (i / 10) * Math.PI * 2 - Math.PI / 2, k = i % 2 ? r * 0.48 : r; x.lineTo(a + Math.cos(t) * k, b + Math.sin(t) * k); } x.fill(); };
const boards = (light: string, dark: string, line: string): Paint => (x, s) => {
  fill(x, s, light);
  for (let r = 0; r < 4; r++) for (let i = 0; i < 2; i++) {
    const w = s / 2, h = s / 4, a = i * w + (r % 2) * w * 0.5;
    for (const k of [a, a - s]) { x.fillStyle = (r + i * 3) % 3 ? light : dark; x.globalAlpha = 0.55; x.fillRect(k, r * h, w, h); x.globalAlpha = 1; x.fillStyle = line; x.fillRect(k, r * h, 3, h); }
    x.fillRect(0, r * h, s, 3);
    x.strokeStyle = line; x.globalAlpha = 0.25; x.lineWidth = 2; for (let n = 0; n < 3; n++) { const y = r * h + h * (0.25 + n * 0.25); x.beginPath(); x.moveTo(i * w + 20 + rnd(r + n) * 40, y); x.lineTo(i * w + w * 0.6 + rnd(n + i) * 60, y + 1); x.stroke(); } x.globalAlpha = 1;
  }
};
const tiles = (a: string, b: string, line: string, n = 2): Paint => (x, s) => { const k = s / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { x.fillStyle = (i + j) % 2 ? a : b; x.fillRect(i * k, j * k, k, k); x.fillStyle = 'rgba(255,255,255,.2)'; x.fillRect(i * k + 8, j * k + 8, k - 16, k * 0.2); x.strokeStyle = line; x.lineWidth = 5; x.strokeRect(i * k, j * k, k, k); } };
const carpet = (c: string, light: string, dark: string): Paint => (x, s) => { fill(x, s, c); for (let i = 0; i < 520; i++) { x.fillStyle = i % 2 ? light : dark; x.globalAlpha = 0.4; x.fillRect(8 + rnd(i) * (s - 16), 8 + rnd(i + 900) * (s - 16), 3, 7); } x.globalAlpha = 1; };

export const WALLPAPERS = {
  cream: { meters: 1, paint: (x, s) => fill(x, s, '#FBEBD3') },
  stripes: { meters: 0.8, paint: (x, s) => { fill(x, s, '#FFE4E6'); x.fillStyle = '#F9BFCB'; for (const a of [0, 0.5]) x.fillRect(a * s, 0, s * 0.25, s); } },
  dots: { meters: 0.7, paint: (x, s) => { fill(x, s, '#CBEBDD'); twice(s, (a, b) => dot(x, '#FFFFFF', a, b, s * 0.09)); } },
  stars: { meters: 1.2, paint: (x, s) => { fill(x, s, '#3D4279'); twice(s, (a, b, i) => star(x, '#FFE08A', a, b, s * (i ? 0.075 : 0.11))); for (let i = 0; i < 22; i++) dot(x, 'rgba(255,255,255,.75)', 8 + rnd(i) * (s - 16), 8 + rnd(i + 50) * (s - 16), 2.6); } },
  hearts: { meters: 0.8, paint: (x, s) => { fill(x, s, '#EBDCF7'); twice(s, (a, b, i) => heart(x, i ? '#F48FB0' : '#C79BE8', a, b, s * 0.1)); } },
  clouds: { meters: 1.5, paint: (x, s) => { fill(x, s, '#AEDBF3'); twice(s, (a, b, i) => { const k = s * (i ? 0.05 : 0.065); for (const [dx, dy, r] of [[-1.6, 0.2, 1], [0, -0.4, 1.5], [1.6, 0.1, 1.1], [0.2, 0.5, 1.4]]) dot(x, '#FFFFFF', a + dx * k, b + dy * k, r * k); }); } },
  daisies: { meters: 0.9, paint: (x, s) => { fill(x, s, '#FFE79E'); twice(s, (a, b) => { for (let i = 0; i < 7; i++) { const t = (i / 7) * Math.PI * 2; dot(x, '#FFFFFF', a + Math.cos(t) * s * 0.07, b + Math.sin(t) * s * 0.07, s * 0.048, s * 0.03, t); } dot(x, '#F0A23C', a, b, s * 0.038); }); } },
  checks: { meters: 0.7, paint: (x, s) => { fill(x, s, '#F2E8FA'); x.fillStyle = 'rgba(160,120,205,.32)'; x.fillRect(0, 0, s / 2, s); x.fillRect(0, 0, s, s / 2); } },
  leaves: { meters: 1, paint: (x, s) => { fill(x, s, '#EFF3DC'); twice(s, (a, b, i) => { const d = i ? 1 : -1; x.strokeStyle = '#6E9E6A'; x.lineWidth = 5; x.beginPath(); x.moveTo(a - d * s * 0.1, b + s * 0.14); x.quadraticCurveTo(a, b, a + d * s * 0.06, b - s * 0.15); x.stroke(); for (let n = 0; n < 5; n++) { const t = n / 4, px = a + d * s * (-0.08 + t * 0.14), py = b + s * (0.1 - t * 0.24); dot(x, n % 2 ? '#7FB377' : '#5E9A66', px + (n % 2 ? 1 : -1) * s * 0.045, py, s * 0.05, s * 0.024, (n % 2 ? -0.5 : 0.5) * d); } }); } },
  bricks: { meters: 1.2, paint: (x, s) => { fill(x, s, '#F2DCCB'); for (let r = 0; r < 6; r++) for (let i = -1; i < 3; i++) { x.fillStyle = ['#D98C72', '#CF7F68', '#E09C80'][Math.floor(rnd(r * 5 + ((i + 2) % 2)) * 3)]; x.beginPath(); x.roundRect(i * (s / 2) + (r % 2) * (s / 4) + 5, (r * s) / 6 + 5, s / 2 - 10, s / 6 - 10, 8); x.fill(); } } },
  rainbow: { meters: 1.4, paint: (x, s) => { fill(x, s, '#FFF6E8'); twice(s, (a, b) => { ['#F0718A', '#FFB55C', '#FFE17A', '#8AD19B', '#7DBDEB'].forEach((c, i) => { x.strokeStyle = c; x.lineWidth = s * 0.026; x.beginPath(); x.arc(a, b + s * 0.07, s * (0.16 - i * 0.026), Math.PI, 0); x.stroke(); }); }); } },
  bubbles: { meters: 1.3, paint: (x, s) => { fill(x, s, '#C9ECEF'); for (let i = 0; i < 15; i++) { const r = s * (0.02 + rnd(i) * 0.045), a = r + 6 + rnd(i + 20) * (s - r * 2 - 12), b = r + 6 + rnd(i + 60) * (s - r * 2 - 12); dot(x, 'rgba(255,255,255,.6)', a, b, r); dot(x, 'rgba(130,205,215,.65)', a, b, r * 0.8); dot(x, '#FFFFFF', a - r * 0.35, b - r * 0.35, r * 0.22); } } },
} satisfies Record<string, Paper>;

export const FLOORINGS = {
  oakFloor: { meters: 1.6, paint: boards('#E8BE8A', '#DDAE77', '#B98550') },
  walnutFloor: { meters: 1.6, paint: boards('#A3714E', '#8F603F', '#6B432C') },
  checkFloor: { meters: 1.0, paint: tiles('#F7B4C4', '#FFF3EC', '#E79BAF') },
  tileFloor: { meters: 0.9, paint: tiles('#8FC7E0', '#A9D8EA', '#EAF6FA') },
  whiteTiles: { meters: 0.8, paint: tiles('#F6F1EC', '#FFFBF6', '#D5CBC8') },
  pinkCarpet: { meters: 1.1, paint: carpet('#F3AFC2', '#FBD0DA', '#DD8FA8') },
  mintCarpet: { meters: 1.1, paint: carpet('#A5DCC5', '#CBF0E0', '#80C2A8') },
  galaxyFloor: { meters: 1.5, paint: (x, s) => { fill(x, s, '#433B78'); for (const [a, b, r, c] of [[0.3, 0.34, 0.28, '205,115,195'], [0.68, 0.62, 0.3, '95,150,225'], [0.36, 0.74, 0.22, '130,110,220'], [0.74, 0.25, 0.22, '205,115,195']] as const) { const g = x.createRadialGradient(a * s, b * s, 0, a * s, b * s, r * s); g.addColorStop(0, `rgba(${c},.45)`); g.addColorStop(1, `rgba(${c},0)`); x.fillStyle = g; x.fillRect(0, 0, s, s); } for (let i = 0; i < 50; i++) dot(x, i % 5 ? '#FFFFFF' : '#FFE08A', 8 + rnd(i + 70) * (s - 16), 8 + rnd(i + 140) * (s - 16), 1.6 + rnd(i) * 3); } },
  grassFloor: { meters: 1.4, paint: (x, s) => { fill(x, s, '#8CC56C'); for (let i = 0; i < 240; i++) { const a = 12 + rnd(i) * (s - 24), b = 18 + rnd(i + 300) * (s - 30); x.strokeStyle = i % 3 ? 'rgba(70,140,72,.6)' : 'rgba(205,232,140,.7)'; x.lineWidth = 3; x.beginPath(); x.moveTo(a, b); x.lineTo(a + (rnd(i + 5) - 0.5) * 9, b - 13); x.stroke(); } } },
} satisfies Record<string, Paper>;

export function paintPaper(p: Paper): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 512;
  p.paint(canvas.getContext('2d')!, 512);
  return canvas;
}
