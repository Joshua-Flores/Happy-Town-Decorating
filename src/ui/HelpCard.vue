<script setup lang="ts">
import { ref } from 'vue';
import { useGame } from './useGame';

const { game } = useGame();
const open = ref(true);
function close() { open.value = false; game.focus(); }
</script>

<template>
  <section v-if="open" id="help">
    <h2>How to play</h2>
    <dl>
      <dt><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd></dt><dd>Walk</dd>
      <dt><kbd>Drag</kbd></dt><dd>Look around</dd>
      <dt><kbd>Click</kbd></dt><dd>Place or pick up</dd>
      <dt><kbd>R</kbd></dt><dd>Turn it</dd>
    </dl>
    <button @click="close">Got it</button>
  </section>
</template>
