import { DoubleSide, Mesh, MeshBasicMaterial, PlaneGeometry, type Object3D, type Texture } from 'three';
import { CONFIG } from '../config';
import type { City } from '../data/types';
import type { Renderer } from '../engine/renderer';
import { NO_AO_LAYER } from '../engine/toon';
import { WASHER } from '../models/zamboni';

type Spot = [number, number];
/** What the Zamboni drives on: snow and scratches all over the ice, and behind it wet ice that shines. */
export class IceSheet {
  private readonly pen: CanvasRenderingContext2D;
  private readonly map: Texture;
  private readonly paint: MeshBasicMaterial;
  private readonly mesh: Mesh;
  /** Thin strips that are clean, but still look dirty while the Zamboni is close. */
  private thin: Spot[] = [];

  constructor(scene: Object3D, renderer: Renderer, private readonly rink: City['rink']) {
    const { at, half } = rink, { perMeter, y } = CONFIG.city.zamboni.sheet, canvas = document.createElement('canvas');
    canvas.width = Math.round(half[0] * 2 * perMeter); canvas.height = Math.round(half[1] * 2 * perMeter);
    this.pen = canvas.getContext('2d')!;
    this.map = renderer.texture(canvas);
    this.paint = new MeshBasicMaterial({ map: this.map, transparent: true, depthWrite: false, side: DoubleSide });
    this.mesh = new Mesh(new PlaneGeometry(half[0] * 2, half[1] * 2), this.paint);
    this.mesh.rotation.x = Math.PI / 2; this.mesh.position.set(at[0], y, at[1]); this.mesh.layers.set(NO_AO_LAYER); this.mesh.renderOrder = 1; this.mesh.visible = false;
    scene.add(this.mesh);
  }

  set visible(on: boolean) { this.mesh.visible = on; }
  dim(dark: number): void { this.paint.color.setScalar(1 - (1 - CONFIG.city.skating.lines.night) * dark); }

  /** From meters to the picture, with its corner at the north west. */
  private get place(): DOMMatrix { const { at, half } = this.rink, m = CONFIG.city.zamboni.sheet.perMeter; return new DOMMatrix([m, 0, 0, m, (half[0] - at[0]) * m, (half[1] - at[1]) * m]); }
  private begin(): CanvasRenderingContext2D { const { pen, rink: { at, half, corner } } = this; pen.save(); pen.setTransform(this.place); pen.beginPath(); pen.roundRect(at[0] - half[0], at[1] - half[1], half[0] * 2, half[1] * 2, corner); return pen; }
  private end(): void { this.pen.restore(); this.map.needsUpdate = true; }

  /** A whole day of skating: snow everywhere, and most of it along the boards. */
  soil(): void {
    this.thin = [];
    const { snow, scratches } = CONFIG.city.zamboni.sheet, { at, half } = this.rink, any = (k: number) => (Math.random() * 2 - 1) * k;
    this.pen.clearRect(0, 0, this.pen.canvas.width, this.pen.canvas.height);
    const x = this.begin();
    x.fillStyle = snow; x.fill(); x.save(); x.clip();
    x.strokeStyle = 'rgba(255,255,255,.55)'; for (const w of [3.2, 1.9, 0.9]) { x.lineWidth = w; x.stroke(); }
    x.lineCap = 'round';
    for (let i = 0; i < 90; i++) { x.fillStyle = i % 3 ? 'rgba(255,255,255,.4)' : 'rgba(150,172,198,.24)'; x.beginPath(); x.ellipse(at[0] + any(half[0]), at[1] + any(half[1]), 0.5 + Math.random() * 2, 0.3 + Math.random() * 0.8, Math.random() * 3, 0, 7); x.fill(); }
    for (let i = 0; i < scratches; i++) {
      const p = at[0] + any(half[0]), q = at[1] + any(half[1]), r = 1.5 + Math.random() * 9, a = Math.random() * 7;
      x.strokeStyle = i % 2 ? 'rgba(108,136,170,.62)' : 'rgba(255,255,255,.9)'; x.lineWidth = 0.04 + Math.random() * 0.045;
      x.beginPath(); x.arc(p, q, r, a, a + 0.25 + Math.random() * 0.9); x.stroke();
    }
    x.restore(); this.end();
  }

  /** Takes the snow away, and leaves it wet. */
  private wash(path: (x: CanvasRenderingContext2D) => void): void {
    const x = this.begin();
    x.clip();
    for (const [how, color] of [['destination-out', '#000'], ['destination-over', CONFIG.city.zamboni.sheet.wet]] as const) { x.globalCompositeOperation = how; x.fillStyle = color; x.beginPath(); path(x); x.fill(); }
    this.end();
  }
  /** Exactly what is under the part that cleans. The thin strips next to it wait until it is gone, so it never seems to clean what it doesn't touch. */
  sweep(at: Spot, facing: number, thin: Spot[]): void {
    const { square, thinAfter } = CONFIG.city.zamboni, { from, to, half } = WASHER, sin = Math.sin(facing), cos = Math.cos(facing), late: Spot[] = [], wait: Spot[] = [];
    for (const p of [...this.thin, ...thin]) (Math.hypot(p[0] - at[0], p[1] - at[1]) > thinAfter ? late : wait).push(p);
    this.thin = wait;
    this.wash((x) => {
      [[from, -half], [from, half], [to, half], [to, -half]].forEach(([a, b]) => x.lineTo(at[0] + sin * a + cos * b, at[1] + cos * a - sin * b));
      x.closePath();
      for (const [p, q] of late) { x.moveTo(p, q); x.arc(p, q, square, 0, 7); }
    });
  }
  /** Nothing is left. */
  finish(): void { this.thin = []; const { at, half } = this.rink; this.wash((x) => x.rect(at[0] - half[0], at[1] - half[1], half[0] * 2, half[1] * 2)); }
}
