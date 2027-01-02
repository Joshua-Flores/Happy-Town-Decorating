import { LOOK } from '../engine/surfaces';

// Painted words and little pictures for signs. The lettering font may still be loading, so each sign is painted again once it has.
export type SignPicture = 'home' | 'lantern' | 'park' | 'shop' | 'furniture' | 'office' | 'zoo' | 'water' | 'jungle' | 'city' | 'bus' | 'tower' | 'penthouse' | 'skate' | 'fashion' | 'pizza' | 'book' | 'flower' | 'sweet' | 'star' | 'map' | 'zamboni' | null;
/** The big letters on book covers and drawings. */
export const FONT = '"Bagel Fat One"';
/** The letters on signs, this many pixels high. */
export const lettering = (size: number): string => (LOOK.rich ? `600 ${size}px Fredoka, sans-serif` : `${size}px "Bagel Fat One", sans-serif`);

const INK = LOOK.rich ? '#5A2E1B' : '#35204A';

/** A light board with the grain of wood. */
function plank(x: CanvasRenderingContext2D, width: number, height: number): void {
  x.fillStyle = '#F0CD97'; x.fillRect(0, 0, width, height);
  for (let i = 0; i < 46; i++) {
    const r = (n: number) => { const v = Math.sin(i * 41.3 + n * 17.1) * 9351.7; return v - Math.floor(v); }, y = r(1) * height, from = (r(2) - 0.3) * width, long = (0.25 + r(3) * 0.7) * width, bend = (r(4) - 0.5) * height * 0.09;
    x.strokeStyle = i % 3 ? `rgba(176,116,58,${0.1 + r(5) * 0.2})` : `rgba(255,236,196,${0.2 + r(5) * 0.3})`; x.lineWidth = height * (0.008 + r(6) * 0.02);
    x.beginPath(); x.moveTo(from, y); x.bezierCurveTo(from + long * 0.3, y + bend, from + long * 0.7, y - bend, from + long, y + bend * 0.4); x.stroke();
  }
  const edge = height * 0.045; x.strokeStyle = 'rgba(120,68,30,.28)'; x.lineWidth = edge; x.strokeRect(edge / 2, edge / 2, width - edge, height - edge);
}

export function paintLabel(text: string, picture: SignPicture, width: number, height: number, repainted: () => void, arrow = false, wood = false): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = width; canvas.height = height;
  const paint = () => {
    const x = canvas.getContext('2d')!, pad = height * 0.14, side = picture ? height - pad * 2 : 0, tip = arrow ? height * 0.62 : 0, room = width - side - tip - pad * (picture ? 3.4 : 2.6);
    if (wood && LOOK.rich) plank(x, width, height); else { x.fillStyle = '#FFF3DE'; x.fillRect(0, 0, width, height); }
    if (picture) { x.save(); x.translate(pad * 1.2, pad); x.scale(side / 100, side / 100); PICTURES[picture](x); x.restore(); }
    let size = height * 0.6;
    x.font = lettering(size);
    size *= Math.min(1, room / x.measureText(text).width);
    x.font = lettering(size);
    x.fillStyle = INK; x.textBaseline = 'middle'; x.textAlign = 'center';
    x.fillText(text, width - tip - pad * 1.3 - room / 2, height * 0.53);
    // Straight on.
    if (arrow) { const m = width - pad - tip / 2, h = height; shape(x, INK, [[m, h * 0.14], [m + h * 0.27, h * 0.48], [m + h * 0.1, h * 0.48], [m + h * 0.1, h * 0.86], [m - h * 0.1, h * 0.86], [m - h * 0.1, h * 0.48], [m - h * 0.27, h * 0.48]]); }
  };
  paint();
  void document.fonts.load(lettering(40)).then(() => { paint(); repainted(); }).catch(() => { /* plain lettering is fine */ });
  return canvas;
}

const round = (x: CanvasRenderingContext2D, color: string, cx: number, cy: number, rx: number, ry = rx) => { x.fillStyle = color; x.beginPath(); x.ellipse(cx, cy, rx, ry, 0, 0, 7); x.fill(); };
const shape = (x: CanvasRenderingContext2D, color: string, points: number[][]) => { x.fillStyle = color; x.beginPath(); points.forEach(([a, b]) => x.lineTo(a, b)); x.closePath(); x.fill(); };

