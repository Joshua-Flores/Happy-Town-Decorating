import type { Vec3 } from '../engine/math';
import type { ZooBuild } from '../models/zooThings';
import type { SignPicture } from '../models/labels';
import type { Town } from './types';
import { zooVisitors } from './zooVisitors';

export type AnimalId = 'penguin' | 'otter' | 'seal' | 'flamingo' | 'redPanda' | 'fox' | 'deer' | 'owl' | 'monkey' | 'sloth' | 'tiger' | 'parrot';
/** `swing` and `hang` are from something above them. `tall` is as big as they can be: up on the back legs, or with their wings out. Owls and parrots fly when they `walk`. */
export type AnimalPose = 'walk' | 'sit' | 'sleep' | 'swim' | 'slide' | 'float' | 'tall' | 'pounce' | 'swing' | 'hang' | 'nap' | 'graze' | 'oneLeg';

type Spot = [number, number];
/** Something animals stop to do. They hop from the trail to the first point of `path`, and back when they are done. */
export interface Stop {
  /** Where they leave the trail: the closest spot to this. */
  from: Spot;
  /** One point to stay at, or a way to go. `round` keeps going around it. */
  path: Vec3[];
  round?: true;
  pose: AnimalPose;
  /** Leave it out for something that is done when they get to the end of the path. */
  seconds?: [number, number];
  /** Which way they face when they stay in one place, in radians. 0 is towards the visitors. */
  facing?: number;
  /** How many can do it at once. Leave it out for 1. */
  room?: number;
}
/** Going around the same path all day, one thing after the other. For animals that never walk. */
export interface Round { path: Vec3[]; /** Where it starts, from 0 to 1. */ start: number; does: { pose: AnimalPose; seconds: [number, number] }[]; /** Always faces this way, also when it goes back. */ facing?: number }

/** Where one kind of animal lives. Positions are from its middle, with +z towards the visitors and +x to their right. */
export interface AnimalHome {
  animal: AnimalId;
  /** On the sign and the card. */
  name: string;
  /** In the middle of a sentence: "Look at the penguins". */
  many: string;
  facts: [string, ...string[]];
  /** Which way it is from the middle of the zoo, in degrees. 0 is the way in, and 90 is to the right of it on the map (east). */
  way: number;
  /** You hear birds here. */
  birds?: true;
  /** It stands inside the big path, and not around it. */
  inside?: true;
  floor: string;
  fence: string;
  pool?: { at: Spot; half: Spot };
  things: { build: ZooBuild; at: Spot; turn?: number; scale?: number }[];
  /** The animals walk around this, all in the same direction. */
  trail?: Spot[];
  /** How high the trail is, in meters. Below 0 is wading through water, and above 1 is flying. */
  trailAt?: number;
  stops?: Stop[];
  /** Everyone who lives here. `round` is for animals that never walk. */
  who: { size: number; /** The other kind there is of this animal: a young one, a deer without antlers, a snowy owl or a blue parrot. */ other?: true; round?: Round }[];
}

export interface Zoo {
  name: string;
  /** In dollars, each time she goes in. */
  ticket: number;
  start: { at: Spot; yaw: number; pitch: number };
  /** How far from the middle you can walk. */
  r: number;
  exit: { z: number; wide: number; high: number };
  /** How far from the middle the homes are, around the path and inside it, and half their size: along the path, and away from it. */
  homesAt: number;
  insideAt: number;
  homeHalf: Spot;
  /** Where the sign with the name stands, seen from the middle of the home. */
  signAt: Spot;
  homes: AnimalHome[];
  roads: Town['roads'];
  plazas: Town['plazas'];
  things: { build: ZooBuild; at: Spot; turn?: number; scale?: number }[];
  signs: Town['signs'];
  keeper: {
    name: string;
    at: Spot;
    says: {
      /** At the gate in town. */
      ticket: string;
      again: string;
      short: string;
      /** When you come in. */
      welcome: string;
      /** When you talk to them inside, one after the other. */
      more: [string, ...string[]];
    };
  };
  visitors: Town['people'];
}

