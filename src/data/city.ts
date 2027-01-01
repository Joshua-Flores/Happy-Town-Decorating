import { cityfolk } from './cityfolk';
import { zamboniJob } from './zamboni';
import { townMap } from './maps';
import { penthouse } from './penthouse';
import type { City } from './types';

const EAST = Math.PI / 2, NORTH = Math.PI, WEST = -Math.PI / 2; // the way a front faces: 0 is south
type Spot = [number, number];
/** Three times the same thing, or as many as there are spots. */
const at = <B extends City['things'][number]['build']>(build: B, spots: [number, number, number?][], more: { scale?: number; birds?: true } = {}) => spots.map(([x, z, turn = 0]) => ({ build, at: [x, z] as Spot, turn, ...more }));

/**
 * New York. x goes east and z goes south, in meters. The avenue runs north and south at x = 0, from the tallest tower down to the park.
 * 42nd Street crosses its north end and 34th Street its south end. Between them are a green square, west, and the building with her penthouse, east.
 * The south half of the park has a skating rink as big as a real ice hockey rink.
 */
export const city: City = {
  id: 'new-york',
  name: 'New York',
  start: { at: [-9.8, 11], yaw: 0 },
  edge: { x: [-57, 57], z: [-74, 137] },
  rink: { at: [0, 112], half: [29.95, 12.45], corner: 12.45 },
  zamboni: { at: [28.96, 100.54], facing: -Math.PI / 4 },
  keepOff: 1.3,
  low: { deep: 0.1, areas: [{ x: [-7, 7], z: [-22, 26] }, { x: [-140, 140], z: [-30, -22] }, { x: [-140, 140], z: [26, 34] }] },
  squares: [{ x: [-14, 14], z: [-76, -34] }, { x: [-49, -12], z: [-18, 22] }, { x: [-7, 7], z: [38, 66] }, { x: [-34.4, 34.4], z: [94, 132] }],
  lawns: [
    { x: [-55, -4.5], z: [73, 84] }, { x: [4.5, 55], z: [73, 84] }, { x: [-41, -21], z: [-6, 10] },
    { x: [-32, -4.5], z: [89.6, 94] }, { x: [4.5, 32], z: [89.6, 94] }, { x: [-55.4, -38.4], z: [89.6, 136] }, { x: [38.4, 55.4], z: [89.6, 136] },
  ],
  crossings: [
    { x: [-7, 7], z: [-21.6, -18.8], along: 'z' }, { x: [-7, 7], z: [22.8, 25.6], along: 'z' },
    { x: [-11.2, -8], z: [-30, -22], along: 'x' }, { x: [8, 11.2], z: [-30, -22], along: 'x' },
    { x: [-11.2, -8], z: [26, 34], along: 'x' }, { x: [8, 11.2], z: [26, 34], along: 'x' },
  ],
  // Cars drive on the right, and only ever turn right, so they never cross each other.
  routes: [
    { cars: 3, through: [[-138, -24], [-2.2, -24], [-2.2, 28], [-138, 28]] },
    { cars: 3, through: [[138, 28], [2.2, 28], [2.2, -24], [138, -24]] },
    { cars: 2, through: [[138, -28], [-138, -28]] },
    { cars: 2, through: [[-138, 32], [138, 32]] },
  ],
  pigeons: [{ at: [-19, 14.5], r: 4, count: 7 }, { at: [6, -58], r: 4.5, count: 6 }],
  roads: [
    // The sidewalks: both sides of the avenue, and both sides of the two streets.
    { width: 2.6, through: [[-9.8, -32], [-9.8, -20], [-9.8, 0], [-9.8, 24], [-9.8, 36], [-9.8, 50], [-9.8, 67.5]] },
    { width: 2.2, through: [[8.7, -32], [8.7, -20], [8.7, 0], [8.7, 24], [8.7, 36], [8.7, 50], [8.7, 67.5]] },
    { width: 2.6, through: [[-54, -32], [-30, -32], [0, -32], [30, -32], [54, -32]] },
    { width: 2.6, through: [[-54, -20], [-30, -20], [0, -20], [30, -20], [54, -20]] },
    { width: 2.6, through: [[-54, 24], [-30, 24], [0, 24], [30, 24], [54, 24]] },
    { width: 2.4, through: [[-54, 35.4], [-30, 35.4], [0, 35.4], [30, 35.4], [54, 35.4]] },
    // Around the Big Apple, up to the tower.
    { width: 3, through: [[-9.8, -32], [-9.8, -50], [-9.4, -63], [0, -65.5], [9.4, -63], [8.7, -50], [8.7, -32]] },
    // Around the green square.
    { width: 2.6, through: [[-9.8, 2], [-15.6, 2]] },
    { width: 2.6, through: [[-15.6, 2], [-16, -9], [-31, -11.4], [-45, -9], [-45.6, 2], [-45, 12], [-31, 13.6], [-16, 13], [-15.6, 2]] },
    { width: 2.4, through: [[-31, -20], [-31, -11.4]] }, { width: 2.4, through: [[-31, 13.6], [-31, 24]] },
    // The end of the avenue is for walking, and leads through the arch into the park.
    { width: 3, through: [[0, 35.4], [0, 50], [0, 60], [0, 70], [0, 86.6]] },
    { width: 3, through: [[-54, 69.6], [-30, 69.6], [0, 69.6], [30, 69.6], [54, 69.6]] },
    { width: 3, through: [[-54, 87], [-30, 87], [0, 87], [30, 87], [54, 87]] },
    // Around the rink.
    { width: 2.8, through: [[-36, 87], [-36, 100], [-36, 112], [-36, 126], [-33, 133.8], [-16, 134.4], [0, 134.4], [16, 134.4], [33, 133.8], [36, 126], [36, 112], [36, 100], [36, 87]] },
  ],
  plazas: [],
  buildings: [
    // The tallest tower of all.
    { at: [0, -87], turn: 0, wide: 36, deep: 22, high: 98, facade: 'deco', trim: '#F7EAD2', street: 'lobby', steps: [{ from: 24.8, inside: 3 }, { from: 58.8, inside: 5.6 }, { from: 82.6, inside: 7.6 }], top: 'spire' },
    // North of 42nd Street.
    { at: [24.5, -43], turn: 0, wide: 20, deep: 18, high: 45.2, facade: 'stone', trim: '#FFF3E0', street: 'lobby', steps: [{ from: 34.0, inside: 2 }], top: 'dome' },
    { at: [46, -43], turn: 0, wide: 22.5, deep: 18, high: 62.2, facade: 'glass', trim: '#E8F1F6', street: 'lobby', top: 'mast' },
    { at: [-49, -43], turn: 0, wide: 16.5, deep: 18, high: 38.4, facade: 'brick', street: 'shop', front: '#3F7F74', top: 'tank' },
    { at: [25.5, -64], turn: WEST, wide: 22, deep: 22, high: 78.2, facade: 'grid', tint: '#F3E8F4', street: 'wall', top: 'garden' },
    { at: [47.5, -64], turn: 0, wide: 20, deep: 22, high: 54.4, facade: 'brick', tint: '#FFE6D8', street: 'wall', top: 'tank' },
    { at: [-26.5, -63], turn: EAST, wide: 24, deep: 24, high: 68, facade: 'deco', tint: '#F2E4E8', trim: '#EBD7D4', street: 'wall', steps: [{ from: 47.6, inside: 3 }], top: 'dome' },
    { at: [-48.5, -64], turn: 0, wide: 18, deep: 22, high: 88.4, facade: 'glass', tint: '#E6F2EE', trim: '#DDEBE8', street: 'wall', steps: [{ from: 68, inside: 2.4 }], top: 'mast' },
    // Between the streets, on the east side. Her penthouse is on top of the glass tower.
    { at: [22.5, 1.5], turn: WEST, wide: 17, deep: 21, high: 55.4, facade: 'glass', trim: '#FFFDF8', street: 'lobby', top: 'penthouse' },
    { at: [20, 16], turn: WEST, wide: 12, deep: 16, high: 18, facade: 'brick', tint: '#FFEBDD', street: 'shop', front: '#D8453C', top: 'tank' },
    { at: [35, -12.5], turn: NORTH, wide: 16, deep: 11, high: 31.6, facade: 'stone', tint: '#FBE9E4', street: 'shop', front: '#5C6FB8', top: 'garden' },
    { at: [50, -8], turn: NORTH, wide: 14, deep: 20, high: 48.6, facade: 'grid', street: 'shop', front: '#2F8F94', top: 'tank' },
    { at: [38.2, 1.5], turn: 0, wide: 10.4, deep: 17, high: 40.8, facade: 'brick', street: 'wall', top: 'tank' },
    { at: [35.5, 16], turn: 0, wide: 15, deep: 12, high: 24.8, facade: 'brick', tint: '#F4DCE0', street: 'shop', front: '#8A5BB4', top: 'tank' },
    { at: [50, 12], turn: 0, wide: 14, deep: 20, high: 41.8, facade: 'deco', street: 'shop', front: '#C98A2E', steps: [{ from: 31.6, inside: 2 }], top: 'garden' },
    // Behind the green square.
    { at: [-53, -8], turn: EAST, wide: 20, deep: 8, high: 35.0, facade: 'stone', street: 'shop', front: '#3E7FC4' },
    { at: [-53, 12], turn: EAST, wide: 20, deep: 8, high: 28.2, facade: 'brick', street: 'shop', front: '#B0563C', top: 'garden' },
    // South of 34th Street.
    { at: [-18.5, 44], turn: EAST, wide: 12, deep: 13, high: 21.4, facade: 'stone', tint: '#FFF0E6', street: 'shop', front: '#D9608F', top: 'garden' },
    { at: [-18.5, 58], turn: EAST, wide: 16, deep: 13, high: 14.6, facade: 'brick', street: 'shop', front: '#2F6F9E', top: 'tank' },
    { at: [-41, 57], turn: 0, wide: 32, deep: 18, high: 51, facade: 'grid', tint: '#EFE6DC', street: 'wall', steps: [{ from: 34, inside: 3 }], top: 'mast' },
    { at: [18.5, 44], turn: WEST, wide: 12, deep: 13, high: 28.2, facade: 'stone', tint: '#EFE8F6', street: 'shop', front: '#C77B2C', top: 'tank' },
    { at: [18.5, 58], turn: WEST, wide: 16, deep: 13, high: 18, facade: 'brick', tint: '#FFE9E9', street: 'shop', front: '#E0527F', top: 'garden' },
    { at: [50.2, 46], turn: NORTH, wide: 13.6, deep: 16, high: 45.2, facade: 'glass', street: 'shop', front: '#3E9A8C', top: 'mast' },
    { at: [41, 60], turn: 0, wide: 32, deep: 12, high: 61.2, facade: 'deco', tint: '#F6E8DC', street: 'wall', steps: [{ from: 44.2, inside: 2.4 }], top: 'dome' },
  ],
  things: [
    { build: 'doubleDecker', at: [-5.6, 8] }, { build: 'busStop', at: [-7.6, 6.4], turn: WEST }, { build: 'mapStand', at: [-12.9, 10.8], turn: EAST },
    { build: 'theatre', at: [19.5, -12.5], turn: WEST }, { build: 'library', at: [-27, -42.4] }, { build: 'fashionHouse', at: [34, 46], turn: NORTH },
    { build: 'brownstoneRed', at: [-53, 43], turn: NORTH }, { build: 'brownstoneCream', at: [-45, 43], turn: NORTH }, { build: 'brownstoneBrown', at: [-37, 43], turn: NORTH }, { build: 'brownstoneRose', at: [-29, 43], turn: NORTH },
    { build: 'lobbyCanopy', at: [12, 1.5], turn: WEST },
    { build: 'bigApple', at: [0, -50] },
    // The green square: grass and trees, with tables in the shade.
    ...at('oak', [[-38, -2.6, 1], [-24, 6.6, 3]], { scale: 1.05 }), ...at('blossom', [[-24.4, -2.8, 2], [-37.6, 6.8]]),
    ...at('flowers', [[-31, -4.2, 1], [-31, 8.2, 3], [-39.4, 2, 2], [-22.6, 2, 4]]),
    { build: 'cafeTableRed', at: [-33.4, 0.4] }, { build: 'cafeTableBlue', at: [-28.6, 0.6], turn: 1 }, { build: 'cafeTableYellow', at: [-31, 4.4], turn: 2 },
    // The rink in the park, with stands on both sides and flags all around it.
    { build: 'rink', at: [0, 112] }, { build: 'zamboniPad', at: [28.96, 100.54], turn: -Math.PI / 4 }, { build: 'goldenSkater', at: [-6.4, 91.6] }, { build: 'snackCart', at: [6.4, 91.4], turn: NORTH },
    { build: 'standLong', at: [0, 128.6], turn: NORTH }, { build: 'standShort', at: [-13, 95.4] }, { build: 'standShort', at: [13, 95.4] },
    ...(['flagSun', 'flagSea', 'flagLeaf', 'flagRose', 'flagPlum'] as const).flatMap((f, i) => [-1, 1].map((s) => ({ build: f, at: [s * (10.4 + i * 4.6), 91.2] as Spot })).concat([-1, 1].map((s) => ({ build: f, at: [s * 33.4, 102 + i * 5] as Spot })))),
    ...at('bench', [[-38, 16.6, NORTH], [-24, 16.6, NORTH], [-38, -14.6], [-24, -14.6]]),
    ...at('planter', [[-47.6, -3, EAST], [-47.6, 7, EAST], [-13.2, -13, EAST], [-13.2, 18, EAST]]),
    { build: 'snackCart', at: [-15.2, -15], turn: 0.5 },
    // In front of the tower.
    ...at('planter', [[-12.8, -40, EAST], [-12.8, -56, EAST], [12.8, -40, EAST], [12.8, -56, EAST], [-6.5, -71.8], [6.5, -71.8]]),
    ...at('bench', [[-5.4, -44, EAST], [5.4, -44, WEST], [-5.4, -56, EAST], [5.4, -56, WEST]]),
    // Along the avenue and the streets, by the curb.
    ...at('cityLamp', [[-7.6, -13, EAST], [-7.6, 0, EAST], [-7.6, 17, EAST], [7.6, -13, EAST], [7.6, -4, EAST], [7.6, 9, EAST], [7.6, 18, EAST], [-24, -21.4], [-42, -21.4], [24, -21.4], [42, -21.4], [-24, -30.6], [-42, -30.6], [24, -30.6], [42, -30.6], [-24, 25.4], [-42, 25.4], [24, 25.4], [42, 25.4], [-24, 34.6], [-42, 34.6], [22, 34.6], [46, 34.6], [-6.6, 41, EAST], [6.6, 41, EAST], [-6.6, 63, EAST], [6.6, 63, EAST], [-20, 71.6], [20, 71.6], [-42, 71.6], [42, 71.6]]),
    ...at('trafficLight', [[-7.6, -18.2, 0], [7.6, -18.2, 0], [-7.6, 22.2, NORTH], [7.6, 22.2, NORTH], [-12, -30.6, EAST], [12, -30.6, WEST], [-12, 34.6, EAST], [12, 34.6, WEST]]),
    ...at('oak', [[-7.9, -7], [7.9, -8.6, 2], [7.9, 14, 1], [-16, -21.3, 3], [-34, -21.3, 1], [33, -21.3, 4], [50, -21.3], [-34, 25.3, 2], [-16, 25.3], [16, 25.3, 5], [33, 25.3, 1], [50, 25.3, 3], [-33, -30.7, 2], [16.5, -30.7], [33, -30.7, 1]], { scale: 0.72 }),
    { build: 'newsstand', at: [-11, -11], turn: EAST }, { build: 'snackCart', at: [5.2, 63.2], turn: WEST },
    ...at('hydrant', [[-7.6, 20], [7.6, -11], [-20, 34.6], [28, 25.4], [-28, -30.6]]), ...at('postBox', [[-7.8, -15.6, WEST], [13.4, 24.9], [-14.8, 34.5, NORTH]]), ...at('trashCan', [[-7.6, 14.6], [7.6, 6], [-17.4, -15.4], [-7.6, -11], [12.6, -20.8], [-13, 25], [10.6, -66]]),
    // The end of the avenue: tables in the sun.
    ...at('cafeTableRed', [[-4.6, 44], [4.6, 53.4]]), ...at('cafeTableBlue', [[-4.6, 48.6, 1], [4.6, 44, 2]]), ...at('cafeTableYellow', [[-4.6, 53.4, 2], [4.6, 48.6, 1]]),
    ...at('planter', [[-3.6, 38.8], [3.6, 38.8], [-5.8, 58.4, EAST], [5.8, 58.4, EAST]]),
    // The park.
    { build: 'parkArch', at: [0, 67.8] },
    ...at('oak', [[-14, 76.4, 1], [-28, 81, 3], [-46, 76, 2], [13, 81.4, 4], [31, 76.2, 1], [47, 81, 2]], { scale: 1.1, birds: true }), ...at('blossom', [[-8.6, 81, 2], [-21, 76.6], [-37, 77, 4], [9.4, 76, 1], [22, 77.6, 3], [39, 80.6]]), ...at('pine', [[-52, 81.6], [52, 76.4]]),
    ...at('flowers', [[-17, 81, 1], [-33, 75, 2], [17, 75, 3], [35, 81.6], [-42, 81.4, 4], [44, 75, 5]]),
    ...at('bench', [[-12, 72.0], [-26, 72.0], [12, 72.0], [26, 72.0], [-16, 85.1, NORTH], [16, 85.1, NORTH], [-36, 85.1, NORTH], [36, 85.1, NORTH]]),
    ...at('ironFence', Array.from({ length: 28 }, (_, i) => [-54 + i * 4, 137] as Spot)), ...at('ironFence', [-1, 1].flatMap((s) => Array.from({ length: 18 }, (_, i) => 68 + i * 4).map((z): [number, number, number] => [s * 56.4, z, EAST]))),
    ...at('hedge', [-1, 1].flatMap((s) => Array.from({ length: 18 }, (_, i) => 68 + i * 4).map((z): [number, number, number] => [s * 57.6, z, EAST]))), ...at('hedge', Array.from({ length: 29 }, (_, i) => [-56 + i * 4, 138.2] as Spot)),
    ...at('oak', [[-44, 94, 2], [-51, 104, 4], [-43, 113, 1], [-50, 122, 3], [-43, 131], [44, 94, 3], [51, 103, 1], [43, 112, 4], [50, 121], [43, 131, 2]], { scale: 1.1 }), ...at('pine', [[-51, 95], [-45, 103.6], [-51.4, 113], [-44.4, 122.6], [-51, 131], [51, 95], [45, 103], [51.4, 112.6], [44.4, 122], [51, 131]]),
    ...at('blossom', [[-41, 98.4, 1], [41, 98.8, 3], [-41, 107.4], [41, 116.8, 2]]), ...at('flowers', [[-41, 117, 2], [41, 107, 4], [-47, 127, 1], [47, 127, 3]]),
    ...at('bench', [[-39.2, 104, EAST], [-39.2, 120, EAST], [39.2, 104, WEST], [39.2, 120, WEST]]),
    ...at('cityLamp', [[-38.6, 90.4], [38.6, 90.4], [-38.6, 112, EAST], [38.6, 112, EAST], [-24, 131.9], [24, 131.9], [0, 131.9]]),
    // The railway over both ends of the streets, where the city goes on without her.
    { build: 'railDeck', at: [60.5, 53] }, { build: 'railDeck', at: [-60.5, 53] },
    ...at('railPost', [-1, 1].flatMap((s) => [-72, -52, -33, -19, 4, 23, 37, 52, 66, 82, 98, 114, 130, 146, 162].map((z): [number, number] => [s * 60.5, z]))),
    ...at('planter', [-1, 1].flatMap((s) => [-32.8, -31, -21, -19.2, 23, 25, 35, 37].map((z): [number, number] => [s * 57.4, z]))),
  ],
  signs: [
    // At the bus stop.
    { at: [-12.3, 7.4], facing: 0, boards: [{ text: 'Penthouse', picture: 'penthouse', toward: [12, 1.5] }, { text: 'Tallest tower', picture: 'tower', toward: [-9, -70] }, { text: 'Library', picture: 'book', toward: [-27, -33] }, { text: 'Ice rink', picture: 'skate', toward: [-9, 98] }] },
    { at: [-12.3, 14.4], facing: NORTH, boards: [{ text: 'Fashion house', picture: 'fashion', toward: [-6, 40] }, { text: 'Park', picture: 'park', toward: [-9, 80] }, { text: 'Ice rink', picture: 'skate', toward: [-9, 98] }] },
    // On the corners.
    { at: [12.4, 22.9], facing: NORTH, boards: [{ text: 'Fashion house', picture: 'fashion', toward: [34, 30] }, { text: 'Park', picture: 'park', toward: [10, 80] }] },
    { at: [12.2, -19.3], facing: 0, boards: [{ text: 'Library', picture: 'book', toward: [-20, -32] }, { text: 'Tallest tower', picture: 'tower', toward: [6, -74] }] },
    { at: [12.6, -32.6], facing: NORTH, boards: [{ text: 'Penthouse', picture: 'penthouse', toward: [11, 2] }, { text: 'Bus home', picture: 'bus', toward: [-6, 8] }, { text: 'Ice rink', picture: 'skate', toward: [-9, 98] }] },
    { at: [12.6, 36.8], facing: WEST, boards: [{ text: 'Fashion house', picture: 'fashion', toward: [40, 37] }] },
    { at: [-4.6, 63.4], facing: 0, boards: [{ text: 'Bus home', picture: 'bus', toward: [-6, 8] }, { text: 'Fashion house', picture: 'fashion', toward: [34, 37] }, { text: 'Tallest tower', picture: 'tower', toward: [-4, -70] }] },
  ],
  notices: [
    { text: 'Star Theater', picture: 'star', at: [9.28, 4.14, -12.5], turn: WEST, wide: 4.6 },
    { text: 'Library', picture: 'book', at: [-27, 9.72, -35.17], turn: 0, wide: 3.6 },
    { text: 'Fashion House', picture: 'fashion', at: [34, 3.76, 36.05], turn: NORTH, wide: 4.2 },
    { text: 'Pizza', picture: 'pizza', at: [11.83, 3.32, 16], turn: WEST, wide: 3.1 },
    { text: 'Books', picture: 'book', at: [-11.83, 3.32, 58], turn: EAST, wide: 3.1 },
    { text: 'Flowers', picture: 'flower', at: [-11.83, 3.32, 44], turn: EAST, wide: 3.1 },
    { text: 'Bagels', picture: null, at: [11.83, 3.32, 44], turn: WEST, wide: 2.8 },
    { text: 'Candy', picture: 'sweet', at: [11.83, 3.32, 58], turn: WEST, wide: 3.1 },
    { text: 'Toys', picture: 'star', at: [35.5, 3.32, 22.17], turn: 0, wide: 3.1 },
    { text: 'Hot chocolate', picture: null, at: [-48.83, 3.32, 12], turn: EAST, wide: 3.2 },
    { text: 'Mittens', picture: null, at: [-48.83, 3.32, -8], turn: EAST, wide: 3.1 },
    { text: 'Music', picture: null, at: [35, 3.32, -18.17], turn: NORTH, wide: 2.8 },
    { text: 'Hats', picture: null, at: [50, 3.32, -18.17], turn: NORTH, wide: 2.6 },
    { text: 'Shoes', picture: 'shop', at: [50.2, 3.32, 37.83], turn: NORTH, wide: 3.0 },
    { text: `Maps $${townMap.price}`, picture: 'map', at: [-12.42, 0.52, 10.8], turn: EAST, wide: 1.2 },
    { text: 'Happy Town', picture: 'bus', at: [-5.6, 2.06, 12.68], turn: 0, wide: 1.4 },
  ],
  places: [
    { id: 'map', at: [-11.0, 9.3], facing: [-12.6, 1.2, 9.1], reach: 1.8, keepOff: 0.8, button: `Talk to ${townMap.seller.name}`, leads: { to: 'map' } },
    { id: 'bus', at: [-8.2, 11.2], facing: [-6.7, 1.3, 11.2], reach: 1.9, button: 'Take the bus home', leads: { to: 'bus', out: [-9.8, 11] } },
    { id: 'penthouse', at: [10.3, 1.5], facing: [11.3, 1.2, 0.5], reach: 1.9, button: `Talk to ${penthouse.doorman.name}`, leads: { to: 'penthouse', out: [8.7, 1.5] } },
    { id: 'tower', at: [0, -73.0], facing: [0, 1.4, -75.6], reach: 2.6, button: 'Light the tower', leads: { to: 'tower', out: [0, -70.5] } },
    { id: 'rink', at: [0, 97.4], facing: [0, 1, 98.8], reach: 2.4, button: 'Go ice skating', leads: { to: 'rink', out: [0, 96.6] }, also: { button: zamboniJob.button, leads: { to: 'zamboni', out: [26, 97.6] } } },
    { id: 'zamboni', at: [26.6, 98.2], facing: [28.96, 1.2, 100.54], reach: 2.2, button: zamboniJob.button, leads: { to: 'zamboni', out: [26, 97.6] } },
    { id: 'fashion', at: [34, 36.9], facing: [34, 1.4, 38.4], reach: 1.9, button: 'Go into the fashion house', leads: { to: 'fashion', out: [34, 36.7] } },
    { id: 'library', at: [-27, -33.5], facing: [-27, 1.4, -35.4], reach: 2.3, button: 'Go into the library', leads: { to: 'library', out: [-27, -32.9] } },
  ],
  people: cityfolk,
};
