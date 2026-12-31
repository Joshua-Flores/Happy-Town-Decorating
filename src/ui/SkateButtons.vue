<script setup lang="ts">
import { TRICKS, type Trick } from '../data/skateMoves';
import { useGame } from './useGame';

const { game } = useGame();
/** A little skater for every trick. */
const head = (x: number, y: number) => `M${x - 1.7} ${y}a1.7 1.7 0 1 0 3.4 0a1.7 1.7 0 1 0 -3.4 0`;
const pictures: Record<Trick, string> = {
  spin: `${head(12, 7)}M12 11V21M12 11.5L8 3.5M12 11.5L16 3.5M12 15.5L15 17.5L12.5 19.5`,
  jump: `${head(12.5, 4)}M12.5 8V13L7 17.5M12.5 13L18.5 15M12.5 9L7 8.5M12.5 9L18 7.5M5 21.5H19`,
  pose: `${head(5, 9)}M8 11L13 12.5V21M13 12.5L21.5 6M9.5 11.5L6 15.5`,
  sit: `${head(9.5, 7)}M9 11L8 16L13 16.5L10.5 21M8.5 16L20 17.5M9 12L16 12`,
  camel: `${head(4, 9)}M7 10H21.5M13 10V21M9 10L11.5 5`,
  axel: `${head(12, 4)}M12 8V18M12 9L14.5 11.5L10 12.5M4.5 9.5C6 5.5 8 5 8 5M19.5 12.5C18 16.5 16 17 16 17M7 21.5H17`,
  split: `${head(12, 5)}M12 9V13M2.5 14.5L12 13L21.5 14.5M12 10L5.5 7.5M12 10L18.5 7.5M5 20.5H19`,
  eagle: `${head(12, 4)}M12 8V13L7 20H3.5M12 13L17 20H20.5M4 9.5H20`,
};
</script>

<template>
  <div id="skate" class="itembar" role="group" aria-label="Tricks">
    <button v-for="t in TRICKS" :key="t.is" data-sound="own" @click="game.trick(t.is)"><svg viewBox="0 0 24 24" aria-hidden="true"><path :d="pictures[t.is]" /></svg>{{ t.name }}</button>
  </div>
</template>

<style scoped>
#skate { left: 50%; top: auto; bottom: calc(102px + var(--notch-b)); transform: translateX(-50%); }
#skate button { min-width: 74px; }
#skate svg { stroke-width: 2; }
@media (max-width: 760px) { #skate { width: 350px; } #skate button { width: 82px; min-width: 0; padding-inline: 0; font-size: 12.5px; } }
@media (max-height: 480px) { #skate { left: auto; right: max(14px, var(--notch-r)); bottom: calc(14px + var(--notch-b)); width: 300px; transform: none; } #skate button { width: 70px; min-width: 0; height: 50px; padding-inline: 0; font-size: 11.5px; } #skate svg { width: 23px; height: 23px; } }
</style>