/** Points around an oval. */
const oval = ([x, z]: Spot, [w, d]: Spot, y: number, from = 0, n = 20): Vec3[] => Array.from({ length: n }, (_, i) => { const a = from + (i / n) * Math.PI * 2; return [x + Math.cos(a) * w, y, z + Math.sin(a) * d]; });
const RING = 19, TICKET = 10;
const ring = (side: 1 | -1, r = RING): Spot[] => Array.from({ length: 13 }, (_, i) => { const a = (i / 12) * Math.PI; return [side * Math.sin(a) * r, Math.cos(a) * r]; });
const toHome = (degrees: number): Spot => { const a = (degrees * Math.PI) / 180; return [Math.sin(a) * 20, Math.cos(a) * 20]; };
const sign = (text: string, picture: SignPicture, degrees: number) => ({ text, picture, toward: toHome(degrees) });

/** A sloth that goes along a branch and back again. */
const branch = (from: number, to: number, y: number, z: number, start: number): Round => ({ path: [[from, y, z], [to, y, z]], start, facing: Math.PI / 2, does: [{ pose: 'hang', seconds: [16, 28] }, { pose: 'nap', seconds: [8, 15] }] });

/** Something at this many degrees and meters from the middle. */
const around = (build: ZooBuild, degrees: number, far: number, scale: number): Zoo['things'][number] => { const a = (degrees * Math.PI) / 180; return { build, at: [Math.sin(a) * far, Math.cos(a) * far], turn: degrees, scale }; };

