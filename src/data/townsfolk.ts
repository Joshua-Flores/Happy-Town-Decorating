import { FIRST_LOOK, type Look } from './looks';

/** Someone who walks around town. To add a person, add them here; they find their own way along the roads. */
export interface Townsperson {
  id: string;
  name: string;
  /** Grown-ups have longer legs and bodies than kids. */
  grown: boolean;
  /** Compared to everyone else their age. Leave it out for 1. */
  size?: number;
  /** How fast they walk, compared to everyone else their age. Leave it out for 1. */
  pace?: number;
  look: Look;
  /** What they say, one line each time she asks. */
  says: [string, ...string[]];
}

const wears = (look: Partial<Look>): Look => ({ ...FIRST_LOOK, ...look });

export const townsfolk: Townsperson[] = [
  // ---------- kids ----------
  {
    id: 'rosa', name: 'Rosa', grown: false, size: 0.98,
    look: wears({ skin: 'caramel', eyes: 'lashes', eyeColor: 'brown', hair: 'braids', fringe: 'straight', hairColor: 'black', top: 'stripes', topColor: 'teal', bottom: 'shorts', bottomColor: 'denim', shoes: 'sneakers', shoeColor: 'red' }),
    says: ['Three of the ducks always swim together. The other one likes its own space.', 'I tried to count all the street lamps, but I keep losing track by the park.', 'If you stand in the middle of the bridge, you can see the whole pond.'],
  },
  {
    id: 'elliot', name: 'Elliot', grown: false, size: 1.02, pace: 1.12,
    look: wears({ skin: 'porcelain', eyeColor: 'green', paint: 'freckles', hair: 'short', fringe: 'swept', hairColor: 'ginger', top: 'hoodie', topColor: 'green', bottom: 'pants', bottomColor: 'brown', shoes: 'sneakers', shoeColor: 'white' }),
    says: ['I’m walking every road in town today. I have two left.', 'The signposts are never wrong. I checked.', 'My favorite tree is the big oak by the park.'],
  },
  {
    id: 'amara', name: 'Amara', grown: false,
    look: wears({ skin: 'espresso', eyes: 'sparkle', eyeColor: 'hazel', hair: 'puffs', fringe: 'none', hairColor: 'black', top: 'star', topColor: 'purple', bottom: 'tutu', bottomColor: 'yellow', shoes: 'boots', shoeColor: 'purple', earrings: 'studs', earringColor: 'gold' }),
    says: ['I’m making up a dance. So far it’s mostly spinning.', 'Purple and yellow look great together. That’s just a fact.', 'Do you ever change a whole room because of one pillow? I do.'],
  },
  {
    id: 'kenji', name: 'Kenji', grown: false, size: 0.94,
    look: wears({ skin: 'honey', eyeColor: 'brown', hair: 'short', fringe: 'spiky', hairColor: 'black', top: 'tee', topColor: 'orange', bottom: 'shorts', bottomColor: 'green', shoes: 'rain', shoeColor: 'yellow', glasses: 'round', glassesColor: 'black' }),
    says: ['I wear rain boots every day. Then I’m always ready.', 'I’m drawing a map of the town. The pond keeps coming out too big.', 'You can smell the blossom trees before you see them.'],
  },
  {
    id: 'freya', name: 'Freya', grown: false, size: 1.04,
    look: wears({ skin: 'peach', eyes: 'round', eyeColor: 'gray', hair: 'long', fringe: 'parted', hairColor: 'blonde', top: 'long', topColor: 'sky', bottom: 'pinafore', bottomColor: 'pink', shoes: 'straps', shoeColor: 'white' }),
    says: ['I’m saving up for something in the shop. I just don’t know what yet.', 'I think the yellow flowers would look good in a kitchen.', 'I read on the bench by the pond. The ducks don’t mind.'],
  },
  {
    id: 'mateo', name: 'Mateo', grown: false, pace: 1.15,
    look: wears({ skin: 'almond', eyes: 'smiley', eyeColor: 'brown', hair: 'curls', fringe: 'none', hairColor: 'dark', top: 'stripes', topColor: 'red', bottom: 'pants', bottomColor: 'denim', shoes: 'sneakers', shoeColor: 'sky' }),
    says: ['Want to know a shortcut? Go straight through the park.', 'I timed it. All the way around the park takes ages if you stop for snacks.', 'My joke of the day: why did the lamp go to school? To get brighter!'],
  },
  {
    id: 'suri', name: 'Suri', grown: false, size: 0.92, pace: 0.95,
    look: wears({ skin: 'chestnut', eyes: 'lashes', eyeColor: 'gold', paint: 'star', hair: 'ponytail', fringe: 'swept', hairColor: 'black', top: 'puff', topColor: 'pink', bottom: 'skirt', bottomColor: 'teal', shoes: 'straps', shoeColor: 'red', earrings: 'hoops', earringColor: 'gold' }),
    says: ['I painted this star myself. It took three tries.', 'Fountains are better in the evening. Everything goes gold.', 'I collect leaves that look like other things. This one is a fish.'],
  },
  {
    id: 'jonah', name: 'Jonah', grown: false, size: 0.97,
    look: wears({ skin: 'cocoa', eyeColor: 'brown', hair: 'afro', fringe: 'none', hairColor: 'dark', top: 'heart', topColor: 'white', bottom: 'shorts', bottomColor: 'red', shoes: 'sneakers', shoeColor: 'black' }),
    says: ['I’m learning the kalimba. I know one whole song now.', 'The best echo in town is on the bridge. Try it when nobody’s looking.', 'I like to stand under the trees in the park and listen to the birds.'],
  },
  {
    id: 'mila', name: 'Mila', grown: false, size: 0.95, pace: 1.05,
    look: wears({ skin: 'porcelain', eyes: 'sparkle', eyeColor: 'purple', hair: 'bob', fringe: 'straight', hairColor: 'pink', top: 'tank', topColor: 'black', bottom: 'overalls', bottomColor: 'purple', shoes: 'boots', shoeColor: 'black', glasses: 'stars', glassesColor: 'yellow' }),
    says: ['My hair was blue last month. Pink is winning.', 'I’m going to have a room where everything is one color. Even the lamp.', 'These glasses don’t do anything. They’re just excellent.'],
  },
  {
    id: 'dora', name: 'Dora', grown: false, size: 1.03, pace: 0.92,
    look: wears({ skin: 'honey', eyeColor: 'hazel', hair: 'pigtails', fringe: 'parted', hairColor: 'auburn', top: 'hoodie', topColor: 'yellow', bottom: 'dress', bottomColor: 'green', shoes: 'boots', shoeColor: 'brown' }),
    says: ['I found a really good stick. I put it back so someone else can find it.', 'There are woods behind the hedge. I heard an owl once.', 'Pandas eat almost all day long. I would like that job.'],
  },
  // ---------- grown-ups ----------
  {
    id: 'walter', name: 'Walter', grown: true, size: 0.97, pace: 0.78,
    look: wears({ skin: 'peach', eyeColor: 'blue', hair: 'short', fringe: 'none', hairColor: 'silver', top: 'long', topColor: 'green', bottom: 'overalls', bottomColor: 'brown', shoes: 'boots', shoeColor: 'black', glasses: 'round', glassesColor: 'gold' }),
    says: ['Good to see you out walking. It’s the best way to know a place.', 'I planted some of these flowers. The bees did the rest.', 'No hurry. The pond isn’t going anywhere.'],
  },
  {
    id: 'imani', name: 'Imani', grown: true, size: 1.02,
    look: wears({ skin: 'espresso', eyes: 'lashes', eyeColor: 'brown', hair: 'topknot', fringe: 'none', hairColor: 'black', top: 'puff', topColor: 'gold', bottom: 'skirt', bottomColor: 'red', shoes: 'straps', shoeColor: 'gold', earrings: 'hoops', earringColor: 'gold' }),
    says: ['I sew curtains. You can change a whole room with a good curtain.', 'Pick one color you love and start there. That’s my trick.', 'I walk past the fountain every day, and I still stop to look.'],
  },
  {
    id: 'hiro', name: 'Hiro', grown: true, pace: 1.08,
    look: wears({ skin: 'honey', eyeColor: 'brown', hair: 'short', fringe: 'swept', hairColor: 'black', top: 'long', topColor: 'white', bottom: 'pants', bottomColor: 'black', shoes: 'sneakers', shoeColor: 'orange', glasses: 'square', glassesColor: 'black' }),
    says: ['I’m on my way home. I always take the long way home.', 'I bake on weekends. The bread is good. The cakes are a surprise.', 'The bridge is my favorite thing in town. Somebody built it with care.'],
  },
  {
    id: 'lucia', name: 'Lucía', grown: true, size: 0.98, pace: 1.05,
    look: wears({ skin: 'almond', eyes: 'lashes', eyeColor: 'hazel', hair: 'long', fringe: 'swept', hairColor: 'dark', top: 'tee', topColor: 'purple', bottom: 'dress', bottomColor: 'sky', shoes: 'straps', shoeColor: 'brown', earrings: 'hearts', earringColor: 'red' }),
    says: ['I teach music. The whole town has a rhythm, if you listen.', 'Hello! Isn’t the light lovely right now?', 'I moved here for the blossom trees. I stayed for the neighbors.'],
  },
  {
    id: 'bram', name: 'Bram', grown: true, size: 1.05, pace: 0.95,
    look: wears({ skin: 'porcelain', eyeColor: 'green', paint: 'freckles', hair: 'curls', fringe: 'none', hairColor: 'ginger', top: 'stripes', topColor: 'denim', bottom: 'pants', bottomColor: 'brown', shoes: 'boots', shoeColor: 'red' }),
    says: ['I put up the signposts. Took me four tries to get them straight.', 'If a shelf wobbles, fold a bit of paper under it. Works every time.', 'I’m off to check on the bridge. It’s fine. I just like checking.'],
  },
  {
    id: 'noor', name: 'Noor', grown: true, pace: 1.1,
    look: wears({ skin: 'caramel', eyes: 'round', eyeColor: 'green', hair: 'ponytail', fringe: 'parted', hairColor: 'brown', top: 'hoodie', topColor: 'teal', bottom: 'pants', bottomColor: 'denim', shoes: 'sneakers', shoeColor: 'pink' }),
    says: ['I walk before dinner. It’s when I get my best ideas.', 'A small lamp in a dark corner makes a room feel like yours.', 'Did you see the ducks? I say hello to them too.'],
  },
  {
    id: 'pearl', name: 'Pearl', grown: true, size: 0.94, pace: 0.74,
    look: wears({ skin: 'cocoa', eyes: 'smiley', eyeColor: 'brown', hair: 'afro', fringe: 'none', hairColor: 'silver', top: 'long', topColor: 'pink', bottom: 'dress', bottomColor: 'purple', shoes: 'straps', shoeColor: 'white', glasses: 'hearts', glassesColor: 'red', earrings: 'studs', earringColor: 'gold' }),
    says: ['I’ve lived here longer than some of these trees.', 'You’re never too old for heart glasses. Remember that.', 'I still have the first thing I ever decorated. It was a shoebox.'],
  },
  {
    id: 'andre', name: 'Andre', grown: true, size: 1.04, pace: 1.02,
    look: wears({ skin: 'chestnut', eyeColor: 'brown', hair: 'short', fringe: 'straight', hairColor: 'black', top: 'tee', topColor: 'red', bottom: 'shorts', bottomColor: 'black', shoes: 'sneakers', shoeColor: 'lime' }),
    says: ['Two times around the park, then breakfast. Even in the evening.', 'My plants all have names. The tall one is Gerald.', 'You walk fast! I noticed.'],
  },
  {
    id: 'ingrid', name: 'Ingrid', grown: true, size: 1.03, pace: 0.9,
    look: wears({ skin: 'peach', eyes: 'round', eyeColor: 'blue', hair: 'bob', fringe: 'swept', hairColor: 'sandy', top: 'stripes', topColor: 'yellow', bottom: 'pinafore', bottomColor: 'denim', shoes: 'rain', shoeColor: 'green' }),
    says: ['I paint pictures of the pond. The ducks never hold still.', 'Every house here has its own color. I helped choose a few.', 'If you don’t like how it looks, move it. If you still don’t, move it back.'],
  },
  {
    id: 'george', name: 'George', grown: true, size: 0.99, pace: 0.86,
    look: wears({ skin: 'almond', eyes: 'smiley', eyeColor: 'brown', hair: 'curls', fringe: 'none', hairColor: 'silver', top: 'hoodie', topColor: 'orange', bottom: 'pants', bottomColor: 'brown', shoes: 'bunny', shoeColor: 'white' }),
    says: ['Oh no. I came out in my slippers again.', 'I was going to the shop, and then I forgot what for. So now it’s a walk.', 'I make soup for the whole street on Sundays.'],
  },
];
