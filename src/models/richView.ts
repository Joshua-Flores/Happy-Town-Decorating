// The garden behind her windows in the richer look, with leaves on the trees and blades in the grass. It repeats sideways.
const rnd = (n: number) => { const v = Math.sin(n * 63.71 + 1.9) * 43758.5; return v - Math.floor(v); };
export function richView(canvas: HTMLCanvasElement, morning: boolean): HTMLCanvasElement {
  const x = canvas.getContext('2d')!, W = canvas.width, H = canvas.height, again = (fn: (dx: number) => void) => { for (const dx of [-W, 0, W]) fn(dx); };
  const dab = (c: string, a: number, b: number, rx: number, ry: number, turn = 0) => again((dx) => { if (a + dx < -60 || a + dx > W + 60) return; x.fillStyle = c; x.beginPath(); x.ellipse(a + dx, b, rx, ry, turn, 0, 7); x.fill(); });
  for (const [a, b, s] of [[170, 105, 1], [560, 66, 0.8], [860, 145, 1.2]]) for (let i = 0; i < 60; i++) { const k = a + i, u = (rnd(k) - 0.5) * 150 * s, r = (12 + rnd(k + 0.3) * 17) * s * (1 - Math.abs(u) / (110 * s)), v = b - rnd(k + 0.6) * 30 * s; dab(i < 24 ? 'rgba(214,206,226,.28)' : 'rgba(255,252,246,.4)', a + u, i < 24 ? b + 8 * s : v, r * 1.25, r * 0.85); }
  for (const [a, r, c] of [[120, 260, '#9DBE86'], [480, 300, '#A7C78D'], [860, 270, '#98BB84']] as const) { dab(c, a, 470, r, 130); for (let i = 0; i < 150; i++) { const u = (rnd(i + a) - 0.5) * 1.7, q = Math.sqrt(1 - u * u) * 125; dab(i % 2 ? 'rgba(74,120,72,.22)' : 'rgba(214,226,150,.2)', a + u * r, 470 - q * (0.55 + rnd(i * 3 + a) * 0.42), 9, 5); } }
  const grass = x.createLinearGradient(0, 415, 0, H); grass.addColorStop(0, '#9CC068'); grass.addColorStop(1, '#6E9E46');
  for (const [a, b, r, dark, light] of [[240, 370, 46, '#5E9448', '#A6CC6C'], [610, 366, 50, '#5E9448', '#A6CC6C'], [940, 372, 44, '#4B8440', '#8FBC5E'], [70, 340, 62, '#4B8440', '#8FBC5E'], [400, 330, 70, '#3F7838', '#86B552'], [760, 336, 66, '#4B8440', '#8FBC5E']] as const) {
    again((dx) => { const t = x.createLinearGradient(a + dx - 8, 0, a + dx + 8, 0); t.addColorStop(0, '#A06A42'); t.addColorStop(1, '#5E3A26'); x.fillStyle = t; x.beginPath(); x.moveTo(a + dx - 6, b); x.lineTo(a + dx + 6, b); x.lineTo(a + dx + 11, 446); x.lineTo(a + dx - 11, 446); x.fill(); });
    dab(dark, a, b, r * 0.95, r * 0.9);
    for (let i = 0; i < 330; i++) { const k = a * 3 + i, q = rnd(k) * 6.283, d = Math.sqrt(rnd(k + 0.2)) * r, u = Math.cos(q) * d, v = Math.sin(q) * d * 0.94, sun = (-u * 0.5 - v) / r + rnd(k + 0.5) * 0.7; x.globalAlpha = 0.85; dab(sun > 0.62 ? light : sun > 0.15 ? '#6FA04C' : dark, a + u, b + v, 6.5, 3.4, q + 1.2); } x.globalAlpha = 1;
  }
  x.fillStyle = grass; x.fillRect(0, 430, W, H);
  for (let i = 0; i < 1500; i++) { const a = rnd(i) * W, t = rnd(i + 0.4), b = 428 + t * 84, h = 5 + t * 13; x.strokeStyle = ['#7FAF52', '#B2D078', '#5E8E3E'][i % 3]; x.globalAlpha = 0.6; x.lineWidth = 1 + t; x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo(a + 1, b - h * 0.6, a + (rnd(i + 0.8) - 0.5) * 9, b - h); x.stroke(); } x.globalAlpha = 1;
  for (let i = 0; i < 44; i++) { const a = (i * 167) % W, b = 446 + ((i * 53) % 54), r = 2.6 + (b - 440) * 0.035, c = ['#F08FAE', '#FFD45C', '#FFFFFF'][i % 3]; for (let k = 0; k < 6; k++) dab(c, a + Math.cos(k * 1.047) * r, b + Math.sin(k * 1.047) * r * 0.75, r * 0.72, r * 0.5, k * 1.047); dab('#E0962E', a, b, r * 0.55, r * 0.45); }
  if (morning) { x.fillStyle = 'rgba(220,240,255,.08)'; x.fillRect(0, 0, W, H); }
  return canvas;
}
