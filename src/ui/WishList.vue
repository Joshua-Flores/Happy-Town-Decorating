<script setup lang="ts">
import { useGame } from './useGame';

const { game, state } = useGame();
</script>

<template>
  <section v-show="state.listOpen" id="list">
    <h1>{{ game.clientName }}'s list</h1>
    <ul>
      <li v-for="w in state.wishes" :key="w.text" :class="{ on: w.done }">
        <svg viewBox="0 0 28 28" aria-hidden="true"><rect x="3" y="4" width="21" height="21" rx="5" fill="none" stroke="#2B1B3D" stroke-width="3" /><path d="M8 14 L13 20 L24 5" stroke="#1F8A66" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" fill="none" /></svg>
        <span>{{ w.text }}</span>
      </li>
    </ul>
  </section>
</template>
