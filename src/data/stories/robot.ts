import { cityfolk } from '../cityfolk';
import type { Actor, Book } from '../books';

const milo = (at: Actor['at'], more: Partial<Actor> = {}): Actor => ({ person: cityfolk.find((p) => p.id === 'milo')!.look, size: 0.95, at, ...more }) as Actor;
export const robot: Book = {
  id: 'robot',
  title: 'Beep Tells a Joke',
  by: 'Dot Matrix',
  about: 'Beep can do everything, except be funny. He’s working on it. KNOCK KNOCK.',
  color: '#4C7FC9',
  front: 1,
  pages: [
    {
      text: 'Beep was a robot who could do everything. He could count to a billion. He could fold a fitted sheet, which nobody can.\n\nThere was only one thing he couldn’t do.\n\nHe couldn’t tell a joke.',
      picture: { in: 'room', from: [0, 1.4, 4.4], to: [0, 0.95, 0], cast: [{ thing: 'bigRobot', at: [0, 0, 0.3], turn: 0.1 }, { thing: 'towels', at: [-1.3, 1.5, -1.4], size: 1.1 }, { thing: 'laundryBasket', at: [1.3, 0, 0.3] }, { thing: 'chalkboard', at: [1.3, 0, -1] }] },
    },
    {
      text: '“KNOCK KNOCK,” said Beep.\n\n“Who’s there?” said Milo.\n\n“BEEP.”\n\n“Beep who?”\n\n“BEEP, YOUR ROBOT,” said Beep. “WE HAVE MET.”\n\nNobody laughed.\n\n“THAT WAS THE JOKE,” said Beep.',
      picture: { in: 'room', from: [0, 1.4, 4.2], to: [0, 0.95, 0], cast: [{ thing: 'bigRobot', at: [-0.75, 0, 0.2], turn: 0.55 }, milo([0.75, 0, 0.5], { turn: -0.55 }), { thing: 'poster', at: [0.1, 1.9, -1.45] }, { thing: 'toyRocket', at: [1.7, 0, -0.9] }] },
    },
    {
      text: 'He read every joke book in the library. It took him four seconds. Then he tried again.\n\n“WHY DID THE CHICKEN CROSS THE ROAD? BECAUSE IT LOOKED BOTH WAYS FIRST, AND THERE WERE NO CARS.”\n\nMilo patted his arm. “That’s good advice,” he said.',
      picture: { in: 'room', from: [0, 1.5, 4.4], to: [0, 1, 0], cast: [{ thing: 'bookshelf', at: [-1.5, 0, -1] }, { thing: 'bookshelf', color: 'white', at: [1.5, 0, -1] }, { thing: 'bigRobot', at: [-0.4, 0, 0.2], turn: 0.3 }, { story: 'bookPile', at: [-1.35, 0, 0.7] }, { story: 'bookPile', at: [0.1, 0, 1.2], turn: 1, size: 0.8 }, milo([0.75, 0, 0.3], { turn: -0.6, mood: 'happy' } as Partial<Actor>)] },
    },
    {
      text: 'Beep went to the park to think. A duck sat down next to him.\n\n“I AM NOT FUNNY,” Beep told the duck.\n\n“Quack,” said the duck.\n\n“THAT IS EASY FOR YOU TO SAY,” said Beep.',
      picture: { in: 'meadow', from: [0, 1.3, 4.4], to: [0, 0.85, 0], cast: [{ outdoors: 'oak', at: [-2.4, 0, -2.2] }, { outdoors: 'bench', at: [0, 0, -0.5] }, { thing: 'bigRobot', at: [-0.45, 0, 0.3], turn: 0.5 }, { outdoors: 'duck', at: [0.75, 0, 0.9], turn: -0.7, size: 1.5 }, { outdoors: 'flowers', at: [1.9, 0, 0] }] },
    },
    {
      text: 'Behind him, somebody giggled. It was Milo.\n\n“I DID NOT TELL A JOKE,” said Beep.\n\n“I know,” said Milo.\n\n“Quack,” said the duck.\n\n“PLEASE,” said Beep to the duck. “I AM TALKING.”\n\nNow Milo had to sit down.',
      picture: { in: 'meadow', from: [0, 1.4, 4.6], to: [0, 0.9, 0], cast: [{ outdoors: 'oak', at: [-2.7, 0, -2.4] }, milo([-1.2, 0, 0.1], { turn: 0.5, mood: 'joy' } as Partial<Actor>), { thing: 'bigRobot', at: [0, 0, 0.2], turn: 0.4 }, { outdoors: 'duck', at: [1.1, 0, 0.9], turn: -0.8, size: 1.5 }] },
    },
    {
      text: 'The lights on Beep’s chest blinked. “SO I AM FUNNY WHEN I AM NOT TRYING.”\n\n“Yes!” said Milo.\n\n“THEN I WILL TRY VERY HARD NOT TO TRY,” said Beep.\n\nMilo laughed until he had the hiccups. The duck left. It had heard enough.',
      picture: { in: 'meadow', from: [0, 1.4, 4.6], to: [0, 0.9, 0], cast: [{ outdoors: 'blossom', at: [2.6, 0, -2.4] }, { thing: 'bigRobot', at: [-0.55, 0, 0.3], turn: 0.5 }, milo([0.6, 0, 0.4], { turn: -0.35, mood: 'joy' } as Partial<Actor>), { outdoors: 'duck', at: [1.5, 0, -0.5], turn: 2.1, size: 1.4 }] },
    },
    {
      text: 'Now Beep has his own show, every Friday at seven. He stands on the stage and reads the instructions for a washing machine.\n\nPeople laugh until they cry.\n\n“I STILL DO NOT GET IT,” says Beep.\n\nAnd that’s the funniest part.',
      picture: { in: 'stage', from: [0, 1.3, 4.6], to: [0, 1.05, 0], cast: [{ thing: 'bigRobot', at: [0.1, 0, 0.1] }, { thing: 'microphone', at: [-0.65, 0, 0.6], turn: 0.3 }, { thing: 'washer', at: [1.25, 0, -0.3], turn: -0.3 }, { thing: 'roses', at: [-1.3, 0, 0.9] }] },
    },
  ],
};
