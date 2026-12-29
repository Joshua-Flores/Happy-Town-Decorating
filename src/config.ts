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

  // ---------- walking around town ----------
  town: {
    walk: 3.7,
    run: 6.8,
    ease: 9, // how quickly you reach full speed
    turnEase: 11, // how quickly she turns to face where she is going
    body: 0.3, // how wide she is, for bumping into things
    clickFar: 34, // the furthest a click can send you
    talkFrom: 1.5, // where she stops in front of someone
    hearFrom: 11, // how close you have to be to see what someone is saying
    camera: { fov: 0.95, far: 4.4, closest: 1.1, height: 1.22, pitch: -0.17, min: -1.05, max: 0.32, ease: 6, follow: 0.9, followClick: 2.4, wait: 1.3 }, // `wait` is seconds after you drag before it swings behind you again
    talkCamera: { aside: 0.62, pitch: -0.1, far: 3.3 }, // where it moves while you talk to someone
    step: { long: 1.75, swing: 0.62, runSwing: 0.95, arms: 0.8, bounce: 0.035, sway: 0.035 }, // `long` is meters for a left and a right step
    enter: { walk: 1.1, fade: 0.35 }, // seconds walking through the gate, then fading into the street
    gateSpeed: 3.2,
    shadow: { half: 30, ahead: 13 }, // shadows are drawn this far around a spot in front of you
    ground: { grass: '#86B863', grassTile: 9 },
  },

  // ---------- your house ----------
  home: {
    turnStep: Math.PI / 4, // one press of R or the Turn button
    body: 0.28, // how close you can get to a wall
    keepOff: 0.6, // furniture lands at least this far in front of you, so it never covers the screen
    wallPull: 0.35, // closer to a wall than this, furniture turns its back to it
    sun: { from: [-0.42, 0.85, 0.5] as Vec3, color: '#FFE4C0', strength: 2.05, softness: 3, mapSize: 2048 }, // evening light that comes in everywhere, as if there was no roof
    fill: { sky: '#E6DDF4', ground: '#F0DAD2', strength: 2.8 },
    windowGlow: 0.55,
    pictures: { size: 120, tilt: 0.42, turn: 0.5, roomy: 1.18 }, // the tray's pictures: pixels, how far from above, how far turned, and space around them
  },

  // ---------- making your character ----------
  maker: {
    fov: 0.7, // radians
    frames: { head: { y: 1.12, far: 1.75 }, body: { y: 0.72, far: 2.6 }, feet: { y: 0.3, far: 1.6 } }, // height to look at, and how far away
    above: 0.06, // how much the camera looks down
    across: 0.3, // where she stands, from the left edge (0) to the right edge (1)
    ease: 6, // how quickly the camera moves between them
    cheer: 1.3, // seconds she celebrates after a surprise
    spin: 0.012, // radians per pixel dragged
    hop: { seconds: 0.35, size: 0.05 }, // the little bounce after each choice
    portrait: { size: 176, head: { y: 1.2, high: 0.94, turn: 0.4 }, face: { y: 1.1, high: 0.52, turn: 0.22 }, body: { y: 0.58, high: 0.84, turn: 0.32 }, feet: { y: 0.18, high: 0.5, turn: 0.5 } }, // pictures on the buttons: pixels, then the middle and height in meters and how far she is turned
  },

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
    studio: { wall: '#F3E4EC', sun: 2.6, fill: 2.4 }, // the pictures on the character buttons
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
