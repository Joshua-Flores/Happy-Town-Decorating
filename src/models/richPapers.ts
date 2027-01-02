import type { Texture } from 'three';
import { CONFIG } from '../config';
import { hills } from '../engine/surfacePictures';
import { FLOORINGS, GRAIN, paintPaper, WALLPAPERS, type Paper } from './papers';
import { slopes } from './richGround';

// Wallpapers and floors in the richer look. They are painted just like before, and what was painted says where the boards and the tiles end.
type Kind = keyof typeof CONFIG.rich.papers.kinds;
const KINDS: Partial<Record<keyof typeof WALLPAPERS | keyof typeof FLOORINGS, Kind>> = {
  woodWall: 'wood', bricks: 'brick', wallTiles: 'tile', halfPanels: 'panel', mermaid: 'tile', forestWall: 'picture', cityWall: 'picture', seaWall: 'picture', deepSea: 'picture', mountainWall: 'picture', castleWall: 'picture', spaceWall: 'picture',
  oakFloor: 'wood', walnutFloor: 'wood', paintedBoards: 'wood', herringbone: 'wood', parquet: 'wood', paintFloor: 'wood', checkFloor: 'tile', tileFloor: 'tile', whiteTiles: 'tile', bigChecks: 'tile', hexTiles: 'tile', starTiles: 'tile', mosaic: 'tile', colorTiles: 'tile', rainbowFloor: 'tile',
  marble: 'polished', terrazzo: 'polished', galaxyFloor: 'polished', water: 'polished', lagoon: 'polished', lava: 'polished', cloudFloor: 'polished', stoneFloor: 'stone', brickFloor: 'brick',
  pinkCarpet: 'carpet', mintCarpet: 'carpet', stripedCarpet: 'carpet', dottedCarpet: 'carpet', heartCarpet: 'carpet', shaggyCarpet: 'carpet', grassFloor: 'carpet', meadow: 'carpet', strawMats: 'carpet', sand: 'sand', seaFloor: 'sand', snowFloor: 'sand',
};
const kinds = new Map<Paper, Kind>([...Object.entries(WALLPAPERS), ...Object.entries(FLOORINGS)].map(([id, p]) => [p, KINDS[id as keyof typeof KINDS] ?? 'print']));

const SIZE = 512; // pixels of the picture that says how deep everything is
export function richPaper(p: Paper, color?: string): { canvas: HTMLCanvasElement; relief: Texture } {
  const kind = kinds.get(p) ?? 'print', { groove, raised, fine, rough, steep } = CONFIG.rich.papers.kinds[kind];
  const small = document.createElement('canvas'); small.width = small.height = SIZE;
  const x = small.getContext('2d', { willReadFrequently: true })!; x.drawImage(paintPaper(p, color), 0, 0, SIZE, SIZE);
  const { data } = x.getImageData(0, 0, SIZE, SIZE), last = SIZE - 1, far = (a: number, b: number) => Math.abs(data[a] - data[b]) + Math.abs(data[a + 1] - data[b + 1]) + Math.abs(data[a + 2] - data[b + 2]);
  // The color that is there most is behind, and what is printed on it is a little higher.
  const seen = new Map<number, number>(); let back = 0, most = 0;
  for (let k = 0; k < data.length; k += 64) { const c = ((data[k] >> 4) << 8) | ((data[k + 1] >> 4) << 4) | (data[k + 2] >> 4), n = (seen.get(c) ?? 0) + 1; seen.set(c, n); if (n > most) { most = n; back = k; } }
  const high = new Float32Array(SIZE * SIZE);
  for (let j = 0, i = 0; j < SIZE; j++) for (let a = 0; a < SIZE; a++, i++) {
    const at = i * 4, right = (j * SIZE + ((a + 1) & last)) * 4, down = (((j + 1) & last) * SIZE + a) * 4, edge = groove ? Math.min(1, Math.max(far(at, right), far(at, down)) / 90) : 0;
    high[i] = raised * Math.min(1, far(at, back) / 120) - edge * groove;
  }
  const soft = new Float32Array(high.length); // rounds the edges
  for (let j = 0, i = 0; j < SIZE; j++) for (let a = 0; a < SIZE; a++, i++) { let sum = 0; for (let q = -1; q <= 1; q++) for (let r = -1; r <= 1; r++) sum += high[((j + q) & last) * SIZE + ((a + r) & last)]; soft[i] = sum / 9; }
  const map = slopes(SIZE, (u, v) => ({ high: soft[(Math.round(v * SIZE) & last) * SIZE + (Math.round(u * SIZE) & last)] + hills(u, v, 170, 170, 41) * fine + hills(u, v, 48, 48, 42) * fine * 0.6, tone: 0.34 + hills(u, v, 3, 3, 43) * 0.32, rough }), steep);
  const { sharp } = CONFIG.rich.papers, canvas = document.createElement('canvas'), s = p.pixels ?? SIZE, size = Math.max(s, sharp); canvas.width = canvas.height = size;
  const big = canvas.getContext('2d')!; big.scale(size / s, size / s);
  GRAIN.on = kind === 'wood'; p.paint(big, s, color); GRAIN.on = false;
  return { canvas, relief: map };
}
