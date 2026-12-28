import { inject, onScopeDispose, shallowRef, type InjectionKey, type ShallowRef } from 'vue';
import type { GameApi, HudState } from '../game/api';

export const gameKey: InjectionKey<GameApi> = Symbol('game');

export function useGame(): { game: GameApi; state: ShallowRef<HudState> } {
  const game = inject(gameKey)!, state = shallowRef(game.state);
  onScopeDispose(game.onState((s) => { state.value = s; }));
  return { game, state };
}
