import type { PlaceId } from '../data/books';
import type { Glow } from '../engine/lights';
import type { MeshBuilder } from '../engine/meshBuilder';
import { M4 } from '../engine/math';
import { rnd } from './bits';
import { C, lit, rgb, shade } from './palette';

// Where the pictures in the library books take place: what is painted behind them, what everybody stands on, and the light.
type Paint = (x: CanvasRenderingContext2D, wide: number, high: number, /** How far down the ground ends. */ horizon: number) => void;
export interface StoryPlace { paint: Paint; build?: (g: MeshBuilder) => void; haze: string; light: Glow; /** How far you can see. */ far?: number }

const DAY: Glow = { sun: { color: '#FFF1D2', strength: 2.5 }, fill: { sky: '#D5E6FA', ground: '#DCD2BE', strength: 2.2 } };
const INDOORS: Glow = { sun: { color: '#FFF1D6', strength: 1.7 }, fill: { sky: '#F3EAF6', ground: '#EBDCCB', strength: 2.3 } };
const DUSK: Glow = { sun: { color: '#FFB870', strength: 2.4 }, fill: { sky: '#B9A6E0', ground: '#B78C86', strength: 1.7 } };
const NIGHT: Glow = { sun: { color: '#A9BCFF', strength: 1.3 }, fill: { sky: '#8C9AE6', ground: '#6F68A8', strength: 1.5 } };

const sky = (...stops: [number, string][]): Paint => (x, w, h, down) => { const s = x.createLinearGradient(0, 0, 0, down); for (const [t, c] of stops) s.addColorStop(t, c); x.fillStyle = s; x.fillRect(0, 0, w, h); };
const blob = (x: CanvasRenderingContext2D, a: number, b: number, rx: number, ry: number, c: string) => { x.fillStyle = c; x.beginPath(); x.ellipse(a, b, rx, ry, 0, 0, 7); x.fill(); };
const clouds = (c: string): Paint => (x, w, _h, down) => { for (const [a, b, s] of [[0.16, 0.32, 1], [0.62, 0.2, 0.8], [0.9, 0.48, 1.1]]) for (const [dx, dy, r] of [[-0.045, 0.01, 0.03], [0, -0.012, 0.045], [0.05, 0.008, 0.033], [0.01, 0.018, 0.05]]) blob(x, (a + dx * s) * w, b * down + dy * s * w, r * s * w, r * s * w * 0.68, c); };
const starry = (n = 90): Paint => (x, w, _h, down) => { for (let i = 0; i < n; i++) { x.globalAlpha = 0.45 + rnd(i + 200) * 0.55; blob(x, rnd(i) * w, rnd(i + 100) * down * 0.95, w * (0.0011 + rnd(i + 300) * 0.0018), w * (0.0011 + rnd(i + 300) * 0.0018), '#FFF6D2'); } x.globalAlpha = 1; };
const hills = (...colors: string[]): Paint => (x, w, h, down) => colors.forEach((c, i) => { const up = (colors.length - i) * 0.055 * h; x.fillStyle = c; x.beginPath(); x.moveTo(0, h); for (let a = 0; a <= 40; a++) x.lineTo((a / 40) * w, down + 4 - up * (0.55 + 0.45 * Math.sin(a * 0.19 * (i + 1.4) + i * 2.1))); x.lineTo(w, h); x.fill(); });
const towers = (walls: [string, string], light: string, much: number): Paint => (x, w, h, down) => {
  for (const row of [0, 1]) for (let i = 0; i < 15; i++) {
    const n = row * 40 + i, wide = w * (0.05 + rnd(n) * 0.035), high = h * ((row ? 0.17 : 0.34) + rnd(n + 7) * 0.24), a = (i / 14) * w - wide / 2;
    x.fillStyle = walls[row]; x.fillRect(a, down - high, wide, high + 9);
    x.fillStyle = light;
    for (let b = down - high + 9; b < down - 6; b += h * 0.026) for (let c = a + wide * 0.16; c < a + wide * 0.85; c += wide * 0.24) if (rnd(n * 13 + b * 0.7 + c * 1.3) < much) x.fillRect(c, b, wide * 0.12, h * 0.0125);
  }
};
const leaves = (...colors: string[]): Paint => (x, w, h, down) => colors.forEach((c, row) => { for (let i = 0; i < 16; i++) { const a = ((i + rnd(i + row * 20)) / 15) * w, b = down - h * (0.34 - row * 0.13) * (0.7 + rnd(i * 3 + row) * 0.5); for (let k = 0; k < 7; k++) { x.save(); x.translate(a, b + h * 0.1); x.rotate(-1.35 + k * 0.45); blob(x, 0, -h * 0.09, w * 0.014, h * 0.11, c); x.restore(); } x.fillStyle = c; x.fillRect(a - w * 0.05, b + h * 0.1, w * 0.1, h); } });
const all = (...paints: Paint[]): Paint => (...a) => paints.forEach((p) => p(...a));

