import { ClampToEdgeWrapping, Color, DirectionalLight, Fog, HemisphereLight, EquirectangularReflectionMapping, MirroredRepeatWrapping, NeutralToneMapping, PCFShadowMap, PMREMGenerator, PerspectiveCamera, RepeatWrapping, Scene, SRGBColorSpace, Texture, TextureLoader, Vector3, WebGLRenderer } from 'three';
import { CONFIG } from '../config';
import { touch } from '../device';
import { Effects } from './effects';
import { M4, type Vec3 } from './math';
import { Beat, Pace } from './pace';
import { LOOK } from './surfaces';
import { NO_AO_LAYER, Prop, type Model } from './toon';

/** Where the camera is and which way it looks. Angles are radians. */
export interface View { pos: Vec3; yaw: number; pitch: number; fov: number }

const FAR = 160; // meters, in most places

/** Owns the canvas, the scene and the camera. */
export class Renderer {
  /** The town and the street. Other places have a scene of their own. */
  readonly scene = new Scene();
  private showing = this.scene;
  readonly camera = new PerspectiveCamera(60, 1, 0.05, FAR);
  readonly effects: Effects;
  private readonly gl: WebGLRenderer;
  private readonly loader = new TextureLoader();
  private studio: { scene: Scene; camera: PerspectiveCamera; picture: HTMLCanvasElement } | null = null;
  /** The most pixels drawn for each point on the screen. */
  private sharpest = Infinity;
  /** Phones that are too slow for everything get a simpler picture. */
  private readonly pace = touch ? new Pace([...(LOOK.rich ? [() => { LOOK.grass = false; }, () => { LOOK.bumps.value = false; }] : []), () => { this.effects.on.ao = false; }, () => { this.sharpest = 1; }, () => { this.effects.on.bloom = false; }]) : null;
  /** A menu is open, so frames come slowly on purpose. */
  resting = false;
  private readonly shadows = new Beat(8);
  /** The next frame is a photo: everything in full detail. */
  private photo = false;
  /** Shadows can't wait for their turn. */
  private hurry = true;
  private around: Texture | null = null;
  private width = 0;
  private height = 0;

  constructor(private readonly canvas: HTMLCanvasElement) {
    // Three.js always asks for a canvas with alpha, which would let fireworks fade in the photo. So the context is made here.
    const context = canvas.getContext('webgl2', { alpha: false, antialias: true, powerPreference: 'high-performance' });
    if (!context) throw new Error('This browser has no WebGL 2');
    this.gl = new WebGLRenderer({ canvas, context });
    this.gl.shadowMap.enabled = true;
    this.gl.shadowMap.type = PCFShadowMap;
    this.gl.info.autoReset = false; // one frame is several passes, and draw() counts them together
    this.gl.shadowMap.autoUpdate = false; // draw() says when, and never more than once a frame, however many passes there are
    const { haze } = CONFIG.light;
    this.scene.fog = new Fog(haze.color, haze.near, haze.far);
    this.gl.setClearColor(haze.color);
    this.camera.rotation.order = 'YXZ';
    this.camera.layers.enable(NO_AO_LAYER);
    this.effects = new Effects(this.gl, this.scene, this.camera);
    if (!LOOK.rich) return;
    this.gl.toneMapping = NeutralToneMapping;
    this.gl.toneMappingExposure = CONFIG.rich.exposure;
    this.surround(this.scene);
  }

  /** Gives shiny things a soft sky and ground to reflect, in the richer look. */
  private surround(scene: Scene): void {
    if (!LOOK.rich || scene.environment) return;
    this.around ??= (() => {
      const canvas = document.createElement('canvas'), x = canvas.getContext('2d')!, { sky, horizon, ground } = CONFIG.rich.around;
      canvas.width = 8; canvas.height = 128;
      const up = x.createLinearGradient(0, 0, 0, 128);
      for (const [at, color] of [[0, sky], [0.34, sky], [0.49, horizon], [0.53, ground], [1, ground]] as const) up.addColorStop(at, color);
      x.fillStyle = up; x.fillRect(0, 0, 8, 128);
      const flat = new Texture(canvas), maker = new PMREMGenerator(this.gl);
      flat.mapping = EquirectangularReflectionMapping; flat.colorSpace = SRGBColorSpace; flat.needsUpdate = true;
      const made = maker.fromEquirectangular(flat).texture;
      flat.dispose(); maker.dispose();
      return made;
    })();
    scene.environment = this.around;
    scene.environmentIntensity = CONFIG.rich.around.strength;
  }

  /** What the last frame took to draw, with all its passes and its shadows. */
  get drawn(): { calls: number; triangles: number } { return this.gl.info.render; }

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

  /** Which scene the next frames show, and how far you can see in it. */
  show(scene: Scene, far = FAR): void { this.surround(scene); if (far !== this.camera.far) { this.camera.far = far; this.camera.updateProjectionMatrix(); } if (scene !== this.showing) { this.showing = scene; this.effects.show(scene); this.hurry = true; } }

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

  /** For photos, which are wide. On a screen that isn't, it looks around further, so that everybody is still in the picture. */
  aimPhoto(view: View): void {
    const wide = 16 / 9, aspect = this.canvas.clientWidth / this.canvas.clientHeight;
    this.photo = true;
    this.aim(aspect < wide ? { ...view, fov: 2 * Math.atan((Math.tan(view.fov / 2) * wide) / aspect) } : view);
  }

