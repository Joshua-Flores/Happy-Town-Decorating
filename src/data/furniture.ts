import type { FurnitureModelId } from '../models/furniture';
import type { WALLPAPERS, FLOORINGS } from '../models/papers';
import type { Material, Surface } from './sounds';
import type { LampSpec } from './types';

export type WallpaperId = keyof typeof WALLPAPERS;
export type FlooringId = keyof typeof FLOORINGS;
export type FurnitureId = FurnitureModelId | WallpaperId | FlooringId;

/** Where it goes. Small things also go on top of furniture. */
export type HouseZone = 'floor' | 'small' | 'wall' | 'ceiling' | 'wallpaper' | 'flooring';
export interface Furniture {
  name: string;
  zone: HouseZone;
  material: Material;
  /** Width, height and depth in meters. */
  size: [number, number, number];
  /** Small things can stand here: how high, how wide, how deep, and how far forward its middle is. */
  top?: [number, number, number, number?];
  light?: LampSpec;
}

const WARM: [number, number, number] = [0.7, 0.5, 0.28];
const glow = (y: number, reach = 3.4, color = WARM, z = 0): LampSpec => ({ at: [0, y, z], reach, color });
const make = <K extends string>(zone: HouseZone, list: Record<K, Omit<Furniture, 'zone'>>) => Object.fromEntries(Object.entries<Omit<Furniture, 'zone'>>(list).map(([id, f]) => [id, { ...f, zone }])) as Record<K, Furniture>;
const paper = <K extends string>(zone: HouseZone, material: Material, names: Record<K, string>) => make(zone, Object.fromEntries(Object.entries<string>(names).map(([id, name]) => [id, { name, material, size: [1, 1, 1] }])) as unknown as Record<K, Omit<Furniture, 'zone'>>);

