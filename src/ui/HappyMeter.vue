<script setup lang="ts">
import { useGame } from './useGame';

const { game, state } = useGame();
// The bulbs hang along the same curve as the string above them.
const drop = (i: number) => `${(0.6 + (3.2 * (1 - ((i - 5.5) / 4.5) ** 2)) / 1.6).toFixed(1)}%`;
</script>

<template>
  <div id="meter" role="img" :aria-label="`${game.clientName} is ${state.happy} percent happy`">
    <svg viewBox="0 0 540 60" preserveAspectRatio="none" aria-hidden="true" fill="none"><path d="M0 -6 Q270 22 540 -6" stroke="#3A2236" stroke-width="5" /><path d="M0 -6 Q270 22 540 -6" stroke="#B98A54" stroke-width="2" /></svg>
    <div id="bulbs"><i v-for="i in 10" :key="i" :class="{ on: i <= Math.round(state.happy / 10) }" :style="{ marginTop: drop(i) }"><img src="/art/i-lantern.png" alt=""></i></div>
    <span v-if="state.happy < 100" id="goal">Light them all to make {{ game.clientName }} happy</span>
    <button v-else id="snap" @click="game.takePhoto()">Take the photo</button>
  </div>
</template>
