<script setup lang="ts">
import { useGame } from './useGame';
import { forTouch } from './words';

const { game, state } = useGame();
</script>

<template>
  <div v-if="state.hint" id="hint">{{ forTouch(state.hint) }} <button @click="game.cancel(); game.focus()">Cancel</button></div>
</template>
