import { office } from '../office';
import type { Actor, Book } from '../books';

/** In every picture his sunglasses are on top of his head. Only the words don't say so. */
const him = (at: Actor['at'], more: Partial<Actor> = {}): Actor => ({ person: office.boss.look, grown: true, wears: 'glassesUp', at, ...more }) as Actor;
const HELPER = { person: { hair: 'bob', hairColor: 'auburn', fringe: 'straight', skin: 'almond', glasses: 'round', glassesColor: 'teal', top: 'long', topColor: 'yellow', bottom: 'skirt', bottomColor: 'teal', shoes: 'straps', shoeColor: 'black' } } as const;
export const glitz: Book = {
  id: 'glitz',
  title: 'Mr. Glitz Loses His Sunglasses',
  by: 'A. Helper',
  about: 'Somebody very fabulous has lost something very important. Maybe you’ll see it before he does.',
  color: '#C23B86',
  front: 0,
  pages: [
    {
      text: 'Nobody had ever seen Mr. Glitz without his sunglasses. He wore them at lunch. He wore them in the bath.\n\nSo when they were gone on Tuesday morning, the whole building could hear it.\n\n“MY EYES!” cried Mr. Glitz. “They are OUTDOORS!”',
      picture: { in: 'room', from: [0, 1.6, 4.8], to: [0, 1.12, 0], cast: [him([0, 0, 0.6], { mood: 'joy' }), { thing: 'curvySofa', color: 'purple', at: [-0.4, 0, -0.9] }, { thing: 'lightMirror', at: [1.75, 0, -0.9], turn: -0.3 }, { thing: 'globeLamp', at: [-1.8, 0, -0.9] }] },
    },
    {
      text: 'Everyone helped him look. They looked under the sofa. They looked behind the plants. They looked inside the piano, where they found a sandwich, but no sunglasses.\n\n“I can’t work like this,” said Mr. Glitz. “Everything is so… bright.”',
      picture: { in: 'room', from: [0, 1.7, 5], to: [0, 1.05, 0], cast: [{ thing: 'grandPiano', at: [0.8, 0, -0.7], turn: -0.4 }, { thing: 'monstera', at: [-1.8, 0, -1] }, him([-0.85, 0, 0.6], { mood: 'worried', turn: 0.3 }), { ...HELPER, mood: 'worried', at: [0.95, 0, 1], turn: -0.5 }, { thing: 'burger', at: [0.3, 0, 1.3], size: 0.9 }] },
    },
    {
      text: 'He went to the window with his hands in front of his face. Then he peeked through his fingers.\n\n“What,” he said slowly, “is THAT?”\n\n“That’s the sky, Mr. Glitz,” said his helper.\n\n“It’s BLUE?” said Mr. Glitz.',
      picture: { in: 'room', from: [-0.4, 1.5, 4.6], to: [0.1, 1.2, 0], cast: [{ story: 'skyWindow', at: [0.2, 0.55, -1.2] }, him([-0.55, 0, 0], { mood: 'joy', turn: 0.75 }), { ...HELPER, mood: 'happy', at: [1.15, 0, 0.5], turn: -0.6 }] },
    },
    {
      text: 'He ran outside. “The grass is GREEN!” he shouted. “This flower has FOUR kinds of pink in it! Why did nobody TELL me?”\n\nHe hugged a tree. He told a duck that it was fabulous.\n\nThe duck already knew.',
      picture: { in: 'meadow', from: [0, 1.4, 5.4], to: [0, 1.15, 0], cast: [{ outdoors: 'blossom', at: [-2.2, 0, -2] }, { outdoors: 'oak', at: [3, 0, -3.4] }, { outdoors: 'flowerBed', at: [1.5, 0, -0.5], size: 0.9 }, { outdoors: 'flowers', at: [-1.7, 0, 0.6] }, him([-0.35, 0, 0.3], { mood: 'joy', turn: 0.3 }), { outdoors: 'duck', at: [0.95, 0, 1.5], turn: -0.9, size: 1.3 }] },
    },
    {
      text: 'That afternoon he looked at everything he had ever decorated. The wall he thought was gold turned out to be green. The sofa he thought was black turned out to be purple.\n\n“I’ve been decorating in the DARK!” he said. “And I was STILL this good!”',
      picture: { in: 'room', from: [0.2, 1.6, 5], to: [0, 1.05, 0], cast: [{ thing: 'curvySofa', color: 'purple', at: [0.5, 0, -0.8] }, { thing: 'archShelf', color: 'green', at: [-1.7, 0, -1] }, { thing: 'vase', at: [1.9, 0, -0.1], size: 1.4 }, { thing: 'rugRainbow', at: [0, 0, 0.8] }, him([0, 0, 0.7], { mood: 'happy', turn: -0.2 })] },
    },
    {
      text: 'Then his helper looked up.\n\n“Mr. Glitz,” she said very carefully. “They’re on top of your head.”\n\nThey had been there all day.\n\nIt was so quiet that you could hear the carpet.',
      picture: { in: 'room', from: [0.25, 1.75, 3.6], to: [0.05, 1.3, 0], cast: [{ thing: 'moonPicture', at: [-1, 1.9, -1.45] }, him([-0.4, 0, 0.2], { mood: 'calm', turn: 0.35 }), { ...HELPER, mood: 'happy', at: [0.75, 0, 0.5], turn: -0.6 }] },
    },
    {
      text: 'Mr. Glitz took them off his head and looked at them for a while. Then he put them in his pocket.\n\n“From now on, only at the beach,” he said. “And on birthdays. And when I want to look mysterious.”\n\nHe put them back on.\n\n“Like now.”',
      picture: { in: 'room', from: [0, 1.6, 3.4], to: [0, 1.3, 0], cast: [{ person: office.boss.look, grown: true, wears: 'glitz', mood: 'happy', at: [0, 0, 0.1], turn: -0.15 }, { thing: 'starBurst', at: [0, 1.75, -1.4], size: 1.4 }, { thing: 'globeLamp', at: [-1.35, 0, -0.9] }, { thing: 'monstera', at: [1.35, 0, -0.9] }] },
    },
  ],
};
