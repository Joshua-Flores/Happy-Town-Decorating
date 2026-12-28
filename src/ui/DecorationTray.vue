<script setup lang="ts">
import type { DecorationId } from '../data/types';
import { useGame } from './useGame';

const { game, state } = useGame();

function press(e: PointerEvent, id: DecorationId) {
  if (e.button !== 0) return;
  // Let go of the pointer so that dragging onto the street reaches the canvas.
  (e.currentTarget as HTMLElement).releasePointerCapture?.(e.pointerId);
  game.pressTray(id, e.clientX, e.clientY);
}
// detail is 0 when the button was pressed from the keyboard.
function click(e: MouseEvent, id: DecorationId) { if (e.detail === 0) game.placeFromKeyboard(id); else game.focus(); }
</script>

<template>
  <div v-if="state.hint" id="hint">{{ state.hint }} <button @click="game.cancel(); game.focus()">Cancel</button></div>
  <div id="tray">
    <button v-for="d in game.tray" :key="d.id" :class="{ on: state.holding === d.id }" :aria-pressed="state.holding === d.id" @pointerdown="press($event, d.id)" @click="click($event, d.id)">
      <img v-if="d.icon" :src="d.icon" alt="" draggable="false">
      <svg v-else viewBox="0 0 66 66" aria-hidden="true">
        <template v-for="i in 14" :key="i">
          <path d="M33 24V7" :transform="`rotate(${((i - 1) * 360) / 14} 33 33)`" :stroke="i % 2 ? '#FF5696' : '#FFCA30'" stroke-width="4" stroke-linecap="round" />
          <circle cx="33" cy="4" r="2.4" fill="#fff" :transform="`rotate(${((i - 1) * 360) / 14} 33 33)`" />
        </template>
      </svg>
      <span>{{ d.name }}</span>
    </button>
  </div>
</template>