export const zoo: Zoo = {
  name: 'Happy Town Zoo',
  ticket: TICKET,
  start: { at: [0, 28.4], yaw: 0, pitch: -0.03 },
  r: 30.2,
  exit: { z: 30.6, wide: 3.4, high: 3 },
  homesAt: 26.4,
  insideAt: 11.5,
  homeHalf: [7.2, 5.3],
  signAt: [3.4, 5.25],
  homes: [
    // ---------- water ----------
    {
      animal: 'penguin', name: 'Penguins', many: 'penguins', way: 25, floor: '#E3EFF7', fence: '#8FC1DE',
      facts: [
        'Penguins can’t fly, but they are great swimmers. They use their wings like flippers.',
        'On snow and ice, penguins lie down on their bellies and slide. It’s faster than walking!',
        'King penguin parents take turns keeping their egg warm. They hold it on top of their feet.',
      ],
      pool: { at: [2.5, 1.1], half: [2.9, 1.9] },
      things: [
        { build: 'iceHill', at: [-3.4, -2.0], turn: 0.9 }, { build: 'iceBlocks', at: [0.6, -3.4], turn: 0.4 }, { build: 'iceBlocks', at: [4.9, -2.7], turn: 2.1, scale: 0.8 }, { build: 'iceBlocks', at: [-6.0, 1.3], turn: 4, scale: 0.55 },
      ],
      trail: [[-0.9, 3.9], [-3.2, 3.3], [-4.9, 1.7], [-5.7, -0.6], [-5.0, -2.9], [-2.9, -4.1], [-0.9, -2.3], [1.4, -1.9], [3.8, -1.7], [5.9, -0.6], [6.2, 1.2], [5.3, 2.9], [2.6, 4.0]],
      stops: [
        { from: [-5.0, -2.9], pose: 'slide', path: [[-3.4, 1.4, -2.0], [-1.45, 0.1, -0.4], [-0.75, 0.0, 0.15], [0.3, -0.13, 0.75], [0.75, -0.13, 1.5], [0.35, -0.13, 2.1]] },
        { from: [5.3, 2.9], pose: 'swim', round: true, seconds: [9, 17], room: 2, path: oval([3.1, 1.1], [1.75, 1.15], 0, 0.6) },
      ],
      who: [{ size: 1.06 }, { size: 1 }, { size: 0.98 }, { size: 1.04 }, { size: 0.66, other: true }, { size: 0.62, other: true }],
    },
    {
      animal: 'otter', name: 'Sea otters', many: 'sea otters', way: 69, floor: '#DCC9A3', fence: '#8FC1DE',
      facts: [
        'Sea otters sometimes hold hands while they sleep, so they don’t float away from each other.',
        'Sea otters use stones as tools. They lie on their backs and crack shells open on their bellies.',
        'No other animal has fur as thick as a sea otter. It keeps them warm in cold water.',
      ],
      pool: { at: [0, 0.5], half: [5.5, 3.6] },
      things: [
        { build: 'rocks', at: [-5.2, -2.6], turn: 0.4 }, { build: 'rocks', at: [5.1, -2.7], turn: 2 }, { build: 'rocks', at: [0.2, -4.1], turn: 1.2, scale: 1.15 }, { build: 'reeds', at: [-3.1, -3.6] }, { build: 'reeds', at: [3.1, -3.7], turn: 2 }, { build: 'reeds', at: [-6.2, 0.9], turn: 1, scale: 0.8 },
      ],
      who: [
        { size: 1.12, round: { path: oval([0, 0.7], [4.3, 2.45], 0), start: 0.18, does: [{ pose: 'float', seconds: [12, 20] }, { pose: 'swim', seconds: [5, 9] }] } },
        { size: 1.04, round: { path: oval([0, 0.7], [4.3, 2.45], 0), start: 0.72, does: [{ pose: 'swim', seconds: [6, 9] }, { pose: 'float', seconds: [10, 18] }] } },
        { size: 1.08, round: { path: oval([0, 0.8], [2.3, 1.1], 0), start: 0.1, does: [{ pose: 'float', seconds: [11, 19] }, { pose: 'swim', seconds: [4, 7] }] } },
        { size: 0.8, round: { path: oval([0, 0.8], [2.3, 1.1], 0), start: 0.6, does: [{ pose: 'swim', seconds: [5, 8] }, { pose: 'float', seconds: [9, 15] }] } },
      ],
    },
    {
      animal: 'seal', name: 'Seals', many: 'seals', way: 113, floor: '#D9D3CE', fence: '#8FC1DE',
      facts: [
        'Seals can hold their breath for a very long time. Some can stay under water for more than an hour!',
        'A baby seal is called a pup. Harp seal pups have fluffy white fur when they are born.',
        'Under its skin, a seal has a thick layer of fat called blubber. It keeps the seal warm in icy water.',
      ],
      pool: { at: [1.2, 0.6], half: [3.6, 2.2] },
      things: [
        { build: 'flatRock', at: [-2.9, -1.0], turn: 0.3 }, { build: 'flatRock', at: [-3.0, 1.55], turn: 2.6, scale: 0.8 }, { build: 'iceBlocks', at: [0.4, -4.1], turn: 0.5, scale: 0.9 }, { build: 'rocks', at: [5.7, -2.3], turn: 2, scale: 0.7 }, { build: 'iceBlocks', at: [-5.9, -2.1], turn: 2.4, scale: 0.6 },
      ],
      trail: [[1, 3.9], [-2, 3.6], [-4.4, 2.6], [-5.5, 0.6], [-5.0, -1.6], [-3.1, -3.3], [-0.5, -2.8], [2.5, -2.7], [4.8, -1.7], [5.9, 0.3], [5.4, 2.4], [3.4, 3.5]],
      stops: [
        { from: [-5.0, -1.6], pose: 'tall', seconds: [9, 18], facing: 0.35, path: [[-2.9, 0.49, -1.0]] },
        { from: [-4.4, 2.6], pose: 'sleep', seconds: [16, 30], facing: 0.9, path: [[-3.0, 0.39, 1.55]] },
        { from: [3.4, 3.5], pose: 'swim', round: true, seconds: [14, 26], room: 2, path: oval([1.2, 0.6], [2.4, 1.25], 0, 0.9) },
      ],
      who: [{ size: 1.2 }, { size: 1.12 }, { size: 1.15 }, { size: 0.74, other: true }, { size: 0.7, other: true }],
    },
    {
      animal: 'flamingo', name: 'Flamingos', many: 'flamingos', way: 90, inside: true, floor: '#E9D2B4', fence: '#8FC1DE',
      facts: [
        'Flamingos turn pink because of their food. The tiny shrimp they eat have a lot of color in them.',
        'Baby flamingos are gray. It takes a few years until they are pink all over.',
        'A flamingo eats with its head upside down!',
      ],
      pool: { at: [0, 0.3], half: [5.3, 3.5] },
      things: [
        { build: 'mudNest', at: [-6.1, -1.0] }, { build: 'mudNest', at: [-5.3, -2.6], turn: 1, scale: 0.9 }, { build: 'mudNest', at: [6.1, -0.9], turn: 2 }, { build: 'reeds', at: [3.6, -3.6], turn: 1 }, { build: 'reeds', at: [-2.2, -4.4], turn: 2 }, { build: 'reeds', at: [6.0, 1.6], turn: 3, scale: 0.7 }, { build: 'rocks', at: [0.8, -4.4], turn: 0.8, scale: 0.6 },
      ],
      trail: [[0, 2.9], [-2.6, 2.4], [-4.2, 0.8], [-3.5, -1.4], [-0.9, -2.3], [2.2, -2.0], [4.1, -0.3], [3.3, 1.9]],
      trailAt: -0.12,
      stops: [
        { from: [0, 2.9], pose: 'graze', seconds: [8, 15], facing: 0.6, path: [[0.3, -0.12, 1.4]] },
        { from: [-4.2, 0.8], pose: 'oneLeg', seconds: [12, 24], facing: 0.9, path: [[-1.9, -0.12, 0.5]] },
        { from: [4.1, -0.3], pose: 'sleep', seconds: [15, 28], facing: -0.8, path: [[1.9, -0.12, 0.1]] },
        { from: [-0.9, -2.3], pose: 'tall', seconds: [3, 6], facing: 0.1, path: [[-0.2, -0.12, -0.6]] },
      ],
      who: [{ size: 1.12 }, { size: 1.05 }, { size: 1.1 }, { size: 1.0 }, { size: 1.08 }, { size: 0.62, other: true }],
    },
    // ---------- forest ----------
    {
      animal: 'redPanda', name: 'Red pandas', many: 'red pandas', way: 157, floor: '#8DB868', fence: '#A06A42',
      facts: [
        'Red pandas are not close family of giant pandas. They have an animal family all of their own.',
        'When a red panda gets a scare, it stands up on its back legs to look bigger.',
        'A red panda can wrap its fluffy tail around itself like a blanket.',
      ],
      things: [
        { build: 'climbingTree', at: [-2.2, -0.9] }, { build: 'logBench', at: [2.7, 0.9], turn: 0.25 }, { build: 'pine', at: [4.6, -2.7], scale: 0.8 }, { build: 'pine', at: [-5.2, -2.6], turn: 1, scale: 0.75 }, { build: 'blossom', at: [1.4, -4.0], turn: 2, scale: 0.7 }, { build: 'ferns', at: [-6.0, 1.0] }, { build: 'ferns', at: [6.0, 0.6], turn: 2 }, { build: 'flowers', at: [-0.2, 1.9], scale: 0.7 },
      ],
      trail: [[0, 3.7], [-2.7, 3.2], [-4.6, 1.6], [-4.5, -0.9], [-2.4, -3.1], [0.3, -2.4], [2.7, -1.2], [4.7, 0.1], [4.6, 2.2], [2.6, 3.4]],
      stops: [
        { from: [-4.5, -0.9], pose: 'sleep', seconds: [16, 30], facing: 0.7, path: [[-2.6, 1.42, -0.45]] },
        { from: [2.6, 3.4], pose: 'sit', seconds: [7, 14], facing: 0, path: [[2.75, 0.44, 1.0]] },
        { from: [0, 3.7], pose: 'tall', seconds: [3.5, 6], facing: 0, path: [[0.3, 0, 3.0]] },
      ],
      who: [{ size: 1.1 }, { size: 1.02 }, { size: 0.82 }],
    },
    {
      animal: 'fox', name: 'Foxes', many: 'foxes', way: 203, floor: '#A9B45E', fence: '#A06A42',
      facts: [
        'A fox hears so well that it can find a mouse under the snow.',
        'Baby foxes are called kits.',
        'A fox uses its big tail to keep its balance, and to stay warm when it sleeps.',
      ],
      things: [
        { build: 'den', at: [-3.4, -1.9], turn: 0.5 }, { build: 'stump', at: [2.9, 0.4] }, { build: 'oak', at: [4.7, -2.5], turn: 1, scale: 0.8 }, { build: 'oak', at: [0.6, -4.1], turn: 3, scale: 0.75 }, { build: 'mushrooms', at: [1.6, -1.4] }, { build: 'mushrooms', at: [-6.0, 0.8], turn: 2 }, { build: 'ferns', at: [-0.7, -2.9], turn: 1 }, { build: 'ferns', at: [6.1, 0.4] },
      ],
      trail: [[-0.4, 3.9], [-3.2, 3.2], [-5.0, 1.9], [-3.3, 1.35], [-0.9, 0.1], [0.9, -2.5], [3.4, -1.5], [5.1, 0.1], [4.7, 2.2], [2.4, 3.6]],
      stops: [
        { from: [-3.3, 1.35], pose: 'sleep', seconds: [14, 26], facing: 0.9, path: [[-2.55, 0.03, -0.45]] },
        { from: [4.7, 2.2], pose: 'sit', seconds: [7, 13], facing: -0.1, path: [[2.9, 0.5, 0.4]] },
        { from: [-0.4, 3.9], pose: 'pounce', seconds: [4, 7], facing: 0.5, path: [[-0.6, 0, 2.2]] },
      ],
      who: [{ size: 1.08 }, { size: 1.02 }, { size: 0.7 }, { size: 0.66 }],
    },
    {
      animal: 'deer', name: 'Deer', many: 'deer', way: 0, inside: true, floor: '#9BBF66', fence: '#A06A42',
      facts: [
        'Most deer lose their antlers every year. Then they grow new ones, and those are often even bigger.',
        'A baby deer is called a fawn. Its white spots help it hide in the forest.',
        'A deer can turn its ears to listen in another direction, without moving its head.',
      ],
      things: [
        { build: 'oak', at: [-5.9, -2.2], scale: 0.8 }, { build: 'oak', at: [5.9, -2.2], turn: 2, scale: 0.75 }, { build: 'blossom', at: [1.6, -4.4], turn: 1, scale: 0.7 }, { build: 'flowers', at: [1.0, -0.9], scale: 0.7 }, { build: 'flowers', at: [-1.4, 1.5], turn: 2, scale: 0.55 }, { build: 'ferns', at: [-6.4, 0.7] }, { build: 'ferns', at: [6.4, 0.6], turn: 2 },
      ],
      trail: [[0, 3.8], [-2.8, 3.2], [-4.9, 1.4], [-4.7, -1.0], [-2.6, -2.8], [0.2, -2.6], [2.9, -2.6], [4.8, -0.9], [4.8, 1.4], [2.7, 3.2]],
      stops: [
        { from: [2.7, 3.2], pose: 'graze', seconds: [8, 16], facing: 0.8, path: [[0.6, 0, 1.75]] },
        { from: [-4.9, 1.4], pose: 'graze', seconds: [8, 16], facing: -0.5, path: [[-2.7, 0, 0.5]] },
        { from: [4.8, 1.4], pose: 'sit', seconds: [14, 26], facing: 0.4, path: [[2.7, 0, 0.6]] },
        { from: [-2.6, -2.8], pose: 'sleep', seconds: [15, 28], facing: 1.0, path: [[-0.7, 0, -0.7]] },
      ],
      who: [{ size: 1.18 }, { size: 1.02, other: true }, { size: 0.98, other: true }, { size: 0.64, other: true }, { size: 0.6, other: true }],
    },
    {
      animal: 'owl', name: 'Owls', many: 'owls', way: 180, inside: true, floor: '#7FA25A', fence: '#A06A42',
      facts: [
        'An owl can’t move its eyes. So it turns its whole head instead, almost all the way around!',
        'Many owls have such soft feathers that you can’t hear them fly.',
        'A group of owls is called a parliament.',
      ],
      things: [
        { build: 'owlTree', at: [-2.7, -0.9] }, { build: 'owlTree', at: [2.6, -0.6] }, { build: 'stump', at: [0.1, 1.9] }, { build: 'mushrooms', at: [1.3, 2.6] }, { build: 'mushrooms', at: [-4.7, 1.7], turn: 2 }, { build: 'ferns', at: [-0.2, -2.5] }, { build: 'ferns', at: [5.6, 0.8], turn: 1 }, { build: 'ferns', at: [-5.9, -1.2], turn: 2 }, { build: 'logBench', at: [4.0, 2.4], turn: -0.4, scale: 0.8 },
      ],
      trail: [[0, 3.8], [-3.4, 3.2], [-5.6, 1.0], [-5.0, -2.3], [-2.0, -3.9], [2.0, -3.9], [5.0, -2.3], [5.6, 1.0], [3.4, 3.2]],
      trailAt: 2.2,
      stops: [
        { from: [0, 3.8], pose: 'sit', seconds: [16, 30], facing: 0.1, path: [[0.1, 0.5, 1.9]] },
        { from: [-2.0, -3.9], pose: 'sit', seconds: [20, 38], facing: 0.3, path: [[-1.55, 1.98, -0.55]] },
        { from: [5.0, -2.3], pose: 'sleep', seconds: [20, 38], facing: -0.2, path: [[3.75, 1.98, -0.25]] },
        { from: [-5.6, 1.0], pose: 'sleep', seconds: [20, 38], facing: 0.2, path: [[-3.7, 1.53, -0.6]] },
        { from: [3.4, 3.2], pose: 'sit', seconds: [20, 38], facing: -0.3, path: [[1.6, 1.53, -0.3]] },
      ],
      who: [{ size: 1.15 }, { size: 1.1 }, { size: 1.2, other: true }, { size: 0.9 }],
    },
    // ---------- jungle ----------
    {
      animal: 'monkey', name: 'Monkeys', many: 'monkeys', way: 291, floor: '#7FB36A', fence: '#5C9C6A',
      facts: [
        'Some monkeys can hold on to a branch with only their tail. It works like an extra hand.',
        'Monkeys clean each other’s fur. It’s one way they show they are friends.',
        'Most monkeys have a tail, and apes don’t. So a chimpanzee is not a monkey. It’s an ape!',
      ],
      things: [
        { build: 'swingFrame', at: [0.2, 0.2] }, { build: 'palm', at: [-5.3, -2.3], turn: 1 }, { build: 'palm', at: [4.9, -2.5], turn: 3, scale: 0.9 }, { build: 'jungleRock', at: [-3.9, -0.6], turn: 0.4 }, { build: 'jungleBush', at: [1.9, -4.0] }, { build: 'jungleBush', at: [-1.6, -4.2], turn: 2 }, { build: 'jungleBush', at: [6.1, 0.3], turn: 1, scale: 0.8 },
      ],
      trail: [[0, 3.8], [-3.0, 3.3], [-5.3, 1.6], [-5.7, -0.4], [-4.0, -2.2], [-1.2, -2.6], [1.8, -2.5], [4.2, -1.4], [5.1, 0.6], [4.4, 2.4], [2.4, 3.5]],
      stops: [
        { from: [4.4, 2.4], pose: 'swing', seconds: [8, 15], facing: 0.25, path: [[1.3, 2.05, 0.2]] },
        { from: [-3.0, 3.3], pose: 'swing', seconds: [8, 15], facing: -0.25, path: [[-1.0, 2.05, 0.2]] },
        { from: [-5.7, -0.4], pose: 'sit', seconds: [7, 14], facing: 0.3, path: [[-3.9, 0.72, -0.6]] },
      ],
      who: [{ size: 1.18 }, { size: 1.12 }, { size: 1.06 }, { size: 0.8 }],
    },
    {
      animal: 'sloth', name: 'Sloths', many: 'sloths', way: 335, floor: '#6FA65F', fence: '#5C9C6A',
      facts: [
        'Sloths move so slowly that tiny green plants grow in their fur. It helps them hide in the trees.',
        'A sloth climbs down from its tree only about once a week. It’s to go to the bathroom!',
        'Sloths are good swimmers. They are faster in water than on land.',
      ],
      things: [
        { build: 'slothTree', at: [0, 1.3] }, { build: 'slothTree', at: [-0.6, -2.0], scale: 1.2 }, { build: 'palm', at: [5.3, -1.9], turn: 2, scale: 0.85 }, { build: 'jungleBush', at: [-5.6, -1.5] }, { build: 'jungleBush', at: [2.7, -0.6], turn: 1, scale: 0.8 }, { build: 'jungleBush', at: [-2.6, 0.4], turn: 3, scale: 0.7 }, { build: 'ferns', at: [0.4, 2.9], turn: 1 }, { build: 'ferns', at: [5.4, 1.4] }, { build: 'ferns', at: [-5.2, 1.7], turn: 2 },
      ],
      who: [
        { size: 1.25, round: branch(-2.6, -0.8, 2.0, 1.3, 0.3) },
        { size: 1.15, round: branch(0.7, 2.6, 2.0, 1.3, 0.1) },
        { size: 1.3, round: branch(-2.4, 1.4, 2.4, -2.0, 0.35) },
      ],
    },
    {
      animal: 'tiger', name: 'Tigers', many: 'tigers', way: 247, floor: '#8DB263', fence: '#5C9C6A',
      facts: [
        'Every tiger has its own stripes. No two tigers look exactly the same.',
        'Tigers like water, and they are strong swimmers. On hot days they take a bath to cool down.',
        'A tiger’s stripes are not only on its fur. They are on its skin, too!',
      ],
      pool: { at: [2.9, 0.9], half: [2.6, 1.7] },
      things: [
        { build: 'flatRock', at: [-2.7, 0.4], turn: 0.4, scale: 1.15 }, { build: 'palm', at: [-6.0, -2.1], turn: 1, scale: 0.9 }, { build: 'palm', at: [0.7, -4.2], turn: 4 }, { build: 'palm', at: [1.6, -4.3], turn: 0.5, scale: 0.75 }, { build: 'jungleBush', at: [-1.0, -4.3], turn: 2 }, { build: 'jungleBush', at: [6.0, -2.0], turn: 1, scale: 0.8 }, { build: 'jungleBush', at: [-0.6, -0.9], scale: 0.7 }, { build: 'ferns', at: [-6.4, 0.6] },
      ],
      trail: [[-0.6, 3.8], [-3.2, 3.2], [-5.1, 1.4], [-5.0, -1.0], [-3.2, -2.8], [-0.8, -2.5], [1.6, -2.2], [4.2, -2.2], [5.9, -0.6], [6.1, 1.4], [4.6, 3.2], [2, 3.9]],
      stops: [
        { from: [-5.0, -1.0], pose: 'sleep', seconds: [18, 34], facing: 0.8, path: [[-2.7, 0.56, 0.4]] },
        { from: [-0.6, 3.8], pose: 'sit', seconds: [9, 17], facing: 0.1, path: [[-0.7, 0, 1.7]] },
        { from: [2, 3.9], pose: 'swim', round: true, seconds: [10, 18], path: oval([2.9, 0.9], [1.5, 0.75], 0, 1.8) },
      ],
      who: [{ size: 1.36 }, { size: 1.26 }, { size: 0.68 }, { size: 0.64 }],
    },
    {
      animal: 'parrot', name: 'Parrots', many: 'parrots', way: 270, inside: true, birds: true, floor: '#7DB56C', fence: '#5C9C6A',
      facts: [
        'Parrots can copy sounds. Some of them even learn to say words!',
        'A parrot holds its food with one foot, like a hand.',
        'Some big parrots can live for more than 50 years.',
      ],
      things: [
        { build: 'slothTree', at: [0, -1.7] }, { build: 'perch', at: [-1.9, 1.7], turn: 0.2 }, { build: 'perch', at: [2.0, 1.6], turn: -0.3, scale: 1.15 }, { build: 'jungleBush', at: [0.2, 0.2], scale: 0.8 }, { build: 'jungleBush', at: [-4.9, 0.4], turn: 1, scale: 0.9 }, { build: 'jungleBush', at: [5.0, 0.2], turn: 2, scale: 0.9 }, { build: 'ferns', at: [-0.4, 3.2] }, { build: 'flowers', at: [3.9, 2.4], scale: 0.6 }, { build: 'flowers', at: [-3.9, 2.6], turn: 1, scale: 0.6 },
      ],
      trail: [[0, 3.6], [-3.4, 3.1], [-5.7, 0.9], [-5.0, -2.4], [-2.0, -4.1], [2.0, -4.1], [5.0, -2.4], [5.7, 0.9], [3.4, 3.1]],
      trailAt: 2.4,
      stops: [
        { from: [-3.4, 3.1], pose: 'sit', seconds: [12, 24], facing: 0.3, path: [[-2.2, 1.36, 1.76]] },
        { from: [3.4, 3.1], pose: 'tall', seconds: [5, 9], facing: -0.4, path: [[1.65, 1.56, 1.5]] },
        { from: [-5.0, -2.4], pose: 'sleep', seconds: [16, 30], facing: 0.2, path: [[-2.0, 2.07, -1.7]] },
        { from: [2.0, -4.1], pose: 'sit', seconds: [14, 26], facing: 0, path: [[0.4, 2.07, -1.7]] },
        { from: [5.0, -2.4], pose: 'tall', seconds: [5, 9], facing: -0.1, path: [[2.1, 2.07, -1.7]] },
      ],
      who: [{ size: 1.35 }, { size: 1.3, other: true }, { size: 1.38 }, { size: 1.28, other: true }, { size: 1.3 }],
    },
  ],
  roads: [
    { width: 3.6, through: ring(1) }, { width: 3.6, through: ring(-1) },
    { width: 3.4, through: [[0, 31], [0, 25], [0, RING]] },
    // Between the four homes in the middle to the tree, and around it.
    ...([[1, 1], [1, -1], [-1, -1], [-1, 1]] as Spot[]).map(([x, z]): Zoo['roads'][number] => { const on = (r: number): Spot => [x * r * Math.SQRT1_2, z * r * Math.SQRT1_2]; return { width: 2.4, through: [on(RING), on(10), on(2.4)] }; }),
    { width: 2.4, through: ring(1, 2.4) }, { width: 2.4, through: ring(-1, 2.4) },
  ],
  plazas: [{ at: [0, 0], r: 5 }],
  things: [
    { build: 'blossom', at: [0, 0], scale: 1.15 },
    ...[0, 90, 180, 270].map((d): Zoo['things'][number] => { const a = (d * Math.PI) / 180; return { build: 'bench', at: [Math.sin(a) * 4.4, Math.cos(a) * 4.4], turn: a + Math.PI }; }),
    // Green corners inside the big path.
    ...[45, 135, 225, 315].flatMap((d): Zoo['things'] => [around('flowers', d - 11, 15.4, 0.8), around(d % 90 === 45 && d < 200 ? 'oak' : 'blossom', d + 11.5, 15.5, 0.6)]),
    // And between the homes around it.
    ...[47, 91, 135, 180, 225, 269, 313].flatMap((d): Zoo['things'] => [around('pine', d, 27.6, 0.85), around('flowers', d, 23.8, 1)]),
    { build: 'flowers', at: [-2.9, 26], scale: 0.7 }, { build: 'flowers', at: [2.9, 26.2], turn: 2, scale: 0.7 },
  ],
  signs: [
    { at: [2.35, 23.1], facing: 0, boards: [sign('Water animals', 'water', 75), sign('Forest animals', 'park', 180), sign('Jungle animals', 'jungle', 285)] },
  ],
  keeper: {
    name: 'Fern',
    at: [-2.3, 23.5],
    says: {
      ticket: `Hi! I’m Fern, and I look after the animals. A ticket is $${TICKET}. Do you want to come in?`,
      again: `Hello again! The animals are all awake. Well, most of them. One ticket is $${TICKET}.`,
      short: `A ticket is $${TICKET}, and you don’t have enough yet. You earn money when you decorate a party. Come back soon!`,
      welcome: 'Welcome to the zoo! Walk up to a fence, and I’ll tell you about who lives there.',
      more: [
        'Every sign has three facts on it. I wrote them all myself.',
        'The penguins love their slide. They go down it, climb out, and get right back in line.',
        'If you want to see a red panda stand up tall, wait at the front for a while.',
        'I once waited ten minutes for a sloth to wave at me. It was worth it.',
        'The seals, flamingos, deer, owls, tigers and parrots just moved in. They like it here already!',
        'People ask me why the parrots don’t fly away. It’s because I bring them mango.',
      ],
    },
  },
  visitors: zooVisitors,
};
