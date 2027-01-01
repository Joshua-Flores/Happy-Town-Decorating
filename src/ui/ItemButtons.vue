<script setup lang="ts">
import { ref, useTemplateRef, watch } from 'vue';
import ColorSwatches from './ColorSwatches.vue';
import { useFollow } from './useFollow';
import { useGame } from './useGame';

const { game, state } = useGame();
const bar = useTemplateRef('bar'), painting = ref(false);
useFollow(bar);
watch(() => !!state.value.selected, () => { painting.value = false; });
</script>

<template>
  <div v-if="state.selected" id="item" ref="bar" class="itembar" role="group" :aria-label="state.selected.name" style="visibility: hidden">
    <button data-sound="own" @click="game.moveSelected(); game.focus()">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3V21M3 12H21M9 6L12 3L15 6M9 18L12 21L15 18M6 9L3 12L6 15M18 9L21 12L18 15" /></svg>Move
    </button>
    <button v-if="state.selected.canSleep" data-sound="own" @click="game.sleep()">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.5A8.5 8.5 0 1 1 10 4A7 7 0 0 0 20 14.5Z" /></svg>Sleep
    </button>
    <button v-if="state.selected.book" data-sound="own" @click="game.readBook(state.selected.book)">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 6.5C9.5 4.5 6.5 4 3 4.5V18.5C6.5 18 9.5 18.5 12 20.5C14.5 18.5 17.5 18 21 18.5V4.5C17.5 4 14.5 4.5 12 6.5ZM12 6.5V20" /></svg>Read
    </button>
    <button v-if="state.selected.food" data-sound="own" :disabled="state.selected.food === 'gone'" @click="game.eat()">
      <svg v-if="state.selected.food === 'drink'" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 8H18L16.5 21H7.5ZM12 8L14 2.5H17.5M6.8 13H17.2" /></svg>
      <svg v-else viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3V21M4 3V8A3 3 0 0 0 10 8V3M17 21V3C14.5 4.5 13.5 8 13.5 13H17" /></svg>{{ { eat: 'Eat', drink: 'Drink', gone: 'All gone' }[state.selected.food] }}
    </button>
    <button v-if="state.selected.canDraw" @click="game.draw()">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20L5.5 15L16 4.5L19.5 8L9 18.5ZM13.5 7L17 10.5" /></svg>Draw
    </button>
    <button v-if="state.selected.canTurn" data-sound="own" @click="game.turnSelected()">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12A8 8 0 1 1 17 5.8M17.5 2V6.5H13" /></svg>Turn
    </button>
    <button v-if="state.selected.canPaint" :aria-expanded="painting" @click="painting = !painting">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3C8 8 5.5 11.5 5.5 15A6.5 6.5 0 0 0 18.5 15C18.5 11.5 16 8 12 3ZM9 15.5A3 3 0 0 0 12 18.5" /></svg>Color
    </button>
    <button class="delete" data-sound="own" @click="game.deleteSelected()">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7H20M9 7V4H15V7M6 7L7 20H17L18 7M10 11V16M14 11V16" /></svg>Delete
    </button>
    <ColorSwatches v-if="painting && state.selected.canPaint" quiet :color="state.selected.color" @pick="game.paintSelected($event)" />
  </div>
</template>

<style scoped>
#item { flex-wrap: wrap; justify-content: center; max-width: 374px; }
#item button:disabled { opacity: .5; cursor: default; }
#item button[aria-expanded=true] { background: #F1E6EE; }
.swatches { flex: none; width: 364px; padding: 4px 2px 2px; border-top: 2px solid #F1E6EE; }
@media (pointer: coarse) { #item { max-width: min(442px, calc(100vw - 24px)); } .swatches { width: 424px; max-width: 100%; justify-content: center; } }
</style>
