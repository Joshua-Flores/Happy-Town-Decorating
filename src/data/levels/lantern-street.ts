import type { Level } from '../types';
import { auntMei } from '../clients/aunt-mei';

const ROPES = [-7.6, -3.8, 0, 3.8, 7.6];

export const lanternStreet: Level = {
  id: 'lantern-street',
  name: 'Lantern Street',
  client: auntMei,
  clientAt: [2.3, 0, -0.9],
  clientRoom: 0.55,
  start: { at: [-0.4, 3.5], yaw: -0.04, pitch: 0.04 },
  underfoot: 'stone',
  walkTo: { x: 9.5, z: 4.0 },
  placeTo: { x: 9.6, z: 4.2 },
  ropes: ROPES.map((x) => ({ x, end: 4.1, height: 4.02, sag: 0.62, hangTo: 3.7 })),
  lamps: [-7.2, -2.4, 2.4, 7.0].flatMap((x) => [-4.3, 4.3].map((z) => ({ at: [x, 1.7, z] as [number, number, number], reach: 3.4, color: [0.42, 0.27, 0.12] as [number, number, number] }))),
  sky: 'art/sky.jpg',
  scenery: [
    { build: 'stones', x: [-12, 12], z: [-6, 6] },
    { build: 'shopRow', z: -5, facing: 1, from: -9.7, gap: 0.22, shops: [{ shop: 'teal' }, { shop: 'ochre' }, { shop: 'green' }, { shop: 'blue' }] },
    {
      build: 'shopRow', z: 5, facing: -1, from: -9.7, gap: 0.22, shops: [
        { shop: 'green', tint: [1.0, 0.86, 0.94], flip: true },
        { shop: 'blue', tint: [1.05, 0.8, 0.92], flip: true },
        { shop: 'ochre', tint: [1, 0.8, 0.86], flip: true },
        { shop: 'teal', tint: [0.86, 0.96, 1.2], flip: true },
      ],
    },
    { build: 'curbs', z: 4.62, from: -9.4, count: 13 },
    { build: 'poles', xs: ROPES, z: 4.1 },
    { build: 'gardenEnds' },
  ],
  tray: ['lantern', 'goat', 'crackers', 'ramen', 'table', 'tree', 'dragon', 'fireworks'],
  items: [
    { kind: 'ramen', spot: { at: [-3.1, 0, -2.6] }, rot: 0.12 },
    { kind: 'tree', spot: { at: [0.1, 0, -3.5] } },
    { kind: 'lantern', spot: { rope: 2, z: -1.5 } },
    { kind: 'lantern', spot: { rope: 1, z: -0.6 } },
  ],
  door: {
    text: 'Lantern Street',
    picture: 'lantern',
    client: [-12.3, 0, -2.1],
    outside: [-14.2, 0.3],
    inside: [-8.2, 0],
    solid: [
      { at: [0, -6.2], half: [10.6, 1.75], high: 5.5 },
      { at: [0, 6.2], half: [10.6, 1.75], high: 5.5 },
      { at: [-10.4, 0], half: [0.35, 5], high: 1.3 },
    ],
  },
  photo: {
    title: 'My first street party',
    camera: { pos: [-8.9, 1.5, 0.15], yaw: -Math.PI / 2, pitch: 0.13, fov: 0.98 },
    player: { at: [-6.05, 0, -0.42], scale: 1 },
    panda: { at: [-6.15, 0, 0.06], scale: 1 },
    client: { at: [-6.0, 0, 0.55], scale: 1.1 },
    clear: { maxX: -5.2, halfZ: 1.9 },
    lamp: { at: [-7.6, 2.0, 0], reach: 4, color: [0.42, 0.33, 0.26] },
    fireworks: { x: 30, height: 13, step: 4, side: 5, spread: 4 },
  },
};
