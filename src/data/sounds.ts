/** What something is made of. It decides what you hear when you put it down. */
export type Material = 'soft' | 'wood' | 'paper' | 'metal' | 'glass';
/** What your hands do: a button or a click, choosing, picking up, turning and deleting. */
export type Touch = 'tap' | 'choose' | 'lift' | 'turn' | 'gone';
/** What you walk on. */
export type Surface = 'stone' | 'grass' | 'bridge' | 'wood' | 'tile' | 'carpet';
export type SoundId = Material | Touch | `step-${Surface}` | 'wish' | 'happy' | 'photo' | 'fireworks' | 'duck' | 'duck-laugh';
/** Sounds that go on and on, for as long as you are there. */
export type LoopId = 'birds' | 'murmur' | 'zamboni' | 'zamboni-wheels';

const steps = (on: Surface): string[] => [1, 2, 3, 4].map((n) => `step-${on}-${n}`);

/** The recordings in public/sounds. Where there are more, they take turns, so it never sounds quite the same twice. */
export const SOUNDS: Record<SoundId, string[]> = {
  tap: ['tap-1', 'tap-2'],
  choose: ['choose-1', 'choose-2'],
  lift: ['lift-1', 'lift-2'],
  turn: ['turn-1'],
  gone: ['gone-1', 'gone-2'],
  soft: ['soft-1', 'soft-2'],
  wood: ['wood-1', 'wood-2'],
  paper: ['paper-1', 'paper-2'],
  metal: ['metal-1', 'metal-2'],
  glass: ['glass-1', 'glass-2'],
  'step-stone': steps('stone'),
  'step-grass': steps('grass'),
  'step-bridge': steps('bridge'),
  'step-wood': steps('wood'),
  'step-tile': steps('tile'),
  'step-carpet': steps('carpet'),
  wish: ['wish'],
  happy: ['happy'],
  photo: ['photo'],
  fireworks: ['fireworks-1', 'fireworks-2'],
  duck: ['duck-1', 'duck-2', 'duck-3'],
  'duck-laugh': ['duck-laugh'],
};

/** How many seconds each one lasts before it starts again. They are MP3s because they are long, and have LOOP_EDGE seconds of themselves repeated at both ends, so the exact spot where they start again doesn't matter. */
export const LOOPS: Record<LoopId, number> = { birds: 30, murmur: 20, zamboni: 10, 'zamboni-wheels': 10 };
export const LOOP_EDGE = 0.15;

/** Single notes on a marimba, and how high each one is in hertz. Little tunes are played on the closest one. */
export const MARIMBA: [string, number][] = [['marimba-f', 349.2], ['marimba-c', 524.9], ['marimba-g', 783.3], ['marimba-b', 987.8]];
