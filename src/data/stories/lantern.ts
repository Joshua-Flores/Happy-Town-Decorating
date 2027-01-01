import type { Actor, Book } from '../books';

const mei = (at: Actor['at'], more: Partial<Actor> = {}): Actor => ({ person: { skin: 'peach', eyes: 'round', eyeColor: 'brown', hair: 'buns', fringe: 'straight', hairColor: 'black', top: 'long', topColor: 'red', bottom: 'pants', bottomColor: 'black', shoes: 'straps', shoeColor: 'black', earrings: 'none' }, size: 0.86, at, ...more }) as Actor;
const granny = (at: Actor['at'], more: Partial<Actor> = {}): Actor => ({ person: { skin: 'peach', eyes: 'smiley', hair: 'topknot', fringe: 'parted', hairColor: 'silver', glasses: 'round', glassesColor: 'gold', top: 'long', topColor: 'teal', bottom: 'dress', bottomColor: 'teal', shoes: 'straps', shoeColor: 'black' }, grown: true, size: 0.9, mood: 'happy', at, ...more }) as Actor;
const BOY = { person: { skin: 'peach', eyes: 'round', eyeColor: 'brown', hair: 'short', fringe: 'straight', hairColor: 'black', top: 'puff', topColor: 'gold', bottom: 'pants', bottomColor: 'brown', shoes: 'boots', shoeColor: 'brown' }, size: 0.7 } as const;
const row = (y: number, z: number): Actor[] => [-2.3, -1.15, 0, 1.15, 2.3].map((x) => ({ decoration: 'lantern', at: [x, y - Math.abs(x) * 0.06, z] }));
export const lantern: Book = {
  id: 'lantern',
  title: 'The Lantern That Wouldn’t Light',
  by: 'Mei Chen',
  about: 'Before she was anybody’s aunt, Mei made a lantern. On one side it looked like a potato.',
  color: '#C4302A',
  front: 4,
  pages: [
    {
      text: 'When Aunt Mei was seven, she wasn’t anybody’s aunt yet. She was just Mei, and she had made a lantern for the new year.\n\nIt was red. It was round on one side. On the other side it was more of a potato.',
      picture: { in: 'room', from: [0, 1.35, 4], to: [0, 0.9, 0], cast: [{ thing: 'craftDesk', at: [0.5, 0, -0.7] }, { thing: 'redLanterns', at: [-1.3, 2.5, -0.9] }, mei([-0.45, 0, 0.5], { turn: 0.45, mood: 'joy' } as Partial<Actor>), { story: 'potatoLantern', at: [0.35, 0.14, 0.95], size: 1.3, turn: 0.3 }] },
    },
    {
      text: 'That night the whole street was full of lanterns. Everybody lit theirs.\n\nMei lit hers. It went out. She lit it again. It went out again.\n\n“Maybe it’s shy,” said her grandmother.',
      picture: { in: 'streetNight', from: [0, 1.6, 5], to: [0, 1.25, 0], cast: [...row(3, -1.2), mei([-0.5, 0, 0.7], { turn: 0.5, mood: 'worried' } as Partial<Actor>), { story: 'potatoLantern', at: [0.15, 0.11, 1.15] }, granny([0.95, 0, 0.3], { turn: -0.5 })] },
    },
    {
      text: '“All the others work,” said Mei.\n\n“All the others came from the shop,” said her grandmother. “Yours doesn’t know yet that it’s a lantern. You have to tell it.”\n\nMei thought that was silly. She looked around. Then she whispered something.',
      picture: { in: 'streetNight', from: [0.2, 1.05, 3.6], to: [0, 0.8, 0], cast: [...row(2.6, -1.8), mei([-0.5, 0, 0.1], { turn: 0.7, tip: 0.3 }), { thing: 'nightstand', color: 'yellow', at: [0.5, 0, 0.25], turn: -0.3 }, { story: 'potatoLantern', at: [0.5, 0.61, 0.28], turn: -0.2, size: 1.1 }] },
    },
    {
      text: 'Nothing happened.\n\nBut next to her stood a little boy, who was crying. He couldn’t find his mother anywhere.\n\nMei forgot all about her lantern being silly. She took his hand, and she held the lantern up, as high as she could, so that somebody would see them.',
      picture: { in: 'streetNight', from: [0, 1.4, 4.2], to: [0, 1.05, 0], cast: [...row(3.1, -2), mei([-0.25, 0, 0.4], { mood: 'happy', turn: 0.15 } as Partial<Actor>), { story: 'potatoLantern', at: [0.06, 1.08, 0.48] }, { ...BOY, mood: 'worried', at: [-0.95, 0, 0.55], turn: 0.35 }] },
    },
    {
      text: 'And then it lit.\n\nNot just a little. It shone over the whole street, brighter than all the ones from the shop, round on one side and like a potato on the other.\n\n“There!” somebody called. “There he is!”',
      picture: { in: 'streetNight', from: [0, 1.35, 4.4], to: [0, 1.2, 0], cast: [...row(3.2, -2), mei([-0.15, 0, 0.5], { mood: 'joy', turn: 0.1 } as Partial<Actor>), { story: 'potatoLanternLit', at: [-0.13, 1.28, 0.55], size: 1.3 }, { ...BOY, mood: 'joy', at: [-0.95, 0, 0.6], turn: 0.3 }, { person: { skin: 'peach', hair: 'long', fringe: 'parted', hairColor: 'black', top: 'long', topColor: 'purple', bottom: 'skirt', bottomColor: 'purple' }, grown: true, size: 0.9, mood: 'joy', at: [1.3, 0, -0.4], turn: -0.5 }] },
    },
    {
      text: '“What did you whisper to it?” asked her grandmother, when they walked home.\n\n“I said that it didn’t have to be perfect,” said Mei. “It only had to help.”\n\nFor a while her grandmother said nothing. She was too busy smiling.',
      picture: { in: 'streetNight', from: [0, 1.4, 4.4], to: [0, 1.1, 0], cast: [{ outdoors: 'cityLamp', at: [-2, 0, -1.5] }, granny([0.45, 0, 0.3], { turn: -0.35 }), mei([-0.5, 0, 0.6], { turn: 0.35, mood: 'happy' } as Partial<Actor>), { story: 'potatoLanternLit', at: [-0.14, 0.52, 0.82] }] },
    },
    {
      text: 'Now she is Aunt Mei, and her street has more lanterns than any other street in the world.\n\nPeople always ask which one is her favorite. She points all the way to the back.\n\nIt’s red. It’s round on one side.',
      picture: { in: 'streetNight', from: [0, 1.6, 5], to: [0, 1.3, 0], cast: [...row(3.1, -0.6), ...row(3.1, -4.5), { mei: 'happy', at: [-0.5, 0, 0.7], turn: 0.25 }, { story: 'potatoLanternLit', at: [0.95, 1.35, -1.4], size: 1.3 }] },
    },
  ],
};
