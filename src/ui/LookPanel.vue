<script setup lang="ts">
// For Josh and Antonella, not for players: add ?look to the address to compare effects while you play.
import { onScopeDispose, ref } from 'vue';
import { useGame } from './useGame';

const { game, state } = useGame();
const NAMES = { ao: 'Ambient occlusion', bloom: 'Bloom' } as const;
const fps = ref(0);
// The game leaves out frames on purpose, so this asks how many it drew.
let had = game.framesDrawn, since = performance.now(), next = requestAnimationFrame(function count(now) {
  if (now - since >= 500) { fps.value = Math.round(((game.framesDrawn - had) * 1000) / (now - since)); had = game.framesDrawn; since = now; }
  next = requestAnimationFrame(count);
});
onScopeDispose(() => cancelAnimationFrame(next));
</script>

<template>
  <section id="look">
    <label v-for="(on, name) in state.effects" :key="name"><input type="checkbox" :checked="on" @change="game.setEffect(name, !on)"> {{ NAMES[name] }}</label>
    <span>{{ fps }} frames per second</span>
  </section>
</template>

<style scoped>
#look { position: fixed; right: 20px; bottom: 20px; display: grid; gap: 6px; padding: 12px 16px; border-radius: 16px; background: #fff; font-size: 15px; }
label { display: flex; gap: 8px; align-items: center; cursor: pointer; }
input { width: 18px; height: 18px; margin: 0; accent-color: var(--red); }
</style>
