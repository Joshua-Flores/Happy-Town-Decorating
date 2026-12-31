<script setup lang="ts">
defineOptions({ inheritAttrs: false });
import { nextTick, useTemplateRef, watch } from 'vue';
import { useGame } from './useGame';

const { game, state } = useGame();
const choices = useTemplateRef<HTMLButtonElement[]>('choices');
// Each new question puts the keyboard on its first answer.
watch(() => state.value.talk, (t) => { if (t) void nextTick(() => choices.value?.[0]?.focus({ focusVisible: false } as FocusOptions)); });
</script>

<template>
  <button v-if="state.near && !state.talk && !state.menuOpen && !state.map && !state.faded" id="near" :class="{ quiet: state.driving }" v-bind="$attrs" @click="game.act()">{{ state.near }}</button>
  <button v-if="state.near && state.nearAlso && !state.talk && !state.menuOpen && !state.map && !state.faded" id="also" @click="game.actAlso()">{{ state.nearAlso }}</button>
  <section v-if="state.talk" id="talk" role="dialog" :aria-label="state.talk.title" @keydown.esc="game.answer(state.talk.choices.length - 1)">
    <h2>{{ state.talk.title }}</h2>
    <div><button v-for="(c, i) in state.talk.choices" :key="c" ref="choices" @click="game.answer(i)">{{ c }}</button></div>
  </section>
</template>
