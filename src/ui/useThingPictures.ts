import { onScopeDispose, reactive } from 'vue';
import { pictureKey, type GameApi, type Used } from '../game/api';

/** Every picture that has arrived so far. */
const pictures = reactive<Record<string, string>>({}), wanted = new Map<symbol, Used[]>();

/** Pictures for the bar and the picker. They share one line, and whoever asked last goes first. */
export function useThingPictures(game: GameApi): { picture(thing: Used): string | undefined; ask(things: Used[]): void } {
  const me = Symbol();
  const send = () => game.thingPictures([...wanted.values()].reverse().flat().filter((t) => !pictures[pictureKey(t)]), (key, src) => { pictures[key] = src; });
  onScopeDispose(() => { wanted.delete(me); send(); });
  return { picture: (thing) => pictures[pictureKey(thing)], ask: (things) => { wanted.delete(me); wanted.set(me, things); send(); } };
}
