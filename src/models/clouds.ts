import { CONFIG } from '../config';

// Painted clouds. Each is a heap of round puffs with rough edges, light on the side of the sun and pink underneath. They are almost white, and get their color from the time of day.
const rnd = (n: number) => { const v = Math.sin(n * 63.7 + 9.1) * 43758.5; return v - Math.floor(v); };
/** Smooth noise from 0 to 1 that is the same again after `wrap` steps to the side. */
function noise(x: number, y: number, wrap: number): number {
  const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), at = (p: number, q: number) => rnd((((p % wrap) + wrap) % wrap) * 1.17 + q * 57.3);
  return (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b;
}

/** All around once, from the horizon at the bottom up to `high` radians. */
export function paintClouds(high: number): HTMLCanvasElement {
  const { count, rough } = CONFIG.rich.clouds, canvas = document.createElement('canvas'), W = (canvas.width = 2048), H = (canvas.height = 512), x = canvas.getContext('2d')!, up = H / high, across = W / (Math.PI * 2), stretch = across / up;
  const deep = new Float32Array(W * H), rag = new Float32Array(W * H);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { let sum = 0; for (const [step, part] of [[32, 0.5], [16, 0.28], [8, 0.15], [4, 0.07]]) sum += noise(i / step, j / step, W / step) * part; rag[j * W + i] = sum - 0.5; }
  const puff = (cx: number, cy: number, r: number, flat: number) => {
    const wide = r * stretch * 1.3, tall = r * 1.3;
    for (let j = Math.max(0, Math.floor(cy - tall)); j < Math.min(H, cy + tall); j++) for (let i = Math.floor(cx - wide); i < cx + wide; i++) {
      const k = j * W + ((i % W) + W) % W, dx = (i - cx) / (r * stretch), dy = (j - cy) / r, h = 1 - dx * dx - dy * dy * (dy > 0 ? flat : 1) + rag[k] * rough;
      if (h > 0) deep[k] = Math.max(deep[k], Math.sqrt(h) * r);
    }
  };
  for (let c = 0; c < count; c++) {
    const size = 0.5 + rnd(c * 3.7) * 0.75, cx = ((c + rnd(c + 50) * 0.7) / count) * W, base = H - (0.1 + rnd(c + 90) * 0.42) * up, wide = 88 * size * stretch, n = Math.round(12 + size * 12);
    for (let i = 0; i < n; i++) { const t = ((i + rnd(c * 31 + i)) / n) * 2 - 1, hill = (1 - t * t) * (0.55 + 0.45 * Math.sin(t * 4 + c * 2)); puff(cx + t * wide, base - rnd(c * 17 + i + 0.5) * hill * 46 * size, (7 + (1 - Math.abs(t)) * 21 * (0.55 + rnd(i + c * 7) * 0.6)) * size, 2.6); }
  }
  const image = x.createImageData(W, H), at = (i: number, j: number) => deep[Math.max(0, Math.min(H - 1, j)) * W + ((i % W) + W) % W], mix = (a: number, b: number, t: number) => a + (b - a) * t;
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const k = j * W + i, d = deep[k], gx = at(i + 2, j) - at(i - 2, j), gy = at(i, j + 2) - at(i, j - 2), l = Math.hypot(gx, gy, 5), light = Math.max(0, Math.min(1, 0.52 + (gx * 0.4 + gy * 0.62) / l * 0.62));
    image.data.set([mix(222, 255, light), mix(176, 250, light), mix(180, 238, light), 255 * Math.min(1, d / 9) * Math.min(1, j / 40)], k * 4);
  }
  x.putImageData(image, 0, 0);
  return canvas;
}
