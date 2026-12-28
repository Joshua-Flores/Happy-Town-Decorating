import { BufferGeometry, Float32BufferAttribute, Points, ShaderMaterial, Vector3 } from 'three';
import { CONFIG } from '../config';
import type { Vec3 } from './math';
import { NO_AO_LAYER, srgb } from './toon';

/** One burst. `age` runs from 0 to 1. */
export interface Shell { at: Vec3; inner: Vec3; outer: Vec3; age: number }

function sparks(): BufferGeometry {
  const spark: number[] = [], seed: number[] = [], G = 2.399963;
  for (let i = 0; i < 150; i++) {
    const inner = i >= 100, n = inner ? 50 : 100, k = inner ? i - 100 : i, y = 1 - ((k + 0.5) / n) * 2, r = Math.sqrt(1 - y * y), a = k * G, s = Math.abs(Math.sin(i * 12.9));
    for (let j = 0; j < 9; j++) { spark.push(Math.cos(a) * r, y, Math.sin(a) * r, j / 8); seed.push(s, inner ? 1 : 0); }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(new Float32Array((spark.length / 4) * 3), 3)); // only tells Three.js how many points there are
  g.setAttribute('spark', new Float32BufferAttribute(spark, 4));
  g.setAttribute('seed', new Float32BufferAttribute(seed, 2));
  return g;
}
const geometry = sparks();

const material = (): ShaderMaterial => new ShaderMaterial({
  transparent: true,
  depthWrite: false,
  uniforms: { at: { value: new Vector3() }, inner: { value: new Vector3() }, outer: { value: new Vector3() }, age: { value: 0 }, size: { value: 1 }, bright: { value: CONFIG.fireworks.brightness }, heat: { value: CONFIG.fireworks.heat } },
  vertexShader: `
    attribute vec4 spark; attribute vec2 seed;
    uniform vec3 at, inner, outer; uniform float age, size;
    varying vec4 vColor; varying float vHead;
    void main() {
      float core = step(.5, seed.y), u = max(0., age - spark.w * (.03 + .13 * min(1., age * 3.)));
      float reach = mix(7.2, 3.9, core) * (.86 + .2 * seed.x);
      vec3 q = at + spark.xyz * reach * (1. - exp(-4.2 * u)) - vec3(0., 2.6 * u * u, 0.);
      gl_Position = projectionMatrix * viewMatrix * vec4(q, 1.);
      float fade = age < .45 ? 1. : 1. - (age - .45) / .55, head = 1. - spark.w, twinkle = .7 + .3 * sin(age * 60. + seed.x * 40.);
      vColor = vec4(mix(mix(inner, outer, core), vec3(1., .94, .75), pow(head, 7.) * .6), fade * (.3 + .7 * head) * twinkle);
      vHead = pow(head, 3.) * fade;
      gl_PointSize = clamp(size * (.17 + .24 * head) / gl_Position.w, 1.5, 60.);
    }`,
  fragmentShader: `
    uniform float bright, heat;
    varying vec4 vColor; varying float vHead;
    void main() {
      float r = length(gl_PointCoord - .5) * 2.;
      // Like the lanterns: too bright to see in the strongest color only, so bloom adds a halo without paling the spark.
      vec3 strongest = step(vec3(max(vColor.r, max(vColor.g, vColor.b))), vColor.rgb);
      gl_FragColor = vec4(vColor.rgb * bright + strongest * heat * vHead, vColor.a * (1. - smoothstep(.35, 1., r)));
      #include <colorspace_fragment>
    }`,
});

/** Draws the bursts. They go last and don't write depth, so rooftops hide them. */
export class Fireworks {
  readonly all: Points<BufferGeometry, ShaderMaterial>[] = [];

  constructor(private readonly add: (p: Points) => void) {}

  update(shells: Shell[], pixelHeight: number): void {
    while (this.all.length < shells.length) {
      const p = new Points(geometry, material());
      p.frustumCulled = false; p.renderOrder = 10; p.layers.set(NO_AO_LAYER);
      this.all.push(p); this.add(p);
    }
    this.all.forEach((p, i) => {
      const s = shells[i];
      p.visible = !!s;
      if (!s) return;
      const u = p.material.uniforms, a = srgb(s.inner), b = srgb(s.outer);
      u.at.value.set(...s.at); u.inner.value.set(a.r, a.g, a.b); u.outer.value.set(b.r, b.g, b.b); u.age.value = s.age; u.size.value = pixelHeight * 1.5;
    });
  }
}
