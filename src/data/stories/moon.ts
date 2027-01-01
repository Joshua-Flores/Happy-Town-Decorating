import type { Book } from '../books';

const KITCHEN = [{ thing: 'stove', color: 'mint', at: [-1.5, 0, -1.1] }, { thing: 'cupboard', color: 'mint', at: [-0.3, 1.7, -1.4] }, { thing: 'fridge', color: 'yellow', at: [1.75, 0, -1.1] }] as const;
export const moon: Book = {
  id: 'moon',
  title: 'The Very Small Moon',
  by: 'Lin Bao',
  about: 'One night the moon doesn’t come up. Bao finds it in the grass, and it’s the size of a melon.',
  color: '#5B4BA8',
  front: 1,
  pages: [
    {
      text: 'One night, the moon didn’t come up.\n\nBao the panda looked behind the trees. He looked behind the hill.\n\n“That’s funny,” he said. “It was there yesterday.”',
      picture: { in: 'night', from: [0, 1.2, 4.9], to: [0, 1.05, 0], cast: [{ outdoors: 'oak', at: [-2.9, 0, -2.5] }, { outdoors: 'pine', at: [3, 0, -3.5] }, { outdoors: 'flowers', at: [1.7, 0, 0.5] }, { panda: 'stand', at: [-0.1, 0, 0.5], turn: 0.7 }] },
    },
    {
      text: 'Then he saw something shining in the grass. It was round. It was bright. It was exactly as big as a melon.\n\n“You’re the moon,” said Bao. “You got small.”\n\nThe moon looked embarrassed.',
      picture: { in: 'night', from: [0, 1.2, 4.6], to: [0.1, 0.7, 0], cast: [{ outdoors: 'pine', at: [-3, 0, -3.5] }, { outdoors: 'flowers', at: [1.9, 0, -0.5] }, { panda: 'sit', at: [-0.65, 0, 0.1], turn: 0.55 }, { story: 'moonShy', at: [0.85, 0.3, 0.7], size: 0.3, turn: -0.25 }] },
    },
    {
      text: '“I was tired of everybody looking at me,” said the moon, in a voice like a tiny bell. “So I made myself little. And now I don’t know how to stop.”\n\nBao thought about that.\n\n“Are you hungry?” he asked. It’s what he always asks.',
      picture: { in: 'night', from: [1.3, 1.1, 3.5], to: [0.15, 0.68, 0], cast: [{ outdoors: 'oak', at: [-3, 0, -3] }, { panda: 'eat', at: [-0.55, 0, 0.1], turn: 0.8, face: 'joy' }, { story: 'moonShy', at: [0.65, 0.34, 0.55], size: 0.32, turn: 0.15 }] },
    },
    {
      text: 'They had pancakes. The moon ate fourteen.\n\nWith every pancake it grew a little. First it was a melon. Then it was a beach ball.\n\nThen it was too big for its chair.',
      picture: { in: 'room', from: [0, 1.7, 4.6], to: [0, 0.95, 0], cast: [...KITCHEN, { thing: 'diningTable', color: 'white', at: [0, 0, 0.3] }, { thing: 'pancakes', at: [-0.3, 0.72, 0.4], size: 1.3 }, { thing: 'pancakes', at: [0.25, 0.72, 0.1], size: 1.3 }, { panda: 'sit', at: [-1.25, 0, 0.5], turn: 0.9, face: 'joy' }, { story: 'moonHappy', at: [1.25, 0.95, 0.3], size: 0.6, turn: -0.4 }] },
    },
    {
      text: '“I hardly fit in your kitchen,” said the moon.\n\n“Good,” said Bao. “You’re not supposed to live in a kitchen.”\n\nHe opened the big doors to the garden. After that, it took a lot of pushing.',
      picture: { in: 'room', from: [-0.5, 1.6, 5.2], to: [0.2, 1.1, 0], cast: [...KITCHEN.slice(0, 2), { story: 'moonHappy', at: [0.85, 1.18, -0.1], size: 1.15, turn: -0.3 }, { panda: 'stand', at: [-1.35, 0, 1], turn: 1.35 }] },
    },
    {
      text: 'The moon rolled out over the grass and began to float.\n\n“What if they all look at me again?” it asked.\n\n“They will,” said Bao. “But not because you’re strange. They look because they’re glad that you’re there.”',
      picture: { in: 'night', from: [0, 1.1, 6.2], to: [0.1, 1.7, 0], cast: [{ outdoors: 'pine', at: [-3.3, 0, -3] }, { outdoors: 'oak', at: [3.5, 0, -3.5] }, { story: 'moonHappy', at: [0.9, 2.5, -0.6], size: 1.05, turn: -0.35, lean: 0.12 }, { panda: 'sit', at: [-1.1, 0, 0.8], turn: 0.75, face: 'joy' }] },
    },
    {
      text: 'Up it went, until it was exactly where it should be.\n\nBut the moon is very busy up there, and it forgets to eat. Every month it gets thinner, and thinner, and thinner.\n\nThen Bao sighs, and takes out the big pan.',
      picture: { in: 'night', from: [0, 1.3, 6.4], to: [0.1, 1.75, 0], cast: [{ outdoors: 'cottageSun', at: [-4.2, 0, -7] }, { story: 'moonThin', at: [1.5, 3.3, -3], size: 0.85 }, { thing: 'picnicBlanket', at: [0.5, 0, 0.6] }, { thing: 'pancakes', at: [1, 0.03, 0.9], size: 1.8 }, { panda: 'sit', at: [-0.3, 0, 0.5], turn: 0.3 }] },
    },
  ],
};
