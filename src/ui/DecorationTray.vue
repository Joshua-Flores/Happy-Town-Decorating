<script setup lang="ts">
import type { DecorationId } from '../data/types';
import { useGame } from './useGame';
import { useTrayPress } from './useTrayPress';

const { game, state } = useGame();

const tray = useTrayPress<DecorationId>(game, (id, x, y) => game.pressTray(id, x, y));
</script>

<template>
  <div id="tray">
    <button v-for="d in game.tray" :key="d.id" data-sound="own" :class="{ on: state.holding === d.id }" :aria-pressed="state.holding === d.id" @pointerdown="tray.down($event, d.id)" @pointermove="tray.move($event, d.id)" @pointerup="tray.up($event, d.id)" @pointercancel="tray.cancel()" @click="tray.click($event, () => game.placeFromKeyboard(d.id))">
      <img v-if="d.icon" :src="d.icon" alt="" draggable="false">
      <svg v-else viewBox="0 0 66 66" aria-hidden="true">
        <template v-for="i in 14" :key="i">
          <path d="M33 24V7" :transform="`rotate(${((i - 1) * 360) / 14} 33 33)`" :stroke="i % 2 ? '#FF5696' : '#FFCA30'" stroke-width="4" stroke-linecap="round" />
          <circle cx="33" cy="4" r="2.4" fill="#fff" :transform="`rotate(${((i - 1) * 360) / 14} 33 33)`" />
        </template>
      </svg>
      <span>{{ d.name }}</span>
    </button>
  </div>
</template>
