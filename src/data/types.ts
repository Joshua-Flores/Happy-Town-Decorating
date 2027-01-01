import type { Vec3 } from '../engine/math';
import type { DecorationModelId } from '../models';
import type { SceneryPiece } from '../models/street';
import type { Who } from '../models/people';
import type { OutdoorModelId } from '../models/outdoors';
import type { SignPicture } from '../models/labels';
import type { Material, Surface } from './sounds';
import type { Townsperson } from './townsfolk';

export type DecorationId = DecorationModelId | 'fireworks';
/** Where a decoration can go: on a rope, on the ground, or up in the sky. */
export type Zone = 'hang' | 'ground' | 'sky';
export type LampSpec = { at: Vec3; reach: number; color: Vec3 };

export interface Decoration {
  id: DecorationId;
  name: string;
  zone: Zone;
  /** Leave it out for something that makes no sound when you let go of it. */
  material?: Material;
  /** Tray picture. Leave it out to get the drawn fireworks burst. */
  icon?: string;
  /** Ground items: how much room it needs, in meters from its middle. */
  room: number;
  /** Ground items: how close you can walk. 0 means you can walk through. */
  solid: number;
  /** Balls to click on: x, y, z, size. */
  hit: [number, number, number, number][];
  /** Light it gives off, placed relative to the item. */
  light?: LampSpec;
}

/** Any of `kinds` counts. */
export interface Wish { text: string; kinds: DecorationId[]; count: number }

export interface Client {
  id: string;
  name: string;
  model: Who;
  scale: number;
  pay: number;
  wishes: Wish[];
  /** The list's line for decorations nobody asked for. */
  extras: string;
  /** What they say when you meet them in town. */
  talk: {
    /** Over their head when you come close. */
    waiting: string;
    hello: string;
    yes: string;
    /** When you come back to change something, and when the job is done. */
    again: string;
    done: string;
    /** When you ask for a new party, before everything on the street is put away. */
    fresh: string;
  };
  lines: {
    hello: string;
    perfect: string;
    listShown: string;
    listHidden: string;
    cleared: string;
    /** What they say when you place each thing. */
    placed: Record<DecorationId, string>;
  };
}

export type Spot = { at: Vec3 } | { rope: number; z: number };
/** Something you can't walk through, and the camera can't see through. Boxes use half-sizes. `crown` is the leafy part of a tree. */
export type Solid = { at: [number, number]; high: number; turn?: number; crown?: { y: number; r: number } } & ({ half: [number, number] } | { r: number });

/** A line that hanging decorations go on, running across the street. */
export interface Rope { x: number; end: number; height: number; sag: number; hangTo: number }

export interface Level {
  id: string;
  name: string;
  client: Client;
  clientAt: Vec3;
  clientRoom: number;
  start: { at: [number, number]; yaw: number; pitch: number };
  /** What it sounds like to walk there. */
  underfoot: Surface;
  /** Half-sizes of the area, in meters from the middle. */
  walkTo: { x: number; z: number };
  placeTo: { x: number; z: number };
  ropes: Rope[];
  lamps: LampSpec[];
  scenery: SceneryPiece[];
  sky: string;
  tray: DecorationId[];
  items: { kind: DecorationId; spot: Spot; rot?: number }[];
  /** The way in from town: what the gate says, where the client waits, where you stand outside and inside the gate, and what you can't walk through from outside. */
  door: { text: string; picture: SignPicture; client: Vec3; outside: [number, number]; inside: [number, number]; solid: Solid[] };
  photo: {
    title: string;
    camera: { pos: Vec3; yaw: number; pitch: number; fov: number };
    player: { at: Vec3; scale: number };
    /** Your panda, when it came along. */
    panda: { at: Vec3; scale: number };
    client: { at: Vec3; scale: number };
    /** Ground items in this box are left out so they don't block the picture. */
    clear: { maxX: number; halfZ: number };
    lamp: LampSpec;
    /** Fireworks are moved into the shot: the n-th goes at x, height + n%2 * step, ±(side + n * spread). */
    fireworks: { x: number; height: number; step: number; side: number; spread: number };
  };
}

/** Somewhere in town you can walk up to. Every door is one of these, so any of them can lead inside later. */
export interface Place {
  id: string;
  /** Where you stand to use it, and what you look at. */
  at: [number, number];
  facing: Vec3;
  /** How close you have to be, in meters. */
  reach: number;
  /** People who walk around stay this far away from it, if that isn't as far as from other doors. */
  keepOff?: number;
  button: string;
  /** Something else she can do there. It gets its own button. */
  also?: { button: string; leads: Door };
  /** What happens: meet the client of the level, talk to whoever sells the map at `facing`, or go in through a door. */
  leads: { to: 'client' } | { to: 'map' } | Door;
}
/** Go into your house, into one of the shops in shops.ts, into the office building, into the zoo after buying a ticket from whoever stands at `facing`, up to the penthouse after buying it from the doorman there, or onto the bus to the other world, to the lights of the tallest tower, onto the ice, into the fashion house, or into the library. `out` is where you stand when you come out again. */
export type Door = { to: 'home' | 'zoo' | 'office' | 'penthouse' | 'bus' | 'tower' | 'rink' | 'zamboni' | 'fashion' | 'library'; out: [number, number] } | { to: 'shop'; shop: string; out: [number, number] };
/** The same, for finding the door you come out of. */
export type DoorTo = { to: Exclude<Door['to'], 'shop'> } | { to: 'shop'; shop: string };

