import type { Client } from '../types';

export const auntMei: Client = {
  id: 'aunt-mei',
  name: 'Aunt Mei',
  model: 'mei',
  scale: 1.12,
  pay: 120,
  wishes: [
    { text: 'Lots of red lanterns', kinds: ['lantern'], count: 4 },
    { text: 'Hot ramen for everyone', kinds: ['ramen'], count: 1 },
    { text: 'Somewhere to sit', kinds: ['table'], count: 1 },
    { text: 'Fireworks!', kinds: ['fireworks'], count: 1 },
  ],
  extras: 'Add your own ideas',
  talk: {
    waiting: 'Oh dear, oh dear. The party is tonight!',
    hello: 'Hello, dear! My party is tonight, and the street looks so empty.',
    yes: 'Oh, yes please! Come in, come in!',
    again: 'You came back! Do you want to decorate some more?',
    done: 'Everyone loves the party! Do you want to change anything?',
    fresh: 'Another party? I would love that! I’ll put everything away first, so you can start fresh. Ready?',
  },
  lines: {
    hello: 'I made you a list. Can you make it feel like a party?',
    perfect: 'It is perfect! Quick, take a photo!',
    listShown: 'Here is my list, dear.',
    listHidden: 'Click me if you need the list again.',
    cleared: 'A fresh start! What goes first?',
    placed: {
      lantern: 'Ooh, red! Red is for good luck.',
      goat: '2027 is the Year of the Goat. Hello, goat!',
      crackers: 'Pop pop pop! Noise scares bad luck away.',
      ramen: 'Long noodles are for a long life. Slurp!',
      table: 'My feet say thank you.',
      tree: 'Oranges bring good fortune. And snacks.',
      dragon: 'A dragon! Now it is a real party.',
      fireworks: 'BOOM! Did you see that one?',
    },
  },
};