const ground = (color: string) => (g: MeshBuilder) => { const c = rgb(color); g.box(0, -0.1, -30, 160, 0.1, 100, c); };
const tufts = (color: string, blade: string) => (g: MeshBuilder) => { ground(color)(g); for (let i = 0; i < 46; i++) { const a = (rnd(i) - 0.5) * 12, b = 2.6 - rnd(i + 50) * 8; for (const k of [-1, 0, 1]) g.with(M4.of(M4.move(a + k * 0.03, 0, b), M4.rz(-k * 0.35)), (q) => q.cyl(0, 0, 0, 0.014, 0.09 + rnd(i + k) * 0.05, rgb(blade), 0.001, 4)); } };
/** A street with a sidewalk in front. */
const street = (walk: string, road: string) => (g: MeshBuilder) => { g.with(M4.move(0, -0.02, 0), ground(road)); const c = rgb(walk); g.box(0, -0.09, 2.5, 60, 0.09, 9, c); for (let x = -12; x <= 12; x++) g.box(x * 1.4, 0, 2.5, 0.02, 0.003, 9, shade(c, 0.86)); for (let z = 0; z < 6; z++) g.box(0, 0, -1.6 + z * 1.4, 60, 0.003, 0.02, shade(c, 0.86)); g.box(0, -0.09, -2.05, 60, 0.1, 0.16, shade(c, 0.78)); };
/** Three walls and a wooden floor. The back wall is at z = -1.5. */
const room = (wall: string, stripe: string, wood: string) => (g: MeshBuilder) => {
  const w = rgb(wall), s = rgb(stripe), f = rgb(wood);
  for (let i = -20; i <= 20; i++) g.box(i * 0.3, -0.1, 3, 0.296, 0.1, 9.2, shade(f, 0.95 + rnd(i + 30) * 0.08));
  g.box(0, -0.12, 3, 12.4, 0.05, 9.2, shade(f, 0.7));
  for (let i = -20; i <= 20; i++) g.box(i * 0.3, 0, -1.6, 0.3, 5, 0.1, i % 2 ? w : s);
  g.box(0, 0, -1.47, 12, 0.16, 0.05, C.white);
};
const puffs = (g: MeshBuilder) => { const c = lit(rgb('#FFFFFF'), 0.1); g.box(0, -0.3, -12, 90, 0.2, 60, c); for (let i = 0; i < 90; i++) { const r = 0.5 + rnd(i + 40) * 0.7; g.ball((rnd(i) - 0.5) * 20, -r * 0.62 - 0.02, 3.4 - rnd(i + 90) * 15, r * 1.5, r * 0.64, r, c, 16, 9); } };
const craters = (g: MeshBuilder) => { const c = rgb('#F3E6B8'); ground('#F3E6B8')(g); for (let i = 0; i < 16; i++) { const r = 0.16 + rnd(i) * 0.45, a = (rnd(i + 20) - 0.5) * 12, b = 2 - rnd(i + 40) * 9; g.ball(a, 0, b, r, 0.03, r * 0.8, shade(c, 0.94), 20, 6); g.ball(a, 0.012, b + r * 0.06, r * 0.76, 0.024, r * 0.56, shade(c, 0.8), 18, 6); } };
const cave = (g: MeshBuilder) => {
  const c = rgb('#8C7B92'); g.box(0, -0.1, 2, 14, 0.1, 9, rgb('#A08A8C'));
  g.grid((u, v) => { const a = (u - 0.5) * 3.3, r = 3.5 + Math.sin(u * 17 + v * 5) * 0.14 + Math.sin(u * 6 + v * 13) * 0.16, b = v * 1.56; return [Math.sin(a) * r * Math.cos(b * 0.96) * 1.15, Math.sin(b) * 3.3, 1.9 - Math.cos(a) * r * Math.cos(b * 0.96)]; }, 40, 18, (u, v) => shade(c, 0.86 + rnd(Math.round(u * 40) * 7 + Math.round(v * 18)) * 0.16));
  for (let i = 0; i < 9; i++) { const a = -1.25 + i * 0.31, r = 3.05; g.ball(Math.sin(a) * r, 0, 1.9 - Math.cos(a) * r, 0.3 + rnd(i) * 0.25, 0.2 + rnd(i + 9) * 0.25, 0.3, shade(c, 0.92), 12, 8); }
};
const stage = (g: MeshBuilder) => {
  for (let i = -16; i <= 16; i++) g.box(i * 0.3, -0.1, 0.6, 0.295, 0.1, 5, shade(rgb('#B9774A'), 0.94 + rnd(i + 30) * 0.1));
  g.box(0, -0.9, 3.05, 10, 0.86, 0.1, rgb('#7A3E58'));
  g.grid((u, v) => [(u - 0.5) * 10, v * 5, -1.5 + Math.sin(u * 110) * 0.09], 220, 2, (u) => shade(rgb('#C93A54'), 0.86 + 0.14 * Math.sin(u * 110)));
  for (let i = 0; i < 11; i++) g.ball(-3 + i * 0.6, 0.03, 2.95, 0.06, 0.05, 0.06, lit(rgb('#FFE9A8'), 0.75), 10, 7);
};
const elevator = (g: MeshBuilder) => {
  const wood = rgb('#A8623E'), brass = rgb('#D9A63E');
  g.box(0, -0.1, 0.6, 3.4, 0.1, 3.6, rgb('#8E3B52')); g.box(0, 0.001, 0.6, 2.8, 0.004, 3.2, rgb('#A84A62'));
  g.box(0, 0, -1.15, 3.4, 3.4, 0.1, wood); for (const s of [-1, 1]) g.box(s * 1.65, 0, 0.6, 0.1, 3.4, 3.6, shade(wood, 0.92));
  for (let i = 0; i < 4; i++) { const x = -1.2 + i * 0.8; for (const [y, h] of [[0.2, 0.55], [0.95, 1.5]]) { g.box(x, y, -1.095, 0.64, h, 0.02, shade(wood, 1.12)); g.box(x, y + 0.04, -1.083, 0.56, h - 0.08, 0.012, shade(wood, 0.96)); } }
  g.tube((t) => [-1.5 + t * 3, 0.84, -1.03], 0.026, brass, 4, 10); g.box(0, 2.62, -1.07, 3.2, 0.07, 0.08, brass);
};
const NIGHT_SKY = sky([0, '#151D52'], [0.6, '#33408C'], [1, '#6C64B4']);

