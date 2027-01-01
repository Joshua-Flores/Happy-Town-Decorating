import { cityfolk } from '../cityfolk';
import type { Actor, Book } from '../books';

const zadie = (at: Actor['at'], more: Partial<Actor> = {}): Actor => ({ person: cityfolk.find((p) => p.id === 'zadie')!.look, at, ...more }) as Actor;
export const elevator: Book = {
  id: 'elevator',
  title: 'The Elevator That Went Too Far',
  by: 'Otis Bell',
  about: 'The building has fifty-five floors. On Sunday there is a new button, above all the others.',
  color: '#D9A020',
  front: 3,
  pages: [
    {
      text: 'Zadie lived on the forty-second floor. She knew every button in the elevator. L for the lobby. R for the roof.\n\nBut on Sunday there was a new one, above all the others. It didn’t have a number on it.\n\nIt had a little star.',
      picture: { in: 'elevator', from: [0.4, 1.35, 3.5], to: [0.15, 1.1, 0], cast: [{ story: 'elevatorButtons', at: [0.85, 0.75, -0.95] }, zadie([-0.4, 0, 0.1], { turn: 0.7, mood: 'happy' } as Partial<Actor>)] },
    },
    {
      text: 'You know what she did.\n\nDING. The doors closed. Forty. Fifty. Sixty.\n\n“That’s funny,” said Zadie. “We only have fifty-five.”\n\nSeventy. Eighty. Ninety. Her ears popped. Then they popped again.',
      picture: { in: 'streetNight', from: [0, 3.2, 8], to: [0, 3.5, 0], cast: [{ story: 'flyingElevator', at: [0.1, 2.3, 0.6], lean: -0.1, turn: -0.15, size: 1.15 }, zadie([0.12, 2.38, 0.75], { turn: -0.1, lean: -0.1, mood: 'joy' } as Partial<Actor>), { story: 'cloud', at: [-2.6, 1.6, 0], size: 1.1 }, { story: 'cloud', at: [2.6, 4.9, -1], size: 0.9 }] },
    },
    {
      text: 'DING. The doors opened, and there were the clouds. They were soft and white, and somebody had just vacuumed them.\n\n“Shoes off, please,” said a very small sheep. “I do the clouds on Sundays.”',
      picture: { in: 'clouds', from: [0, 1.5, 5], to: [0, 1, 0], cast: [{ story: 'openElevator', at: [-1.5, 0, -1], turn: 0.35 }, zadie([-0.5, 0, 0.5], { turn: 0.5, mood: 'happy' } as Partial<Actor>), { thing: 'lamb', at: [0.95, 0, 0.8], turn: -0.5, size: 1.5 }, { story: 'cloud', at: [2.2, 0, -1.2], size: 1.2 }, { story: 'cloud', at: [-2.4, 0, 0.6], size: 0.8 }] },
    },
    {
      text: 'She went one higher. DING. It was dark there, and full of stars, all waiting in a row.\n\n“We’re on at eight,” said the biggest one. “Do you want to help polish?”\n\nZadie polished thirty of them, with her sleeve.',
      picture: { in: 'stars', from: [0, 1.5, 5], to: [0, 1.3, 0], cast: [zadie([-0.35, 0, 0.6], { turn: 0.45, mood: 'joy' } as Partial<Actor>), { story: 'starHappy', at: [0.9, 0.75, 0.5], turn: -0.3, size: 0.75 }, { story: 'star', at: [-1.5, 1.5, -0.3], size: 0.45, lean: 0.2 }, { story: 'star', at: [-1, 2.4, -0.8], size: 0.35 }, { story: 'star', at: [0.3, 2.3, -0.6], size: 0.4, lean: -0.2 }, { story: 'star', at: [1.7, 2, -0.8], size: 0.45, lean: 0.25 }, { story: 'cloud', at: [0.2, -1.42, 0.4], size: 1.9 }, { story: 'cloud', at: [-2, -0.9, -0.5], size: 1.2 }] },
    },
    {
      text: 'One more. DING. That was the moon. It was smaller than she’d thought, and very quiet. A cat was asleep on it.\n\n“Is this the top?” asked Zadie.\n\nThe cat opened one eye. “I hope not,” it said. “I’ve been meaning to check.”',
      picture: { in: 'moon', from: [0, 1.5, 5], to: [0, 0.95, 0], cast: [{ story: 'openElevator', at: [-1.7, 0, -1.2], turn: 0.4 }, zadie([-0.5, 0, 0.5], { turn: 0.6, mood: 'happy' } as Partial<Actor>), { outdoors: 'flatRock', at: [1, 0, 0.1], size: 0.7 }, { thing: 'kitty', at: [1, 0.34, 0.15], turn: -0.5, size: 1.4 }, { story: 'star', at: [1.7, 2.3, -2], size: 0.3 }] },
    },
    {
      text: 'Then a voice came out of the elevator. It was her dad.\n\n“ZADIE! DINNER!”\n\nYou can hear that everywhere.\n\nZadie pressed forty-two. All the way down, she kept one hand on her pocket.',
      picture: { in: 'elevator', from: [-0.2, 1.3, 3.1], to: [0, 1.1, 0], cast: [{ story: 'elevatorButtons', at: [0.9, 0.75, -0.95] }, zadie([-0.1, 0, 0.2], { turn: -0.1 } as Partial<Actor>), { story: 'star', at: [0.2, 0.55, 0.42], size: 0.09 }] },
    },
    {
      text: '“Where have you been?” asked her dad. “Up,” said Zadie.\n\nThat night it never got quite dark in her room. Next to her bed shone one small star.\n\nIt had to be back by eight the next day. She’d promised.',
      picture: { in: 'roomNight', from: [0.3, 1.6, 4.5], to: [0.1, 0.9, 0], cast: [{ thing: 'bed', color: 'purple', at: [-0.7, 0, -0.3] }, { thing: 'nightstand', at: [0.55, 0, -0.9] }, { story: 'starHappy', at: [0.55, 0.78, -0.85], size: 0.3 }, zadie([1.35, 0, 0.2], { turn: -0.75, mood: 'happy' } as Partial<Actor>)] },
    },
  ],
};
