import { FIRST_LOOK, type Look } from './looks';

const wears = (look: Partial<Look>): Look => ({ ...FIRST_LOOK, ...look });

/** Somebody else on the ice. `pace` is how fast they skate next to her fastest, `lane` how many meters they stay away from the boards, and `says` what they say after they have bumped into her. */
export interface RinkSkater { id: string; name: string; look: Look; pace: number; lane: number; says: string[] }

/** The other skaters on the rink. */
export const rinkSkaters: RinkSkater[] = [
  {
    id: 'juno', name: 'Juno', pace: 0.68, lane: 2.6,
    look: wears({ skin: 'espresso', eyes: 'sparkle', eyeColor: 'brown', hair: 'puffs', fringe: 'none', hairColor: 'black', top: 'long', topColor: 'purple', bottom: 'tutu', bottomColor: 'pink', earrings: 'stars', earringColor: 'gold' }),
    says: ['Whoopsie! The ice did it.', 'Ten out of ten for the landing!', 'My bottom is freezing!'],
  },
  {
    id: 'ollie', name: 'Ollie', pace: 0.54, lane: 5.6,
    look: wears({ skin: 'peach', eyes: 'round', eyeColor: 'green', paint: 'freckles', hair: 'short', fringe: 'swept', hairColor: 'ginger', top: 'hoodie', topColor: 'green', bottom: 'pants', bottomColor: 'denim', hat: 'beanie', hatColor: 'yellow' }),
    says: ['I meant to do that.', 'Now I know how a penguin feels.', 'Is the ice okay?'],
  },
  {
    id: 'tilda', name: 'Tilda', pace: 0.61, lane: 9,
    look: wears({ skin: 'honey', eyes: 'lashes', eyeColor: 'hazel', hair: 'ponytail', fringe: 'straight', hairColor: 'blonde', top: 'stripes', topColor: 'red', bottom: 'skirt', bottomColor: 'black', hat: 'headphones', hatColor: 'pink' }),
    says: ['Wheee! Again?', 'I saw stars. They were very pretty.', 'We should do that in a show.'],
  },
];