export const STORY_PLACES: Record<PlaceId, StoryPlace> = {
  meadow: { paint: all(sky([0, '#67B4EE'], [0.7, '#BFE3F8'], [1, '#F2F4DE']), clouds('rgba(255,255,255,.9)'), hills('#A5CF94', '#8CC07C')), build: tufts('#8FC86E', '#6FAE55'), haze: '#A9D39A', light: DAY },
  evening: { paint: all(sky([0, '#8A7FD0'], [0.6, '#F4B3B0'], [1, '#FFDC9C']), clouds('rgba(255,238,220,.75)'), hills('#9C8AB4', '#8A9C78')), build: tufts('#8FA864', '#6F8C4C'), haze: '#B49C88', light: DUSK },
  night: { paint: all(NIGHT_SKY, starry(), hills('#3C4C86', '#34507A')), build: tufts('#5E9A68', '#4C8458'), haze: '#3E5484', light: NIGHT },
  street: { paint: all(sky([0, '#6CB8F0'], [1, '#E0F2FC']), clouds('rgba(255,255,255,.9)'), towers(['#B9CCE2', '#D9C4BC'], 'rgba(255,255,255,.6)', 0.9)), build: street('#E2DAD2', '#8C8A9C'), haze: '#C9D9E8', light: DAY, far: 120 },
  streetNight: { paint: all(NIGHT_SKY, starry(60), towers(['#2C3676', '#232A60'], '#FFD98A', 0.45)), build: street('#9A93BE', '#5C5A84'), haze: '#3C4284', light: NIGHT, far: 100 },
  ice: { paint: all(sky([0, '#7CC2EE'], [1, '#EAF7FD']), clouds('rgba(255,255,255,.85)'), hills('#C4E2F2', '#DDF0F9')), build: (g) => { ground('#EDF7FC')(g); for (let i = 0; i < 9; i++) g.ball((rnd(i) - 0.5) * 11, 0, -1 - rnd(i + 9) * 6, 0.7 + rnd(i + 20), 0.13, 0.5, rgb('#F8FDFF'), 18, 7); }, haze: '#DDF0F9', light: DAY },
  beach: { paint: all(sky([0, '#58B2EC'], [1, '#FBEFCB']), clouds('rgba(255,255,255,.85)'), (x, w, h, down) => { x.fillStyle = '#3FAECB'; x.fillRect(0, down - h * 0.1, w, h); blob(x, w * 0.8, down * 0.22, w * 0.045, w * 0.045, '#FFF3B8'); }), build: (g) => { ground('#3FAECB')(g); g.box(0, -0.085, 3, 60, 0.09, 12, rgb('#F7DDA4')); g.tube((t) => [-14 + t * 28, 0.0, -3.05 + Math.sin(t * 40) * 0.12], 0.1, C.white, 60, 6); }, haze: '#7CCBDD', light: DAY },
  room: { paint: sky([0, '#F6E4D0'], [1, '#F6E4D0']), build: room('#FBE3C4', '#F8D9B4', '#C98F5E'), haze: '#F6E4D0', light: INDOORS },
  roomNight: { paint: sky([0, '#4A4E8E'], [1, '#4A4E8E']), build: room('#9FA4DC', '#959AD4', '#9A7C98'), haze: '#4A4E8E', light: NIGHT },
  jungle: { paint: all(sky([0, '#A9DDB0'], [1, '#E6F4C0']), leaves('#8CCB98', '#62B07C', '#3F9466')), build: tufts('#7DB862', '#559A4C'), haze: '#7FBE86', light: DAY },
  jungleDusk: { paint: all(sky([0, '#7C5FA8'], [0.6, '#F08C72'], [1, '#FFD27C']), leaves('#9A6C88', '#6E5478', '#4A4468')), build: tufts('#7E8A58', '#5E6E44'), haze: '#7A5C70', light: DUSK },
  jungleNight: { paint: all(NIGHT_SKY, starry(50), leaves('#34508A', '#2A4478', '#203866')), build: tufts('#47806C', '#356856'), haze: '#2C4A7A', light: NIGHT },
  cave: { paint: sky([0, '#5E5070'], [1, '#5E5070']), build: cave, haze: '#5E5070', light: { sun: { color: '#FFDDAA', strength: 0.9 }, fill: { sky: '#C2A4C8', ground: '#A48490', strength: 1.5 } } },
  clouds: { paint: all(sky([0, '#5AAAF0'], [1, '#CFEBFC']), clouds('rgba(255,255,255,.8)')), build: puffs, haze: '#DCF0FC', light: DAY },
  stars: { paint: (x, w, h) => { NIGHT_SKY(x, w, h, h * 1.2); starry(170)(x, w, h, h); }, haze: '#33408C', light: NIGHT },
  moon: { paint: (x, w, h, down) => { NIGHT_SKY(x, w, h, down * 1.3); starry(120)(x, w, h, down); blob(x, w * 0.2, down * 0.42, w * 0.055, w * 0.055, '#5AA8E0'); blob(x, w * 0.19, down * 0.38, w * 0.022, w * 0.018, '#7CC88A'); blob(x, w * 0.215, down * 0.5, w * 0.018, w * 0.014, '#7CC88A'); }, build: craters, haze: '#8C86B4', light: { sun: { color: '#FFF6DC', strength: 1.9 }, fill: { sky: '#A8A4E0', ground: '#D8C8A0', strength: 1.7 } } },
  stage: { paint: sky([0, '#5A2038'], [1, '#5A2038']), build: stage, haze: '#5A2038', light: { sun: { color: '#FFEBC4', strength: 2.4 }, fill: { sky: '#E8BCC8', ground: '#C48C7C', strength: 1.5 } } },
  elevator: { paint: sky([0, '#6E3A2C'], [1, '#6E3A2C']), build: elevator, haze: '#6E3A2C', light: INDOORS },
};