  draw(): void {
    const now = performance.now(), { showing: scene, camera, photo } = this, perMeter = (this.canvas.height / 2) * camera.projectionMatrix.elements[5], props: Prop[] = [];
    this.gl.info.reset(); // pictures made just before this don't count
    if (!this.resting) this.pace?.frame(now);
    let hurry = this.hurry || photo;
    for (const p of scene.children) if (p instanceof Prop && p.visible) { props.push(p); if (p.fit(camera.position, perMeter, photo)) hurry = true; }
    // Where everything is, worked out once. Three.js would do it again for every pass.
    scene.matrixWorldAutoUpdate = false;
    scene.updateMatrixWorld();
    if (this.shadows.ready(now, CONFIG.shadows.perSecond, hurry)) { this.gl.shadowMap.needsUpdate = true; for (const p of props) p.shadow(); }
    this.photo = this.hurry = false;
    if (this.effects.active) this.effects.render(); else this.gl.render(this.showing, this.camera);
  }

  /** The last drawn frame. Call it right after draw(). */
  snapshot(): string { return this.canvas.toDataURL('image/jpeg', 0.92); }
  /** The same picture, but small and cut to this shape. */
  smallSnapshot(width: number, height: number): string {
    const { canvas } = this, out = document.createElement('canvas'), k = Math.min(canvas.width / width, canvas.height / height), w = width * k, h = height * k;
    out.width = width; out.height = height;
    out.getContext('2d')!.drawImage(canvas, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h, 0, 0, width, height);
    return out.toDataURL('image/jpeg', 0.84);
  }

  /** A small square picture of one model on a plain background. It is made in a corner of the canvas, so call it just before draw(), which paints over it. */
  portrait(model: Model, { y, high, turn, tilt = 0 }: { y: number; high: number; turn: number; /** How far it is seen from above, in radians. */ tilt?: number }, size: number): string {
    if (!this.studio) {
      const scene = new Scene(), { sun, fill, studio } = CONFIG.light, light = new DirectionalLight(sun.color, studio.sun), camera = new PerspectiveCamera(20, 1, 0.1, 20), picture = document.createElement('canvas');
      light.position.set(-1.2, 1.6, 2.4);
      scene.background = new Color(studio.wall);
      this.surround(scene);
      scene.add(light, new HemisphereLight(fill.sky, fill.ground, studio.fill));
      camera.layers.enable(NO_AO_LAYER);
      this.studio = { scene, camera, picture };
    }
    const { scene, camera, picture } = this.studio;
    if (picture.width !== size) picture.width = picture.height = size;
    const { gl, canvas } = this, prop = new Prop(model), far = high / 2 / Math.tan((camera.fov * Math.PI) / 360);
    prop.setMatrix(M4.ry(turn));
    scene.add(prop);
    camera.position.set(0, y + Math.sin(tilt) * far, Math.cos(tilt) * far);
    camera.rotation.set(-tilt, 0, 0);
    // On a phone the canvas can be smaller than the picture. Then it is drawn as large as fits, and enlarged.
    const drawn = Math.min(size, canvas.width, canvas.height), side = drawn / gl.getPixelRatio();
    gl.setRenderTarget(null);
    gl.setViewport(0, 0, side, side); gl.setScissor(0, 0, side, side); gl.setScissorTest(true);
    gl.render(scene, camera);
    picture.getContext('2d')!.drawImage(canvas, 0, canvas.height - drawn, drawn, drawn, 0, 0, size, size);
    gl.setScissorTest(false); gl.setViewport(0, 0, this.width, this.height);
    scene.remove(prop);
    return picture.toDataURL('image/webp', 0.9);
  }

  /** A picture of a whole scene, for a page in a book. Also made in a corner of the canvas, so call it just before draw(). */
  picture(scene: Scene, camera: PerspectiveCamera, [wide, high]: readonly [number, number]): string {
    const { gl, canvas } = this, out = document.createElement('canvas'), k = Math.min(1, canvas.width / wide, canvas.height / high), w = Math.floor(wide * k), h = Math.floor(high * k), ratio = gl.getPixelRatio();
    out.width = wide; out.height = high;
    camera.aspect = wide / high;
    camera.updateProjectionMatrix();
    gl.setRenderTarget(null);
    gl.setViewport(0, 0, w / ratio, h / ratio); gl.setScissor(0, 0, w / ratio, h / ratio); gl.setScissorTest(true);
    gl.shadowMap.needsUpdate = true;
    this.surround(scene);
    gl.render(scene, camera);
    out.getContext('2d')!.drawImage(canvas, 0, canvas.height - h, w, h, 0, 0, wide, high);
    gl.setScissorTest(false); gl.setViewport(0, 0, this.width, this.height);
    return out.toDataURL('image/webp', 0.9);
  }

  /** Where a point in the world lands on the page, or null if it is behind you. */
  toScreen(p: Vec3): [number, number] | null {
    const q = new Vector3(...p).applyMatrix4(this.camera.matrixWorldInverse);
    if (-q.z <= 0.05) return null;
    q.applyMatrix4(this.camera.projectionMatrix);
    return [(q.x * 0.5 + 0.5) * this.width, (0.5 - q.y * 0.5) * this.height];
  }

  private resize(): void {
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight, ratio = Math.min(this.effects.active ? CONFIG.effects.maxPixelRatio : CONFIG.maxPixelRatio, this.sharpest, devicePixelRatio || 1);
    if (w === this.width && h === this.height && ratio === this.gl.getPixelRatio()) return;
    this.width = w; this.height = h;
    this.gl.setPixelRatio(ratio);
    this.gl.setSize(w, h, false);
    this.effects.resize(w, h, ratio);
  }
}
