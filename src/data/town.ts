import type { Town } from './types';

const EAST = Math.PI / 2, NORTH = Math.PI; // the way a front faces: 0 is south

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
  ],
  plazas: [{ at: [-99, 0], r: 5.2 }, { at: [-50, 12.5], r: 6.6 }, { at: [-14, 0], r: 4.6 }],
  things: [
    { build: 'myHouse', at: [-97, -13] },
    { build: 'shop', at: [-34, -10.6] },
    // The neighbors: along the main road, then around the loop.
    { build: 'cottageRose', at: [-81, -11.5] }, { build: 'cottageMint', at: [-66.5, -13] }, { build: 'townhouseSky', at: [-51, -13] }, { build: 'cottageSun', at: [-20, -12] },
    { build: 'cottageMint', at: [-94, 13], turn: NORTH }, { build: 'townhouseSky', at: [-91, 30], turn: EAST }, { build: 'cottageSun', at: [-79, 49], turn: NORTH - 0.6 },
    { build: 'cottageRose', at: [-60, 54.5], turn: NORTH }, { build: 'townhousePlum', at: [-44, 54.5], turn: NORTH }, { build: 'cottageMint', at: [-28, 50], turn: NORTH + 0.35 },
    { build: 'cottageSun', at: [-11, 37], turn: -EAST }, { build: 'townhousePlum', at: [-10.5, 20.5], turn: -EAST },
    // Street lamps.
    ...([[-88, 3.1], [-73, 2], [-58, 0.4], [-42, 0.4], [-26, 2.7], [-84, -3.6], [-71, -5.2], [-43, -6.2], [-26.5, -4], [-81.7, 8], [-74.5, 22], [-79, 35], [-62, 44.6], [-46, 40.2], [-31, 43], [-18, 32], [-23.4, 20], [-17.8, 8], [-55.4, 7.6], [-44.6, 7.6], [-55.4, 17.6], [-44.6, 17.6], [-16.8, 4.6]] as [number, number][]).map((at) => ({ build: 'lamp' as const, at })),
    // The park.
    { build: 'fountain', at: [-50, 12.5] },
    ...[0.25, 0.75, 1.25, 1.75].map((q) => ({ build: 'flowerBed' as const, at: [-50 + Math.cos(q * Math.PI) * 4.9, 12.5 + Math.sin(q * Math.PI) * 4.9] as [number, number], turn: Math.PI / 2 - q * Math.PI })),
    { build: 'bench', at: [-57.7, 10.4], turn: EAST }, { build: 'bench', at: [-42.3, 10.4], turn: -EAST }, { build: 'bench', at: [-57.7, 16.8], turn: EAST + 0.3 }, { build: 'bench', at: [-42.3, 16.8], turn: -EAST - 0.3 },
    { build: 'bench', at: [-63.6, 30], turn: EAST }, { build: 'bench', at: [-36.4, 30], turn: -EAST },
    { build: 'blossom', at: [-60, 6] }, { build: 'blossom', at: [-40, 6.4], turn: 2 }, { build: 'blossom', at: [-63.5, 24.5], turn: 1 }, { build: 'blossom', at: [-35.5, 35.6], turn: 3, scale: 0.9 }, { build: 'blossom', at: [-57.5, 37.5], turn: 4 },
    { build: 'oak', at: [-70, 8] }, { build: 'oak', at: [-30, 8.5], turn: 2 }, { build: 'oak', at: [-69, 21], turn: 1, scale: 1.15 }, { build: 'pine', at: [-71.5, 29] }, { build: 'pine', at: [-66, 34.5], scale: 0.85 }, { build: 'oak', at: [-29, 22], turn: 3 }, { build: 'pine', at: [-28.5, 30], scale: 1.1 }, { build: 'oak', at: [-43.6, 37.6], turn: 5, scale: 0.8 },
    { build: 'flowers', at: [-61, 18.5] }, { build: 'flowers', at: [-38.5, 19.5], turn: 1 }, { build: 'flowers', at: [-66, 10.5], turn: 2 }, { build: 'flowers', at: [-33, 10.8], turn: 3 }, { build: 'flowers', at: [-46, 5], turn: 4 }, { build: 'flowers', at: [-54, 4.6], turn: 5 },
    // Gardens and verges.
    { build: 'oak', at: [-107, -8], turn: 1 }, { build: 'blossom', at: [-106, 6], turn: 2 }, { build: 'pine', at: [-107.5, 1] }, { build: 'oak', at: [-88.2, -14], turn: 4, scale: 0.8 }, { build: 'flowers', at: [-88.6, -5.4] }, { build: 'flowers', at: [-103, -5.6], turn: 2 },
    { build: 'oak', at: [-73.6, -13], turn: 2 }, { build: 'pine', at: [-59, -14], scale: 1.1 }, { build: 'blossom', at: [-43.4, -14.5], turn: 3 }, { build: 'pine', at: [-26.8, -14] }, { build: 'oak', at: [-13, -14.5], turn: 5, scale: 0.8 },
    { build: 'oak', at: [-84.5, 20], turn: 3 }, { build: 'pine', at: [-86.5, 40] }, { build: 'oak', at: [-69.5, 52], turn: 1 }, { build: 'pine', at: [-52, 56] }, { build: 'blossom', at: [-36.4, 55], turn: 2 }, { build: 'oak', at: [-18.5, 46], turn: 4 }, { build: 'pine', at: [-10.5, 29] },
    { build: 'flowers', at: [-70, -7.6], turn: 1 }, { build: 'flowers', at: [-47, -8.4], turn: 2 }, { build: 'flowers', at: [-23.5, -7.6], turn: 3 }, { build: 'flowers', at: [-84.5, 5.5], turn: 4 }, { build: 'flowers', at: [-66, 48], turn: 1 }, { build: 'flowers', at: [-40, 47.6], turn: 2 }, { build: 'flowers', at: [-16.6, 13], turn: 3 },
  ],
  pond: { at: [-50, 30], half: [11.5, 6] },
  park: { at: [-50, 20], r: 14 },
  bridge: { at: [-50, 30], length: 15, width: 2.7, rise: 1.15 },
  ducks: [{ at: [-56, 29.6], r: 1.7, round: 26, from: 0 }, { at: [-56, 29.6], r: 1.7, round: 26, from: 0.1 }, { at: [-56, 29.6], r: 1.7, round: 26, from: 0.18 }, { at: [-43.6, 30.6], r: 1.9, round: -34, from: 0.5 }],
  fountain: [-50, 12.5],
  signs: [
    // Coming from your house.
    { at: [-89.6, -3.3], facing: -EAST, boards: [{ text: 'Lantern Street', picture: 'lantern', toward: [-60, -2] }, { text: 'Park', picture: 'park', toward: [-60, -2] }] },
    { at: [-80.6, -4], facing: -EAST, boards: [{ text: 'Lantern Street', picture: 'lantern', toward: [-60, -4] }, { text: 'Park', picture: 'park', toward: [-79, 12] }] },
    { at: [-53.6, -6.2], facing: -EAST, boards: [{ text: 'Lantern Street', picture: 'lantern', toward: [-20, -2] }, { text: 'Shop', picture: 'shop', toward: [-34, -6] }, { text: 'Park', picture: 'park', toward: [-50, 12] }] },
    // Coming from Lantern Street.
    { at: [-19.4, -3.6], facing: EAST, boards: [{ text: 'My House', picture: 'home', toward: [-90, -2] }, { text: 'Shop', picture: 'shop', toward: [-34, -4] }, { text: 'Park', picture: 'park', toward: [-20.5, 12] }] },
    // Coming out of the park, north and south.
    { at: [-47.7, 3.6], facing: 0, boards: [{ text: 'Lantern Street', picture: 'lantern', toward: [-20, 0] }, { text: 'Shop', picture: 'shop', toward: [-34, 0] }, { text: 'My House', picture: 'home', toward: [-90, 0] }] },
    { at: [-52.6, 39.4], facing: 0, boards: [{ text: 'Park', picture: 'park', toward: [-50, 20] }, { text: 'Lantern Street', picture: 'lantern', toward: [-26, 37] }, { text: 'My House', picture: 'home', toward: [-78, 37] }] },
  ],
  notices: [
    { text: 'Shop', picture: 'shop', at: [-34, 3.28, -7.42], turn: 0, wide: 3.4 },
    { text: 'Opening soon', picture: null, at: [-34, 0.86, -7.36], turn: 0, wide: 1.15 },
  ],
  places: [
    { id: 'lantern-street', at: [-13.6, -1.5], facing: [-12.3, 1, -2.1], reach: 3.2, button: 'Talk to Aunt Mei', leads: { to: 'client' } },
    { id: 'my-house', at: [-96, -7.6], facing: [-96, 1.2, -9.4], reach: 1.9, button: 'Go in', leads: { to: 'home', out: [-96, -4.2] } },
    { id: 'shop', at: [-34, -6], facing: [-34, 1.2, -7.6], reach: 2, button: 'Go in', leads: { to: 'soon', title: 'Shop', text: 'The shop isn’t open yet. Come back soon!' } },
  ],
};
