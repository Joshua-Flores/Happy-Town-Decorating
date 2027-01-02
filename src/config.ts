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

  // ---------- phones and tablets ----------
  touch: {
    dragStart: 12, // pixels before a tap becomes a drag. Fingers wobble more than a mouse
    doubleTap: { seconds: 0.35, apart: 30 }, // two taps this quickly, within this many pixels, are a double tap
    trayPull: 10, // pixels up out of the bar before something comes along with your finger
    shadowMap: 2048, // the largest picture shadows are drawn on, because phones have less memory
    pace: { slowest: 37, frames: 60, times: 2, pause: 500 }, // milliseconds. When `frames` frames in a row take longer than `slowest` on average, this many `times`, one effect is switched off. A longer wait than `pause` doesn't count
  },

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
    people: { // everyone else who walks around town
      walk: { kid: 1.4, grown: 1.25 }, // meters per second
      ease: 5, // how quickly they reach full speed
      turnEase: 6,
      lane: [0.45, 1.25], // how far to the right of the middle of a road they walk, so people coming the other way fit past
      arrive: 0.55, // this close to the next bit of road counts as there
      notice: 2, // they start to walk around someone this far ahead
      dodge: 1.5, // how strongly
      apart: 0.62, // nobody comes closer than this
      quick: 5, // the fastest they step aside for her, meters per second
      stuck: 1.2, // after this many seconds without getting anywhere, they turn around
      keepOff: 4, // they stay this far from doors and Aunt Mei, so nobody is in the way there
      stub: 9, // roads with a dead end shorter than this are left alone
      reach: 1.9, // how close she has to be for the button
      clickFar: 24, // the furthest away she can click someone
      hide: 0.75, // too close to the camera to draw
      bubble: 0.35, // what they say floats this far over their head
      step: { long: { kid: 1.15, grown: 1.4 }, swing: 0.46, runSwing: 0.46, arms: 0.7, bounce: 0.022, sway: 0.03 }, // like `step` above
    },
    shadow: { half: 30, ahead: 13 }, // shadows are drawn this far around a spot in front of you
    birds: { inTree: 4, size: 1.35, up: [-0.12, 0.5], out: 0.2, turn: [1.6, 4.5], hop: { seconds: 0.26, high: 0.07 }, sing: { speed: 9, big: 0.05 } }, // birds in the trees: how many, how steeply up from the middle of the leaves, how far out on their twig, seconds between hops, and how they puff up when they sing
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
    bedSign: { at: [0, 0.625, -0.545] as Vec3, wide: 1.0, high: 0.31 }, // the panda's name over its bed
    papersKept: 30, // wallpapers and floors kept ready; the oldest ones nobody wears are let go
    pictures: { size: 160, big: 520, tilt: 0.42, turn: 0.5, roomy: 1.18 }, // the picker's pictures: pixels, pixels on the card in the store, how far from above, how far turned, and space around them
    fish: { count: 9, size: 1.25, round: [15, 27] as [number, number], bob: 0.035, wag: { speed: 6, wide: 0.22 } }, // in the giant aquarium: how many, seconds to swim around once, and how much they move
  },

  // ---------- sleeping, and the morning after it ----------
  sleep: {
    steps: { down: 1.6, close: 1.7, night: 3.9, open: 1.4, up: 1.4 }, // seconds: lying down, her eyes closing, the night, her eyes opening, and getting up. Together that is 10
    pitch: 0.06, // how far she looks up from her pillow
    panda: 10, // how many times faster the panda walks to its bed while her eyes are closed
  },
  eat: {
    take: 0.75, up: 0.5, chew: 0.95, put: 0.55, // seconds: picking it up, bringing it to her mouth, chewing, and putting down what is left
    gulp: 0.6, // the part of chewing that a glass stays at her mouth
    pitch: -0.1, // how far down she looks meanwhile
    hold: [0, -0.07, -0.4] as Vec3, // where she holds it, from her eyes
    mouth: [0, -0.118, -0.125] as Vec3, // and where her mouth is: just out of sight
    tilt: { flat: 0.8, tall: 0.3, drink: 1.15 }, // how far its top is turned towards her, and how far she tips a glass
    close: 0.5, // everything is this much smaller and closer than it looks, so that it is never inside a wall
    line: 0.0024, // outlines, thinner because it is so close
    nod: { speed: 15, size: 0.005 }, // while she chews
    crumbs: { many: 6, seconds: 0.7, fall: 1.6, apart: 0.35, color: '#E3A75C' },
    again: 180, // seconds until the plate is full again after the last time she ate from it
    sound: { crunch: 0.5, soft: 0.45, sip: 0.3 }, // how loud
  },
  day: {
    lasts: 600, // seconds of playing from the morning until it is evening in Happy Town
    fade: 150, // the last part of that, in which it slowly becomes evening
    save: 5, // remembered every so many seconds
    lampsOut: 0.5, // street lamps are off when it is more morning than this
    light: { sun: { color: '#FFF3D6', strength: 2.7 }, fill: { sky: '#D2E4FA', ground: '#DDD6C2', strength: 2.35 } },
    haze: '#CFE6F4',
    sky: { brightness: 1, zenith: '#5AA6EA', horizon: '#FFE6CC', zenithFrom: 0.8, zenithTo: 1.5, zenithMix: 0.2, horizonTo: 0.35, horizonMix: 0.7 },
    home: { sun: { color: '#FFF3DA', strength: 1.95 }, fill: { sky: '#DCE9FB', ground: '#EFE8DC', strength: 2.65 } }, // in every room with painted windows
    night: { sun: { color: '#8FA4EE', strength: 0.5 }, fill: { sky: '#8B94DC', ground: '#6C649E', strength: 1.1 } }, // in her house, while she falls asleep
  },

  // ---------- the shops ----------
  shop: {
    body: 0.3, // how close you can get to stands and walls
    apart: { body: 0.3, keeper: 0.3 }, // how wide you and the shopkeeper are
    hop: 0.05, // how high things jump when you point at them, in meters
    ease: 10, // how quickly
    click: { size: 0.4, keeper: 0.55 }, // how close to the middle of something a click has to be
    high: { jacket: 0.8, hat: 0.6, back: 0.42, shoes: 0.28 }, // how tall things are on their stands
    tag: { wide: 0.34, high: 0.17, down: 0.05 }, // price tags, and how far under the edge they hang
    price: { up: 0.62, low: 0.03, wide: 0.27, high: 0.135, aside: 0.12, front: 0.14 }, // price signs by furniture: how high they are on the floor and on a table, how big, how far in from the side of it and how far in front
    otherFloor: { from: 0.9, to: 0.4 }, // in the store, upstairs shows when she is this high up the stairs, and downstairs goes away this far below the top
    bubble: 0.2, // what the shopkeeper says floats this far over their head
    hello: 6, // seconds
    lookAt: 1.3, // how high on the shopkeeper she looks then
    turnTo: 5, // how quickly she turns to the shopkeeper when they talk
  },

  // ---------- the library ----------
  library: {
    most: 3, // books at home at once
    click: 0.29, // how close to the middle of a book on a rack a click has to be, in meters
    returns: 0.5, // and for the box where books go back
    hop: 0.05, // how far a book comes forward when you point at it, in meters
    light: { // tall windows: softer than outside, and warmer at night
      day: { sun: { color: '#FFF3DA', strength: 1.7 }, fill: { sky: '#E4ECFA', ground: '#F0E2CF', strength: 2.15 } },
      night: { sun: { color: '#FFCF94', strength: 0.95 }, fill: { sky: '#D9BFC4', ground: '#C99C7C', strength: 1.75 } },
      dark: 0.85, // how dark it is behind the windows at night
    },
    page: 0.7, // seconds for turning a page
    picture: { size: [960, 720] as [number, number], fov: 34, area: 7, shadow: 2048, lamp: 2.2 }, // pages in the books: pixels, degrees from top to bottom, how far shadows reach in meters, their sharpness, and how bright lamps are
  },

  // ---------- your office ----------
  office: {
    boss: {
      walk: 1.55, // meters per second
      ease: 6, // how quickly he gets up to speed
      turnEase: 7,
      apart: 0.62, // how close you can get to him
      wait: 0.85, // he waits when you are this close in front of him
      stay: 0.4, // she has to be this far into her office before he comes along
      step: { long: 1.4, swing: 0.46, runSwing: 0.46, arms: 0.7, bounce: 0.022, sway: 0.03 },
    },
    reach: 3.1, // how close you have to be to talk
    facing: 0.88, // and in your own office, how straight you have to look at him (1 is exactly)
    hears: 7.5, // and to see what he says
    click: 0.5, // how close to the middle of him a click has to be
    bubble: 0.22,
    lookAt: 1.45, // how high on him she looks when they talk
    sign: { wide: 1.5, high: 0.3, deep: 0.03 }, // the names over the doors
    frame: 0.055, // how wide the frames in the hallway are
    kept: 6, // photos
    photo: { size: [512, 288] as [number, number], room: 0.36, apart: 0.75, clear: { x: 0.95, z: -0.9, high: 0.6 } }, // the small copy for the wall, in pixels; how much room everyone needs, how far apart they stand, and what is left out right in front of the camera
    drawing: { size: [480, 360] as [number, number], brushes: [6, 16, 38] }, // in pixels
  },

  // ---------- the zoo ----------
  zoo: {
    body: 0.3, // how close you can get to fences
    reach: { home: 3.4, keeper: 3.4 }, // how close to a fence or the zookeeper the button shows
    ahead: 0.35, // and how much she has to look that way: 1 is straight at it
    click: { far: 30, keeper: 0.5, sign: 0.75 }, // how close to the middle of something a click has to be
    bubble: 0.35, // what people say floats this far over their head
    welcome: 7, // seconds
    hears: 9, // meters
    turnTo: 5, // how quickly she turns to someone when they talk
    picture: { size: 520, space: 1.22, tilt: 0.1 }, // on the card: pixels, room around the animal, and how much from above
    animals: {
      speed: { penguin: 0.42, otter: 0.5, redPanda: 0.55, fox: 0.95, monkey: 0.7, sloth: 0.035, seal: 0.36, flamingo: 0.4, deer: 0.62, owl: 2.1, tiger: 0.72, parrot: 2.5 }, // walking, meters per second. For the sloth, along its branch. Owls and parrots fly
      act: { swim: 0.85, slide: 2.3, float: 0.13, nap: 0 } as Record<string, number>, // moving while they do something, meters per second
      step: { penguin: 0.34, otter: 0.6, redPanda: 0.72, fox: 0.95, monkey: 0.8, sloth: 0.5, seal: 0.4, flamingo: 0.75, deer: 1.05, owl: 1, tiger: 0.85, parrot: 1 }, // meters for a left and a right step
      swing: { penguin: 0.55, otter: 0.3, redPanda: 0.5, fox: 0.55, monkey: 0.55, sloth: 0.1, seal: 0.35, flamingo: 0.32, deer: 0.45, owl: 0, tiger: 0.5, parrot: 0 }, // how far their legs go, in radians
      waddle: { penguin: 0.13, otter: 0, redPanda: 0.035, fox: 0.015, monkey: 0.04, sloth: 0, seal: 0.07, flamingo: 0.015, deer: 0.012, owl: 0, tiger: 0.02, parrot: 0 },
      gap: 1.05, // they stay this far behind the one in front
      roomy: { seal: 1.35, deer: 1.5, tiger: 1.9 } as Record<string, number>, // and long animals this many times further
      stop: 0.7, // how often they stop to do something when nobody else is
      again: 9, // seconds before the same one stops again
      rest: { every: [7, 16], seconds: [1.5, 4] }, // standing still for a moment
      hop: { seconds: 0.5, perMeter: 0.13, height: 0.4 },
      ease: 6, // how quickly they speed up
      turnEase: 6,
      poseEase: 6, // how quickly they lie down and get up
      notice: 9, // they look at her when she is this close
      head: { most: 0.9, floating: 1.5, sloth: 1.75, owl: 2.7, ease: 3 }, // how far they turn their heads, in radians. Sloths and owls can look behind them
      breath: { speed: 1.7, size: 0.018 },
      sway: { speed: 2.3, wide: 0.5 }, // on the swing
      paddle: { speed: 7, wide: 0.45 },
      flap: { speed: 11, wide: 0.6 }, // wings
      bob: { speed: 1.6, height: 0.018 }, // in the water
      pounce: { seconds: 0.75, height: 0.42, wait: 0.7 }, // fox jumps, and how long it waits between them
      wag: { speed: 1.9, wide: 0.16 },
    },
  },

  // ---------- New York ----------
  city: {
    camera: { fov: 1.02, far: 4.6, closest: 1.1, height: 1.22, pitch: 0.02, min: -1.05, max: 0.8, ease: 6, follow: 0.9, followClick: 2.4, wait: 1.6 }, // like `town.camera`, but it looks up further, at the tops of the towers
    light: {
      sun: { from: [-0.42, 0.8, 0.5] as Vec3, color: '#FFF0D2', strength: 2.5, softness: 1.6, mapSize: 4096, away: 130, around: 42, lift: 0.09 }, // `away` has to be more than the tallest tower is high
      fill: { sky: '#D3E2F8', ground: '#DCCFC6', strength: 2.35 },
    },
    haze: { color: '#C4E0F4', near: 45, far: 240 },
    night: {
      seconds: 3, // how long it takes to get dark, or light again
      light: { sun: { color: '#A9BCFF', strength: 0.75 }, fill: { sky: '#8C9AE6', ground: '#7A6AA8', strength: 1.5 } }, // the moon, and the glow of the city
      haze: '#4A4790',
      sky: { brightness: 1, zenith: '#141B4D', horizon: '#7A5AA6', zenithFrom: 0.8, zenithTo: 1.5, zenithMix: 0.2, horizonTo: 0.25, horizonMix: 0.5 },
      windows: 1.15, // how bright lit windows are
      lamps: 3.2, // street lights and everything else that glows shine this many times brighter than by day
      outside: '#5B62A8', // seen from the penthouse with the lights on, everything out there gets this much darker
      tower: { bright: 1.5, wall: 0.3, view: { pos: [2.2, 13, 24] as Vec3, pitch: 0.29, fov: 1.02, across: 0.3 } }, // how bright its lights are, how much of that falls on the wall around them, and where you stand while you choose
      after: { at: [2, 40] as [number, number], pitch: 0.24 }, // where she stands when she has just lit it, and how far she looks up
    },
    sky: { turn: 0.85, brightness: 1, zenith: '#3F93E4', horizon: '#D6EFFD', zenithFrom: 0.8, zenithTo: 1.5, zenithMix: 0.2, horizonTo: 0.3, horizonMix: 0.5 },
    far: 270, // how far you can see, in meters
    ground: 210, // how far the ground goes on
    skyline: { from: 120, to: 185 }, // the towers all around that you can't walk to: how far they go, sideways and to the north and south
    skating: {
      speed: 6.4, // meters per second
      strokes: { seconds: 1.05, first: 0.62, push: 0.45, force: 2.6 }, // how long one push and glide takes, how long her first ones take, how much of it is the push, and how strong it is
      slide: 0.1, coast: 0.24, // how quickly the ice slows her down while she skates, and after she lets go
      stop: 5, // how quickly she can slow down, in meters per second, every second
      grip: 5.5, pivot: 4.2, steer: 3.2, // how hard an edge can pull her around a curve, how quickly she turns when she is slow, and how soon she takes the curve
      lean: 6, // how quickly she leans from one edge to the other
      sharp: 0.2, // how much of her speed is left for a very sharp turn
      least: 2.6, // she is at least this fast for a jump or a long glide
      near: 0.35, arrive: 1.1, // this close to where you clicked is there, and how early she slows down for it
      reach: 45, // how far away you can click
      boards: { ahead: 0.7, turn: 6, keep: 0.5 }, // she never glides closer to them than `keep`; and how many seconds before the boards she starts to curve along them
      gravity: 8.6, // for jumps, and for how far she leans in a curve
      ice: 0.107, // how high the ice is
      full: 1.6, // from this speed on she stands like somebody who glides
      cross: { from: 0.13, full: 0.26, ease: 5 }, // from leaning this far on she crosses her feet, in radians, and how quickly she starts to
      weave: { turn: 0.16, lean: 0.07 }, // with each stroke she goes a little to one side
      blend: 0.3, // seconds from skating into a trick and back
      tricks: {
        spins: { spin: { ready: 0.55, seconds: 2.7, turns: 7.5 }, sit: { ready: 0.55, seconds: 2.7, turns: 5.5 }, camel: { ready: 0.55, seconds: 2.7, turns: 4.5 } },
        jumps: { jump: { ready: 0.45, high: 0.5, turns: 0.5 }, axel: { ready: 0.52, high: 0.82, turns: 1.5 }, split: { ready: 0.45, high: 0.68, turns: 0.5 } },
        glides: { pose: { ready: 0.7, seconds: 1.9, out: 0.6, curve: 0.22 }, eagle: { ready: 0.7, seconds: 2, out: 0.6, curve: 0.5 } }, // `curve` in radians per second
      },
      whirl: { slow: 0.4, pull: [0.2, 0.55], open: 0.84, stop: 4.5 }, // how slow a spin is with her arms out, when she pulls them in, when she opens them, and how quickly she stops gliding for it
      landing: { hold: 0.75, turn: 0.45, sink: 0.14, least: 1.6, keep: 0.6 }, // she glides backward, turns to the front, and how fast she still is
      start: 4.5, // this many meters inside the gate she starts
      friends: { look: 4.2, side: 1.5, back: 0.35, trick: [7, 16] as [number, number], clear: 3.5 }, // the other skaters: how far ahead they look for others, how much they go around them, how quickly they go back to their lane, seconds between their tricks, and how much room they want for one
      bump: { near: 0.62, least: 0.4, moving: 1.2 }, // this close is a bump. They fall if they come together faster than `least` or she skates faster than `moving`; otherwise they only push each other away softly
      fall: {
        drop: [0.42, 0.78] as [number, number], still: 2.0, end: 3.6, safe: 1.5, // seconds: when her feet slip away and when she lands, when she stops sliding, when she is up again, and how long after that nobody can make her fall
        push: 2.2, slow: 1.1, // how fast they slide apart, and how quickly the ice stops them
        hop: { first: 0.28, then: 0.1, again: 0.26 }, // how high she flies, how high she bounces, and for how long
        turns: { bottom: 2, belly: 1 }, // she spins like a turtle on its back
        scramble: { speed: 26, legs: 0.85, arms: 1.3 }, // before that her legs run without getting anywhere
        dizzy: { from: 1.95, to: 3.0, speed: 4.5, sway: 0.13, over: 0.42 }, // when the stars are there, how fast they go around, how much she sways, and how high over her neck they are
        says: 4.6,
      },
      lines: { tiles: [4, 2] as [number, number], perMeter: 56, y: 0.112, wide: 0.028, step: 0.1, color: '#7FB0D6', fade: { every: 1.5, much: 0.04 }, night: 0.5 },
      follow: 1.5, // how quickly the camera swings around behind her
    },
    zamboni: {
      speed: { top: 7, back: 2.6, up: 4.5, brake: 9 }, // meters per second, forward and backward, and how quickly it goes faster and slower
      turn: { most: 1.7, gain: 3.2, keep: 0.22, wheels: 0.55 }, // how quickly it can turn, how soon it turns to where she wants to go, how much of its speed is left in the sharpest turn, and how far its wheels turn
      body: { r: 1.4, axle: 1.22 }, // two circles that stay between the boards, this big and this far from its middle
      over: 3.4, // it drives this far past a dirty spot that you clicked, as it cleans with its back
      close: { far: 5.5, aim: 0.35, away: 5.5 }, // a dirty spot this close, and not straight ahead (in radians): it first drives this far away from it, and then over it in a straight line
      along: { near: 4.6, before: 4 }, // a dirty spot this close to the boards: it follows them, from this far before the spot to as far past it
      thinAfter: 3.4, // a strip that is too thin to drive back for only disappears once the Zamboni is this far away
      square: 0.5, // the ice is counted in squares this big, in meters
      lastBits: 0.15, // when less than this is dirty, a ring in the little picture shows where
      gate: { wide: 4.4, inside: 6.8 }, // the gate in the boards, and how far from its spot it is all the way on the ice
      park: { near: 1.1, help: 13, ease: 3.2 }, // this close it is parked, from here on it finds the gate by itself, and how quickly it does the last bit
      arrive: { near: 0.9, slow: 3 }, // this close to where you clicked is there, and how early it slows down for it
      reach: 60, // how far away you can click
      mat: 0.035, // how high its parking spot is
      camera: { fov: 1.0, far: 8.6, closest: 3, height: 2.5, pitch: -0.36, min: -1.05, max: 0.32, ease: 6, follow: 0.9, followClick: 2.4, wait: 1.6 },
      doors: { open: 1.75, ease: 2.6 }, // how far the gate opens, in radians, and how quickly
      hands: 1.25, // how far her arms reach forward to the steering wheel, in radians
      arrow: { high: 2.9, hop: 0.28, speed: 4.2, away: 4.5 }, // over the gate and its parking spot, but never this close to the Zamboni itself
      waiting: [[-2.7, -13.75], [2.7, -13.75], [3.7, -13.75]] as [number, number][], // where the other skaters wait, from the middle of the rink
      sheet: { perMeter: 18, y: 0.115, scratches: 700, snow: 'rgba(226,232,242,.88)', wet: 'rgba(84,180,238,.46)' },
    },
    fans: { full: 0.62, groups: 5, clap: 2.6, hop: 0.13, beat: 9 }, // the people in the stands: how many seats are taken, in how many groups they jump up, for how many seconds they cheer, how high and how fast
    traffic: {
      speed: 6.2, corner: 3.4, // meters per second, and around a corner
      turn: 4.2, // how wide they go around a corner, in meters
      speedUp: 2.6, brake: 7, // how quickly they go faster and slower
      gap: 1.6, // they stop this far behind the car in front
      line: 1.2, // and this far before a crossing where somebody walks
      nearCrossing: 1.2, // somebody this close to a crossing is about to walk
      wait: { ahead: 0.95, room: 0.35 }, // people wait when a car is this close in front of them, with this much room around it
      person: 1.1, // they never come closer than this to anybody in front of them
      side: 0.55, // people this far beside a car are not in its way
      look: 14, // how far ahead they look
    },
    pigeons: {
      size: 1.25,
      shy: 1.9, // they fly up when she comes this close
      fly: { seconds: 1.5, high: 1.9, flap: 26 },
      walk: { every: [1.6, 5], far: 0.7, speed: 0.55 }, // now and then they walk a little way
      peck: { every: 2.6, deep: 0.75 },
    },
  },
  fashion: {
    light: { sun: { from: [0.3, 0.8, 0.55] as Vec3, color: '#FFF1DC', strength: 1.7, softness: 2.5, mapSize: 2048 }, fill: { sky: '#F6E6F2', ground: '#EBC9D6', strength: 2.0 } },
    spots: [[-1.35, -5.0], [0, -5.0], [1.35, -5.0]] as [number, number][], // where the models wait while she dresses them
    designer: { at: [-2.75, -4.9] as [number, number], show: [-3.0, -5.4] as [number, number], panda: [2.75, 0.42, -5.2] as Vec3, pandaTurn: -0.35 },
    guests: { x: 2.55, from: -2.6, apart: 1.12, sit: { kid: 0, grown: 0 } }, // how far from the middle they sit, where the first ones are, and how much room each has
    views: {
      talk: { pos: [-0.75, 1.75, -0.9] as Vec3, yaw: 0.05, pitch: -0.03, fov: 0.95 },
      show: { pos: [2.1, 1.75, 7.6] as Vec3, fov: 0.72 },
    },
    show: {
      speed: 1.75, // meters per second
      pose: 1.9, turn: 0.55, // seconds at the end of the runway, and how many of those she needs to turn around
      aside: 0.55, // how far from the middle they walk, to pass each other
      from: -7.3, to: 3.3, // from the curtain to the end of the runway
      wait: 0.6, // seconds after the last one is back
      follow: 3.5, // how quickly the camera turns after them
      step: { long: 1.25, swing: 0.5, runSwing: 0.5, arms: 0.7, bounce: 0.03, sway: 0.05 },
    },
    photo: { view: { pos: [0, 1.6, -0.75] as Vec3, yaw: 0, pitch: -0.05, fov: 0.86 }, at: [[-1.05, -4.75], [0, -4.6], [1.05, -4.75], [2.1, -4.85]] as [number, number][], designer: [-2.15, -5.1] as [number, number], panda: [2.95, -4.7] as [number, number] }, // the three models, and then her
  },
  bus: {
    speed: 15, // meters per second
    ease: 3.4, // seconds to start and to stop
    eye: 1.02, // how high she looks out from over her seat
    sway: { wide: 0.012, speed: 1.3 },
    fade: 1.1, // the screen covers this many seconds before the end
    far: 420,
    haze: { near: 120, far: 400 },
  },
  penthouse: {
    light: {
      sun: { from: [-0.5, 0.62, 0.42] as Vec3, color: '#FFF0D8', strength: 1.25, softness: 3, mapSize: 2048 },
      fill: { sky: '#EEF3FF', ground: '#F6EEE8', strength: 2.2 },
    },
    night: { sun: { color: '#FFD9A8', strength: 0.75 }, fill: { sky: '#D9D3F4', ground: '#EBD6CF', strength: 1.75 } },
    glass: 0.14, // how much you see of the glass itself
    far: 330,
    haze: { near: 90, far: 300 },
  },

  // ---------- your panda ----------
  panda: {
    size: 0.96, // 1 is 0.9 m tall on all fours and 1.1 m sitting; she is 1.5
    step: { long: 0.95, swing: 0.55, bounce: 0.03, waddle: 0.05 }, // `long` is meters for a left and a right step
    walk: 1.7, // pottering around the house, meters per second
    hurry: 3.4, // from its bed to her in the morning, meters per second
    catchUp: 5, // how hard it hurries when it is behind: higher is closer
    fastest: 9,
    lost: 4.5, // further behind than this, it walks exactly in her steps
    ease: 8, // how quickly it speeds up
    turnEase: 9,
    poseEase: 7, // how quickly it sits, lies down and gets up
    hop: { seconds: 0.45, height: 0.3 }, // onto its bed or a rock
    back: 0.35, // in town it walks this far behind her
    beside: 0.95, // and this far to her side
    near: 2.9, // in first person it stops this far from her, where she can see it
    aside: 0.52, // radians from the middle of her view
    again: 2.2, // she has to walk this far before it moves again
    room: 0.8, // it steps aside when she comes closer than this
    sitAfter: 2.5, // seconds standing still before it sits down
    cuddle: 2.6, // seconds
    eat: 6.5,
    use: [7, 14], // seconds with something it likes
    rest: [2, 5], // seconds between things to do
    chew: { speed: 11, nod: 0.05 },
    breath: { speed: 2.2, size: 0.012, asleep: 0.03 },
    floats: { every: 0.55, seconds: 1.7, rise: 0.75 }, // hearts and Zs
    goHome: { seconds: 3, shrink: 0.35 }, // how long you see it leave
    hide: 0.45, // too close to the camera to draw
  },

  // ---------- making your character ----------
  maker: {
    fov: 0.7, // radians
    frames: { head: { y: 1.12, far: 1.75 }, body: { y: 0.72, far: 2.6 }, feet: { y: 0.3, far: 1.6 }, panda: { y: 0.6, far: 2.1 } }, // height to look at, and how far away
    above: 0.06, // how much the camera looks down
    across: 0.3, // where she stands, from the left edge (0) to the right edge (1)
    ease: 6, // how quickly the camera moves between them
    cheer: 1.3, // seconds she celebrates after a surprise
    spin: 0.012, // radians per pixel dragged
    hop: { seconds: 0.35, size: 0.05 }, // the little bounce after each choice
    portrait: { size: 176, big: 400, head: { y: 1.2, high: 0.94, turn: 0.4 }, face: { y: 1.1, high: 0.52, turn: 0.22 }, body: { y: 0.58, high: 0.84, turn: 0.32 }, feet: { y: 0.18, high: 0.5, turn: 0.5 }, panda: { y: 0.53, high: 1.25, turn: 0.45 }, pandaFace: { y: 0.83, high: 0.7, turn: 0.2 } }, // pictures on the buttons: pixels, then the middle and height in meters and how far she is turned
  },

  // ---------- happiness ----------
  happiness: { perWish: 17, perExtra: 8, extraMax: 32, perPartial: 3, partialMax: 3, done: 100, cheerful: 45 },
  speechSeconds: 6,

  // ---------- sound ----------
  sound: {
    volume: 1,
    tap: 0.6, // the button tap is heard the most, so it is quieter than everything else
    vary: 0.03, // how much higher or lower the same sound can be each time
    again: 0.09, // seconds before the same sound can start again
    size: { middle: 1.2, pitch: 0.18, loud: 0.2 }, // things of `middle` meters sound like the recording; smaller ones are higher and quieter
    far: 0.06, // how quickly it gets quieter with each meter
    side: 0.6, // how far left and right things can sound, up to 1
    echo: { loud: 0.22, seconds: 0.45, dull: 0.25, fade: 4 },
    notes: { apart: 0.11, loud: 0.85 }, // little tunes: seconds between notes
    steps: { loud: 0.06, every: 2 }, // footsteps. In town her legs go so fast that only every other step is heard; indoors and at a party you hear one each time the view bobs
    fireworks: { first: 0.6, later: 0.21, near: 34, reach: 85 }, // how loud a firework's first burst is, and the ones after it. They burst high up, so within `near` meters is right under them, and from `reach` meters on you don't hear them
    around: { // what you hear around you outdoors. Each `loud` is how loud it gets at most, `near` is how close that is, and `reach` is how many meters away you stop hearing it
      birds: { loud: 0.1, near: 2.5, reach: 15, zoo: { near: 6, reach: 16 } }, // in the trees that have birds in them, and at the parrots in the zoo. Nowhere else
      ducks: { loud: 0.13, near: 4, reach: 24, wait: [4, 12], laugh: 0.14 }, // a quack every so many seconds, and how often it is the long laugh instead
      murmur: { loud: 0.1, near: 0, reach: 30, outside: 0.55 }, // guests at the party: silent at first, and more of them the happier the client is
      zamboni: { loud: 0.32, idle: 0.25, wheels: 0.4, rate: [0.72, 1.08] }, // its soft electric motor, only while she drives it: how loud at full speed, what part of that is left when it stands still, how loud its wheels are, and how low and high the motor sounds, from standing still to full speed
      fade: 0.25, // seconds, so nothing starts or stops suddenly
    },
    wishAfter: 0.12, // seconds between putting something down and the tune for a wish
  },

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

  // ---------- what things are made of ----------
  rich: {
    // `size` is how many meters one picture covers, across and along. `bump` is how deep it looks, `tone` how much darker and lighter it gets, `rough` goes from 0 (a mirror) to 1 (chalk), and `metal` from 0 to 1.
    materials: {
      paint: { pattern: 'soft', size: [0.9, 0.9], bump: 0.12, tone: 0.14, rough: 0.5, metal: 0 },
      ice: { pattern: 'marble', size: [7, 7], bump: 0.05, tone: 0.1, rough: 0.12, metal: 0.05 },
      plaster: { pattern: 'soft', size: [1.3, 1.3], bump: 0.08, tone: 0.035, rough: 0.8, metal: 0 }, // ceilings and the wood around doors, which is painted
      gloss: { pattern: 'soft', size: [0.9, 0.9], bump: 0.06, tone: 0.08, rough: 0.26, metal: 0 },
      metal: { pattern: 'soft', size: [0.5, 0.5], bump: 0.12, tone: 0.2, rough: 0.34, metal: 0.55 },
      glass: { pattern: 'soft', size: [2, 2], bump: 0.03, tone: 0.06, rough: 0.12, metal: 0.25 },
      wood: { pattern: 'grain', size: [0.5, 1.5], bump: 0.55, tone: 1, rough: 0.66, metal: 0 },
      siding: { pattern: 'boards', size: [1.8, 1], bump: 1, tone: 0.9, rough: 0.7, metal: 0 },
      tile: { pattern: 'tiles', size: [0.92, 0.42], bump: 1, tone: 1, rough: 0.68, metal: 0 },
      clay: { pattern: 'soft', size: [0.45, 0.45], bump: 0.3, tone: 0.34, rough: 0.72, metal: 0 }, // roof tiles and pots, whose shapes are real
      stone: { pattern: 'pitted', size: [1.1, 1.1], bump: 0.7, tone: 0.8, rough: 0.88, metal: 0 },
      leaf: { pattern: 'leaves', size: [0.8, 0.8], bump: 0.85, tone: 1, rough: 0.62, metal: 0 },
      foliage: { pattern: 'soft', size: [0.3, 0.3], bump: 0.1, tone: 0.12, rough: 0.6, metal: 0 }, // single leaves
      petal: { pattern: 'soft', size: [0.2, 0.2], bump: 0.25, tone: 0.3, rough: 0.7, metal: 0 },
      cloth: { pattern: 'weave', size: [0.16, 0.16], bump: 0.4, tone: 0.5, rough: 0.92, metal: 0, fuzz: 0.16 },
      denim: { pattern: 'weave', size: [0.2, 0.2], bump: 0.6, tone: 1, rough: 0.9, metal: 0 },
      leather: { pattern: 'soft', size: [0.12, 0.12], bump: 0.25, tone: 0.25, rough: 0.42, metal: 0 },
      hair: { pattern: 'strands', size: [0.5, 0.6], bump: 0.75, tone: 1, rough: 0.46, metal: 0 },
      skin: { pattern: 'soft', size: [0.3, 0.3], bump: 0.03, tone: 0.04, rough: 0.58, metal: 0, fuzz: 0.12 },
      fur: { pattern: 'fur', size: [0.24, 0.24], bump: 0.6, tone: 0.75, rough: 0.95, metal: 0, fuzz: 0.5 }, // `fuzz` is soft light around the edge
      knit: { pattern: 'knit', size: [0.15, 0.15], bump: 0.6, tone: 0.6, rough: 0.95, metal: 0, fuzz: 0.3 },
      velvet: { pattern: 'soft', size: [0.3, 0.3], bump: 0.15, tone: 0.3, rough: 0.95, metal: 0, fuzz: 0.4 }, // sofas and cushions
      turf: { pattern: 'fur', size: [0.5, 0.5], bump: 0.7, tone: 0.8, rough: 0.95, metal: 0 }, // short grass, seen from above
      ashlar: { pattern: 'ashlar', size: [2.6, 1.8], bump: 0.9, tone: 0.9, rough: 0.9, metal: 0 }, // walls of large stones
      brick: { pattern: 'brick', size: [1, 0.6], bump: 1, tone: 1, rough: 0.9, metal: 0 },
      planks: { pattern: 'planks', size: [1.1, 2.2], bump: 0.6, tone: 1, rough: 0.5, metal: 0 }, // floors
      marble: { pattern: 'marble', size: [2.4, 2.4], bump: 0.04, tone: 0.9, rough: 0.22, metal: 0 },
      steel: { pattern: 'soft', size: [0.7, 0.7], bump: 0.04, tone: 0.1, rough: 0.24, metal: 0.7 },
    },
    plain: { rough: 0.62, metal: 0 }, // everything that has no material yet
    pictures: { size: 512, steep: { soft: 3, grain: 2.6, boards: 7, tiles: 14, pitted: 5, leaves: 9, weave: 1.6, strands: 4, fur: 2.2, knit: 3, brick: 5, ashlar: 5, planks: 3, marble: 1 } }, // pixels, and how steep the slopes are
    leaves: { count: 460, long: 0.16, wide: 0.66 }, // in one picture, which is 1 long
    foliage: {
      near: 360, // things with leaves larger than this on the screen, in pixels, get all of them
      bush: { cover: 1.15, long: 0.38, most: 0.3, least: 0.12, wide: 0.62 }, // how many times the leaves cover a bush, how long they are for how big it is, in meters at most and at least, and how wide
      clump: { under: 0.19, over: 0.04, leaves: 15, long: 1.75, wide: 0.34 }, // smaller ones are a few long leaves from the middle
      far: { part: 0.3, big: 1.65 }, // far away: fewer of them, but larger
      core: 0.5, vary: 0.17, // how dark it is between the leaves, and how different they are
    },
    fur: { near: 170, long: 0.17, most: 0.03, least: 0.006, gap: 0.62, wide: 0.42, lift: 0.24, vary: 0.1 }, // tufts, for what is larger than `near` on the screen, in pixels: how long for how big the shape is, in meters at most and at least, then for how long they are: how far apart, how wide and how far they stand up. `vary` is how different they are
    turf: { perMeter: 16, blades: 4, long: 0.11 }, // the grass where zoo animals live: clumps on a square meter, and meters
    finer: 1.5, // people and animals are this much rounder close by than in the look from before
    walls: { size: 1024, steep: 3.2, stains: 0.16 }, // the tall buildings of New York: pixels for 4 windows, how deep they are, and how much the rain has darkened them
    papers: { // wallpapers and floors
      sharp: 1024, // pixels at least
      kinds: { // how deep the lines between boards or tiles are, how far what is printed on them sticks out, fine bumps, how rough, and how strong all of that is
        wood: { groove: 0.5, raised: 0, fine: 0.06, rough: 0.46, steep: 2.2 }, tile: { groove: 0.7, raised: 0, fine: 0.015, rough: 0.28, steep: 2.6 }, polished: { groove: 0.1, raised: 0, fine: 0.004, rough: 0.27, steep: 1 },
        stone: { groove: 0.7, raised: 0, fine: 0.16, rough: 0.8, steep: 3 }, brick: { groove: 0.8, raised: 0, fine: 0.22, rough: 0.9, steep: 3 }, panel: { groove: 0.8, raised: 0, fine: 0.02, rough: 0.55, steep: 3.4 },
        carpet: { groove: 0, raised: 0.12, fine: 0.7, rough: 0.97, steep: 2.4 }, sand: { groove: 0.1, raised: 0, fine: 0.3, rough: 0.95, steep: 2 }, print: { groove: 0, raised: 0.14, fine: 0.09, rough: 0.8, steep: 1.6 }, picture: { groove: 0, raised: 0, fine: 0.09, rough: 0.8, steep: 1.4 },
      },
    },
    seam: { thick: 0.0075, shade: 0.86 }, // the piping around cushions
    city: { sun: 0.94, fill: 0.62 }, // times the light of New York, whose stones are pale
    fallen: { long: 0.13, tree: { reach: 4.2, many: 12 }, apart: 7, many: 5 }, // leaves on the ground: meters, around each tree, and little groups this far apart on the sidewalks
    curb: { city: 150, long: 0.92, gap: 0.035, wide: 0.25, high: 0.05 }, // meters
    grass: { reach: 15, chunk: 5, perMeter: 20, high: [0.06, 0.26], clear: 0.3, touch: 0.5, root: '#5C8539', tip: '#A3B95A' }, // blades around her: how far, in squares of how many meters, tufts on each square meter, how high, how far from paths, and what part of it a phone gets
    wild: { reach: 30, each: 14 }, // daisies and clover: how far, and how many spots in each square
    clouds: { evening: '#FFDDB4', day: '#FFFFFF', much: 0.9, count: 11, rough: 1.1 }, // `rough` is how ragged the edges are
    ground: { size: 1024, grassTile: 4.5, patches: { size: 0.17, much: 0.3 } }, // pixels, meters of grass in one picture, and how large and strong the lighter and darker patches are that hide that it repeats
    light: { sun: 1.5, fill: 0.68, softness: 1.5, pale: 0.42 }, // times what each place has in the look from before. `pale` is how far the colors of the light go towards white, because tone and shine need more than one color to show
    around: { strength: 0.42, sky: '#A9B2E6', horizon: '#FFD9AE', ground: '#8E7B5E' }, // what shiny things reflect
    exposure: 1.12,
  },

  // ---------- drawing less, so phones stay cool ----------
  frames: { most: 30, menus: 30 }, // drawn each second at most: while you play, and while a menu, a card or the character maker is open
  detail: {
    small: 150, // things smaller than this on the screen, in pixels, are drawn with fewer triangles
    crowded: { store: 680, bus: 420 }, // the same for large things full of small parts: the furniture in the store's windows, and the bus with its seats
    line: 0.3, // outlines thinner than this, in pixels, are left out
    back: 1.1, // it has to be this many times larger before the detail comes back, so nothing flickers in between
    worth: { triangles: 150, left: 0.8 }, // models with fewer triangles than this, or that keep more than this part of them, only have the detailed version
  },
  shadows: { perSecond: 30, fast: { moved: 0.03, within: 15 } }, // how often shadows are drawn again. When something closer than `within` meters has moved further than `moved` since then, it is right away: a shadow that is late makes stripes on whoever is moving
};
