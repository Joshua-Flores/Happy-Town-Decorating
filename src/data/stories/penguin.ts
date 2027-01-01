import type { Book } from '../books';

export const penguin: Book = {
  id: 'penguin',
  title: 'Pim Wants to Be Warm',
  by: 'Sol Winters',
  about: 'A penguin takes the bus to the beach, and meets somebody who would like to be cold.',
  color: '#2E9AA0',
  front: 4,
  pages: [
    {
      text: 'Pim the penguin was cold. That isn’t strange, because he lived on the ice.\n\nWhat was strange is that he minded.\n\n“I’d like to be warm,” he said. “Just once. To see what it’s like.”',
      picture: { in: 'ice', from: [0, 1.15, 4.4], to: [0, 0.8, 0], cast: [{ outdoors: 'iceHill', at: [-2.3, 0, -3], size: 0.9 }, { outdoors: 'iceBlocks', at: [2, 0, -1.6] }, { animal: 'penguin', pose: 'walk', at: [0, 0, 0.9], turn: 0.3, size: 1.5 }, { animal: 'penguin', pose: 'walk', at: [1.4, 0, -0.9], turn: -0.5, size: 1.4 }, { animal: 'penguin', pose: 'slide', at: [-1.35, 0, -0.5], turn: 0.9, size: 1.4 }] },
    },
    {
      text: 'So he took the bus.\n\nIt took three days and two sandwiches. On the second day he had to open a window. On the third day he had to open all of them.\n\n“Last stop!” called the driver. “The beach!”',
      picture: { in: 'street', from: [1.2, 2.1, 9.4], to: [0.2, 1.75, 0], cast: [{ outdoors: 'doubleDecker', at: [0, 0, -1.6], turn: -1.15 }, { outdoors: 'palm', at: [3.9, 0, -2] }, { animal: 'penguin', pose: 'tall', at: [1.6, 0, 3], turn: 0.2, size: 1.7 }, { story: 'suitcase', at: [2.7, 0, 3], turn: -0.3, size: 1.4 }] },
    },
    {
      text: 'The beach was wonderful. The sand was warm. The air was warm. Even the water was warm.\n\nPim lay down and closed his eyes.\n\n“So THIS is warm,” he said. He liked it for eleven minutes.',
      picture: { in: 'beach', from: [0, 1.7, 4.8], to: [0, 0.7, 0], cast: [{ outdoors: 'palm', at: [-2.1, 0, -1.8] }, { story: 'parasol', at: [1.3, 0, -0.5] }, { story: 'towel', at: [0, 0, 0.7], turn: 0.5 }, { animal: 'penguin', pose: 'slide', asleep: true, at: [0, 0.02, 0.7], turn: 0.5, size: 1.5 }] },
    },
    {
      text: 'After that he was hot. He tried the shade. He tried an ice pop. He tried a second ice pop, and then he sat on the third one.\n\n“You’re a bit overdressed,” said a flamingo.\n\n“It doesn’t come off,” said Pim.',
      picture: { in: 'beach', from: [0, 1.5, 4.8], to: [0, 0.95, 0], cast: [{ story: 'parasol', at: [-0.95, 0, -0.5] }, { story: 'icePop', at: [-0.1, 0.05, 1.2], turn: 0.4, size: 1.5, tip: -1.45 }, { animal: 'penguin', pose: 'walk', at: [-0.75, 0, 0.5], turn: 0.6, size: 1.5 }, { animal: 'flamingo', pose: 'oneLeg', at: [1.05, 0, 0.3], turn: -0.7, size: 1.2 }] },
    },
    {
      text: 'They sat together and looked at the sea.\n\n“I’d like to be cold,” said the flamingo. “Just once. To see what it’s like.”\n\nPim looked at her. She looked at Pim.\n\n“The bus goes back at four,” he said.',
      picture: { in: 'beach', from: [0, 1.25, 4.4], to: [0, 0.85, 0], cast: [{ outdoors: 'palm', at: [2.2, 0, -1.8] }, { animal: 'penguin', pose: 'walk', at: [-0.6, 0, 0.5], turn: 0.75, size: 1.5 }, { animal: 'flamingo', pose: 'walk', at: [0.7, 0, 0.3], turn: -0.75, size: 1.15 }, { story: 'suitcase', at: [-1.6, 0, 0.1], turn: 0.4, size: 1.2 }] },
    },
    {
      text: 'The flamingo stood on the ice. She stood on one leg, because the other one was already too cold.\n\n“So THIS is cold,” she said. She liked it for nine minutes.\n\nThen Pim brought her a blanket and a very big cup of cocoa.',
      picture: { in: 'ice', from: [0, 1.4, 4.6], to: [0, 0.9, 0], cast: [{ outdoors: 'iceHill', at: [2.4, 0, -3] }, { animal: 'flamingo', pose: 'oneLeg', at: [0.65, 0, 0.2], turn: -0.6, size: 1.2 }, { thing: 'blanketBasket', at: [1.6, 0, 0.3] }, { animal: 'penguin', pose: 'tall', at: [-0.85, 0, 0.5], turn: 0.7, size: 1.5 }, { thing: 'cocoa', at: [-0.1, 0, 1.1], size: 2.6 }] },
    },
    {
      text: 'Now Pim goes to the beach every summer, for eleven minutes. The flamingo comes to the ice every winter, for nine.\n\nThe rest of the time, they write letters.\n\nIt’s nice to be home. And it’s nice to have somebody somewhere else.',
      picture: { in: 'ice', from: [0.2, 1.15, 4], to: [0.1, 0.72, 0], cast: [{ outdoors: 'iceBlocks', at: [-1.8, 0, -1.4] }, { thing: 'coffeeTable', color: 'sky', at: [0.55, 0, 0.3], size: 0.9 }, { story: 'letter', at: [0.5, 0.37, 0.45], size: 1.3, tip: -1.1, turn: 0.2 }, { story: 'postcard', at: [0.95, 0.37, 0.15], size: 1.4, turn: -0.3 }, { animal: 'penguin', pose: 'walk', at: [-0.5, 0, 0.3], turn: 0.7, size: 1.5 }] },
    },
  ],
};
