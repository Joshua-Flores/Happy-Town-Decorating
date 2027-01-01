import type { Book } from '../books';

export const sloth: Book = {
  id: 'sloth',
  title: 'The Sloth Who Was Early',
  by: 'Flora Fern',
  about: 'Olga is always too late for the cake. This time she leaves on Monday.',
  color: '#3F8F5B',
  front: 2,
  pages: [
    {
      text: 'Everybody in the jungle was faster than Olga. The monkeys were faster. The snails were a little bit faster.\n\nWhenever there was a party, Olga got there just in time to help clean up.',
      picture: { in: 'jungle', from: [0, 1.5, 5.4], to: [0, 1.25, 0], cast: [{ story: 'branch', at: [0, 2.05, -0.3] }, { animal: 'sloth', pose: 'hang', at: [-0.5, 2.0, -0.3], turn: 0.9, size: 1.3, look: -0.9 }, { animal: 'monkey', pose: 'walk', at: [1.2, 0, 0.7], turn: 1.1, size: 1.2 }, { outdoors: 'jungleBush', at: [-1.9, 0, 0] }, { outdoors: 'ferns', at: [0.2, 0, -0.9] }] },
    },
    {
      text: 'One day a letter came. “BIG PARTY! On Saturday! There will be cake!”\n\nIt was Monday. Olga read it twice, which took until Tuesday.\n\n“This time,” she said, “I’m going to have cake.” And she left right away.',
      picture: { in: 'jungle', from: [0.4, 1.3, 4.4], to: [0.1, 0.95, 0], cast: [{ outdoors: 'stump', at: [0.95, 0, -0.1], size: 1.1 }, { story: 'letter', at: [0.6, 0.62, 0.35], size: 1.5, turn: -0.15 }, { story: 'branch', at: [-0.4, 1.66, 0], turn: 0.2 }, { animal: 'sloth', pose: 'hang', at: [-0.4, 1.6, 0], turn: 1.1, size: 1.5, look: -0.3 }, { outdoors: 'jungleBush', at: [-1.9, 0, -0.9] }, { outdoors: 'palm', at: [2.2, 0, -2.2] }] },
    },
    {
      text: 'On Wednesday she passed the first tree. On Thursday a parrot landed next to her.\n\n“Where are you going?”\n\n“To… the… party,” said Olga.\n\n“That’s not for two days!” said the parrot.\n\n“I… know,” said Olga. “I’m… running.”',
      picture: { in: 'jungle', from: [0, 1.75, 4.9], to: [0, 1.55, 0], cast: [{ story: 'branch', at: [0, 2.0, 0] }, { animal: 'sloth', pose: 'hang', at: [-0.55, 1.97, 0], turn: 1.1, size: 1.6, look: -0.8 }, { animal: 'parrot', pose: 'sit', at: [1.05, 2.02, 0.03], turn: -0.6, size: 1.3 }, { outdoors: 'palm', at: [-2.5, 0, -2.5] }, { outdoors: 'ferns', at: [1.4, 0, -0.7], size: 1.3 }] },
    },
    {
      text: 'Because she was so slow, she saw things. She saw a flower open, from the beginning to the end. She saw a spider finish its web.\n\n“Did you know that the moon moves?” she asked a beetle.\n\nThe beetle had never had time to look.',
      picture: { in: 'jungleNight', from: [0, 1.6, 4.8], to: [0, 1.4, 0], cast: [{ story: 'moonHappy', at: [1.35, 2.75, -2.6], size: 0.6 }, { story: 'branch', at: [0, 2, 0], lean: 0.08 }, { animal: 'sloth', pose: 'hang', at: [-0.4, 1.94, 0], turn: 1, size: 1.5, look: -0.3 }, { outdoors: 'flowers', at: [1.2, 0, 0.6], size: 1.3 }, { outdoors: 'jungleBush', at: [-1.9, 0, -0.5] }, { story: 'fireflies', at: [0.4, 0.4, 0.5] }] },
    },
    {
      text: 'On Saturday the monkeys raced to the party. Halfway there, they remembered the cake. Nobody had baked it!\n\n“There’s no time!” they cried. “Somebody should have started yesterday!”\n\nThen they smelled something.',
      picture: { in: 'jungle', from: [0, 1.4, 5], to: [0, 0.95, 0], cast: [{ animal: 'monkey', pose: 'tall', at: [-1.1, 0, 0.5], turn: 0.5, size: 1.35 }, { animal: 'monkey', pose: 'walk', at: [0.15, 0, 0.9], turn: 0.9, size: 1.3 }, { animal: 'monkey', pose: 'sit', at: [1.3, 0, 0.1], turn: 0.2, size: 1.3 }, { outdoors: 'palm', at: [2.5, 0, -2] }, { outdoors: 'jungleBush', at: [-2.1, 0, -0.8] }, { thing: 'flags', at: [0, 2.5, -1] }] },
    },
    {
      text: 'Olga had arrived on Friday night. There was nobody there.\n\nSo she had baked a cake, very slowly, with every layer just right. It had three layers and a cherry for everyone.\n\nA cake like that can’t be made in a hurry.',
      picture: { in: 'jungle', from: [0.2, 1.5, 4.4], to: [0.1, 1.05, 0], cast: [{ thing: 'flags', at: [0, 2.35, -1] }, { thing: 'stumpTable', at: [0.6, 0, 0], size: 1.35 }, { thing: 'bigCake', at: [0.6, 0.6, 0], size: 1.35 }, { story: 'branch', at: [-1.1, 1.86, 0], turn: 0.15 }, { animal: 'sloth', pose: 'hang', at: [-0.85, 1.83, 0], turn: 1.1, size: 1.6, look: -0.5 }, { outdoors: 'palm', at: [-2.3, 0, -2] }, { outdoors: 'jungleBush', at: [2.1, 0, -0.9] }] },
    },
    {
      text: '“Olga! You’re EARLY!” shouted the monkeys.\n\nNobody had ever said that to a sloth before. Olga smiled. It took a while, but it was a very good smile.\n\nAnd she got the first piece.',
      picture: { in: 'jungle', from: [0, 1.55, 5.2], to: [0, 1.05, 0], cast: [{ thing: 'flags', at: [0, 2.5, -1] }, { thing: 'stumpTable', at: [0.42, 0, -0.3], size: 1.3 }, { thing: 'bigCake', at: [0.42, 0.58, -0.3], size: 1.2 }, { story: 'branch', at: [0, 2.05, 0.1] }, { animal: 'sloth', pose: 'nap', at: [-0.5, 2.0, 0.1], turn: 1.1, size: 1.5, look: -0.6 }, { animal: 'monkey', pose: 'tall', at: [-1.35, 0, 0.3], turn: 0.6, size: 1.3 }, { animal: 'monkey', pose: 'tall', at: [1.35, 0, 0.3], turn: -0.6, size: 1.3 }, { animal: 'parrot', pose: 'sit', at: [1.25, 2.02, 0.1], turn: -0.5, size: 1 }, { thing: 'balloons', at: [-1.9, 0, -0.8] }] },
    },
  ],
};
