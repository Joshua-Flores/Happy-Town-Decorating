import {
  BackSide, BufferGeometry, Color, DataTexture, DoubleSide, Group, InterleavedBuffer, InterleavedBufferAttribute, LinearFilter, Mesh,
  MeshStandardMaterial, MeshToonMaterial, RedFormat, ShaderMaterial, SRGBColorSpace, UniformsLib, UniformsUtils, Vector3, type Texture,
} from 'three';
import { CONFIG } from '../config';
import type { VecLike } from './math';
import { MeshBuilder } from './meshBuilder';
import { DEPTH, richMaterial } from './rich';
import { LOOK } from './surfaces';

/** Soft and flat, or in the richer look with what things are made of. */
export type Skin = MeshToonMaterial | MeshStandardMaterial;

/** Things on this layer are drawn, but ambient occlusion ignores them: outlines, sky, fireworks and whatever is being placed. */
export const NO_AO_LAYER = 1;

export const srgb = (c: VecLike): Color => new Color().setRGB(c[0], c[1], c[2], SRGBColorSpace);
const toLinear = (v: number): number => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);

// One wide, soft step from shadow to light. It reaches zero before the surface turns away, which also hides shadow speckle.
function makeRamp(): DataTexture {
  const size = 256, data = new Uint8Array(size), { from, to } = CONFIG.light.ramp;
  for (let i = 0; i < size; i++) {
    const facing = (i / (size - 1)) * 2 - 1, t = Math.max(0, Math.min(1, (facing - from) / (to - from)));
    data[i] = Math.round(t * t * (3 - 2 * t) * 255);
  }
  const ramp = new DataTexture(data, size, 1, RedFormat);
  ramp.minFilter = ramp.magFilter = LinearFilter;
  ramp.needsUpdate = true;
  return ramp;
}
const ramp = makeRamp();

/**
 * Paper lanterns and lit signs. The built-in material can only glow in one flat color, so this adds two lines to it:
 * the glow takes the vertex color, and it is brightest where the surface faces you, like a candle behind paper.
 */
