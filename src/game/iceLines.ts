import { DoubleSide, Mesh, MeshBasicMaterial, PlaneGeometry, type Object3D, type Texture } from 'three';
import { CONFIG } from '../config';
import type { City } from '../data/types';
import type { Renderer } from '../engine/renderer';
import { NO_AO_LAYER } from '../engine/toon';

type Spot = [number, number];
interface Tile { pen: CanvasRenderingContext2D; map: Texture; /** Its north west corner. */ from: Spot; used: boolean }

/** The lines that skates leave in the ice. Old ones fade away. The ice is so big that it is made of tiles: only the ones somebody skates on have to be sent to the graphics card again. */
export class IceLines {
  private readonly tiles: Tile[] = [];
  private readonly paint: MeshBasicMaterial[] = [];
  private readonly size: Spot;
  /** Where each blade of each skater last drew. */
  private readonly last = new Map<string, (Spot | null)[]>();
  private fadeIn = 0;
  private turn = 0;

  constructor(scene: Object3D, renderer: Renderer, { at, half }: City['rink']) {
    const { perMeter, y, tiles: [nx, nz] } = CONFIG.city.skating.lines, wide = (half[0] * 2 + 1) / nx, deep = (half[1] * 2 + 1) / nz;
    this.size = [wide, deep];
    for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) {
      const canvas = document.createElement('canvas'), from: Spot = [at[0] - half[0] - 0.5 + i * wide, at[1] - half[1] - 0.5 + k * deep];
      canvas.width = Math.round(wide * perMeter); canvas.height = Math.round(deep * perMeter);
      const map = renderer.texture(canvas), paint = new MeshBasicMaterial({ map, transparent: true, depthWrite: false, side: DoubleSide });
      // The plane is turned over so that the top of the picture is north.
      const ice = new Mesh(new PlaneGeometry(wide, deep), paint);
      ice.rotation.x = Math.PI / 2; ice.position.set(from[0] + wide / 2, y, from[1] + deep / 2); ice.layers.set(NO_AO_LAYER);
      scene.add(ice);
      this.tiles.push({ pen: canvas.getContext('2d')!, map, from, used: false }); this.paint.push(paint);
    }
  }

  /** They don't shine in the dark. */
  dim(dark: number): void { for (const p of this.paint) p.color.setScalar(1 - (1 - CONFIG.city.skating.lines.night) * dark); }
  /** Smooth ice again. */
  clear(): void { for (const t of this.tiles) if (t.used) { t.pen.clearRect(0, 0, t.pen.canvas.width, t.pen.canvas.height); t.used = false; t.map.needsUpdate = true; } this.last.clear(); }
  lift(who: string): void { this.last.delete(who); }
  /** The tiles take turns to fade. */
  fade(dt: number): void {
    const { fade } = CONFIG.city.skating.lines;
    this.fadeIn -= dt;
    if (this.fadeIn > 0) return;
    this.fadeIn = fade.every / this.tiles.length;
    const tile = this.tiles[this.turn++ % this.tiles.length], { pen } = tile;
    if (!tile.used) return;
    pen.globalCompositeOperation = 'destination-out'; pen.fillStyle = `rgba(0,0,0,${fade.much})`; pen.fillRect(0, 0, pen.canvas.width, pen.canvas.height); pen.globalCompositeOperation = 'source-over'; tile.map.needsUpdate = true;
  }
  /** Draws from where somebody's blades were to where they are now. A blade that is in the air is null. */
  draw(who: string, marks: readonly (Spot | null)[]): void {
    const { perMeter, wide, color, step } = CONFIG.city.skating.lines, { size } = this;
    let last = this.last.get(who);
    if (!last) this.last.set(who, (last = [null, null]));
    marks.forEach((to, i) => {
      const from = last[i];
      if (!to || !from) { last[i] = to && [...to]; return; }
      if (Math.hypot(to[0] - from[0], to[1] - from[1]) < step) return;
      for (const t of this.tiles) {
        if ([0, 1].some((k) => Math.max(to[k], from[k]) < t.from[k] - wide || Math.min(to[k], from[k]) > t.from[k] + size[k] + wide)) continue;
        const { pen } = t, spot = ([x, z]: Spot): Spot => [(x - t.from[0]) * perMeter, (z - t.from[1]) * perMeter];
        pen.strokeStyle = color; pen.lineWidth = wide * perMeter; pen.lineCap = 'butt'; pen.beginPath(); pen.moveTo(...spot(from)); pen.lineTo(...spot(to)); pen.stroke();
        t.map.needsUpdate = t.used = true;
      }
      last[i] = [...to];
    });
  }
}
