<script setup lang="ts">
import { onMounted, onScopeDispose, useTemplateRef } from 'vue';
import { useGame } from './useGame';

const { game, state } = useGame();
const bar = useTemplateRef('bar');
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

// Follows the thing you clicked every frame, so it is written straight to the element. Above it if there is room, otherwise below.
onMounted(() => onScopeDispose(game.onSelectionSpot((spot) => {
  const el = bar.value;
  if (!el) return;
  el.style.visibility = spot ? 'visible' : 'hidden';
  if (!spot) return;
  const w = el.offsetWidth, h = el.offsetHeight, above = spot.top[1] - h - 12, y = clamp(above >= 12 ? above : spot.bottom[1] + 12, 12, innerHeight - h - (state.value.place === 'home' ? 124 : 90));
  const list = document.querySelector('#list')?.getBoundingClientRect(), right = list && y < list.bottom + 8 ? list.left - 12 : innerWidth - 12;
  el.style.transform = `translate(${clamp(spot.top[0] - w / 2, 12, right - w)}px,${y}px)`;
})));
</script>

<template>
  <div v-if="state.selected" id="item" ref="bar" role="group" :aria-label="state.selected.name" style="visibility: hidden">
    <button @click="game.moveSelected(); game.focus()">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3V21M3 12H21M9 6L12 3L15 6M9 18L12 21L15 18M6 9L3 12L6 15M18 9L21 12L18 15" /></svg>Move
    </button>
    <button v-if="state.selected.canTurn" @click="game.turnSelected()">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12A8 8 0 1 1 17 5.8M17.5 2V6.5H13" /></svg>Turn
    </button>
    <button class="delete" @click="game.deleteSelected()">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7H20M9 7V4H15V7M6 7L7 20H17L18 7M10 11V16M14 11V16" /></svg>Delete
    </button>
  </div>
</template>
