// Painted words and little pictures for signs. The lettering font may still be loading, so each sign is painted again once it has.
export type SignPicture = 'home' | 'lantern' | 'park' | 'shop' | 'furniture' | 'office' | 'zoo' | 'water' | 'jungle' | null;
export const FONT = '"Bagel Fat One"';

const INK = '#35204A';

export function paintLabel(text: string, picture: SignPicture, width: number, height: number, repainted: () => void, arrow = false): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = width; canvas.height = height;
  const paint = () => {
    const x = canvas.getContext('2d')!, pad = height * 0.14, side = picture ? height - pad * 2 : 0, tip = arrow ? height * 0.62 : 0, room = width - side - tip - pad * (picture ? 3.4 : 2.6);
    x.fillStyle = '#FFF3DE'; x.fillRect(0, 0, width, height);
    if (picture) { x.save(); x.translate(pad * 1.2, pad); x.scale(side / 100, side / 100); PICTURES[picture](x); x.restore(); }
    let size = height * 0.6;
    x.font = `${size}px ${FONT}, sans-serif`;
    size *= Math.min(1, room / x.measureText(text).width);
    x.font = `${size}px ${FONT}, sans-serif`;
    x.fillStyle = INK; x.textBaseline = 'middle'; x.textAlign = 'center';
    x.fillText(text, width - tip - pad * 1.3 - room / 2, height * 0.53);
    // Straight on.
    if (arrow) { const m = width - pad - tip / 2, h = height; shape(x, INK, [[m, h * 0.14], [m + h * 0.27, h * 0.48], [m + h * 0.1, h * 0.48], [m + h * 0.1, h * 0.86], [m - h * 0.1, h * 0.86], [m - h * 0.1, h * 0.48], [m - h * 0.27, h * 0.48]]); }
  };
  paint();
  void document.fonts.load(`40px ${FONT}`).then(() => { paint(); repainted(); }).catch(() => { /* plain lettering is fine */ });
  return canvas;
}

const round = (x: CanvasRenderingContext2D, color: string, cx: number, cy: number, rx: number, ry = rx) => { x.fillStyle = color; x.beginPath(); x.ellipse(cx, cy, rx, ry, 0, 0, 7); x.fill(); };
const shape = (x: CanvasRenderingContext2D, color: string, points: number[][]) => { x.fillStyle = color; x.beginPath(); points.forEach(([a, b]) => x.lineTo(a, b)); x.closePath(); x.fill(); };

// Each is drawn in a 100 by 100 square.
const PICTURES: Record<Exclude<SignPicture, null>, (x: CanvasRenderingContext2D) => void> = {
  home: (x) => { shape(x, '#3AA79B', [[16, 48], [84, 48], [84, 94], [16, 94]]); shape(x, INK, [[4, 52], [50, 8], [96, 52]]); shape(x, '#FFC83D', [[40, 62], [60, 62], [60, 94], [40, 94]]); },
  lantern: (x) => { shape(x, INK, [[47, 0], [53, 0], [53, 14], [47, 14]]); round(x, '#E03A2E', 50, 46, 42, 33); round(x, '#F26A4B', 50, 46, 18, 33); shape(x, '#EDB23C', [[32, 10], [68, 10], [68, 20], [32, 20]]); shape(x, '#EDB23C', [[32, 73], [68, 73], [68, 83], [32, 83]]); shape(x, '#EDB23C', [[45, 83], [55, 83], [55, 100], [45, 100]]); },
  park: (x) => { shape(x, '#8C5936', [[43, 55], [57, 55], [57, 98], [43, 98]]); round(x, '#2C7A50', 28, 48, 24); round(x, '#2C7A50', 72, 48, 24); round(x, '#3E9A5B', 50, 30, 29); },
  office: (x) => { shape(x, '#4F9FCB', [[24, 6], [76, 6], [76, 96], [24, 96]]); x.fillStyle = '#FFF3DE'; for (const a of [32, 53]) for (const b of [14, 34, 54]) x.fillRect(a, b, 15, 13); x.fillStyle = '#FFC83D'; x.fillRect(39, 74, 22, 22); },
  zoo: (x) => { round(x, '#A06A42', 50, 66, 27, 23); for (const [a, b] of [[17, 40], [38, 19], [62, 19], [83, 40]]) round(x, '#A06A42', a, b, 12, 15); },
  water: (x) => { round(x, '#5DB9CC', 50, 62, 34); shape(x, '#5DB9CC', [[50, 2], [79, 46], [21, 46]]); round(x, '#D8F3F2', 38, 66, 8, 13); },
  jungle: (x) => { x.fillStyle = '#3E9A5B'; x.beginPath(); x.moveTo(12, 92); x.quadraticCurveTo(4, 14, 92, 8); x.quadraticCurveTo(96, 88, 12, 92); x.fill(); x.strokeStyle = '#FFF3DE'; x.lineWidth = 6; x.beginPath(); x.moveTo(16, 88); x.lineTo(76, 26); x.moveTo(40, 64); x.lineTo(38, 36); x.moveTo(40, 64); x.lineTo(70, 62); x.stroke(); },
  furniture: (x) => { x.fillStyle = '#2F8F94'; x.beginPath(); x.roundRect(20, 12, 60, 56, 18); x.fill(); x.beginPath(); x.roundRect(4, 40, 22, 44, 11); x.fill(); x.beginPath(); x.roundRect(74, 40, 22, 44, 11); x.fill(); x.fillRect(16, 60, 68, 24); x.fillStyle = '#FFC83D'; x.beginPath(); x.roundRect(25, 50, 50, 19, 8); x.fill(); shape(x, INK, [[14, 84], [24, 84], [22, 98], [14, 98]]); shape(x, INK, [[76, 84], [86, 84], [86, 98], [78, 98]]); },
  shop: (x) => { shape(x, '#D9558C', [[12, 34], [88, 34], [94, 98], [6, 98]]); x.strokeStyle = INK; x.lineWidth = 9; x.beginPath(); x.arc(50, 36, 20, Math.PI, 0); x.stroke(); round(x, '#FFF3DE', 50, 68, 13); },
};
