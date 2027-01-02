import { DoubleSide, RGBFormat, UnsignedInt101111Type, Vector2, WebGLRenderTarget, type PerspectiveCamera, type Scene, type WebGLRenderer } from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { CONFIG } from '../config';

export type EffectName = 'ao' | 'bloom';

/** Extra passes over the finished picture. Each one can be switched off; with all of them off, none of this runs. */
export class Effects {
  readonly on: Record<EffectName, boolean> = { ...CONFIG.effects.on };
  private readonly composer: EffectComposer;
  private readonly aoCamera: PerspectiveCamera;
  private readonly ao: GTAOPass;
  private readonly bloom: UnrealBloomPass;
  private readonly picture: RenderPass;

  constructor(gl: WebGLRenderer, scene: Scene, private readonly camera: PerspectiveCamera) {
    const { ao, bloom } = CONFIG.effects, size = gl.getDrawingBufferSize(new Vector2());
    // This packed format holds brighter-than-white colors in half the memory, which is most of the cost on a sharp screen.
    this.composer = new EffectComposer(gl, new WebGLRenderTarget(size.x, size.y, { format: RGBFormat, type: UnsignedInt101111Type, samples: CONFIG.effects.samples, resolveDepthBuffer: false }));
    this.composer.renderTarget1.samples = 0; // only the buffer the street is drawn into needs smooth edges
    this.picture = new RenderPass(scene, camera);
    this.composer.addPass(this.picture);

    // Its camera sees only layer 0, so outlines, sky, fireworks and the placement preview don't darken anything.
    this.aoCamera = camera.clone();
    this.ao = new GTAOPass(scene, this.aoCamera, size.x, size.y);
    this.ao.updateGtaoMaterial({ radius: ao.radius, scale: ao.scale, thickness: ao.thickness, samples: ao.samples });
    this.ao.updatePdMaterial({ samples: ao.blurSamples, radius: ao.blurRadius, depthPhi: ao.blurDepth, normalPhi: ao.blurNormal });
    this.ao.blendIntensity = ao.strength;
    this.ao.normalMaterial.side = DoubleSide;
    // The back of a thin leaf or blade of grass counts as the side you see, or it would seem to lie face down and turn black.
    this.ao.normalMaterial.onBeforeCompile = (shader) => {
      shader.vertexShader = `varying vec3 vToEye;\n${shader.vertexShader}`.replace('#include <project_vertex>', '#include <project_vertex>\nvToEye = -mvPosition.xyz;');
      shader.fragmentShader = `varying vec3 vToEye;\n${shader.fragmentShader}`.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nif (!gl_FrontFacing && dot(normal, vToEye) < 0.0) normal = -normal;');
    };
    this.composer.addPass(this.ao);

    this.bloom = new UnrealBloomPass(size, bloom.strength, bloom.spread, bloom.above);
    glowByStrongestColor(this.bloom);
    this.composer.addPass(this.bloom);

    this.composer.addPass(new OutputPass());
  }

  show(scene: Scene): void { this.picture.scene = scene; this.ao.scene = scene; }

  get active(): boolean { return this.on.ao || this.on.bloom; }

  resize(width: number, height: number, ratio: number): void {
    this.composer.setPixelRatio(ratio);
    this.composer.setSize(width, height);
    const { size } = CONFIG.effects.ao; // it is soft anyway, so it can be worked out on a smaller picture
    this.ao.setSize(Math.ceil(width * ratio * size), Math.ceil(height * ratio * size));
  }

  render(): void {
    this.ao.enabled = this.on.ao;
    this.bloom.enabled = this.on.bloom;
    if (this.on.ao) { this.aoCamera.copy(this.camera, false); this.aoCamera.layers.set(0); }
    // Always start on the same buffer, however many passes ran last time.
    this.composer.writeBuffer = this.composer.renderTarget1;
    this.composer.readBuffer = this.composer.renderTarget2;
    this.composer.render(0);
  }
}

/**
 * The built-in filter picks what glows by overall brightness, and red counts for very little of that, so lanterns would
 * be the last thing to glow. This one goes by the strongest color instead.
 */
function glowByStrongestColor(bloom: UnrealBloomPass): void {
  bloom.materialHighPassFilter.fragmentShader = `
    uniform sampler2D tDiffuse;
    uniform float luminosityThreshold;
    varying vec2 vUv;
    void main() {
      vec3 c = texture2D(tDiffuse, vUv).rgb;
      float peak = max(c.r, max(c.g, c.b));
      gl_FragColor = vec4(c * smoothstep(luminosityThreshold, luminosityThreshold + ${CONFIG.effects.bloom.fadeIn.toFixed(3)}, peak), 1.0);
    }`;
  bloom.materialHighPassFilter.needsUpdate = true;
}
