<script setup lang="ts">
import { useTemplateRef } from 'vue';
import { useFollow } from './useFollow';
import { useGame } from './useGame';

const { game, state } = useGame();
const bar = useTemplateRef('bar');
useFollow(bar);
</script>

<template>
  <div v-if="state.panda.picked" id="panda" ref="bar" class="itembar" role="group" :aria-label="state.panda.name" style="visibility: hidden">
    <button @click="game.cuddlePanda()"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20C5 15 3 12 3 8.5A4.5 4.5 0 0 1 12 7A4.5 4.5 0 0 1 21 8.5C21 12 19 15 12 20Z" /></svg>Cuddle</button>
    <template v-if="state.place === 'home' && state.home === 'house'">
      <button @click="game.feedPanda()"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 21V3M12 21V3M8 9H12M8 15H12M12 8C15 8 18 7 20 3C16 3 13 4 12 8M8 13C6 13 4 12 3 9C6 9 8 10 8 13" /></svg>Bamboo</button>
      <button @click="game.napPanda()"><svg viewBox="0 0 24 24" aria-hidden="true"><path v-if="state.panda.asleep" d="M12 7A5 5 0 1 1 12 17A5 5 0 1 1 12 7M12 1.5V3.5M12 20.5V22.5M1.5 12H3.5M20.5 12H22.5M4.6 4.6L6 6M18 18L19.4 19.4M4.6 19.4L6 18M18 6L19.4 4.6" /><path v-else d="M20 14.5A8.5 8.5 0 1 1 10 4A7 7 0 0 0 20 14.5Z" /></svg>{{ state.panda.asleep ? 'Wake up' : 'Bedtime' }}</button>
    </template>
    <button v-if="!state.panda.asleep" @click="game.callPanda(!state.panda.out)">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path :d="state.panda.out ? 'M3 12L12 4L21 12M6 10V20H18V10' : 'M4 12H19M13 6L19 12L13 18'" /></svg>{{ !state.panda.out ? 'Come with me' : state.place === 'home' && state.home === 'house' ? 'Stay home' : 'Go home' }}
    </button>
    <button v-if="state.place !== 'job'" @click="game.changePanda()"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20L5 15L16 4L20 8L9 19ZM13.5 6.5L17.5 10.5" /></svg>Change</button>
  </div>
</template>
