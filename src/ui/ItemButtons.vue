<script setup lang="ts">
import { useTemplateRef } from 'vue';
import { useFollow } from './useFollow';
import { useGame } from './useGame';

const { game, state } = useGame();
const bar = useTemplateRef('bar');
useFollow(bar);
</script>

<template>
  <div v-if="state.selected" id="item" ref="bar" class="itembar" role="group" :aria-label="state.selected.name" style="visibility: hidden">
    <button data-sound="own" @click="game.moveSelected(); game.focus()">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3V21M3 12H21M9 6L12 3L15 6M9 18L12 21L15 18M6 9L3 12L6 15M18 9L21 12L18 15" /></svg>Move
    </button>
    <button v-if="state.selected.canTurn" data-sound="own" @click="game.turnSelected()">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12A8 8 0 1 1 17 5.8M17.5 2V6.5H13" /></svg>Turn
    </button>
    <button class="delete" data-sound="own" @click="game.deleteSelected()">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7H20M9 7V4H15V7M6 7L7 20H17L18 7M10 11V16M14 11V16" /></svg>Delete
    </button>
  </div>
</template>
