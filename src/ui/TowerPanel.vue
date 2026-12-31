<script setup lang="ts">
import { onMounted, useTemplateRef } from 'vue';
import { LIGHT_COLORS, PATTERNS, TOWER_PARTS } from '../data/towerLights';
import ChoiceGroup from './ChoiceGroup.vue';
import MakerPanel from './MakerPanel.vue';
import { useGame } from './useGame';

const { game, state } = useGame(), go = useTemplateRef('go');
onMounted(() => go.value?.focus({ focusVisible: false } as FocusOptions));
</script>

<template>
  <MakerPanel v-if="state.lights" title="Light the tower" still @keydown.esc="game.endLights(false)">
    <h2>Pattern</h2>
    <div class="patterns" role="group" aria-label="Pattern"><button v-for="p in PATTERNS" :key="p.id" :aria-pressed="state.lights.pattern === p.id" @click="game.setLights({ pattern: p.id })">{{ p.name }}</button></div>
    <ChoiceGroup v-for="t in TOWER_PARTS" :key="t.id" :part="t.id" :name="t.name" :choices="LIGHT_COLORS" :chosen="state.lights[t.id]" :pictures="{}" @pick="game.setLights({ [t.id]: $event })" />
    <template #buttons>
      <button @click="game.endLights(false)">Not now</button>
      <button @click="game.surpriseLights()">Surprise me</button>
      <button ref="go" class="go" @click="game.endLights(true)">Light it up!</button>
    </template>
  </MakerPanel>
</template>

<style scoped>
.patterns { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
.patterns button { min-height: 46px; padding: 4px 8px 0; border-radius: 16px; background: #F3EAF1; }
.patterns button:hover { background: #E8D9E6; }
.patterns button[aria-pressed=true] { background: var(--plum); color: #fff; }
</style>
