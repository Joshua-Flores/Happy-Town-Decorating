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
  const w = el.offsetWidth, h = el.offsetHeight;
  el.style.transform = `translate(${clamp(at[0] - w / 2, 8, innerWidth - w - 8)}px,${clamp(at[1] - h - 8, 110, innerHeight - 220)}px)`;
  el.style.visibility = at[0] < -80 || at[0] > innerWidth + 80 ? 'hidden' : 'visible';
})));
</script>

<template><div id="say" ref="bubble" role="status" hidden /></template>