export const FURNITURE: Record<FurnitureId, Furniture> = {
  ...make('floor', {
    bed: { name: 'Bed', material: 'wood', size: [1.35, 1.0, 2.0], top: [0.56, 1.1, 1.7, 0.1] },
    sofa: { name: 'Sofa', material: 'soft', size: [1.9, 0.85, 0.85], top: [0.48, 1.4, 0.5, 0.06] },
    armchair: { name: 'Armchair', material: 'soft', size: [0.95, 0.9, 0.85], top: [0.48, 0.5, 0.5, 0.06] },
    coffeeTable: { name: 'Low table', material: 'wood', size: [1.1, 0.4, 0.65], top: [0.4, 1.0, 0.55] },
    diningTable: { name: 'Table', material: 'wood', size: [1.4, 0.72, 0.9], top: [0.72, 1.3, 0.8] },
    chair: { name: 'Chair', material: 'wood', size: [0.45, 0.9, 0.48], top: [0.48, 0.3, 0.3, 0.04] },
    desk: { name: 'Desk', material: 'wood', size: [1.25, 0.72, 0.6], top: [0.72, 1.15, 0.5] },
    bookshelf: { name: 'Bookshelf', material: 'wood', size: [1.1, 1.8, 0.36], top: [1.8, 1.0, 0.3] },
    wardrobe: { name: 'Wardrobe', material: 'wood', size: [1.2, 1.9, 0.6], top: [1.9, 1.0, 0.5] },
    nightstand: { name: 'Nightstand', material: 'wood', size: [0.5, 0.5, 0.42], top: [0.5, 0.42, 0.36] },
    floorLamp: { name: 'Tall lamp', material: 'metal', size: [0.46, 1.6, 0.46], light: glow(1.4, 4.2) },
    rugRound: { name: 'Round rug', material: 'soft', size: [2.1, 0.03, 2.1] },
    rugRainbow: { name: 'Rainbow rug', material: 'soft', size: [2.0, 0.03, 1.1] },
    rugStripes: { name: 'Striped rug', material: 'soft', size: [2.2, 0.03, 1.5] },
    bathtub: { name: 'Bathtub', material: 'metal', size: [1.6, 0.6, 0.78] },
    toilet: { name: 'Toilet', material: 'glass', size: [0.46, 0.85, 0.68] },
    basin: { name: 'Bathroom sink', material: 'glass', size: [0.7, 0.95, 0.48], top: [0.84, 0.6, 0.12, -0.15] },
    // Cozy
    fireplace: { name: 'Fireplace', material: 'wood', size: [1.4, 1.2, 0.45], top: [1.2, 1.3, 0.35], light: glow(0.45, 3.8, [0.9, 0.42, 0.16], 0.4) },
    plant: { name: 'Big plant', material: 'wood', size: [0.7, 1.3, 0.7] },
    beanbag: { name: 'Beanbag', material: 'soft', size: [0.85, 0.62, 0.85] },
    cushions: { name: 'Cushion pile', material: 'soft', size: [1.0, 0.5, 0.8] },
    teepee: { name: 'Play tent', material: 'soft', size: [1.35, 1.75, 1.35] },
    // Stuffed animals
    giantTeddy: { name: 'Giant teddy', material: 'soft', size: [1.1, 1.35, 1.0] },
    giantBunny: { name: 'Giant bunny', material: 'soft', size: [0.85, 1.5, 0.8] },
    giantCat: { name: 'Giant cat pillow', material: 'soft', size: [1.3, 0.8, 0.8] },
    plushPile: { name: 'Plushie pile', material: 'soft', size: [1.3, 0.8, 1.1] },
    plushBasket: { name: 'Plushie basket', material: 'soft', size: [0.75, 0.85, 0.75] },
    // Fun
    tv: { name: 'TV', material: 'wood', size: [1.5, 1.35, 0.42], light: glow(0.95, 2.4, [0.3, 0.45, 0.62], 0.5) },
    arcade: { name: 'Arcade game', material: 'wood', size: [0.72, 1.65, 0.75], light: glow(1.2, 2.2, [0.6, 0.35, 0.65], 0.6) },
    piano: { name: 'Piano', material: 'wood', size: [1.4, 1.1, 0.62], top: [1.1, 1.3, 0.28, -0.12] },
    guitar: { name: 'Guitar', material: 'wood', size: [0.5, 1.15, 0.45] },
    drums: { name: 'Drums', material: 'wood', size: [1.3, 1.05, 0.95] },
    easel: { name: 'Easel', material: 'wood', size: [0.75, 1.4, 0.65] },
    trampoline: { name: 'Trampoline', material: 'metal', size: [1.4, 0.35, 1.4] },
    // Kitchen
    fridge: { name: 'Fridge', material: 'metal', size: [0.8, 1.75, 0.7] },
    stove: { name: 'Stove', material: 'metal', size: [0.75, 0.9, 0.65], top: [0.9, 0.6, 0.5] },
    kitchenSink: { name: 'Kitchen sink', material: 'metal', size: [1.2, 1.15, 0.62], top: [0.9, 1.1, 0.14, -0.21] },
    counter: { name: 'Counter', material: 'wood', size: [1.0, 0.9, 0.62], top: [0.9, 0.95, 0.56] },
    stool: { name: 'Stool', material: 'wood', size: [0.4, 0.6, 0.4], top: [0.6, 0.24, 0.24] },
    // Pets
    petBed: { name: 'Pet bed', material: 'soft', size: [0.85, 0.26, 0.7] },
    catTree: { name: 'Cat tree', material: 'wood', size: [0.75, 1.55, 0.65], top: [1.5, 0.4, 0.4] },
    petHouse: { name: 'Pet house', material: 'wood', size: [0.85, 0.95, 0.9] },
    fishTank: { name: 'Fish tank', material: 'glass', size: [1.1, 1.25, 0.5], light: glow(0.95, 2.6, [0.25, 0.55, 0.66], 0.3) },
    // Things real pandas like. What the panda does with each is in panda.ts.
    pandaBed: { name: 'Panda bed', material: 'wood', size: [1.6, 1.05, 1.3] },
    bambooGrove: { name: 'Bamboo', material: 'wood', size: [1.1, 2.3, 1.05] },
    bambooPot: { name: 'Potted bamboo', material: 'wood', size: [0.65, 1.5, 0.65] },
    bambooFence: { name: 'Bamboo fence', material: 'wood', size: [1.56, 0.85, 0.16] },
    climbTree: { name: 'Climbing tree', material: 'wood', size: [1.6, 1.8, 1.45] },
    hollowLog: { name: 'Hollow log', material: 'wood', size: [1.54, 0.95, 0.9] },
    rockCave: { name: 'Rock cave', material: 'wood', size: [1.9, 1.25, 1.75] },
    pandaPool: { name: 'Splash pool', material: 'soft', size: [1.9, 0.28, 1.85] },
    snowPile: { name: 'Snow pile', material: 'soft', size: [1.6, 0.7, 1.4] },
    tireSwing: { name: 'Tire swing', material: 'wood', size: [1.85, 2.0, 0.95] },
    hammock: { name: 'Hammock', material: 'soft', size: [2.15, 1.0, 0.68] },
    mossRock: { name: 'Mossy rock', material: 'wood', size: [1.1, 0.6, 0.8] },
  }),
  ...make('small', {
    tableLamp: { name: 'Little lamp', material: 'metal', size: [0.28, 0.44, 0.28], light: glow(0.32, 2.8) },
    moonLamp: { name: 'Moon lamp', material: 'glass', size: [0.32, 0.38, 0.32], light: glow(0.25, 2.8, [0.62, 0.56, 0.42]) },
    candles: { name: 'Candles', material: 'glass', size: [0.3, 0.26, 0.22], light: glow(0.3, 1.8) },
    vase: { name: 'Flowers', material: 'glass', size: [0.28, 0.46, 0.28] },
    cactus: { name: 'Cactus', material: 'glass', size: [0.24, 0.36, 0.22] },
    teddy: { name: 'Teddy bear', material: 'soft', size: [0.34, 0.42, 0.32] },
    bunny: { name: 'Bunny', material: 'soft', size: [0.28, 0.5, 0.28] },
    unicorn: { name: 'Unicorn', material: 'soft', size: [0.3, 0.46, 0.46] },
    octopus: { name: 'Octopus', material: 'soft', size: [0.44, 0.34, 0.44] },
    penguin: { name: 'Penguin', material: 'soft', size: [0.32, 0.4, 0.28] },
    frog: { name: 'Frog', material: 'soft', size: [0.38, 0.32, 0.34] },
    robot: { name: 'Robot', material: 'metal', size: [0.32, 0.46, 0.24] },
    blocks: { name: 'Blocks', material: 'wood', size: [0.4, 0.36, 0.26] },
    toaster: { name: 'Toaster', material: 'metal', size: [0.36, 0.3, 0.22] },
    cake: { name: 'Cake', material: 'glass', size: [0.4, 0.38, 0.4] },
    fruit: { name: 'Fruit bowl', material: 'glass', size: [0.4, 0.26, 0.4] },
    teapot: { name: 'Tea set', material: 'glass', size: [0.46, 0.26, 0.3] },
    petBowls: { name: 'Pet bowls', material: 'metal', size: [0.5, 0.12, 0.24] },
    petBall: { name: 'Ball', material: 'soft', size: [0.22, 0.22, 0.22] },
    hamster: { name: 'Hamster home', material: 'metal', size: [0.52, 0.42, 0.36] },
    bambooPile: { name: 'Bamboo snacks', material: 'wood', size: [0.86, 0.25, 0.58] },
    snackBasket: { name: 'Fruit basket', material: 'wood', size: [0.42, 0.32, 0.42] },
    iceTreat: { name: 'Ice treat', material: 'glass', size: [0.46, 0.55, 0.46] },
  }),
  ...make('wall', {
    shelf: { name: 'Wall shelf', material: 'wood', size: [0.95, 0.12, 0.26], top: [0.03, 0.85, 0.2, 0.13] },
    painting: { name: 'Rainbow painting', material: 'paper', size: [0.8, 0.6, 0.05] },
    catPicture: { name: 'Cat picture', material: 'paper', size: [0.55, 0.68, 0.05] },
    clock: { name: 'Clock', material: 'wood', size: [0.44, 0.44, 0.06] },
    mirror: { name: 'Mirror', material: 'glass', size: [0.56, 0.8, 0.05] },
    fairyLights: { name: 'Fairy lights', material: 'glass', size: [2.0, 0.42, 0.06], light: glow(-0.1, 2.8, WARM, 0.35) },
    neonHeart: { name: 'Neon heart', material: 'glass', size: [0.62, 0.56, 0.06], light: glow(0, 2.6, [0.85, 0.3, 0.5], 0.4) },
    cupboard: { name: 'Wall cupboard', material: 'wood', size: [0.95, 0.62, 0.34] },
    towels: { name: 'Towels', material: 'soft', size: [0.6, 0.6, 0.12] },
  }),
  ...make('ceiling', {
    roundLight: { name: 'Round light', material: 'glass', size: [0.42, 0.6, 0.42], light: glow(-0.5, 5) },
    starLights: { name: 'Star lights', material: 'glass', size: [0.8, 0.8, 0.8], light: glow(-0.5, 4, [0.7, 0.58, 0.32]) },
    discoBall: { name: 'Disco ball', material: 'glass', size: [0.42, 0.7, 0.42], light: glow(-0.6, 4.4, [0.62, 0.45, 0.7]) },
    hangingPlant: { name: 'Hanging plant', material: 'glass', size: [0.6, 0.95, 0.6] },
    airplane: { name: 'Toy airplane', material: 'wood', size: [0.75, 0.62, 0.7] },
  }),
  ...paper('wallpaper', 'paper', { cream: 'Plain cream', stripes: 'Pink stripes', dots: 'Mint dots', stars: 'Night stars', hearts: 'Hearts', clouds: 'Clouds', daisies: 'Daisies', checks: 'Purple checks', leaves: 'Leaves', bricks: 'Bricks', rainbow: 'Rainbow', bubbles: 'Bubbles' }),
  ...paper('flooring', 'wood', { oakFloor: 'Light wood', walnutFloor: 'Dark wood' }),
  ...paper('flooring', 'glass', { checkFloor: 'Pink checks', tileFloor: 'Blue tiles', whiteTiles: 'White tiles' }),
  ...paper('flooring', 'soft', { pinkCarpet: 'Pink carpet', mintCarpet: 'Mint carpet', galaxyFloor: 'Starry carpet', grassFloor: 'Grass' }),
};

