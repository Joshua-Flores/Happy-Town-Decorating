<script setup lang="ts">
import { computed, nextTick, onMounted, ref, useTemplateRef, watch } from 'vue';
import { useGame } from './useGame';

const { game, state } = useGame();
const go = useTemplateRef('go'), started = ref({ town: false, job: false, home: false }); // which of them you have played already
const again = computed(() => started.value[state.value.place]);
const focus = () => void nextTick(() => go.value?.focus());
onMounted(focus);
watch(() => state.value.menuOpen, (open) => { if (open) focus(); });
function play() { started.value[state.value.place] = true; game.closeMenu(); }
function clear() { game.clearStreet(); game.closeMenu(); }
</script>

<template>
  <div v-if="!state.menuOpen && !state.makerOpen && !state.talk && !state.photo" id="corner">
    <button @click="game.openMenu()">Menu</button>
    <button v-if="state.place !== 'town'" @click="game.leave()">Back to town</button>
  </div>
  <div v-else-if="state.menuOpen" id="menu" @keydown.esc="play">
    <section role="dialog" aria-modal="true" aria-labelledby="how">
      <h2 id="how">{{ state.place !== 'town' ? 'How to decorate' : 'How to play' }}</h2>
      <dl>
        <dt><kbd>Drag</kbd></dt><dd>Look around</dd>
        <dt><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd></dt><dd>Walk, or click the ground</dd>
        <template v-if="state.place !== 'town'">
          <dt><kbd>Click</kbd></dt><dd>Choose {{ state.place === 'home' ? 'something' : 'a decoration' }}, then click where it goes</dd>
          <dt><kbd>Click</kbd></dt><dd>Something {{ state.place === 'home' ? 'in your house' : 'on the street' }}, to move, turn or delete it</dd>
        </template>
        <template v-else>
          <dt><kbd>Shift</kbd></dt><dd>Hold it to run</dd>
          <dt><kbd>Click</kbd></dt><dd>A person or a door, to talk or go in</dd>
        </template>
      </dl>
      <button ref="go" class="go" @click="play">{{ state.place !== 'town' ? (again ? 'Keep decorating' : 'Start decorating') : again ? 'Keep exploring' : 'Start exploring' }}</button>
      <div class="more">
        <button @click="game.openMaker()">Change your character</button>
        <button :aria-pressed="!state.soundOn" @click="game.toggleSound()">{{ state.soundOn ? 'Sound on' : 'Sound off' }}</button>
        <button v-if="again && state.place === 'job'" @click="clear">Clear the street</button>
      </div>
    </section>
  </div>
</template>
