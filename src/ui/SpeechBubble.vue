<script setup lang="ts">
import { onMounted, onScopeDispose, useTemplateRef } from 'vue';
import { useGame } from './useGame';

const { game } = useGame();
const bubble = useTemplateRef('bubble');
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

// This moves every frame, so it is written straight to the element instead of going through Vue.
onMounted(() => onScopeDispose(game.onBubble(({ text, at }) => {
  const el = bubble.value;
  if (!el) return;
  el.hidden = !at || !text;
  if (!at || !text) return;
  if (el.textContent !== text) el.textContent = text;
  const w = el.offsetWidth, h = el.offsetHeight, y = clamp(at[1] - h - 14, 16, innerHeight - 220);
  // Stay beside the list instead of covering it, and keep the tail pointing at whoever is talking.
  const list = document.querySelector('#list')?.getBoundingClientRect(), beside = list && y < list.bottom + 8 ? list.left - 12 : innerWidth - 8;
  const x = clamp(at[0] - w / 2, 8, Math.max(8, beside - w));
  el.style.setProperty('--tail', `${clamp(at[0] - x, 28, w - 28)}px`);
  el.style.transform = `translate(${x}px,${y}px)`;
  el.style.visibility = at[0] < -80 || at[0] > innerWidth + 80 ? 'hidden' : 'visible';
})));
</script>

<template><div id="say" ref="bubble" role="status" hidden /></template>
