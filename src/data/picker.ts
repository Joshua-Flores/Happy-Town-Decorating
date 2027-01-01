import { BOOKS, thingOf } from './books';
import type { FurnitureId } from './furniture';
import { canPlace } from './specials';

/** The big picker: tabs down the side, and a row for each kind of thing. Everything for the house is in here once. */
export interface PickerTab { name: string; groups: { name: string; things: FurnitureId[] }[] }
const tab = (name: string, groups: Record<string, FurnitureId[]>): PickerTab => ({ name, groups: Object.entries(groups).map(([name, things]) => ({ name, things })) });

export const STORE_TAB = 'From the store';
export const BOOK_TAB = 'Library books';
export const PICKER: PickerTab[] = [
  tab('Beds and seats', {
    Beds: ['bed', 'bunkBed', 'canopyBed', 'cloudBed', 'carBed', 'moonBed'],
    Sofas: ['sofa', 'cornerSofa', 'heartSofa', 'cloudSofa', 'fancySofa'],
    'Cozy chairs': ['armchair', 'eggChair', 'hangingChair', 'rockingChair', 'bunnyChair', 'beanbag'],
    Chairs: ['chair', 'deskChair', 'toadChair', 'bench'],
    Stools: ['stool', 'barStool', 'pouf', 'mushroomStool'],
  }),
  tab('Tables and storage', {
    Tables: ['diningTable', 'roundTable', 'picnicTable'],
    'Low tables': ['coffeeTable', 'heartTable', 'stumpTable', 'teaTable'],
    Desks: ['desk', 'vanity', 'craftDesk', 'computerDesk'],
    Shelves: ['bookshelf', 'lowShelf', 'ladderShelf', 'cubeShelf', 'treeShelf'],
    'Wall shelves': ['shelf', 'longShelf', 'heartShelf'],
    'Beside the bed': ['nightstand', 'roundNightstand'],
    'Clothes and toys': ['wardrobe', 'fairyCloset', 'dresser', 'tallDrawers', 'clothesRack', 'toyChest'],
  }),
  tab('Lights', {
    'Floor lamps': ['floorLamp', 'archLamp', 'paperLamp'],
    'Little lamps': ['tableLamp', 'moonLamp', 'mushroomLamp', 'lavaLamp', 'bunnyLamp', 'starLamp', 'candles'],
    'Ceiling lights': ['roundLight', 'chandelier', 'cloudLight', 'pendants', 'starLights', 'discoBall'],
    'Wall lights': ['fairyLights', 'lanternString', 'neonHeart', 'neonStar', 'neonMoon', 'neonRainbow'],
  }),
  tab('Cozy', {
    Rugs: ['rugRound', 'rugRainbow', 'rugStripes', 'rugHeart', 'rugFlower', 'rugCloud', 'rugStar', 'rugFluffy', 'rugChecks', 'rugPaw'],
    Fireplaces: ['fireplace', 'whiteFireplace', 'woodStove'],
    'Pillows and blankets': ['cushions', 'floorPillow', 'blanketBasket'],
    'Tents and forts': ['teepee', 'blanketFort'],
    'House plants': ['plant', 'monstera', 'palm', 'tallCactus', 'cactus', 'succulents', 'bonsai', 'hangingPlant', 'shelfPlant'],
    Flowers: ['vase', 'tulips', 'roses', 'sunflowers'],
  }),
  tab('Pictures and clocks', {
    Pictures: ['painting', 'catPicture', 'moonPicture', 'flowerPicture', 'pandaPicture', 'photoWall', 'poster', 'worldMap'],
    Clocks: ['clock', 'catClock', 'cuckooClock', 'tallClock'],
    Mirrors: ['mirror', 'roundMirror', 'tallMirror'],
  }),
  tab('Stuffed animals', {
    Giant: ['giantTeddy', 'giantBunny', 'giantCat', 'giantPanda', 'giantUnicorn', 'giantPenguin', 'giantFrog', 'giantOctopus', 'giantDuck', 'giantDino', 'giantWhale', 'giantTurtle'],
    'Pets and farm': ['bunny', 'kitty', 'puppy', 'mouse', 'pig', 'lamb', 'duck'],
    Forest: ['teddy', 'fox', 'hedgehog', 'reindeer', 'frog', 'bee', 'snake'],
    'Far away': ['pandaPlush', 'koala', 'elephant', 'lion', 'tiger', 'penguin'],
    Sea: ['octopus', 'turtle', 'whale', 'axolotl'],
    'Make-believe': ['unicorn', 'dragonPlush', 'dino'],
    'Lots at once': ['plushPile', 'plushBasket', 'plushTower', 'plushTrain', 'plushHammock'],
  }),
  tab('Panda', {
    Bamboo: ['bambooGrove', 'bambooPot', 'bambooFence'],
    Snacks: ['bambooPile', 'snackBasket', 'iceTreat'],
    'Rest and hide': ['pandaBed', 'hammock', 'hollowLog', 'rockCave', 'mossRock'],
    Play: ['climbTree', 'tireSwing', 'pandaPool', 'snowPile'],
  }),
  tab('Kitchen', {
    Fridges: ['fridge', 'fridgeDouble', 'fridgeMini', 'fridgeGlass', 'fridgeCow'],
    Stoves: ['stove', 'stoveWide', 'stoveOld', 'pizzaOven'],
    'Sinks and dishes': ['kitchenSink', 'farmSink', 'dishwasher'],
    Counters: ['counter', 'drawerCounter', 'island'],
    Cupboards: ['cupboard', 'glassCupboard', 'hutch', 'plateRack', 'potRack'],
    'On the counter': ['toaster', 'mixer', 'blender', 'microwave', 'kettle', 'waffleMaker'],
  }),
  tab('Bathroom', {
    'Tubs and showers': ['bathtub', 'roundTub', 'woodTub', 'shower'],
    Toilets: ['toilet', 'toiletBear', 'toiletOld', 'toiletRoyal'],
    Sinks: ['basin', 'shellSink', 'doubleSink', 'woodSink'],
    'Towels and mats': ['towels', 'towelLadder', 'bathMat'],
    'Little things': ['rubberDucks', 'bathBottles', 'toiletPaper'],
    Laundry: ['washer', 'laundryBasket'],
  }),
  tab('Food', {
    'Cakes and sweets': ['cake', 'bigCake', 'cupcakes', 'donuts', 'macarons', 'berryPie', 'cookieJar', 'sundae'],
    Meals: ['pizza', 'burger', 'sushi', 'pancakes', 'noodles', 'tacos'],
    Drinks: ['teapot', 'lemonade', 'bubbleTea', 'cocoa', 'milkshake'],
    Fruit: ['fruit', 'watermelon'],
    'Carts and machines': ['popcorn', 'gumballs', 'iceCreamCart', 'candyCart', 'cafeCounter', 'vending'],
  }),
  tab('Toys and games', {
    'Screens and games': ['tv', 'bigScreen', 'oldTv', 'gameConsole', 'laptop'],
    Arcade: ['arcade', 'pinball', 'clawMachine', 'foosball'],
    'Jump and play': ['trampoline', 'slide', 'ballPit', 'hoopGame', 'skateboard', 'hopscotch'],
    'Big toys': ['dollhouse', 'toyCastle', 'toyRocket', 'rockingHorse', 'trainSet'],
    'Little toys': ['robot', 'blocks', 'airplane', 'kite'],
  }),
  tab('Art, music, science', {
    Art: ['easel', 'chalkboard', 'craftCart', 'paintSet', 'pencilCup', 'sewing', 'yarnBasket'],
    Pianos: ['piano', 'grandPiano', 'keyboard'],
    Strings: ['guitar', 'ukulele', 'violin', 'harp'],
    'More music': ['drums', 'xylophone', 'microphone', 'speaker', 'recordPlayer'],
    Space: ['telescope', 'moonRocket', 'planets'],
    Science: ['microscope', 'potions', 'volcano', 'globe', 'dinoBones', 'bigRobot'],
  }),
  tab('Parties', {
    Balloons: ['balloons', 'heartBalloon', 'balloonArch'],
    Birthday: ['partyTable', 'presents', 'littleGift', 'partyHats', 'pinata'],
    'Hang them up': ['flags', 'streamers', 'pompoms', 'starBurst'],
    Winter: ['christmasTree', 'littleTree', 'snowman', 'gingerHouse', 'nutcracker', 'menorah', 'wreath', 'stockings'],
    'Spooky and fall': ['jackLantern', 'pumpkins', 'cauldron', 'ghosts', 'leafGarland'],
    'Spring and more': ['easterBasket', 'bigEgg', 'heartString', 'redLanterns'],
  }),
  tab('Garden', {
    Trees: ['appleTree', 'blossomTree', 'lemonTree', 'pineTree'],
    'Garden flowers': ['flowerBed', 'roseBush', 'bigSunflowers', 'windowBox', 'veggieBed'],
    Water: ['fountain', 'pond', 'birdBath', 'wateringCan'],
    'Sit outside': ['swing', 'sunTable', 'picnicBlanket'],
    Decorations: ['gnome', 'toadstools', 'windmill', 'beehive', 'fence', 'steppingStones', 'gardenLights', 'butterflies'],
  }),
  tab('Pets', {
    'Beds and houses': ['petBed', 'petHouse', 'petTent', 'bunnyHutch', 'duckHouse'],
    'Tanks and cages': ['fishTank', 'fishBowl', 'turtleTank', 'hamster', 'birdCage'],
    'For cats': ['catTree', 'scratchPost', 'catTunnel'],
    'Food and toys': ['petBowls', 'petBall', 'petToys'],
  }),
  tab('Walls', {
    'Stripes and checks': ['cream', 'stripes', 'thinStripes', 'wideStripes', 'rainbowStripes', 'gingham', 'checks', 'plaid'],
    Shapes: ['dots', 'diamonds', 'zigzag', 'waves', 'scallops', 'hearts', 'stars', 'moons', 'confetti'],
    'Flowers and sky': ['daisies', 'rosePaper', 'leaves', 'butterflyPaper', 'clouds', 'raindrops', 'snowflakes', 'rainbow'],
    'Food and mushrooms': ['strawberries', 'lemons', 'cherries', 'mushrooms'],
    'Animals and fun': ['cats', 'pandas', 'paws', 'bubbles', 'balloonPaper', 'rockets', 'musicNotes'],
    'Wood and brick': ['bricks', 'woodWall', 'halfPanels', 'wallTiles'],
    'Big pictures': ['forestWall', 'mountainWall', 'castleWall', 'cityWall', 'seaWall', 'spaceWall'],
  }),
  tab('Floors', {
    Wood: ['oakFloor', 'walnutFloor', 'paintedBoards', 'herringbone', 'parquet', 'strawMats'],
    Tiles: ['checkFloor', 'bigChecks', 'tileFloor', 'whiteTiles', 'marble', 'hexTiles', 'starTiles', 'mosaic', 'terrazzo'],
    Carpets: ['pinkCarpet', 'mintCarpet', 'shaggyCarpet', 'stripedCarpet', 'dottedCarpet', 'heartCarpet', 'galaxyFloor'],
    'Stone and brick': ['stoneFloor', 'brickFloor'],
    'Outside floors': ['grassFloor', 'meadow', 'sand', 'snowFloor'],
    'Make-believe': ['water', 'lava', 'cloudFloor', 'rainbowFloor'],
  }),
  // Only what she has bought shows.
  tab(STORE_TAB, {
    'Forest set': ['leafBed', 'branchDesk', 'acornChair', 'fireflyLamp', 'mossRug'],
    'Cool and stylish': ['curvySofa', 'loungeChair', 'glassTable', 'archShelf', 'lightMirror', 'globeLamp', 'twistCandles'],
    'Extra big': ['treehouseBed', 'giantAquarium'],
  }),
  // Empty until she borrows some.
  tab(BOOK_TAB, { Books: BOOKS.map((b) => thingOf(b.id)) }),
];

