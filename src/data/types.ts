import type { Vec3 } from '../engine/math';
import type { DecorationModelId } from '../models';
import type { SceneryPiece } from '../models/street';
import type { Who } from '../models/people';

export type DecorationId = DecorationModelId | 'fireworks';
/** Where a decoration can go: on a rope, on the ground, or up in the sky. */
export type Zone = 'hang' | 'ground' | 'sky';
export type LampSpec = { at: Vec3; reach: number; color: Vec3 };

export interface Decoration {
  id: DecorationId;
  name: string;
  zone: Zone;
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

export interface Wish { text: string; kind: DecorationId; count: number }

export interface Client {
  id: string;
  name: string;
  model: Who;
  scale: number;
  pay: number;
  wishes: Wish[];
  /** The list's line for decorations nobody asked for. */
  extras: string;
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
/** A line that hanging decorations go on, running across the street. */
export interface Rope { x: number; end: number; height: number; sag: number; hangTo: number }

export interface Level {
  id: string;
  name: string;
  client: Client;
  clientAt: Vec3;
  clientRoom: number;
  start: { at: [number, number]; yaw: number; pitch: number };
  /** Half-sizes of the area, in meters from the middle. */
  walkTo: { x: number; z: number };
  placeTo: { x: number; z: number };
  ropes: Rope[];
  lamps: LampSpec[];
  scenery: SceneryPiece[];
  sky: string;
  tray: DecorationId[];
  items: { kind: DecorationId; spot: Spot; rot?: number }[];
  photo: {
    title: string;
    camera: { pos: Vec3; yaw: number; pitch: number; fov: number };
    player: { model: Who; at: Vec3; scale: number };
    client: { at: Vec3; scale: number };
    /** Ground items in this box are left out so they don't block the picture. */
    clear: { maxX: number; halfZ: number };
    lamp: LampSpec;
    /** Fireworks are moved into the shot: the n-th goes at x, height + n%2 * step, ±(side + n * spread). */
    fireworks: { x: number; height: number; step: number; side: number; spread: number };
  };
}
