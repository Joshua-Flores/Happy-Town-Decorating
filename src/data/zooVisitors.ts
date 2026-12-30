import { FIRST_LOOK, type Look } from './looks';
import type { Townsperson } from './townsfolk';

const wears = (look: Partial<Look>): Look => ({ ...FIRST_LOOK, ...look });

/** The people who are visiting the zoo. They walk along its paths, like the people in town. */
export const zooVisitors: Townsperson[] = [
  {
    id: 'tilly', name: 'Tilly', grown: false, size: 0.94,
    look: wears({ skin: 'porcelain', eyes: 'sparkle', eyeColor: 'green', paint: 'whiskers', hair: 'pigtails', fringe: 'straight', hairColor: 'ginger', top: 'heart', topColor: 'pink', bottom: 'tutu', bottomColor: 'purple', shoes: 'rain', shoeColor: 'yellow' }),
    says: ['The littlest penguin looked at me! I think we’re friends now.', 'I’m going to be a zookeeper. Or a penguin.'],
  },
  {
    id: 'omar', name: 'Omar', grown: false, size: 1.03,
    look: wears({ skin: 'almond', eyeColor: 'brown', hair: 'curls', fringe: 'none', hairColor: 'black', top: 'stripes', topColor: 'green', bottom: 'shorts', bottomColor: 'brown', shoes: 'sneakers', shoeColor: 'red', glasses: 'round', glassesColor: 'black' }),
    says: ['I read every sign twice, so I remember it for school.', 'Did you know a chimpanzee isn’t a monkey? I didn’t!'],
  },
  {
    id: 'bea', name: 'Bea', grown: false,
    look: wears({ skin: 'caramel', eyes: 'lashes', eyeColor: 'hazel', hair: 'puffs', fringe: 'none', hairColor: 'dark', top: 'star', topColor: 'yellow', bottom: 'overalls', bottomColor: 'teal', shoes: 'sneakers', shoeColor: 'white', earrings: 'studs' }),
    says: ['I’m waiting for that sloth to move. I’ve been here since lunch.', 'The monkeys always want the same swing.'],
  },
  {
    id: 'finn', name: 'Finn', grown: false, size: 0.98, pace: 1.1,
    look: wears({ skin: 'peach', eyeColor: 'blue', paint: 'freckles', hair: 'short', fringe: 'spiky', hairColor: 'sandy', top: 'hoodie', topColor: 'orange', bottom: 'pants', bottomColor: 'denim', shoes: 'boots', shoeColor: 'brown' }),
    says: ['A fox pounced on nothing at all. It looked very proud.', 'If I could slide like a penguin, I’d never walk again.'],
  },
  {
    id: 'grace', name: 'Grace', grown: true,
    look: wears({ skin: 'cocoa', eyes: 'lashes', eyeColor: 'brown', hair: 'long', fringe: 'swept', hairColor: 'black', top: 'puff', topColor: 'white', bottom: 'skirt', bottomColor: 'green', shoes: 'straps', shoeColor: 'brown', earrings: 'hoops' }),
    says: ['I come here to sit on a bench and watch the otters. It’s better than television.', 'My daughter wants to take a red panda home. I said we don’t have enough trees.'],
  },
  {
    id: 'kofi', name: 'Kofi', grown: true, size: 1.05,
    look: wears({ skin: 'espresso', eyeColor: 'brown', hair: 'short', fringe: 'none', hairColor: 'black', top: 'tee', topColor: 'sky', bottom: 'pants', bottomColor: 'brown', shoes: 'sneakers', shoeColor: 'white', glasses: 'square', glassesColor: 'black' }),
    says: ['I’m drawing all the animals. The sloths are the only ones who hold still.', 'Look at the tail on that fox. I’ll need a lot of orange.'],
  },
  {
    id: 'lena', name: 'Lena', grown: true, size: 0.97,
    look: wears({ skin: 'honey', eyes: 'smiley', hair: 'bob', fringe: 'straight', hairColor: 'silver', top: 'long', topColor: 'purple', bottom: 'dress', bottomColor: 'purple', shoes: 'boots', shoeColor: 'black', earrings: 'stars' }),
    says: ['The otter was holding a shell on its belly. I almost cried, it was so sweet.', 'I bring my grandchildren every week. They’re around here somewhere.'],
  },
  {
    id: 'sanjay', name: 'Sanjay', grown: true, size: 1.02, pace: 0.94,
    look: wears({ skin: 'chestnut', eyeColor: 'hazel', hair: 'topknot', fringe: 'none', hairColor: 'dark', top: 'hoodie', topColor: 'red', bottom: 'pants', bottomColor: 'black', shoes: 'sneakers', shoeColor: 'orange' }),
    says: ['We came for the monkeys, and now we can’t get my son away from the penguins.', 'I like the tree in the middle. Everyone meets there.'],
  },
  {
    id: 'yuki', name: 'Yuki', grown: false, size: 0.96,
    look: wears({ skin: 'peach', eyes: 'sparkle', eyeColor: 'brown', hair: 'bob', fringe: 'straight', hairColor: 'black', top: 'star', topColor: 'sky', bottom: 'skirt', bottomColor: 'pink', shoes: 'straps', shoeColor: 'red' }),
    says: ['I tried to stand on one leg as long as the flamingo. I lost.', 'That fawn has more spots than I can count.'],
  },
  {
    id: 'hugo', name: 'Hugo', grown: false, size: 1.02, pace: 1.06,
    look: wears({ skin: 'caramel', eyeColor: 'hazel', hair: 'curls', fringe: 'none', hairColor: 'dark', top: 'stripes', topColor: 'orange', bottom: 'shorts', bottomColor: 'denim', shoes: 'sneakers', shoeColor: 'black' }),
    says: ['I wore my stripes for the tigers.', 'I said hello to a parrot. It’s thinking about it.'],
  },
  {
    id: 'petra', name: 'Petra', grown: true, size: 1.03,
    look: wears({ skin: 'porcelain', eyes: 'lashes', eyeColor: 'blue', hair: 'long', fringe: 'swept', hairColor: 'sandy', top: 'long', topColor: 'teal', bottom: 'pants', bottomColor: 'denim', shoes: 'boots', shoeColor: 'brown', glasses: 'round', glassesColor: 'black' }),
    says: ['The owl turned its head all the way around to look at me. I walked around twice.', 'Seals look like they just heard good news.'],
  },
  {
    id: 'dele', name: 'Dele', grown: true, size: 1.04, pace: 0.96,
    look: wears({ skin: 'espresso', eyeColor: 'brown', hair: 'short', fringe: 'none', hairColor: 'black', top: 'puff', topColor: 'green', bottom: 'pants', bottomColor: 'black', shoes: 'sneakers', shoeColor: 'white' }),
    says: ['A big tiger, fast asleep on a rock. I know how it feels.', 'The deer come close if you stand still and don’t talk. That’s hard for my kids.'],
  },
];
