<script setup lang="ts">
// For Josh and Antonella, not for players: add ?look to the address to compare effects while you play.
import { onScopeDispose, ref } from 'vue';
import { useGame } from './useGame';

const { game, state } = useGame();
const NAMES = { ao: 'Ambient occlusion', bloom: 'Bloom' } as const;
const shown = ref({ fps: 0, calls: 0, triangles: 0, cpu: 0 });
// The game leaves out frames on purpose, so this asks how many it drew and what those took.
let had = { ...game.cost }, since = performance.now(), next = requestAnimationFrame(function count(now) {
  if (now - since >= 500) {
    const { cost } = game, frames = cost.frames - had.frames, each = (of: 'calls' | 'triangles' | 'cpu') => (frames ? (cost[of] - had[of]) / frames : 0);
    shown.value = { fps: Math.round((frames * 1000) / (now - since)), calls: Math.round(each('calls')), triangles: Math.round(each('triangles')), cpu: each('cpu') };
    had = { ...cost }; since = now;
  }
  next = requestAnimationFrame(count);
});
onScopeDispose(() => cancelAnimationFrame(next));
/** Starts the game again in the other look. */
function swap(): void { const to = new URL(location.href); if (game.rich) to.searchParams.set('new', '0'); else to.searchParams.delete('new'); location.href = to.href; }
</script>

<template>
  <section id="look">
    <label><input type="checkbox" :checked="game.rich" @change="swap"> New look</label>
    <label v-for="(on, name) in state.effects" :key="name"><input type="checkbox" :checked="on" @change="game.setEffect(name, !on)"> {{ NAMES[name] }}</label>
    <span>{{ shown.fps }} frames per second</span>
    <span>{{ shown.calls.toLocaleString('en') }} draw calls</span>
    <span>{{ shown.triangles.toLocaleString('en') }} triangles</span>
    <span>{{ shown.cpu.toFixed(1) }} ms CPU per frame</span>
  </section>
</template>

<style scoped>
#look { position: fixed; right: 20px; bottom: 20px; display: grid; gap: 6px; padding: 12px 16px; border-radius: 16px; background: #fff; font-size: 15px; font-variant-numeric: tabular-nums; }
label { display: flex; gap: 8px; align-items: center; cursor: pointer; }
input { width: 18px; height: 18px; margin: 0; accent-color: var(--red); }
</style>
