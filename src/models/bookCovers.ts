import type { Book } from '../data/books';
import { FONT } from './labels';

const loaded = new Map<string, HTMLImageElement>();

/** Breaks a title into lines that fit. */
function lines(x: CanvasRenderingContext2D, text: string, wide: number): string[] {
  const out: string[] = [];
  for (const word of text.split(' ')) { const last = out[out.length - 1]; if (last !== undefined && x.measureText(`${last} ${word}`).width <= wide) out[out.length - 1] = `${last} ${word}`; else out.push(word); }
  return out;
}

/** The front of a book: its title, a picture from the story, and who wrote it. The picture comes later, and then `repainted` is called. */
export function paintCover({ title, by, color }: Pick<Book, 'title' | 'by' | 'color'>, picture: string | null, repainted: () => void): HTMLCanvasElement {
  const canvas = document.createElement('canvas'), W = (canvas.width = 384), H = (canvas.height = 518);
  let image = picture ? loaded.get(picture) : undefined;
  const paint = () => {
    const x = canvas.getContext('2d')!;
    x.fillStyle = color; x.fillRect(0, 0, W, H);
    x.strokeStyle = 'rgba(255,255,255,.38)'; x.lineWidth = 4; x.strokeRect(13, 13, W - 26, H - 26);
    x.fillStyle = '#FFFFFF'; x.textAlign = 'center'; x.textBaseline = 'middle';
    let size = 48, text: string[];
    do { size -= 2; x.font = `${size}px ${FONT}, sans-serif`; text = lines(x, title, W - 62); } while (text.length * size * 1.08 > 150 || text.some((t) => x.measureText(t).width > W - 62));
    text.forEach((t, i) => x.fillText(t, W / 2, 104 + (i - (text.length - 1) / 2) * size * 1.08));
    const [a, b, w, h] = [30, 188, W - 60, 258];
    x.save(); x.beginPath(); x.roundRect(a, b, w, h, 20); x.clip();
    x.fillStyle = 'rgba(255,255,255,.25)'; x.fillRect(a, b, w, h);
    if (image?.complete && image.naturalWidth) { const k = Math.max(w / image.naturalWidth, h / image.naturalHeight), iw = image.naturalWidth * k, ih = image.naturalHeight * k; x.drawImage(image, a + (w - iw) / 2, b + (h - ih) / 2, iw, ih); }
    x.restore();
    x.font = `25px ${FONT}, sans-serif`; x.fillStyle = 'rgba(255,255,255,.92)'; x.fillText(by, W / 2, 476);
  };
  const again = () => { paint(); repainted(); };
  if (picture && !image) { image = new Image(); image.onload = again; image.src = picture; loaded.set(picture, image); } else if (image && !image.complete) image.addEventListener('load', again);
  paint();
  void document.fonts.load(`40px ${FONT}`).then(again).catch(() => { /* plain lettering is fine */ });
  return canvas;
}
