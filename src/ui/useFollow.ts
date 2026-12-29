import { onMounted, onScopeDispose, type ShallowRef } from 'vue';
import { useGame } from './useGame';

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

/** Keeps a row of buttons next to what you clicked. It moves every frame, so it is written straight to the element. Above it if there is room, otherwise below. */
export function useFollow(bar: Readonly<ShallowRef<HTMLElement | null>>): void {
  const { game, state } = useGame();
  onMounted(() => onScopeDispose(game.onSelectionSpot((spot) => {
    const el = bar.value;
    if (!el) return;
    el.style.visibility = spot ? 'visible' : 'hidden';
    if (!spot) return;
    const w = el.offsetWidth, h = el.offsetHeight, above = spot.top[1] - h - 12, y = clamp(above >= 12 ? above : spot.bottom[1] + 12, 12, innerHeight - h - (state.value.place === 'home' ? 124 : 90));
    const list = document.querySelector('#list')?.getBoundingClientRect(), right = list && y < list.bottom + 8 ? list.left - 12 : innerWidth - 12;
    el.style.transform = `translate(${clamp(spot.top[0] - w / 2, 12, right - w)}px,${y}px)`;
  })));
}
