import { ClampToEdgeWrapping, Fog, MirroredRepeatWrapping, PCFShadowMap, PerspectiveCamera, RepeatWrapping, Scene, SRGBColorSpace, Texture, TextureLoader, Vector3, WebGLRenderer } from 'three';
import { CONFIG } from '../config';
import { Effects } from './effects';
import type { Vec3 } from './math';
import { NO_AO_LAYER } from './toon';

/** Where the camera is and which way it looks. Angles are radians. */
export interface View { pos: Vec3; yaw: number; pitch: number; fov: number }

/** Owns the canvas, the scene and the camera. */
export class Renderer {
  readonly scene = new Scene();
  readonly camera = new PerspectiveCamera(60, 1, 0.05, 160);
  readonly effects: Effects;
  private readonly gl: WebGLRenderer;
  private readonly loader = new TextureLoader();
  private width = 0;
  private height = 0;

  constructor(private readonly canvas: HTMLCanvasElement) {
    // Three.js always asks for a canvas with alpha, which would let fireworks fade in the photo. So the context is made here.
    const context = canvas.getContext('webgl2', { alpha: false, antialias: true, powerPreference: 'high-performance' });
    if (!context) throw new Error('This browser has no WebGL 2');
    this.gl = new WebGLRenderer({ canvas, context });
    this.gl.shadowMap.enabled = true;
    this.gl.shadowMap.type = PCFShadowMap;
    this.gl.shadowMap.autoUpdate = false; // draw() asks for shadows once a frame, however many passes there are
    const { haze } = CONFIG.light;
    this.scene.fog = new Fog(haze.color, haze.near, haze.far);
    this.gl.setClearColor(haze.color);
    this.camera.rotation.order = 'YXZ';
    this.camera.layers.enable(NO_AO_LAYER);
    this.effects = new Effects(this.gl, this.scene, this.camera);
  }

  /** The canvas height in real pixels. */
  get pixelHeight(): number { return this.canvas.height; }

  texture(source: string | HTMLCanvasElement, mirror = false): Texture {
    const t = typeof source === 'string' ? this.loader.load(source) : new Texture(source);
    t.flipY = false; // the prototype's models count texture rows from the top
    t.colorSpace = SRGBColorSpace;
    t.wrapS = mirror ? MirroredRepeatWrapping : RepeatWrapping;
    t.wrapT = mirror ? ClampToEdgeWrapping : RepeatWrapping;
    t.anisotropy = 8;
    if (typeof source !== 'string') t.needsUpdate = true;
    return t;
  }

  aim(view: View): void {
    const c = this.camera;
    c.position.set(...view.pos);
    c.rotation.set(view.pitch, view.yaw, 0);
    c.fov = (view.fov * 180) / Math.PI;
    this.resize();
    c.aspect = this.width / this.height;
    c.updateProjectionMatrix();
    c.updateMatrixWorld();
  }

  draw(): void {
    this.gl.shadowMap.needsUpdate = true;
    if (this.effects.active) this.effects.render(); else this.gl.render(this.scene, this.camera);
  }

  /** The last drawn frame. Call it right after draw(). */
  snapshot(): string { return this.canvas.toDataURL('image/jpeg', 0.92); }

  /** Where a point in the world lands on the page, or null if it is behind you. */
  toScreen(p: Vec3): [number, number] | null {
    const q = new Vector3(...p).applyMatrix4(this.camera.matrixWorldInverse);
    if (-q.z <= 0.05) return null;
    q.applyMatrix4(this.camera.projectionMatrix);
    return [(q.x * 0.5 + 0.5) * this.width, (0.5 - q.y * 0.5) * this.height];
  }

  private resize(): void {
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight, ratio = Math.min(this.effects.active ? CONFIG.effects.maxPixelRatio : CONFIG.maxPixelRatio, devicePixelRatio || 1);
    if (w === this.width && h === this.height && ratio === this.gl.getPixelRatio()) return;
    this.width = w; this.height = h;
    this.gl.setPixelRatio(ratio);
    this.gl.setSize(w, h, false);
    this.effects.resize(w, h, ratio);
  }
}