export type WorldId = 'happy-town' | 'new-york';
/** A world you walk around in, seen from behind: Happy Town, or New York. */
export interface Outdoors {
  id: WorldId;
  name: string;
  start: { at: [number, number]; yaw: number };
  /** Nobody can walk further than this, in meters. */
  edge: { x: [number, number]; z: [number, number] };
  /** Curves through these points, where people walk. `parking` is paved the same way, but nobody walks there. */
  roads: { width: number; through: [number, number][]; parking?: true }[];
  plazas: { at: [number, number]; r: number }[];
  /** `birds` is a tree with birds singing in it. */
  things: { build: OutdoorModelId; at: [number, number]; turn?: number; scale?: number; birds?: true }[];
  pond?: { at: [number, number]; half: [number, number] };
  /** It crosses the pond from north to south. */
  bridge?: { at: [number, number]; length: number; width: number; rise: number };
  /** Streets that lie this much lower than the sidewalks, in meters. */
  low?: { deep: number; areas: { x: [number, number]; z: [number, number] }[] };
  /** `facing` is towards whoever is walking up to it, in radians, with 0 facing south. Each board points to `toward`: left, right or straight on. */
  signs: { at: [number, number]; facing: number; boards: { text: string; picture: SignPicture; toward: [number, number] }[] }[];
  /** Notices on buildings. */
  notices: { text: string; picture: SignPicture; at: Vec3; turn: number; wide: number }[];
  places: Place[];
  /** They walk along the roads, and stop to talk. */
  people: Townsperson[];
  /** How far people stay from doors, in meters. Leave it out for the usual distance. */
  keepOff?: number;
  buildings?: Building[];
}

/** How the walls of a city building are painted. */
export type FacadeId = 'brick' | 'stone' | 'glass' | 'deco' | 'grid';
/**
 * A city building. At street level there is a shop front, a lobby, or only more wall, and over that floors with windows, all the way up.
 * `turn` is the way its front faces, in quarter turns: 0 is south.
 */
export interface Building {
  at: [number, number];
  turn: number;
  wide: number;
  deep: number;
  high: number;
  facade: FacadeId;
  /** Colors the painted walls. White leaves them as they are. */
  tint?: string;
  /** The color of the corners and edges. */
  trim?: string;
  street: 'shop' | 'lobby' | 'wall';
  /** For a shop: the color of its front and its awning. */
  front?: string;
  /** Higher up it gets smaller: from `from` meters on, it is `inside` meters further in on every side. */
  steps?: { from: number; inside: number }[];
  top?: 'tank' | 'garden' | 'spire' | 'dome' | 'mast' | 'penthouse';
}
type Area = { x: [number, number]; z: [number, number] };
/** New York: a world with streets that cars drive in. */
export interface City extends Outdoors {
  low: NonNullable<Outdoors['low']>;
  buildings: Building[];
  /** The ice she can skate on: its middle, how far she can go from there along its length and its width, and how round its corners are. */
  rink: { at: [number, number]; half: [number, number]; corner: number };
  /** Where the Zamboni is parked, next to the ice. `facing` is straight through its gate. */
  zamboni: { at: [number, number]; facing: number };
  /** Paved in another way than the sidewalks. */
  squares: Area[];
  lawns: Area[];
  /** Where people cross the street. `along` is the way the stripes run. */
  crossings: (Area & { along: 'x' | 'z' })[];
  /** The ways cars go, through these points, and how many cars there are on each. */
  routes: { through: [number, number][]; cars: number }[];
  /** Where pigeons like to be. */
  pigeons: { at: [number, number]; r: number; count: number }[];
}

export interface Town extends Outdoors {
  /** Where you stand while you make your character, and the direction the camera looks at you from, in radians. */
  maker: { at: Vec3; from: number };
  /** Parts of the hedge around town to leave out, where something else closes the town off. */
  openings: { x: [number, number]; z: [number, number] }[];
  pond: NonNullable<Outdoors['pond']>;
  bridge: NonNullable<Outdoors['bridge']>;
  /** Each one swims in a circle: middle, size, seconds for one round, and where it starts, from 0 to 1. */
  ducks: { at: [number, number]; r: number; round: number; from: number }[];
  fountain: [number, number];
}
