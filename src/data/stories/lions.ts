import type { Book } from '../books';

const LIBRARY = { outdoors: 'library', at: [0, 0, -12] } as const;
export const lions: Book = {
  id: 'lions',
  title: 'The Night the Lions Went Out',
  by: 'Pearl Okafor',
  about: 'The two stone lions in front of the library never move. At least, not while you’re looking.',
  color: '#2F6FA8',
  front: 2,
  pages: [
    {
      text: 'All day long, two stone lions sit in front of the library. Their names are Patience and Fortitude.\n\nPeople take pictures of them. Pigeons sit on them. The lions never move.\n\nNot during the day.',
      picture: { in: 'street', from: [0, 1.7, 9], to: [0, 1.95, 0], cast: [LIBRARY, { story: 'stoneLion', at: [-1.7, 0, 1.2], turn: 0.35, size: 1.5 }, { story: 'stoneLion', at: [1.7, 0, 1.2], turn: -0.35, size: 1.5 }] },
    },
    {
      text: 'But at midnight, when the last light in the library goes out, Fortitude opens one eye.\n\n“Are they gone?” he whispers.\n\n“Wait,” says Patience, because that is what she’s like.\n\nThey wait. Then they jump down. THUMP. THUMP.',
      picture: { in: 'streetNight', from: [-1.2, 1.5, 6.2], to: [0, 1.1, -1], cast: [LIBRARY, { story: 'stoneLion', at: [-1.2, 0, 0.8], turn: 0.9, size: 1.2 }, { story: 'stoneLion', at: [1.5, 0.7, -0.4], turn: -0.5, size: 1.2, tip: 0.35 }] },
    },
    {
      text: '“A hundred years of sitting,” says Fortitude. “My paws are asleep.”\n\nThey walk right down the middle of the avenue. The traffic lights turn green for them, one after another.\n\nA taxi driver stares. “Long night,” he tells himself.',
      picture: { in: 'streetNight', from: [0.6, 1.5, 7.2], to: [0, 1.3, 0], cast: [{ outdoors: 'trafficLight', at: [3, 0, -2], turn: -0.3 }, { outdoors: 'taxi', at: [-2.7, 0, -3.4], turn: 0.35 }, { story: 'stoneLion', at: [-0.75, 0, 1.2], turn: 0.2, size: 1.15 }, { story: 'stoneLion', at: [1.2, 0, 0.5], turn: -0.15, size: 1.15 }] },
    },
    {
      text: 'On the corner is a snack cart, all closed up. Fortitude looks at it for a very long time.\n\n“We don’t have any money,” says Patience.\n\nSo they each lick a little salt off the counter. It’s the best thing they have ever tasted.',
      picture: { in: 'streetNight', from: [0.8, 1.7, 6.6], to: [0, 1.15, 0], cast: [{ outdoors: 'snackCart', at: [0.2, 0, -0.9] }, { outdoors: 'cityLamp', at: [-2.5, 0, -1.6] }, { story: 'stoneLion', at: [-1.3, 0, 0.9], turn: 2.3, size: 1.1 }, { story: 'stoneLion', at: [1.7, 0, 0.9], turn: -0.5, size: 1.1 }] },
    },
    {
      text: 'In the park, the ice rink is empty.\n\n“We’re made of stone,” says Patience. “We’ll sink.”\n\nThey don’t sink. They slide. Fortitude goes around three times, backward and on his belly, and laughs so loudly that somewhere a window opens.',
      picture: { in: 'streetNight', from: [0, 2.3, 6.4], to: [0, 0.6, 0], cast: [{ story: 'iceSheet', at: [0, 0, 0] }, { outdoors: 'pine', at: [-3.6, 0, -5] }, { outdoors: 'pine', at: [3.9, 0, -5.6], size: 1.15 }, { story: 'stoneLion', at: [-0.9, -0.12, 1.1], turn: -0.7, size: 1.15, lean: 0.1 }, { story: 'stoneLion', at: [1.5, 0, -0.6], turn: -0.6, size: 1.1 }] },
    },
    {
      text: 'In that window stands a girl in her pajamas. She looks at the lions. The lions look at her.\n\nNobody says anything.\n\nThen she puts a finger on her lips. “Shh,” she says. “I won’t tell.”',
      picture: { in: 'roomNight', from: [0.3, 1.25, 4.2], to: [0, 1.05, 0], cast: [{ story: 'cityWindow', at: [0.35, 0.62, -1.15] }, { person: { hair: 'long', hairColor: 'black', fringe: 'straight', skin: 'honey', top: 'star', topColor: 'sky', bottom: 'pants', bottomColor: 'sky', shoes: 'bunny', shoeColor: 'pink' }, mood: 'happy', at: [-0.5, 0, 0.3], turn: 0.5 }, { thing: 'teddy', at: [1.15, 0, 0.5], turn: -0.4 }, { thing: 'moonLamp', at: [-1.35, 0, -0.3] }] },
    },
    {
      text: 'When the sun comes up, two stone lions sit in front of the library. They don’t move.\n\nBut if you look very closely at the one on the right, you’ll see it.\n\nThere is a little bit of salt on his nose.',
      picture: { in: 'street', from: [1.15, 1.45, 4.3], to: [0.35, 1, 0], cast: [LIBRARY, { story: 'stoneLion', at: [1.05, 0, 0.9], turn: -0.15, size: 1.2 }, { story: 'salt', at: [1.05, 0, 0.9], turn: -0.15, size: 1.2 }, { story: 'stoneLion', at: [-1.9, 0, -0.6], turn: 0.3, size: 1.2 }] },
    },
  ],
};
