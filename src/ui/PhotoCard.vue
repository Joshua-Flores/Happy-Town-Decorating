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
      <img id="shot" :src="state.photo.src" :alt="state.photo.of === 'show' ? 'You, the designer and your three models on the stage' : state.photo.of === 'office' ? `You and ${state.office?.boss} in the office you decorated` : `You and ${game.clientName} waving on the street you decorated`">
      <figcaption>
        <div><h2>{{ state.photo.title }}</h2><template v-if="state.photo.earned">You earned ${{ state.photo.earned }}. Now you have ${{ state.money }}.</template><template v-else>You already got paid for this {{ state.photo.of }}.</template></div>
        <div class="next">
          <button class="quiet" @click="game.leave()">{{ state.photo.of === 'show' ? 'Back to the city' : 'Back to town' }}</button>
          <button ref="again" @click="game.closePhoto()">{{ state.photo.of === 'show' ? 'Another show' : 'Keep decorating' }}</button>
        </div>
      </figcaption>
    </figure>
  </div>
</template>
