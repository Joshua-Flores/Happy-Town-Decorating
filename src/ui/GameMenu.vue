<script setup lang="ts">
import { nextTick, onMounted, ref, useTemplateRef, watch } from 'vue';
import { useGame } from './useGame';

const { game, state } = useGame();
const go = useTemplateRef('go'), started = ref(false);
const focus = () => void nextTick(() => go.value?.focus());
onMounted(focus);
watch(() => state.value.menuOpen, (open) => { if (open) focus(); else started.value = true; });
function clear() { game.clearStreet(); game.closeMenu(); }
</script>

<template>
  <button v-if="!state.menuOpen" id="open-menu" @click="game.openMenu()">Menu</button>
  <div v-else id="menu" @keydown.esc="game.closeMenu()">
    <section role="dialog" aria-modal="true" aria-labelledby="how">
      <h2 id="how">How to play</h2>
      <dl>
        <dt><kbd>Drag</kbd></dt><dd>Look around</dd>
        <dt><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd></dt><dd>Walk, or click the ground</dd>
        <dt><kbd>Click</kbd></dt><dd>Choose a decoration, then click where it goes</dd>
        <dt><kbd>Click</kbd></dt><dd>Something on the street, to move, turn or delete it</dd>
      </dl>
      <button ref="go" class="go" @click="game.closeMenu()">{{ started ? 'Keep decorating' : 'Start decorating' }}</button>
      <div class="more">
        <button :aria-pressed="!state.soundOn" @click="game.toggleSound()">{{ state.soundOn ? 'Sound on' : 'Sound off' }}</button>
        <button v-if="started" @click="clear">Clear the street</button>
      </div>
    </section>
  </div>
</template>
