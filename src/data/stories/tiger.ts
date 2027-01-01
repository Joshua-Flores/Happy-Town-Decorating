import type { Book } from '../books';

/** There really are nine of them. */
const LAMPS = [
  { thing: 'mushroomLamp', at: [-1.45, 0, -0.1], size: 1.2 }, { thing: 'moonLamp', at: [1.3, 0, 0.1], size: 1.2 }, { thing: 'bunnyLamp', at: [0.75, 0, 0.95], size: 1.2 }, { thing: 'starLamp', at: [-0.95, 0, 0.85], size: 1.2 },
  { thing: 'paperLamp', at: [-1.05, 0, -0.75] }, { thing: 'globeLamp', at: [1.05, 0, -0.8] }, { thing: 'lavaLamp', at: [1.7, 0, -0.35], size: 1.2 }, { thing: 'tableLamp', at: [-1.9, 0, 0.3], size: 1.2 }, { thing: 'crayonLamp', at: [1.75, 0, -0.9], size: 0.8 },
] as const;
export const tiger: Book = {
  id: 'tiger',
  title: 'The Tiger Who Just Liked Lamps',
  by: 'Dusty Night',
  about: 'Raja isn’t afraid of the dark. He just has nine night-lights. Nobody asked.',
  color: '#35406F',
  front: 1,
  pages: [
    {
      text: 'Raja was the biggest tiger in the jungle. He wasn’t afraid of thunder. He wasn’t afraid of crocodiles.\n\nBut every evening, when the sun went down, he was suddenly very busy.\n\nHe had to go and check on his lamps.',
      picture: { in: 'jungleDusk', from: [0, 1.35, 5], to: [0, 0.95, 0], cast: [{ outdoors: 'palm', at: [-2.3, 0, -2] }, { outdoors: 'jungleRock', at: [2, 0, -1] }, { outdoors: 'jungleBush', at: [-1.9, 0, 0.1] }, { animal: 'tiger', pose: 'walk', at: [0.1, 0, 0.5], turn: 0.8, size: 1.25 }] },
    },
    {
      text: 'There were nine of them in his cave. One was a mushroom. One was a moon. One was a bunny, and if you laughed about that one, he growled at you.\n\n“I just like lamps,” said Raja.\n\nNobody had asked.',
      picture: { in: 'cave', from: [0, 1.5, 5.3], to: [0, 0.75, 0], cast: [...LAMPS, { animal: 'tiger', pose: 'sit', at: [0, 0, 0.1], turn: 0.2, size: 1.25 }] },
    },
    {
      text: 'One night, they all went out. POP.\n\nIt was so dark that Raja couldn’t see his own stripes.\n\n“Hello?” he said.\n\n“Hello,” said the dark.\n\nRaja screamed.',
      picture: { in: 'jungleNight', from: [0, 1.2, 3.8], to: [0, 0.85, 0], cast: [{ story: 'eyes', at: [1.05, 1.5, -0.6] }, { animal: 'tiger', pose: 'sit', at: [-0.3, 0, 0.4], turn: 0.3, size: 1.35 }] },
    },
    {
      text: '“Sorry,” said the dark. It was an owl. “I was only being polite.”\n\n“I’m not scared,” said Raja, from under his blanket.\n\n“Of course not,” said the owl. “Would you like to see what’s out here, while you’re not being scared?”',
      picture: { in: 'jungleNight', from: [0, 1.3, 4.4], to: [0, 0.75, 0], cast: [{ outdoors: 'stump', at: [1.2, 0, -0.3] }, { animal: 'owl', pose: 'sit', at: [1.2, 0.52, -0.25], turn: -0.5, size: 1.3 }, { animal: 'tiger', pose: 'sleep', at: [-0.45, 0, 0.6], turn: 0.6, size: 1.3 }, { story: 'blanket', at: [-0.6, 0, 0.3], turn: 0.6, size: 1.3 }] },
    },
    {
      text: '“Now wait,” said the owl. “Your eyes have to get used to it.”\n\nRaja waited. And slowly, the dark wasn’t black anymore. It was blue. It was full of little lights.\n\nIt smelled of flowers that only open at night.',
      picture: { in: 'jungleNight', from: [0, 1.5, 5], to: [0, 1.1, 0], cast: [{ outdoors: 'palm', at: [-2.4, 0, -2] }, { outdoors: 'flowers', at: [1.75, 0, 0.1] }, { outdoors: 'flowers', at: [-1.75, 0, -0.2], turn: 2 }, { story: 'fireflies', at: [0, 1, 0.6] }, { story: 'fireflies', at: [0.4, 2, -0.6], turn: 2 }, { animal: 'tiger', pose: 'sit', at: [-0.2, 0, 0.1], turn: 0.4, size: 1.25 }, { animal: 'owl', pose: 'walk', at: [1.2, 1.9, -0.3], turn: -0.6, size: 1.3 }] },
    },
    {
      text: 'They saw the moon lie down on the water. They met a sloth, who said good evening, and was still saying it when they came back.\n\n“Has it always been like this?” asked Raja.\n\n“Every night,” said the owl. “You were inside, with the lights on.”',
      picture: { in: 'jungleNight', from: [0, 1.7, 5.2], to: [0, 1.15, 0], cast: [{ story: 'moonHappy', at: [1.45, 2.15, -3], size: 0.6 }, { story: 'pool', at: [0.9, 0, 0.5] }, { story: 'branch', at: [-1.2, 2.05, -0.6] }, { animal: 'sloth', pose: 'hang', at: [-1.1, 2.0, -0.6], turn: 0.8, size: 1.3, look: -0.6 }, { animal: 'tiger', pose: 'walk', at: [-0.8, 0, 0.7], turn: 0.9, size: 1.15 }] },
    },
    {
      text: 'Raja still has his lamps. You don’t have to throw away your lamps to be brave.\n\nBut some nights he turns them off, one by one, the bunny last.\n\nAnd then he goes outside, to see who’s there.',
      picture: { in: 'jungleNight', from: [0, 1.4, 4.6], to: [0, 0.95, 0], cast: [{ thing: 'bunnyLamp', at: [-1.35, 0, 0.5], size: 1.2 }, { outdoors: 'jungleRock', at: [-2.1, 0, -0.8], size: 1.2 }, { animal: 'tiger', pose: 'sit', at: [0, 0, 0.2], turn: 0.7, size: 1.3 }, { animal: 'owl', pose: 'sit', at: [1.3, 0.62, -0.1], turn: -0.5, size: 1.3 }, { outdoors: 'stump', at: [1.3, 0, -0.1], size: 1.2 }, { story: 'fireflies', at: [0.3, 1.4, 0] }] },
    },
  ],
};
