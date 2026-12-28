import type { Vec3 } from '../engine/math';
import { MeshBuilder, type Rgb } from '../engine/meshBuilder';

export const rgb = (h: string): Vec3 => { const n = parseInt(h.slice(1), 16); return [(n >> 16) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };

// Every color here is sRGB, as picked. They are converted to linear when a model is loaded.
const HEX = {
  red: '#E03A2E', deep: '#A92430', gold: '#EDB23C', pale: '#FFE39A', cream: '#FFF3DE', white: '#FFFFFF', ink: '#2B1B3D', wood: '#A06A42', dark: '#6E4630', plank: '#8C5936',
  leaf: '#3E9A5B', moss: '#2C7A50', lime: '#6FBE62', orange: '#FF9A2B', teal: '#2C7F83', roofT: '#2B6277', ochre: '#D9973F', green: '#7FA36B', roofG: '#4C7C46', blue: '#7089C4', trim: '#4E64A4', stone: '#B0899D', pink: '#F7A8A0', jade: '#2FA37C',
  skin: '#F6CDAE', silver: '#D3D0DB', brown: '#6F4028', sky: '#4A6DB5', yolk: '#FFC83D', black: '#33283C', broth: '#EDA33C', noodle: '#FFE4A0'
} as const;

export const C = Object.fromEntries(Object.entries(HEX).map(([k, v]) => [k, rgb(v)])) as Record<keyof typeof HEX, Vec3>;
export const lit = (c: Rgb, glow: number): Rgb => [...c, glow];
export const shade = (c: Rgb, k: number): Vec3 => [c[0] * k, c[1] * k, c[2] * k];
export const mixc = (a: Rgb, b: Rgb, t: number): Rgb => a.map((v, i) => v + (b[i] - v) * t);
export const PI = Math.PI;
export const build = (fn: (g: MeshBuilder) => void): MeshBuilder => { const g = new MeshBuilder(); fn(g); return g; };
export const rope = (g: MeshBuilder, x: number, y0: number, y1: number, c: Rgb = C.wood) => g.cyl(x, y1, 0, 0.012, y0 - y1, c, 0.012, 6);
