// Painted words and little pictures for signs. The lettering font may still be loading, so each sign is painted again once it has.
export type SignPicture = 'home' | 'lantern' | 'park' | 'shop' | null;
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
  shop: (x) => { shape(x, '#D9558C', [[12, 34], [88, 34], [94, 98], [6, 98]]); x.strokeStyle = INK; x.lineWidth = 9; x.beginPath(); x.arc(50, 36, 20, Math.PI, 0); x.stroke(); round(x, '#FFF3DE', 50, 68, 13); },
};
