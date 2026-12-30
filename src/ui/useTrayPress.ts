import { CONFIG } from '../config';
import type { GameApi } from '../game/api';

/**
 * Taking things out of a bar. With a mouse, pressing chooses. A finger may also be sliding the bar sideways to see the rest,
 * so then it chooses when you let go, or when you pull something up out of the bar.
 */
export function useTrayPress<T>(game: GameApi, choose: (thing: T, x: number, y: number) => void) {
  let from: [number, number] | null = null;
  // Let go of the pointer so that dragging out of the bar reaches the canvas. A finger is held by the picture in the button, not by the button.
  const letGo = (e: PointerEvent) => { const el = e.target as Element; if (el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId); };
  return {
    down(e: PointerEvent, thing: T): void {
      if (e.button !== 0) return;
      if (e.pointerType === 'mouse') { letGo(e); choose(thing, e.clientX, e.clientY); } else from = [e.clientX, e.clientY];
    },
    move(e: PointerEvent, thing: T): void {
      if (!from || from[1] - e.clientY < CONFIG.touch.trayPull) return;
      const [x, y] = from;
      from = null;
      letGo(e);
      choose(thing, x, y);
    },
    up(e: PointerEvent, thing: T): void { if (from) choose(thing, e.clientX, e.clientY); from = null; },
    /** The bar is sliding. */
    cancel(): void { from = null; },
    /** `detail` is 0 when the button was pressed from the keyboard. Then `place` puts it right in front of you. */
    click(e: MouseEvent, place: () => void): void { if (e.detail === 0) place(); else game.focus(); },
  };
}
