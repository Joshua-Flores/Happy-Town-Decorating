import { type DataArrayTexture, DoubleSide, MeshStandardMaterial, type Texture } from 'three';
import { CONFIG } from '../config';
import { surfacePictures } from './surfacePictures';
import { LOOK, MATERIALS, numberOf, PATTERNS, type Pattern } from './surfaces';

// The material of the richer look. One shader knows everything a thing can be made of, and each corner of a model says which one it is.
const f = (n: number) => n.toFixed(4);
const { materials, plain } = CONFIG.rich, all = [{ bump: 0, tone: 0, ...plain }, ...MATERIALS.map((m) => materials[m])], fuzz = all.map((m) => ('fuzz' in m ? (m.fuzz as number) : 0));
const TABLE = `
  const vec4 FEEL[${all.length}] = vec4[](${all.map((m) => `vec4(${f(m.bump)}, ${f(m.tone)}, ${f(m.rough)}, ${f(m.metal)})`).join(', ')});
  const float FUZZ[${all.length}] = float[](${fuzz.map(f).join(', ')});
  const float PICTURE[${all.length}] = float[](0.0, ${MATERIALS.map((m) => f(PATTERNS.indexOf(materials[m].pattern as Pattern))).join(', ')});`;

/** Which way is across and along on the picture, seen from the camera. The same as in Three.js's own normal maps. */
const FRAME = `
  mat3 pictureFrame(vec3 eye, vec3 n, vec2 at) {
    vec3 q0 = dFdx(eye), q1 = dFdy(eye); vec2 s0 = dFdx(at), s1 = dFdy(at);
    vec3 a = cross(q1, n), b = cross(n, q0), t = a * s0.x + b * s1.x, d = a * s0.y + b * s1.y;
    float most = max(dot(t, t), dot(d, d)), k = most == 0.0 ? 0.0 : inversesqrt(most);
    return mat3(t * k, d * k, n);
  }`;
const BUMP = (at: string, much: string) => `
  if (bumps) {
    mat3 frame = pictureFrame(-vViewPosition, normal, ${at});
    frame[0] *= faceDirection; frame[1] *= faceDirection;
    normal = normalize(frame * vec3((feel.xy * 2.0 - 1.0) * ${much}, 1.0));
  }`;

/** The depth of each material that has a picture, to give it another one. */
export const DEPTH = new WeakMap<object, { value: Texture | undefined }>();
/** Without a picture it is made of whatever its colors say. With one, `relief` can give it depth. */
export function richMaterial(map?: Texture, relief?: Texture): MeshStandardMaterial {
  const m = new MeshStandardMaterial({ vertexColors: true, side: DoubleSide, map: map ?? null, roughness: plain.rough, metalness: plain.metal });
  if (map && !relief) return m;
  const depth = { value: relief };
  if (relief) DEPTH.set(m, depth);
  m.onBeforeCompile = (shader) => {
    const put = (chunk: string, code: string) => { shader.fragmentShader = shader.fragmentShader.replace(`#include <${chunk}>`, `#include <${chunk}>\n${code}`); };
    shader.uniforms.bumps = LOOK.bumps;
    if (relief) {
      const { size, much } = CONFIG.rich.ground.patches;
      shader.uniforms.relief = depth;
      put('common', `uniform bool bumps; uniform sampler2D relief; ${FRAME}`);
      put('map_fragment', `vec4 feel = texture2D(relief, vMapUv); diffuseColor.rgb *= 1.0 + (texture2D(relief, vMapUv * ${f(size)}).b - 0.5) * ${f(much)} * 2.0;`);
      put('roughnessmap_fragment', 'roughnessFactor = feel.a;');
      put('metalnessmap_fragment', 'metalnessFactor = feel.a < 0.25 ? 0.5 : 0.0;'); // smooth parts are glass
      put('normal_fragment_maps', BUMP('vMapUv', '1.0'));
      return;
    }
    const pictures: { value: DataArrayTexture } = { value: surfacePictures() };
    shader.uniforms.pictures = pictures;
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nattribute float surface; varying vec2 vOn; flat varying int vMade;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOn = uv; vMade = int(surface + 0.5);');
    put('common', `uniform bool bumps; uniform mediump sampler2DArray pictures; varying vec2 vOn; flat varying int vMade; ${TABLE} ${FRAME}`);
    put('color_fragment', 'vec4 is = FEEL[vMade], feel = texture(pictures, vec3(vOn, PICTURE[vMade])); diffuseColor.rgb *= 1.0 + (feel.b * 2.0 - 1.0) * is.y;');
    put('roughnessmap_fragment', 'roughnessFactor = clamp(is.z + (feel.a - 0.5) * 0.3 * is.x, 0.04, 1.0);');
    put('metalnessmap_fragment', 'metalnessFactor = is.w;');
    put('normal_fragment_begin', `if (vMade == ${numberOf('foliage')}) normal = normalize(vNormal);`); // the sun shines through leaves, so the back is as light as the front
    put('normal_fragment_maps', `if (vMade > 0) { ${BUMP('vOn', 'is.x')} }`);
    // Fine hairs catch the light around the edge.
    put('lights_fragment_end', 'reflectedLight.directDiffuse *= 1.0 + FUZZ[vMade] * pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 2.5); reflectedLight.indirectDiffuse *= 1.0 + FUZZ[vMade] * 1.6 * pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 2.0);');
  };
  m.customProgramCacheKey = () => (relief ? 'rich/relief' : 'rich');
  return m;
}
