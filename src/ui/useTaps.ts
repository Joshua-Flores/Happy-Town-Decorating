import { onScopeDispose } from 'vue';
import type { GameApi } from '../game/api';

/** Every button makes a soft tap. Buttons marked `data-sound="own"` already have a sound for what they do. */
export function useTaps(game: GameApi): void {
  const tap = (e: MouseEvent) => {
    const button = e.composedPath().find((n) => n instanceof HTMLButtonElement); // the button may already be gone from the page
    if (button && button.dataset.sound !== 'own') game.tap();
  };
  addEventListener('click', tap);
  onScopeDispose(() => removeEventListener('click', tap));
}