function glowFromWithin(m: Skin, amount: number): void {
  const { edge, core, coreColor, heat } = CONFIG.light.itemGlow, c = new Color(coreColor);
  m.emissive.setScalar(amount);
  const before = m.onBeforeCompile;
  m.onBeforeCompile = (shader, gl) => {
    before.call(m, shader, gl);
    shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', `
      #include <emissivemap_fragment>
      float facingYou = pow(saturate(dot(normal, normalize(vViewPosition))), 3.0);
      totalEmissiveRadiance *= vColor.rgb * mix(${edge.toFixed(3)}, ${core.toFixed(3)}, facingYou) + vec3(${(c.r + heat).toFixed(3)}, ${c.g.toFixed(3)}, ${c.b.toFixed(3)}) * facingYou * max(vColor.r - max(vColor.g, vColor.b), 0.0);`);
  };
  m.customProgramCacheKey = () => `glow/${m.type}`;
}

/** Three.js leaves shader additions out of clones, which would lose the glow. */
function copyOf(m: Skin): Skin {
  const c: Skin = m.clone();
  c.onBeforeCompile = m.onBeforeCompile;
  c.customProgramCacheKey = m.customProgramCacheKey;
  return c;
}

function outlineMaterial(thickness: number, opacity: number, color: string): ShaderMaterial {
  const { near, perMeter, maxMeters } = CONFIG.outline;
  return new ShaderMaterial({
    side: BackSide,
    fog: true,
    transparent: opacity < 1,
    uniforms: UniformsUtils.merge([UniformsLib.fog, { color: { value: new Color(color) }, opacity: { value: opacity }, thickness: { value: thickness } }]),
    vertexShader: `
      attribute vec3 outlineNormal;
      uniform float thickness;
      #include <fog_pars_vertex>
      void main() {
        vec4 world = modelMatrix * vec4(position, 1.0);
        float away = min(distance(world.xyz, cameraPosition), ${maxMeters.toFixed(3)});
        world.xyz += normalize(mat3(modelMatrix) * outlineNormal) * thickness * (${near.toFixed(3)} + ${perMeter.toFixed(3)} * away);
        vec4 mvPosition = viewMatrix * world;
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `
      uniform vec3 color;
      uniform float opacity;
      #include <fog_pars_fragment>
      void main() {
        gl_FragColor = vec4(color, opacity);
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  });
}

export interface ModelOptions {
  /** Outline thickness. 0 means no outline. */
  line?: number;
  map?: Texture;
  /** Slopes, tone and roughness for that picture, in the richer look. See surfacePictures.ts. */
  relief?: Texture;
  /** How much the texture lights itself. */
  mapGlow?: number;
  /** What of it lights up at night, for a painted wall with windows. See `Prop.dusk`. */
  nightMap?: Texture;
  castShadow?: boolean;
  /** For flat things lying on each other: a higher number loses to a lower one, so they don't flicker far away. */
  under?: number;
}

/** One uploaded model. Make as many `Prop`s from it as you like. */
export interface Model {
  geometry: BufferGeometry;
  /** Fewer triangles, for when it is small on the screen. Null when that wouldn't save much. */
  far: BufferGeometry | null;
  materials: Skin[];
  line: number;
  castShadow: boolean;
  /** When it is smaller than this on the screen, in pixels, `far` is enough. */
  small: number;
}

/** Uploads triangles. The ones that glow by the same amount share a material, so they are sorted into runs in the order of `glows`. */
function upload(src: readonly number[], glows: readonly number[]): BufferGeometry {
  const S = MeshBuilder.STRIDE, tri = S * 3, data = new Float32Array(src.length), geometry = new BufferGeometry();
  let at = 0;
  glows.forEach((glow, material) => {
    const first = at;
    for (let o = 0; o < src.length; o += tri) {
      if (src[o + 12] !== glow) continue;
      for (let i = 0; i < tri; i++) data[at + i] = src[o + i];
      for (let v = 0; v < tri; v += S) for (let c = 0; c < 3; c++) data[at + v + 9 + c] = toLinear(src[o + v + 9 + c]);
      at += tri;
    }
    if (at > first) geometry.addGroup(first / S, (at - first) / S, material);
  });
  const buffer = new InterleavedBuffer(data, S);
  const attribute = (name: string, size: number, offset: number) => geometry.setAttribute(name, new InterleavedBufferAttribute(buffer, size, offset));
  attribute('position', 3, 0); attribute('normal', 3, 3); attribute('outlineNormal', 3, 6); attribute('color', 3, 9); attribute('uv', 2, 13); attribute('surface', 1, 15);
  geometry.computeBoundingSphere();
  return geometry;
}

export function makeModel({ data, far, near }: MeshBuilder, { line = CONFIG.outline.item, map, relief, mapGlow = 0, nightMap, castShadow = true, under = 0 }: ModelOptions = {}): Model {
  const S = MeshBuilder.STRIDE, seen = new Set<number>(), { triangles, left } = CONFIG.detail.worth;
  for (let o = 12; o < data.length; o += S * 3) seen.add(data[o]);
  const glows = [...seen].sort((a, b) => a - b), materials = glows.map((glow) => {
    const m: Skin = LOOK.rich ? richMaterial(map, relief) : new MeshToonMaterial({ vertexColors: true, gradientMap: ramp, side: DoubleSide, map: map ?? null });
    if (under) { m.polygonOffset = true; m.polygonOffsetFactor = m.polygonOffsetUnits = under; }
    if (glow > 0) glowFromWithin(m, glow);
    if (map && mapGlow) { m.emissive.setScalar(mapGlow); m.emissiveMap = map; }
    if (nightMap) { m.emissive.setScalar(0); m.emissiveMap = nightMap; }
    m.userData = { glow: nightMap ? 0 : map ? mapGlow : glow, night: !!nightMap };
    return m;
  });
  // Things with a picture on them are flat, so there is nothing to simplify.
  const simpler = !map && data.length > triangles * S * 3 && far.length < data.length * left;
  return { geometry: upload(data, glows), far: simpler ? upload(far, glows) : null, materials, line, castShadow, small: near || CONFIG.detail.small };
}

/** Frees a model that won't be used again. */
export function disposeModel(m: Model): void { m.geometry.dispose(); m.far?.dispose(); m.materials.forEach((x) => x.dispose()); }

const outlines = new Map<string, ShaderMaterial>();
/** There are no outlines, except in the look from before. The bright one around what you point at is always there. */
const drawn = (lit: boolean): boolean => !LOOK.rich || lit;
const outlineFor = (thickness: number, opacity = 1, color: string = CONFIG.outline.color): ShaderMaterial => {
  const key = `${thickness}/${opacity}/${color}`;
  if (!outlines.has(key)) outlines.set(key, outlineMaterial(thickness, opacity, color));
  return outlines.get(key)!;
};

/** One model standing in the scene, with its outline. */
export class Prop extends Group {
  private readonly body: Mesh<BufferGeometry, Skin[]>;
  private readonly plain: Skin[];
  private tinted: Skin[] | null = null;
  private readonly line: Mesh<BufferGeometry, ShaderMaterial> | null = null;
  private lit = false;
  /** The middle of it in the world, now and when shadows were last drawn. */
  private readonly middle = new Vector3();
  private readonly shadowed = new Vector3(Infinity);

  constructor(private readonly model: Model, { opacity = 1, shadow = model.castShadow } = {}) {
    super();
    const ghost = opacity < 1;
    this.plain = ghost ? model.materials.map((m) => { const g = copyOf(m); g.transparent = true; g.opacity = opacity; g.forceSinglePass = true; return g; }) : model.materials;
    this.body = new Mesh(model.geometry, this.plain);
    this.body.castShadow = shadow;
    this.body.receiveShadow = true;
    this.add(this.body);
    if (ghost) { this.body.renderOrder = 1; this.body.layers.set(NO_AO_LAYER); }
    if (model.line) {
      const line = new Mesh(model.geometry, outlineFor(model.line, opacity));
      line.layers.set(NO_AO_LAYER);
      line.renderOrder = ghost ? 2 : 0;
      line.visible = drawn(false);
      this.add(line);
      this.line = line;
    }
    this.matrixAutoUpdate = false;
    for (const part of this.children) part.matrixAutoUpdate = false; // they never move on their own
  }

  /**
   * Picks how much detail it needs, seen from `eye`. `perMeter` is how many pixels a meter is, one meter away, and `full` is for photos.
   * Returns whether it is close and has moved so far that shadows can't wait.
   */
  fit(eye: Vector3, perMeter: number, full: boolean): boolean {
    const { line: thin, back } = CONFIG.detail, { fast } = CONFIG.shadows, { geometry, far, small } = this.model, { body, line, middle } = this;
    const { center, radius } = geometry.boundingSphere!, reach = radius * this.matrix.getMaxScaleOnAxis(), away = Math.max(0.05, middle.copy(center).applyMatrix4(this.matrix).distanceTo(eye));
    if (far) body.geometry = !full && (2 * reach * perMeter) / away < small * (body.geometry === far ? back : 1) ? far : geometry;
    if (line) {
      const { near, perMeter: more, maxMeters } = CONFIG.outline, wide = line.material.uniforms.thickness.value * (near + more * Math.min(away, maxMeters));
      line.geometry = body.geometry;
      line.visible = drawn(this.lit) && (full || (wide * perMeter) / Math.max(0.05, away - reach) >= thin * (line.visible ? 1 : back));
    }
    return body.castShadow && away - reach < fast.within && middle.distanceTo(this.shadowed) > fast.moved;
  }
  /** Shadows are drawn with it where it is now. */
  shadow(): void { this.shadowed.copy(this.middle); }

  /** Covers it with another picture. Only for models that were made with one, and that no other prop shares. */
  cover(map: Texture, relief?: Texture): void { for (const m of this.model.materials) { m.map = map; const depth = DEPTH.get(m); if (depth && relief) depth.value = relief; } }

  /** Places the prop with one of the matrices from math.ts. */
  setMatrix(m: readonly number[]): void {
    this.matrix.fromArray(m as number[]);
    this.matrixWorldNeedsUpdate = true;
  }

  /** Swaps the dark outline for a bright one, to show that this is what you are looking at. */
  highlight(on: boolean): void {
    const { color, thickness } = CONFIG.highlight;
    this.lit = on;
    if (this.line) this.line.material = on ? outlineFor(thickness, 1, color) : outlineFor(this.model.line);
  }

  /** Adds light on top. Pass null to clear. */
  tint(color: VecLike | null): void {
    if (!color) { this.body.material = this.plain; return; }
    this.tinted ??= this.plain.map(copyOf);
    this.tinted.forEach((m, i) => { m.emissive.copy(this.plain[i].emissive); m.emissive.r += color[0]; m.emissive.g += color[1]; m.emissive.b += color[2]; });
    this.body.material = this.tinted;
  }

  /**
   * Turns its lamps and lit windows up as it gets dark: 0 is day, and 1 is night. `dark` is a color that everything else gets darker with, for things that are out in the dark while you look at them from a room with the lights on.
   * Props with the same model share this.
   */
  dusk(t: number, dark: Color | null = null): void {
    const { lamps, windows } = CONFIG.city.night;
    for (const m of this.plain) { const { glow, night } = m.userData as { glow: number; night: boolean }; m.emissive.setScalar(night ? windows * t : glow * (1 + (lamps - 1) * t)); m.color.setRGB(1, 1, 1); if (dark) m.color.lerp(dark, t); }
  }

  /** How much you see of it, from 0 to 1. Only for a prop that was made see-through. */
  fade(opacity: number): void { for (const m of this.plain) m.opacity = opacity; }
  /** Makes it dark and blue, with what shines by itself too: 0 is not at all, and 1 is night. Props with the same model share this. */
  darken(t: number): void { for (const m of this.plain) { m.emissive.setScalar((m.userData as { glow: number }).glow * (1 - t * 0.85)); m.color.setRGB(1 - t * 0.8, 1 - t * 0.75, 1 - t * 0.5); } }

  /** Frees what belongs to this prop alone. The model is shared, so it stays. */
  dispose(): void {
    this.tinted?.forEach((m) => m.dispose());
    if (this.plain[0]?.transparent) this.plain.forEach((m) => m.dispose());
  }
}
