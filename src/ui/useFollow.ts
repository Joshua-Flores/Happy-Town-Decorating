import { onMounted, onScopeDispose, type ShallowRef } from 'vue';
import { keepClear } from './keepClear';
import { useGame } from './useGame';

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

/** Keeps a row of buttons next to what you clicked. It moves every frame, so it is written straight to the element. Above it if there is room, otherwise below. */
export function useFollow(bar: Readonly<ShallowRef<HTMLElement | null>>): void {
  const { game } = useGame();
  onMounted(() => onScopeDispose(game.onSelectionSpot((spot) => {
    const el = bar.value;
    if (!el) return;
    el.style.visibility = spot ? 'visible' : 'hidden';
    if (!spot) return;
    const w = el.offsetWidth, h = el.offsetHeight, above = spot.top[1] - h - 12;
    const [x, y] = keepClear(spot.top[0] - w / 2, clamp(above >= 12 ? above : spot.bottom[1] + 12, 12, innerHeight - h - 90), w, 12);
    el.style.transform = `translate(${x}px,${y}px)`;
  })));
}