// Each is drawn in a 100 by 100 square.
export const PICTURES: Record<Exclude<SignPicture, null>, (x: CanvasRenderingContext2D) => void> = {
  home: (x) => { shape(x, '#3AA79B', [[16, 48], [84, 48], [84, 94], [16, 94]]); shape(x, INK, [[4, 52], [50, 8], [96, 52]]); shape(x, '#FFC83D', [[40, 62], [60, 62], [60, 94], [40, 94]]); },
  lantern: (x) => { shape(x, INK, [[47, 0], [53, 0], [53, 14], [47, 14]]); round(x, '#E03A2E', 50, 46, 42, 33); round(x, '#F26A4B', 50, 46, 18, 33); shape(x, '#EDB23C', [[32, 10], [68, 10], [68, 20], [32, 20]]); shape(x, '#EDB23C', [[32, 73], [68, 73], [68, 83], [32, 83]]); shape(x, '#EDB23C', [[45, 83], [55, 83], [55, 100], [45, 100]]); },
  park: (x) => { shape(x, '#8C5936', [[43, 55], [57, 55], [57, 98], [43, 98]]); round(x, '#2C7A50', 28, 48, 24); round(x, '#2C7A50', 72, 48, 24); round(x, '#3E9A5B', 50, 30, 29); },
  office: (x) => { shape(x, '#4F9FCB', [[24, 6], [76, 6], [76, 96], [24, 96]]); x.fillStyle = '#FFF3DE'; for (const a of [32, 53]) for (const b of [14, 34, 54]) x.fillRect(a, b, 15, 13); x.fillStyle = '#FFC83D'; x.fillRect(39, 74, 22, 22); },
  zoo: (x) => { round(x, '#A06A42', 50, 66, 27, 23); for (const [a, b] of [[17, 40], [38, 19], [62, 19], [83, 40]]) round(x, '#A06A42', a, b, 12, 15); },
  water: (x) => { round(x, '#5DB9CC', 50, 62, 34); shape(x, '#5DB9CC', [[50, 2], [79, 46], [21, 46]]); round(x, '#D8F3F2', 38, 66, 8, 13); },
  jungle: (x) => { x.fillStyle = '#3E9A5B'; x.beginPath(); x.moveTo(12, 92); x.quadraticCurveTo(4, 14, 92, 8); x.quadraticCurveTo(96, 88, 12, 92); x.fill(); x.strokeStyle = '#FFF3DE'; x.lineWidth = 6; x.beginPath(); x.moveTo(16, 88); x.lineTo(76, 26); x.moveTo(40, 64); x.lineTo(38, 36); x.moveTo(40, 64); x.lineTo(70, 62); x.stroke(); },
  furniture: (x) => { x.fillStyle = '#2F8F94'; x.beginPath(); x.roundRect(20, 12, 60, 56, 18); x.fill(); x.beginPath(); x.roundRect(4, 40, 22, 44, 11); x.fill(); x.beginPath(); x.roundRect(74, 40, 22, 44, 11); x.fill(); x.fillRect(16, 60, 68, 24); x.fillStyle = '#FFC83D'; x.beginPath(); x.roundRect(25, 50, 50, 19, 8); x.fill(); shape(x, INK, [[14, 84], [24, 84], [22, 98], [14, 98]]); shape(x, INK, [[76, 84], [86, 84], [86, 98], [78, 98]]); },
  city: (x) => { shape(x, '#4F9FCB', [[8, 40], [34, 40], [34, 96], [8, 96]]); shape(x, '#E8536A', [[66, 34], [92, 34], [92, 96], [66, 96]]); shape(x, '#5B3A8E', [[34, 26], [44, 16], [48, 2], [52, 2], [56, 16], [66, 26], [66, 96], [34, 96]]); x.fillStyle = '#FFD45C'; for (const a of [14, 24, 41, 54, 72, 83]) for (const b of [46, 60, 74]) x.fillRect(a, b, 6, 8); },
  bus: (x) => { x.fillStyle = '#DE3B3A'; x.beginPath(); x.roundRect(4, 18, 92, 66, 9); x.fill(); x.fillStyle = '#FFF3DE'; x.fillRect(4, 45, 92, 6); x.fillStyle = '#A9DCF2'; for (const a of [12, 33, 54, 75]) x.fillRect(a, 54, 15, 14); x.fillStyle = '#FFD45C'; for (const a of [12, 33, 54, 75]) x.fillRect(a, 28, 13, 13); round(x, INK, 26, 84, 12); round(x, INK, 74, 84, 12); round(x, '#FFF3DE', 26, 84, 5); round(x, '#FFF3DE', 74, 84, 5); },
  tower: (x) => { shape(x, '#D9A441', [[48, 0], [52, 0], [55, 22], [66, 34], [66, 56], [76, 64], [76, 97], [24, 97], [24, 64], [34, 56], [34, 34], [45, 22]]); x.fillStyle = '#4F7FA8'; for (const a of [40, 48, 56]) x.fillRect(a, 38, 4, 54); },
  penthouse: (x) => { shape(x, '#7CC6EE', [[18, 34], [82, 34], [82, 97], [18, 97]]); x.fillStyle = '#FFF3DE'; for (const b of [50, 66, 82]) x.fillRect(18, b, 64, 4); x.fillRect(48, 34, 4, 63); shape(x, INK, [[10, 26], [90, 26], [90, 36], [10, 36]]); shape(x, '#FFC83D', [[28, 8], [38, 18], [50, 2], [62, 18], [72, 8], [72, 26], [28, 26]]); },
  zamboni: (x) => { shape(x, '#F6FBFF', [[36, 30], [94, 30], [94, 72], [36, 72]]); x.strokeStyle = INK; x.lineWidth = 5; x.strokeRect(36, 30, 58, 42); x.fillStyle = '#2C49B8'; x.fillRect(38, 55, 54, 15); shape(x, '#2C49B8', [[8, 50], [36, 50], [36, 72], [8, 72]]); shape(x, INK, [[12, 26], [19, 26], [19, 44], [32, 44], [32, 51], [12, 51]]); shape(x, '#2C49B8', [[2, 76], [22, 76], [22, 90], [2, 90]]); for (const a of [36, 80]) { round(x, INK, a, 78, 14); round(x, '#F6FBFF', a, 78, 5); } },
  skate: (x) => { x.fillStyle = '#F6FBFF'; x.strokeStyle = INK; x.lineWidth = 6; x.beginPath(); x.moveTo(26, 8); x.lineTo(56, 8); x.lineTo(57, 40); x.quadraticCurveTo(90, 46, 90, 68); x.lineTo(20, 68); x.closePath(); x.fill(); x.stroke(); x.strokeStyle = '#4F92D6'; x.beginPath(); x.moveTo(10, 88); x.lineTo(84, 88); x.quadraticCurveTo(97, 88, 96, 76); x.moveTo(32, 70); x.lineTo(32, 86); x.moveTo(72, 70); x.lineTo(72, 86); x.stroke(); },
  fashion: (x) => { shape(x, '#E4639A', [[38, 4], [46, 16], [54, 16], [62, 4], [68, 34], [60, 46], [90, 96], [10, 96], [40, 46], [32, 34]]); x.fillStyle = '#FFC83D'; x.fillRect(38, 42, 24, 8); },
  pizza: (x) => { shape(x, '#E9A64A', [[6, 20], [94, 20], [90, 34], [10, 34]]); shape(x, '#FFD45C', [[12, 34], [88, 34], [50, 98]]); round(x, '#E03A2E', 36, 48, 9); round(x, '#E03A2E', 62, 50, 9); round(x, '#E03A2E', 50, 72, 8); },
  book: (x) => { shape(x, '#4F92D6', [[4, 22], [50, 32], [96, 22], [96, 84], [50, 94], [4, 84]]); shape(x, '#FFFFFF', [[12, 16], [50, 26], [88, 16], [88, 74], [50, 84], [12, 74]]); x.fillStyle = INK; x.fillRect(48, 26, 4, 58); },
  flower: (x) => { x.fillStyle = '#3E9A5B'; x.fillRect(46, 50, 8, 48); for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2 - Math.PI / 2; round(x, '#F487B0', 50 + Math.cos(a) * 22, 34 + Math.sin(a) * 22, 16); } round(x, '#FFC83D', 50, 34, 13); },
  sweet: (x) => { shape(x, '#F487B0', [[2, 28], [28, 50], [2, 72]]); shape(x, '#F487B0', [[98, 28], [72, 50], [98, 72]]); round(x, '#E8536A', 50, 50, 30); round(x, '#FFF3DE', 50, 50, 18); round(x, '#E8536A', 50, 50, 8); },
  star: (x) => shape(x, '#FFC83D', Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2 - Math.PI / 2, r = i % 2 ? 21 : 48; return [50 + Math.cos(a) * r, 52 + Math.sin(a) * r]; })),
  map: (x) => { shape(x, '#8CCB5E', [[4, 20], [34, 10], [34, 82], [4, 92]]); shape(x, '#6CB9EC', [[34, 10], [66, 20], [66, 92], [34, 82]]); shape(x, '#F6D58A', [[66, 20], [96, 10], [96, 82], [66, 92]]); shape(x, '#E03A2E', [[33, 34], [67, 34], [50, 72]]); round(x, '#E03A2E', 50, 30, 19); round(x, '#FFF3DE', 50, 30, 8); },
  shop: (x) => { shape(x, '#D9558C', [[12, 34], [88, 34], [94, 98], [6, 98]]); x.strokeStyle = INK; x.lineWidth = 9; x.beginPath(); x.arc(50, 36, 20, Math.PI, 0); x.stroke(); round(x, '#FFF3DE', 50, 68, 13); },
};