/** What each floor sounds like to walk on. */
export const UNDERFOOT: Record<FlooringId, Surface> = { oakFloor: 'wood', walnutFloor: 'wood', checkFloor: 'tile', tileFloor: 'tile', whiteTiles: 'tile', pinkCarpet: 'carpet', mintCarpet: 'carpet', galaxyFloor: 'carpet', grassFloor: 'grass' };

/** The tabs over the tray, in order. */
export const HOUSE_TABS: { name: string; things: FurnitureId[] }[] = [
  { name: 'Furniture', things: ['bed', 'sofa', 'armchair', 'coffeeTable', 'diningTable', 'chair', 'desk', 'bookshelf', 'wardrobe', 'nightstand', 'shelf', 'floorLamp', 'roundLight'] },
  { name: 'Stuffed animals', things: ['giantTeddy', 'giantBunny', 'giantCat', 'plushPile', 'plushBasket', 'teddy', 'bunny', 'unicorn', 'octopus', 'penguin', 'frog'] },
  { name: 'Panda', things: ['bambooGrove', 'bambooPot', 'bambooPile', 'snackBasket', 'iceTreat', 'pandaBed', 'climbTree', 'tireSwing', 'hammock', 'hollowLog', 'rockCave', 'mossRock', 'pandaPool', 'snowPile', 'bambooFence'] },
  { name: 'Cozy', things: ['rugRound', 'rugRainbow', 'rugStripes', 'fairyLights', 'starLights', 'moonLamp', 'tableLamp', 'candles', 'fireplace', 'beanbag', 'cushions', 'plant', 'hangingPlant', 'vase', 'cactus', 'painting', 'catPicture', 'clock'] },
  { name: 'Fun', things: ['tv', 'arcade', 'piano', 'guitar', 'drums', 'discoBall', 'neonHeart', 'teepee', 'trampoline', 'easel', 'airplane', 'robot', 'blocks'] },
  { name: 'Kitchen and bath', things: ['fridge', 'stove', 'kitchenSink', 'counter', 'cupboard', 'stool', 'toaster', 'cake', 'fruit', 'teapot', 'bathtub', 'toilet', 'basin', 'mirror', 'towels'] },
  { name: 'Pets', things: ['petBed', 'petHouse', 'catTree', 'fishTank', 'hamster', 'petBowls', 'petBall'] },
  { name: 'Walls', things: ['cream', 'stripes', 'dots', 'stars', 'hearts', 'clouds', 'daisies', 'checks', 'leaves', 'bricks', 'rainbow', 'bubbles'] },
  { name: 'Floors', things: ['oakFloor', 'walnutFloor', 'checkFloor', 'tileFloor', 'whiteTiles', 'pinkCarpet', 'mintCarpet', 'galaxyFloor', 'grassFloor'] },
];

/** What to do next with the thing you chose. */
export const HOUSE_HINTS: Record<HouseZone, string> = {
  floor: 'Click the floor to put it down',
  small: 'Click the floor, or on top of furniture',
  wall: 'Click a wall to hang it up',
  ceiling: 'Click the ceiling to hang it',
  wallpaper: 'Click a wall to change the whole room',
  flooring: 'Click a floor to change the whole room',
};
