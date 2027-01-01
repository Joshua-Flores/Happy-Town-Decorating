import type { Book } from '../books';

const TABLE = [{ thing: 'picnicTable', at: [0.4, 0, -0.5] }, { story: 'emptyPlate', at: [0.4, 0.74, -0.35], size: 1.5 }] as const;
/** Whoever did it has pink icing on one ear, in every picture. */
export const fox: Book = {
  id: 'fox',
  title: 'Detective Fox and the Missing Cupcakes',
  by: 'Inspector Quill',
  about: 'Six cupcakes are gone. There are footprints, and everybody is a suspect. Can you solve it first?',
  color: '#C9622A',
  front: 1,
  pages: [
    {
      text: 'Detective Fox had solved ninety-nine cases. He had found the lost hat. He had found the OTHER lost hat.\n\nEarly in the morning, somebody knocked on his door.\n\n“Come quickly!” said the deer. “The cupcakes for the picnic! They’re gone!”',
      picture: { in: 'meadow', from: [0, 1.4, 5], to: [0, 0.95, 0], cast: [{ story: 'foxHouse', at: [-1.5, 0, -1.6], turn: 0.25 }, { story: 'foxDetective', at: [-0.45, 0, 0.9], turn: 0.7, size: 1.5 }, { animal: 'deer', pose: 'walk', at: [1.3, 0, 0.3], turn: -0.7 }] },
    },
    {
      text: 'Last night there had been six cupcakes on the table, with strawberry icing. Now there was a plate.\n\n“Nobody touch anything,” said Detective Fox, and he touched everything.\n\n“Hmm,” he said. “The thief came at night. The thief was hungry. And the thief has a tail.”',
      picture: { in: 'meadow', from: [0.1, 1.5, 4.6], to: [0.1, 0.85, 0], cast: [...TABLE, { outdoors: 'oak', at: [-2.8, 0, -3] }, { story: 'foxDetective', at: [-0.75, 0, 0.9], turn: 0.55, size: 1.6 }, { story: 'footprints', at: [0.9, 0, 1.2], turn: -0.3 }] },
    },
    {
      text: '“I sleep in the pond,” said the otter. “If it were me, the plate would be wet.” The plate was dry.\n\n“I was awake,” said the owl. “I saw somebody. He walked right past me with his eyes closed.”\n\n“Very suspicious,” said Detective Fox.',
      picture: { in: 'meadow', from: [0, 1.5, 5.4], to: [0, 1, 0], cast: [{ outdoors: 'oak', at: [2.9, 0, -1.4] }, { animal: 'owl', pose: 'sit', at: [1.15, 1.22, -0.3], turn: -0.4, size: 1.3 }, { story: 'branch', at: [2.1, 1.16, -0.3], size: 0.75 }, { animal: 'otter', pose: 'walk', at: [0.5, 0, 0.9], turn: -0.5, size: 1.5 }, { story: 'foxDetective', at: [-0.95, 0, 0.7], turn: 0.75, size: 1.5 }] },
    },
    {
      text: 'He wrote that down. Then he followed the footprints. They went past the stump and all the way around the big tree.\n\nThey were small and neat, with a swish behind them, like from a very bushy tail.\n\n“What a beautiful tail this thief must have,” he said.',
      picture: { in: 'meadow', from: [0.3, 1.9, 4.8], to: [0.1, 0.6, 0], cast: [{ outdoors: 'stump', at: [1.7, 0, -0.5] }, { outdoors: 'oak', at: [-2.5, 0, -2.4] }, { outdoors: 'mushrooms', at: [2, 0, 0.7] }, { story: 'footprints', at: [0.9, 0, 0.5], turn: 0.9 }, { story: 'footprints', at: [-0.5, 0, -0.5], turn: 1.3 }, { story: 'foxDetective', at: [0.1, 0, 1], turn: -0.6, size: 1.5 }] },
    },
    {
      text: 'The footprints went over the hill and stopped at a little house.\n\n“I know this house,” said Detective Fox.\n\nThere was pink icing on the door. There was pink icing on the mat. Next to the door was a sign. It said FOX.',
      picture: { in: 'meadow', from: [0, 1.5, 4.8], to: [0, 0.95, 0], cast: [{ story: 'foxHouse', at: [0.2, 0, -0.9], size: 1.15 }, { story: 'icing', at: [0.2, 0, -0.9], size: 1.15 }, { story: 'footprints', at: [0.3, 0, 1.2], turn: 0.1 }, { story: 'foxDetective', at: [-1, 0, 0.9], turn: 0.9, size: 1.5 }] },
    },
    {
      text: 'For a while it was very quiet.\n\n“I don’t remember eating any cupcakes,” said Detective Fox.\n\n“You walk in your sleep,” said the owl kindly. “You also have icing on your ear.”\n\nHe felt his ear. It was true. It was strawberry.',
      picture: { in: 'meadow', from: [0.2, 1.2, 4], to: [0.1, 0.85, 0], cast: [{ story: 'foxHouse', at: [-1, 0, -2], turn: 0.2 }, { outdoors: 'stump', at: [0.85, 0, -0.1] }, { animal: 'owl', pose: 'sit', at: [0.85, 0.52, -0.05], turn: -0.5, size: 1.2 }, { story: 'foxDetective', at: [-0.3, 0, 0.5], turn: 0.15, size: 1.6 }] },
    },
    {
      text: 'Detective Fox took out his notebook. “Case one hundred,” he wrote. “Solved.”\n\nThen he baked twelve new cupcakes: six for the picnic, and six more. He put those right next to his own bed.\n\n“Just in case,” he said.',
      picture: { in: 'roomNight', from: [0.2, 1.5, 4.4], to: [0.1, 0.75, 0], cast: [{ thing: 'petBed', color: 'teal', at: [-0.45, 0, 0.3], size: 1.6 }, { animal: 'fox', pose: 'sleep', asleep: true, at: [-0.45, 0.14, 0.35], turn: 0.5, size: 1.5 }, { thing: 'nightstand', color: 'orange', at: [1, 0, 0] }, { thing: 'cupcakes', at: [1, 0.5, 0.05], size: 1.25 }, { thing: 'moonLamp', at: [1.9, 0, -0.3], size: 1.3 }, { thing: 'moonPicture', at: [-0.5, 1.6, -1.45] }] },
    },
  ],
};
