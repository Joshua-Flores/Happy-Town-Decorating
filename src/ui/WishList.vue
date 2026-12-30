<script setup lang="ts">
import CheckBox from './CheckBox.vue';
import { useGame } from './useGame';

const { game, state } = useGame();
// After a mouse click, give the keyboard straight back to walking. From the keyboard, stay on the button.
function toggle(e: MouseEvent) { game.toggleList(); if (e.detail !== 0) game.focus(); }
</script>

<template>
  <section id="list" :class="{ closed: !state.listOpen }">
    <h1>
      <button :aria-expanded="state.listOpen" aria-controls="wishes" :title="state.listOpen ? 'Hide the list' : 'Show the list'" @click="toggle">
        {{ state.office?.boss ?? game.clientName }}'s list
        <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 13 L10 7 L16 13" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" /></svg>
      </button>
    </h1>
    <p v-if="state.office" v-show="state.listOpen" class="theme">Theme: {{ state.office.theme }}</p>
    <ul v-show="state.listOpen" id="wishes">
      <li v-for="t in state.tasks" :key="t.text" :class="{ on: t.done }">
        <CheckBox /><span>{{ t.text }}</span><b v-if="t.need > 1">{{ t.have }} of {{ t.need }}</b>
      </li>
      <li v-if="!state.photoReady"><CheckBox /><span>Take the photo</span></li>
      <li v-else class="photo"><button @click="game.takePhoto()">Take the photo</button></li>
    </ul>
  </section>
</template>

<style scoped>
.theme { margin: -2px 0 10px; opacity: .8; }
</style>
