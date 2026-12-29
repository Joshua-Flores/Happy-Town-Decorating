<script setup lang="ts">
import { nextTick, useTemplateRef, watch } from 'vue';
import { useGame } from './useGame';

const { game, state } = useGame();
const choices = useTemplateRef<HTMLButtonElement[]>('choices');
// Each new question puts the keyboard on its first answer.
watch(() => state.value.talk, (t) => { if (t) void nextTick(() => choices.value?.[0]?.focus({ focusVisible: false } as FocusOptions)); });
</script>

<template>
  <button v-if="state.near && !state.talk && !state.menuOpen && !state.faded" id="near" @click="game.act()">{{ state.near }}</button>
  <section v-if="state.talk" id="talk" role="dialog" :aria-label="state.talk.title" @keydown.esc="game.answer(state.talk.choices.length - 1)">
    <h2>{{ state.talk.title }}</h2>
    <p v-if="state.talk.text">{{ state.talk.text }}</p>
    <div><button v-for="(c, i) in state.talk.choices" :key="c" ref="choices" @click="game.answer(i)">{{ c }}</button></div>
  </section>
</template>
