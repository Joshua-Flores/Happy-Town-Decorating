<script setup lang="ts">
import { useGame } from './useGame';

const { game, state } = useGame();
</script>

<template>
  <div id="side">
    <button :aria-pressed="!state.soundOn" @click="game.toggleSound()">{{ state.soundOn ? 'Sound on' : 'Sound off' }}</button>
    <button @click="game.clearStreet()">Clear the street</button>
  </div>
</template>
