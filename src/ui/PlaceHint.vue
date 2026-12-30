<script setup lang="ts">
import { useGame } from './useGame';

const { game, state } = useGame();
</script>

<template>
  <div v-if="state.hint" id="hint">{{ state.hint }} <button @click="game.cancel(); game.focus()">Cancel</button></div>
</template>
