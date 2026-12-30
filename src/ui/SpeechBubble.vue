<script setup lang="ts">
import { onMounted, onScopeDispose, useTemplateRef } from 'vue';
import { keepClear } from './keepClear';
import { useGame } from './useGame';
import { forTouch } from './words';

const { game } = useGame();
const bubble = useTemplateRef('bubble');
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

// This moves every frame, so it is written straight to the element instead of going through Vue.
onMounted(() => onScopeDispose(game.onBubble(({ text: said, at }) => {
  const el = bubble.value;
  if (!el) return;
  const text = forTouch(said);
  el.hidden = !at || !text;
  if (!at || !text) return;
  if (el.textContent !== text) el.textContent = text;
  const w = el.offsetWidth, h = el.offsetHeight;
  // Keep the tail pointing at whoever is talking.
  const [x, y] = keepClear(at[0] - w / 2, clamp(at[1] - h - 14, 16, innerHeight - 220), w, 8);
  el.style.setProperty('--tail', `${clamp(at[0] - x, 28, w - 28)}px`);
  el.style.transform = `translate(${x}px,${y}px)`;
  el.style.visibility = at[0] < -80 || at[0] > innerWidth + 80 ? 'hidden' : 'visible';
})));
</script>

<template><div id="say" ref="bubble" role="status" hidden /></template>
