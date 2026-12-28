<script setup lang="ts">
import { nextTick, useTemplateRef, watch } from 'vue';
import { useGame } from './useGame';

const { game, state } = useGame();
const again = useTemplateRef('again');
watch(() => state.value.photo, (p) => { if (p) void nextTick(() => again.value?.focus()); });
</script>

<template>
  <div v-if="state.photo" id="photo">
    <figure>
      <img id="shot" :src="state.photo.src" :alt="`You and ${game.clientName} waving on the street you decorated`">
      <figcaption>
        <div><h2>{{ state.photo.title }}</h2>You earned ${{ state.photo.earned }}</div>
        <button ref="again" @click="game.closePhoto()">Keep decorating</button>
      </figcaption>
    </figure>
  </div>
</template>