/** Other words for things, so that searching for them works too. The keys are group names. */
export const ALSO: Record<string, string> = {
  Sofas: 'couch', Fridges: 'refrigerator freezer', Stoves: 'oven cooker', Cupboards: 'cabinet', 'Clothes and toys': 'closet wardrobe', 'Wall lights': 'neon string lights', Rugs: 'carpet mat',
  Giant: 'plushie plush stuffie', 'Pets and farm': 'plushie plush stuffie', Forest: 'plushie plush stuffie', 'Far away': 'plushie plush stuffie', Sea: 'plushie plush stuffie', 'Lots at once': 'stuffie',
  'Tubs and showers': 'bath', 'Cakes and sweets': 'dessert candy treats', 'Screens and games': 'television computer', 'Big pictures': 'mural', 'Stripes and checks': 'wallpaper', Shapes: 'wallpaper', 'Flowers and sky': 'wallpaper', 'Animals and fun': 'wallpaper', 'Food and mushrooms': 'wallpaper', 'Wood and brick': 'wallpaper',
  Winter: 'christmas hanukkah', 'Spooky and fall': 'halloween pumpkin', 'Spring and more': 'easter valentine new year',
};

/** The rows without the things she still has to buy, and without rows that are empty then. */
export const hers = (groups: PickerTab['groups'], owned: readonly string[]): PickerTab['groups'] => groups.map((g) => ({ ...g, things: g.things.filter((id) => canPlace(id, owned)) })).filter((g) => g.things.length);

/** The rows with everything that fits what she typed. Every word has to fit the thing, its row or its tab. */
export function search(text: string, name: (id: FurnitureId) => string): PickerTab['groups'] {
  const words = text.toLowerCase().split(/\s+/).filter(Boolean);
  return PICKER.flatMap((t) => t.groups.map((g) => ({ name: g.name, things: g.things.filter((id) => { const all = ` ${[name(id), g.name, t.name, ALSO[g.name] ?? ''].join(' ').toLowerCase()}`; return words.every((w) => all.includes(` ${w}`) || all.includes(`-${w}`)); }) }))).filter((g) => g.things.length);
}

/** What is in the bar before she has used anything. */
export const FIRST_THINGS: FurnitureId[] = ['bed', 'sofa', 'diningTable', 'fridge', 'rugRound', 'teddy', 'floorLamp', 'stars', 'pinkCarpet'];
