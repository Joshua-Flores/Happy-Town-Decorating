import {
  BackSide, BufferGeometry, Color, DataTexture, DoubleSide, Group, InterleavedBuffer, InterleavedBufferAttribute, LinearFilter, Mesh,
  MeshToonMaterial, RedFormat, ShaderMaterial, SRGBColorSpace, UniformsLib, UniformsUtils, type Texture,
} from 'three';
import { CONFIG } from '../config';
import type { VecLike } from './math';
import { MeshBuilder } from './meshBuilder';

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
function glowFromWithin(m: MeshToonMaterial, amount: number): void {
  const { edge, core, coreColor, heat } = CONFIG.light.itemGlow, c = new Color(coreColor);
  m.emissive.setScalar(amount);
  m.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', `
      #include <emissivemap_fragment>
      float facingYou = pow(saturate(dot(normal, normalize(vViewPosition))), 3.0);
      totalEmissiveRadiance *= vColor.rgb * mix(${edge.toFixed(3)}, ${core.toFixed(3)}, facingYou) + vec3(${(c.r + heat).toFixed(3)}, ${c.g.toFixed(3)}, ${c.b.toFixed(3)}) * facingYou * max(vColor.r - max(vColor.g, vColor.b), 0.0);`);
  };
  m.customProgramCacheKey = () => 'glow';
}

/** Three.js leaves shader additions out of clones, which would lose the glow. */
function copyOf(m: MeshToonMaterial): MeshToonMaterial {
  const c = m.clone();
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
  /** How much the texture lights itself. */
  mapGlow?: number;
  castShadow?: boolean;
  /** For flat things lying on each other: a higher number loses to a lower one, so they don't flicker far away. */
  under?: number;
}

/** One uploaded model. Make as many `Prop`s from it as you like. */
export interface Model {
  geometry: BufferGeometry;
  materials: MeshToonMaterial[];
  line: number;
  castShadow: boolean;
}

export function makeModel(mesh: MeshBuilder, { line = CONFIG.outline.item, map, mapGlow = 0, castShadow = true, under = 0 }: ModelOptions = {}): Model {
  const S = MeshBuilder.STRIDE, src = mesh.data, tri = S * 3;
  // Triangles that glow by the same amount share a material, so sort them into runs.
  const runs = new Map<number, number[]>();
  for (let o = 0; o < src.length; o += tri) {
    const glow = src[o + 12], run = runs.get(glow);
    if (run) run.push(o); else runs.set(glow, [o]);
  }
  const data = new Float32Array(src.length), geometry = new BufferGeometry(), materials: MeshToonMaterial[] = [];
  let at = 0;
  for (const [glow, starts] of [...runs].sort((a, b) => a[0] - b[0])) {
    const first = at;
    for (const o of starts) {
      for (let i = 0; i < tri; i++) data[at + i] = src[o + i];
      for (let v = 0; v < tri; v += S) for (let c = 0; c < 3; c++) data[at + v + 9 + c] = toLinear(src[o + v + 9 + c]);
      at += tri;
    }
    const n = starts.length * 3, m = new MeshToonMaterial({ vertexColors: true, gradientMap: ramp, side: DoubleSide, map: map ?? null });
    if (under) { m.polygonOffset = true; m.polygonOffsetFactor = m.polygonOffsetUnits = under; }
    if (glow > 0) glowFromWithin(m, glow);
    if (map && mapGlow) { m.emissive.setScalar(mapGlow); m.emissiveMap = map; }
    geometry.addGroup(first / S, n, materials.length);
    materials.push(m);
  }
  const buffer = new InterleavedBuffer(data, S);
  const attribute = (name: string, size: number, offset: number) => geometry.setAttribute(name, new InterleavedBufferAttribute(buffer, size, offset));
  attribute('position', 3, 0); attribute('normal', 3, 3); attribute('outlineNormal', 3, 6); attribute('color', 3, 9); attribute('uv', 2, 13);
  geometry.computeBoundingSphere();
  return { geometry, materials, line, castShadow };
}

/** Frees a model that won't be used again. */
export function disposeModel(m: Model): void { m.geometry.dispose(); m.materials.forEach((x) => x.dispose()); }

const outlines = new Map<string, ShaderMaterial>();
const outlineFor = (thickness: number, opacity = 1, color: string = CONFIG.outline.color): ShaderMaterial => {
  const key = `${thickness}/${opacity}/${color}`;
  if (!outlines.has(key)) outlines.set(key, outlineMaterial(thickness, opacity, color));
  return outlines.get(key)!;
};

/** One model standing in the scene, with its outline. */
export class Prop extends Group {
  private readonly body: Mesh<BufferGeometry, MeshToonMaterial[]>;
  private readonly plain: MeshToonMaterial[];
  private tinted: MeshToonMaterial[] | null = null;
  private readonly line: Mesh<BufferGeometry, ShaderMaterial> | null = null;

  constructor(private readonly model: Model, { opacity = 1 } = {}) {
    super();
    const ghost = opacity < 1;
    this.plain = ghost ? model.materials.map((m) => { const g = copyOf(m); g.transparent = true; g.opacity = opacity; g.forceSinglePass = true; return g; }) : model.materials;
    this.body = new Mesh(model.geometry, this.plain);
    this.body.castShadow = model.castShadow;
    this.body.receiveShadow = true;
    this.add(this.body);
    if (ghost) { this.body.renderOrder = 1; this.body.layers.set(NO_AO_LAYER); }
    if (model.line) {
      const line = new Mesh(model.geometry, outlineFor(model.line, opacity));
      line.layers.set(NO_AO_LAYER);
      line.renderOrder = ghost ? 2 : 0;
      this.add(line);
      this.line = line;
    }
    this.matrixAutoUpdate = false;
  }

  /** Covers it with another picture. Only for models that were made with one, and that no other prop shares. */
  cover(map: Texture): void { for (const m of this.model.materials) m.map = map; }

  /** Places the prop with one of the matrices from math.ts. */
  setMatrix(m: readonly number[]): void {
    this.matrix.fromArray(m as number[]);
    this.matrixWorldNeedsUpdate = true;
  }

  /** Swaps the dark outline for a bright one, to show that this is what you are looking at. */
  highlight(on: boolean): void {
    const { color, thickness } = CONFIG.highlight;
    if (this.line) this.line.material = on ? outlineFor(thickness, 1, color) : outlineFor(this.model.line);
  }

  /** Adds light on top. Pass null to clear. */
  tint(color: VecLike | null): void {
    if (!color) { this.body.material = this.plain; return; }
    this.tinted ??= this.plain.map(copyOf);
    this.tinted.forEach((m, i) => { m.emissive.copy(this.plain[i].emissive); m.emissive.r += color[0]; m.emissive.g += color[1]; m.emissive.b += color[2]; });
    this.body.material = this.tinted;
  }

  /** Frees what belongs to this prop alone. The model is shared, so it stays. */
  dispose(): void {
    this.tinted?.forEach((m) => m.dispose());
    if (this.plain[0].transparent) this.plain.forEach((m) => m.dispose());
  }
}
