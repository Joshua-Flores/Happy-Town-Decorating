import { office } from './office';
import { townsfolk } from './townsfolk';
import type { Town } from './types';
import { zoo } from './zoo';

const EAST = Math.PI / 2, NORTH = Math.PI, WEST = -Math.PI / 2; // the way a front faces: 0 is south

/**
 * Happy Town. x goes east and z goes south, in meters. Lantern Street sits at 0, 0 with its gate facing west,
 * your house is at the far end of the main road, and the park is inside the loop of roads.
 */
export const town: Town = {
  id: 'happy-town',
  name: 'Happy Town',
  start: { at: [-94.5, -3.4], yaw: -1.25 },
  maker: { at: [-99.3, 0, -5.2], from: -0.32 },
  edge: { x: [-111, -5.5], z: [-24, 62] },
  openings: [{ x: [-8, 0], z: [-8.5, 8.5] }],
  roads: [
    { width: 4.6, through: [[-99, 0], [-88, 0], [-76, -1], [-62, -3], [-46, -3], [-32, -1], [-21, 0], [-11, 0]] },
    { width: 3.8, through: [[-77, -1], [-79, 12], [-77.5, 28], [-70, 39], [-54, 43.5], [-38, 42], [-26, 37], [-21, 26], [-20.5, 12], [-21, 0]] },
    { width: 2.6, through: [[-50, -2], [-50, 8], [-50, 20], [-50, 44]] },
    { width: 2.6, through: [[-79, 15], [-64, 14], [-50, 12.5], [-36, 14], [-20.5, 14.5]] },
    { width: 2.2, through: [[-96, -8], [-96, 0]] },
    { width: 3.4, through: [[-34, -7], [-34, 0]] },
    { width: 3.4, through: [[-44.2, -8.2], [-44.2, -2.4]] },
    { width: 3.4, through: [[-66.5, -9.4], [-66.5, -2.6]] },
    { width: 3.2, through: [[-51.4, 43.4], [-51.7, 47], [-51.7, 51.6]] },
    { width: 4.4, through: [[-71.4, 2.8], [-66, 2.8], [-60.6, 2.8]], parking: true }, // for the bus
  ],
  plazas: [{ at: [-99, 0], r: 5.2 }, { at: [-50, 12.5], r: 6.6 }, { at: [-14, 0], r: 4.6 }],
  things: [
    { build: 'myHouse', at: [-97, -13] },
    { build: 'shop', at: [-34, -10.6] }, { build: 'furnitureStore', at: [-44.2, -11.9] }, { build: 'officeTower', at: [-66.5, -13.2] },
    { build: 'zooGate', at: [-51.7, 52.7], turn: NORTH }, { build: 'ticketStand', at: [-48.9, 51.2], turn: NORTH },
    // The bus to New York, in its own bay beside the main road.
    { build: 'doubleDecker', at: [-66, 3.5], turn: WEST }, { build: 'busStop', at: [-67.3, 1.4], turn: NORTH },
    // The neighbors: along the main road, then around the loop.
    { build: 'cottageRose', at: [-81, -11.5] }, { build: 'townhouseSky', at: [-53.3, -13] }, { build: 'cottageSun', at: [-20, -12] },
    { build: 'cottageMint', at: [-94, 13], turn: NORTH }, { build: 'townhouseSky', at: [-91, 30], turn: EAST }, { build: 'cottageSun', at: [-79, 49], turn: NORTH - 0.6 },
    { build: 'cottageRose', at: [-60, 54.5], turn: NORTH }, { build: 'townhousePlum', at: [-44, 54.5], turn: NORTH }, { build: 'cottageMint', at: [-28, 50], turn: NORTH + 0.35 },
    { build: 'cottageSun', at: [-11, 37], turn: -EAST }, { build: 'townhousePlum', at: [-10.5, 20.5], turn: -EAST },
    // Street lamps.
    ...([[-88, 3.1], [-73, 2], [-58, 0.4], [-42, 0.4], [-26, 2.7], [-84, -3.6], [-71, -5.2], [-39.4, -5.6], [-26.5, -4], [-81.7, 8], [-74.5, 22], [-79, 35], [-62, 44.6], [-46, 40.2], [-31, 43], [-18, 32], [-23.4, 20], [-17.8, 8], [-55.4, 7.6], [-44.6, 7.6], [-55.4, 17.6], [-44.6, 17.6], [-16.8, 4.6]] as [number, number][]).map((at) => ({ build: 'lamp' as const, at })),
    // The park.
    { build: 'fountain', at: [-50, 12.5] },
    ...[0.25, 0.75, 1.25, 1.75].map((q) => ({ build: 'flowerBed' as const, at: [-50 + Math.cos(q * Math.PI) * 4.9, 12.5 + Math.sin(q * Math.PI) * 4.9] as [number, number], turn: Math.PI / 2 - q * Math.PI })),
    { build: 'bench', at: [-57.7, 10.4], turn: EAST }, { build: 'bench', at: [-42.3, 10.4], turn: -EAST }, { build: 'bench', at: [-57.7, 16.8], turn: EAST + 0.3 }, { build: 'bench', at: [-42.3, 16.8], turn: -EAST - 0.3 },
    { build: 'bench', at: [-63.6, 30], turn: EAST }, { build: 'bench', at: [-36.4, 30], turn: -EAST },
    { build: 'blossom', at: [-60, 6] }, { build: 'blossom', at: [-40, 6.4], turn: 2 }, { build: 'blossom', at: [-63.5, 24.5], turn: 1, birds: true }, { build: 'blossom', at: [-35.5, 35.6], turn: 3, scale: 0.9 }, { build: 'blossom', at: [-57.5, 37.5], turn: 4 },
    { build: 'oak', at: [-70, 8], birds: true }, { build: 'oak', at: [-30, 8.5], turn: 2 }, { build: 'oak', at: [-69, 21], turn: 1, scale: 1.15 }, { build: 'pine', at: [-71.5, 29] }, { build: 'pine', at: [-66, 34.5], scale: 0.85 }, { build: 'oak', at: [-29, 22], turn: 3, birds: true }, { build: 'pine', at: [-28.5, 30], scale: 1.1 }, { build: 'oak', at: [-43.6, 37.6], turn: 5, scale: 0.8, birds: true },
    { build: 'flowers', at: [-61, 18.5] }, { build: 'flowers', at: [-38.5, 19.5], turn: 1 }, { build: 'flowers', at: [-66, 10.5], turn: 2 }, { build: 'flowers', at: [-33, 10.8], turn: 3 }, { build: 'flowers', at: [-46, 5], turn: 4 }, { build: 'flowers', at: [-54, 4.6], turn: 5 },
    // Gardens and verges.
    { build: 'oak', at: [-107, -8], turn: 1 }, { build: 'blossom', at: [-106, 6], turn: 2 }, { build: 'pine', at: [-107.5, 1] }, { build: 'oak', at: [-88.2, -14], turn: 4, scale: 0.8 }, { build: 'flowers', at: [-88.6, -5.4] }, { build: 'flowers', at: [-103, -5.6], turn: 2 },
    { build: 'oak', at: [-73.6, -13], turn: 2 }, { build: 'pine', at: [-59.8, -14], scale: 1.1 }, { build: 'blossom', at: [-44, -19], turn: 3 }, { build: 'pine', at: [-26.8, -14] }, { build: 'oak', at: [-13, -14.5], turn: 5, scale: 0.8 },
    { build: 'oak', at: [-84.5, 20], turn: 3 }, { build: 'pine', at: [-86.5, 40] }, { build: 'oak', at: [-69.5, 52], turn: 1 }, { build: 'pine', at: [-52, 56] }, { build: 'blossom', at: [-36.4, 55], turn: 2 }, { build: 'oak', at: [-18.5, 46], turn: 4 }, { build: 'pine', at: [-10.5, 29] },
    { build: 'flowers', at: [-70, -7.6], turn: 1 }, { build: 'flowers', at: [-51, -8], turn: 2 }, { build: 'flowers', at: [-23.5, -7.6], turn: 3 }, { build: 'flowers', at: [-84.5, 5.5], turn: 4 }, { build: 'flowers', at: [-66, 48], turn: 1 }, { build: 'flowers', at: [-40, 47.6], turn: 2 }, { build: 'flowers', at: [-16.6, 13], turn: 3 },
  ],
  pond: { at: [-50, 30], half: [11.5, 6] },
  bridge: { at: [-50, 30], length: 15, width: 2.7, rise: 1.15 },
  ducks: [{ at: [-56, 29.6], r: 1.7, round: 26, from: 0 }, { at: [-56, 29.6], r: 1.7, round: 26, from: 0.1 }, { at: [-56, 29.6], r: 1.7, round: 26, from: 0.18 }, { at: [-43.6, 30.6], r: 1.9, round: -34, from: 0.5 }],
  fountain: [-50, 12.5],
  signs: [
    // Coming from your house.
    { at: [-89.6, -3.3], facing: -EAST, boards: [{ text: 'New York', picture: 'bus', toward: [-66, -2] }, { text: 'Office', picture: 'office', toward: [-66.5, -4] }, { text: 'Lantern Street', picture: 'lantern', toward: [-60, -2] }, { text: 'Park', picture: 'park', toward: [-60, -2] }, { text: 'Zoo', picture: 'zoo', toward: [-60, -2] }] },
    { at: [-80.6, -4], facing: -EAST, boards: [{ text: 'Office', picture: 'office', toward: [-66.5, -6] }, { text: 'Lantern Street', picture: 'lantern', toward: [-60, -4] }, { text: 'Park', picture: 'park', toward: [-79, 12] }, { text: 'Zoo', picture: 'zoo', toward: [-79, 12] }] },
    { at: [-53.6, -6.2], facing: -EAST, boards: [{ text: 'Lantern Street', picture: 'lantern', toward: [-20, -2] }, { text: 'Shops', picture: 'shop', toward: [-34, -6] }, { text: 'Park', picture: 'park', toward: [-50, 12] }] },
    // Coming from Lantern Street.
    { at: [-19.4, -3.6], facing: EAST, boards: [{ text: 'My House', picture: 'home', toward: [-90, -2] }, { text: 'Shops', picture: 'shop', toward: [-34, -4] }, { text: 'Park', picture: 'park', toward: [-20.5, 12] }, { text: 'Zoo', picture: 'zoo', toward: [-20.5, 12] }] },
    { at: [-60.2, -6.4], facing: EAST, boards: [{ text: 'New York', picture: 'bus', toward: [-66, 2] }] },
    // On the way through the park, to the zoo.
    { at: [-52.6, 3.4], facing: NORTH, boards: [{ text: 'Zoo', picture: 'zoo', toward: [-50, 44] }] },
    { at: [-47.8, 39.6], facing: NORTH, boards: [{ text: 'Zoo', picture: 'zoo', toward: [-51.7, 52] }] },
    // Coming out of the park, north and south.
    { at: [-47.7, 3.6], facing: 0, boards: [{ text: 'Lantern Street', picture: 'lantern', toward: [-20, 0] }, { text: 'Shops', picture: 'shop', toward: [-34, 0] }, { text: 'Office', picture: 'office', toward: [-66, 0] }, { text: 'My House', picture: 'home', toward: [-90, 0] }] },
    { at: [-52.6, 39.4], facing: 0, boards: [{ text: 'Park', picture: 'park', toward: [-50, 20] }, { text: 'Lantern Street', picture: 'lantern', toward: [-26, 37] }, { text: 'My House', picture: 'home', toward: [-78, 37] }] },
  ],
  notices: [
    { text: office.name, picture: 'office', at: [-66.5, 3.6, -9.4], turn: 0, wide: 4.6 },
    { text: 'Furniture', picture: 'furniture', at: [-44.2, 3.14, -8.58], turn: 0, wide: 2.9 },
    { text: 'Clothes', picture: 'shop', at: [-34, 3.28, -7.42], turn: 0, wide: 3.4 },
    { text: 'Zoo', picture: 'zoo', at: [-51.7, 3.12, 52.55], turn: NORTH, wide: 2.4 },
    { text: `Tickets $${zoo.ticket}`, picture: null, at: [-48.9, 0.5, 50.86], turn: NORTH, wide: 1.1 },
    { text: 'Open', picture: null, at: [-34, 0.86, -7.36], turn: 0, wide: 1.15 },
    { text: 'New York', picture: 'city', at: [-66, 2.06, 2.23], turn: NORTH, wide: 1.5 },
  ],
  places: [
    { id: 'lantern-street', at: [-13.6, -1.5], facing: [-12.3, 1, -2.1], reach: 3.2, button: 'Talk to Aunt Mei', leads: { to: 'client' } },
    { id: 'my-house', at: [-96, -7.6], facing: [-96, 1.2, -9.4], reach: 1.9, button: 'Go in', leads: { to: 'home', out: [-96, -4.2] } },
    { id: 'shop', at: [-34, -6], facing: [-34, 1.2, -7.6], reach: 2, button: 'Go in', leads: { to: 'shop', shop: 'clothes', out: [-34, -4.6] } },
    { id: 'furniture-store', at: [-44.2, -7.1], facing: [-44.2, 1.2, -8.7], reach: 2, button: 'Go in', leads: { to: 'shop', shop: 'furniture', out: [-44.2, -5.6] } },
    { id: 'office', at: [-66.5, -8.4], facing: [-66.5, 1.3, -10], reach: 2.1, button: 'Go in', leads: { to: 'office', out: [-66.5, -6.4] } },
    { id: 'bus', at: [-69.1, 1.2], facing: [-69.1, 1.3, 2.4], reach: 1.8, keepOff: 2.2, button: 'Take the bus to New York', leads: { to: 'bus', out: [-69.1, -0.6] } },
    { id: 'zoo', at: [-51.4, 49.4], facing: [-49.9, 1.2, 50.9], reach: 2.3, button: `Talk to ${zoo.keeper.name}`, leads: { to: 'zoo', out: [-51.7, 45.8] } },
  ],
  people: townsfolk,
};
