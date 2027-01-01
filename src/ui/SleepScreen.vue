<script setup lang="ts">
import { nextTick, useTemplateRef, watch } from 'vue';
import { useGame } from './useGame';

// What she sees through her own eyes: her eyelids, and the night behind them.
const { game, state } = useGame();
const wake = useTemplateRef('wake');
watch(() => !!state.value.sleeping, (on) => { if (on) void nextTick(() => wake.value?.focus({ focusVisible: false } as FocusOptions)); }, { immediate: true });
const STARS = Array.from({ length: 34 }, (_, i) => ({ left: `${(i * 61.8) % 100}%`, top: `${(i * 37.3) % 78}%`, '--size': `${4 + ((i * 7) % 5)}px`, animationDelay: `${-((i * 0.37) % 2.4)}s` }));
</script>

<template>
  <div v-if="state.sleeping" id="sleep" role="status" :style="{ '--long': `${state.sleeping.seconds}s` }">
    <span class="words">{{ state.sleeping.step === 'open' || state.sleeping.step === 'up' ? 'Good morning!' : 'Sleeping' }}</span>
    <i v-if="state.sleeping.step !== 'down' && state.sleeping.step !== 'up'" class="eye" :class="state.sleeping.step" />
    <div v-if="state.sleeping.step === 'night'" class="night" aria-hidden="true">
      <b v-for="(s, i) in STARS" :key="i" :style="s" />
      <div class="across"><svg viewBox="0 0 100 100"><path d="M62 8A44 44 0 1 0 92 62A36 36 0 0 1 62 8Z" /></svg></div>
    </div>
    <button v-if="state.sleeping.step !== 'open' && state.sleeping.step !== 'up'" ref="wake" @click="game.wakeUp()">Wake up</button>
  </div>
</template>

<style scoped>
#sleep { position: fixed; inset: 0; z-index: 5; overflow: hidden; }
.words { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
/* She looks through the hole, and everything around it is her eyelids. */
.eye { position: absolute; left: -25%; top: 50%; width: 150%; height: 0; transform: translateY(-50%); border-radius: 50%; color: #1E1338; box-shadow: 0 0 34px 200vmax currentColor; }
.eye.close { animation: close var(--long) ease-in-out both; }
.eye.night { animation: dawn var(--long) linear both; }
.eye.open { height: 190vh; color: #E79A80; animation: open var(--long) ease-in-out both; }
@keyframes close { 0% { height: 190vh; } 38% { height: 46vh; } 56% { height: 84vh; } 100% { height: 0; } }
@keyframes dawn { 0%, 68% { color: #1E1338; } 100% { color: #E79A80; } }
@keyframes open { 0% { height: 0; } 32% { height: 42vh; } 50% { height: 8vh; } 100% { height: 190vh; } }
.night { position: absolute; inset: 0; animation: night var(--long) linear both; }
.night b { position: absolute; width: var(--size); height: var(--size); border-radius: 50%; background: #FFF3CF; animation: twinkle 2.4s ease-in-out infinite; }
.across { position: absolute; left: 50%; top: 24%; width: 104px; margin-left: -52px; animation: across var(--long) linear both; }
.across svg { display: block; fill: var(--gold); animation: over var(--long) both; }
@keyframes night { 0% { opacity: 0; } 14%, 68% { opacity: 1; } 88%, 100% { opacity: 0; } }
@keyframes twinkle { 50% { opacity: .35; } }
@keyframes across { from { transform: translateX(-46vw); } to { transform: translateX(46vw); } }
@keyframes over { 0% { transform: translateY(46vh); animation-timing-function: ease-out; } 50% { transform: none; animation-timing-function: ease-in; } 100% { transform: translateY(46vh); } }
button { position: absolute; left: 50%; bottom: calc(26px + var(--notch-b)); transform: translateX(-50%); height: 48px; padding: 4px 22px 0; border-radius: 24px; background: #fff; color: var(--ink); white-space: nowrap; }
</style>
