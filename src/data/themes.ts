import type { FurnitureId } from './furniture';

/** Something the boss wants. Any of `kinds` counts, and so does wallpaper or a floor. */
export interface ThemeWish { text: string; kinds: FurnitureId[]; count: number }
/** What an office can be about. The boss hands them out in this order, and starts again after the last one. */
export interface Theme {
  id: string;
  name: string;
  /** What she can decorate with, in the order of the bar, and what the boss says when she puts it down. Nothing else goes in the office, and none of it goes in her house. */
  things: readonly (readonly [FurnitureId, string])[];
  wishes: ThemeWish[];
  /** The list's line for things he didn't ask for. */
  extras: string;
  pay: number;
  /** How he gives it to her. */
  offer: string;
  photo: string;
}

export const THEMES: readonly Theme[] = [
  {
    id: 'sea',
    name: 'Under the Sea',
    offer: 'Your theme is… Under the Sea! I want to feel like a very rich fish.',
    wishes: [
      { text: 'Walls like the sea', kinds: ['deepSea', 'mermaid'], count: 1 },
      { text: 'A clam chair', kinds: ['clamChair'], count: 1 },
      { text: 'Glowing jellyfish', kinds: ['jellyLight'], count: 2 },
      { text: 'Lots of coral', kinds: ['bigCoral'], count: 3 },
    ],
    extras: 'Surprise me',
    pay: 150,
    photo: 'Under the Sea',
    things: [
      ['clamChair', 'A chair that hugs you back. Fabulous!'],
      ['shellDesk', 'Even mermaids have to answer emails.'],
      ['reefShelf', 'Oh, the little shells! I adore the little shells.'],
      ['bigCoral', 'Coral! So bold. So bumpy.'],
      ['tallWeed', 'Seaweed has never looked so chic.'],
      ['bubbleLamp', 'Bubbles that never pop. Genius!'],
      ['treasure', 'Is that for me? No? Fabulous anyway.'],
      ['jellyLight', 'It glows! And it doesn’t sting. I checked.'],
      ['fishMobile', 'Tiny fish, flying! Why not?'],
      ['porthole', 'Now we’re in a submarine. I love it.'],
      ['seaStars', 'Stars on the wall. Like me, but smaller.'],
      ['fishNet', 'A net! Very captain. Very stylish.'],
      ['seashell', 'I can hear the ocean from here.'],
      ['sandCastle', 'Every office needs a castle.'],
      ['shellRug', 'My shoes feel fancy now.'],
      ['deepSea', 'Did that whale just wink at me?'],
      ['mermaid', 'So many scales! It’s giving mermaid.'],
      ['seaFloor', 'Sand, indoors. You’re so brave!'],
      ['lagoon', 'I’m walking on water. Of course I am.'],
    ],
  },
  {
    id: 'art',
    name: 'Art Studio',
    offer: 'Your theme is… Art Studio! Make a mess. A fabulous one.',
    wishes: [
      { text: 'Giant pencils', kinds: ['giantPencil'], count: 2 },
      { text: 'Shelves full of paint', kinds: ['colorShelf'], count: 1 },
      { text: 'Your own art', kinds: ['myArt', 'myEasel'], count: 2 },
      { text: 'Somewhere to paint', kinds: ['pencilTable'], count: 1 },
    ],
    extras: 'Surprise me',
    pay: 150,
    photo: 'Art Studio',
    things: [
      ['giantPencil', 'For giant ideas!'],
      ['pencilTable', 'Pencils for legs! Who thought of that? You did!'],
      ['colorShelf', 'Look at all those colors. I might cry.'],
      ['paintCanStool', 'Is it wet? No? Then I’ll sit.'],
      ['paintTube', 'Somebody squeezed too hard. Perfect!'],
      ['giantYarn', 'My scarf would like to know who that is.'],
      ['crayonLamp', 'A crayon that lights up. Fabulous!'],
      ['myArt', 'A picture by you! Click it and draw something.'],
      ['myEasel', 'An easel! Click it and draw something for me.'],
      ['bigBrushes', 'Brushes for painting a dinosaur.'],
      ['colorWheel', 'Purple is my favorite. And gold. And all of them.'],
      ['pomPoms', 'Fluffy! It’s like a party for the ceiling.'],
      ['dropLights', 'Drip, drip, glow!'],
      ['brushJar', 'Always have a spare brush, darling.'],
      ['clayPots', 'You can tell that they were made with love.'],
      ['splatRug', 'Oops! Oh, it’s a rug. Fabulous.'],
      ['paintWall', 'Splash! Now that’s a wall.'],
      ['pencilWall', 'So sharp! Get it? Sharp?'],
      ['paintFloor', 'A floor that’s already messy. So smart!'],
      ['colorTiles', 'I want to dance on that floor.'],
    ],
  },
];

/** Everything that belongs to the office. */
export const THEMED: ReadonlySet<string> = new Set(THEMES.flatMap((t) => t.things.map(([id]) => id)));
export const themeOf = (id: string): Theme | undefined => THEMES.find((t) => t.id === id);
/** The one after it. The first one, if there wasn't any yet. */
export const nextTheme = (id: string | null): Theme => THEMES[(THEMES.findIndex((t) => t.id === id) + 1) % THEMES.length];
