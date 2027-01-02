import { BufferGeometry, Color, DoubleSide, Float32BufferAttribute, InstancedMesh, Matrix4, MeshStandardMaterial } from 'three';
import { CONFIG } from '../config';
import { NO_AO_LAYER } from './toon';

// Blades of grass that stand up out of the ground. One small tuft is drawn many times over.
const rnd = (n: number) => { const v = Math.sin(n * 78.233 + 4.1) * 43758.5; return v - Math.floor(v); };

/** Six bent blades, 1 high. They get the light of the ground they stand on, so they don't look like something lying on top of it. */
function tuft(): BufferGeometry {
  const { root, tip } = CONFIG.rich.grass, low = new Color(root), high = new Color(tip), position: number[] = [], color: number[] = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + rnd(i) * 0.9, away = 0.12 + rnd(i + 9) * 0.34, lean = 0.25 + rnd(i + 20) * 0.5, tall = 0.62 + rnd(i + 30) * 0.38, half = 0.05, c = Math.cos(a), s = Math.sin(a), side = [-s * half, c * half];
    const at = (t: number, w: number): number[] => { const out = away + lean * t * t; return [c * out + side[0] * w, tall * t, s * out + side[1] * w]; }, shade = (t: number) => low.clone().lerp(high, t).toArray();
    const [a0, b0, a1, b1, top] = [at(0, -1), at(0, 1), at(0.5, -0.8), at(0.5, 0.8), at(1, 0)], [k0, k1, k2] = [shade(0), shade(0.5), shade(1)];
    position.push(...a0, ...b0, ...b1, ...a0, ...b1, ...a1, ...a1, ...b1, ...top);
    color.push(...k0, ...k0, ...k1, ...k0, ...k1, ...k1, ...k1, ...k1, ...k2);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(position, 3));
  g.setAttribute('normal', new Float32BufferAttribute(position.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  g.setAttribute('color', new Float32BufferAttribute(color, 3));
  return g;
}

function material(): MeshStandardMaterial {
  const m = new MeshStandardMaterial({ vertexColors: true, side: DoubleSide, roughness: 0.9 }), { reach } = CONFIG.rich.grass;
  m.onBeforeCompile = (shader) => {
    // It gets shorter further away, until there is none, so nothing pops up while you walk.
    shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vec2 stands = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xz;
      transformed *= 1.0 - smoothstep(${(reach * 0.5).toFixed(2)}, ${reach.toFixed(2)}, distance(stands, cameraPosition.xz));`);
    shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);'); // lit from above on both sides
  };
  m.customProgramCacheKey = () => 'grass';
  return m;
}

let shared: { geometry: BufferGeometry; material: MeshStandardMaterial } | null = null;
/** Tufts in these spots: where, and a number that makes each one different. Null when there are none. */
export function grass(spots: readonly (readonly [number, number, number])[]): InstancedMesh | null {
  if (!spots.length) return null;
  shared ??= { geometry: tuft(), material: material() };
  const mesh = new InstancedMesh(shared.geometry, shared.material, spots.length), m = new Matrix4(), tint = new Color(), { high: [low, high] } = CONFIG.rich.grass;
  spots.forEach(([x, z, n], i) => {
    // Longer in some places than in others.
    const lush = 0.5 + 0.5 * Math.sin(x * 1.9 + Math.sin(z * 1.3) * 2) * Math.sin(z * 2.1 + Math.sin(x * 0.9) * 2), tall = low + (high - low) * rnd(n) ** 1.4 * (0.25 + lush * 0.75), wide = 0.13 + rnd(n + 3) * 0.08;
    m.makeRotationY(rnd(n + 5) * 6.28).scale({ x: wide, y: tall, z: wide } as never).setPosition(x, -0.03, z);
    mesh.setMatrixAt(i, m);
    mesh.setColorAt(i, tint.setRGB(0.86 + rnd(n + 7) * 0.3, 0.9 + rnd(n + 8) * 0.18, 0.8 + rnd(n + 9) * 0.2));
  });
  mesh.receiveShadow = true;
  mesh.layers.set(NO_AO_LAYER);
  mesh.matrixAutoUpdate = false;
  mesh.computeBoundingSphere();
  return mesh;
}
