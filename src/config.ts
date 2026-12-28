import type { Vec3 } from './engine/math';

// Every number that affects how the game feels or looks lives here.
export const CONFIG = {
  // ---------- moving and looking ----------
  eye: 1.35,
  walk: 3.1,
  run: 5.2,
  walkEase: 12, // how quickly you reach full speed
  look: 0.0042, // radians per pixel dragged
  turn: 1.9, // arrow keys, radians per second
  edgeTurn: 1.1, // turning when you hold something near the screen edge
  edgeSize: 0.06, // how much of the screen counts as the edge
  pitch: { min: -1.1, max: 1.2 },
  fov: 1.15, // radians
  bob: { stride: 4.6, height: 0.022 },
  dragStart: 6, // pixels before a click becomes a drag
  trayDrag: 40, // pixels before pressing a tray button becomes a drag

  // ---------- placing ----------
  reach: 12,
  walkReach: 14,
  skyDistance: 34,
  hangSteps: 44,
  hangFarPenalty: 0.006,
  hangTooClose: 1.2,
  spinKey: Math.PI / 6, // one press of R or the Turn button
  spinWheel: Math.PI / 12,
  ghost: { alpha: 0.82, lift: 0.06, glow: 0.1, pulse: 0.05, speed: 6 },
  ropeTint: { base: 0.45, pulse: 0.12, speed: 5 },
  highlight: { color: '#FFF3B0', thickness: 0.026 }, // the bright outline around what you point at or have clicked

  // ---------- happiness ----------
  happiness: { perWish: 17, perExtra: 8, extraMax: 32, perPartial: 3, partialMax: 3, done: 100, cheerful: 45 },
  speechSeconds: 6,

  // ---------- motion ----------
  bounce: { seconds: 0.45, size: 0.22 },
  clientHop: { seconds: 0.5, height: 0.2, joySpeed: 5, joyHeight: 0.09 },
  fireworks: { loop: 3.6, rise: 0.6, flash: 0.55, flashFade: 11, stillAge: 1.35, stillFlash: 0.12, brightness: 1.15, heat: 2.5 },

  // ---------- light ----------
  // Colors are sRGB, like the ones in models/palette.ts.
  light: {
    ramp: { from: -0.12, to: 0.62 }, // where the soft toon shading starts and ends; wider is softer
    sun: { from: [-0.62, 0.5, 0.45] as Vec3, color: '#FFC46C', strength: 3.5, softness: 2, mapSize: 4096 },
    fill: { sky: '#BFB0E0', ground: '#C89A94', strength: 2.2 },
    haze: { color: '#F2A97E', near: 18, far: 130 },
    pool: { size: 10, strength: 3.2, falloff: 1, fade: 8 },
    paintedGlow: 0.35, // how much the painted shop windows light themselves
    itemGlow: { edge: 0.25, core: 0.85, coreColor: '#FFB43C', heat: 5 }, // lanterns and signs: brighter in the middle. Heat is extra red, too bright to see, that makes bloom pick lanterns first
    flash: 2.5, // fireworks lighting the street
  },
  effects: {
    on: { ao: true, bloom: true }, // what you get when the game starts
    samples: 4, // edge smoothing while effects are on
    maxPixelRatio: 1.5, // effects cost by the pixel, so very sharp screens draw a little less sharply while they are on
    ao: { strength: 1, size: 0.5, radius: 0.5, scale: 1.3, thickness: 0.45, samples: 16, blurSamples: 16, blurRadius: 4, blurDepth: 2, blurNormal: 3 },
    bloom: { strength: 0.42, spread: 0.7, above: 2.7, fadeIn: 1 }, // only things brighter than `above` glow; white paint in full sun is about 2
  },
  outline: { color: '#4A2440', near: 0.45, perMeter: 0.11, maxMeters: 16, item: 0.0065, person: 0.005, rope: 0.0035 },
  sky: { brightness: 1.25, zenith: '#7480D2', horizon: '#FFD08C', zenithFrom: 0.25, zenithTo: 1.15, zenithMix: 0.8, horizonTo: 0.55, horizonMix: 0.85 },
  maxPixelRatio: 2,
};
