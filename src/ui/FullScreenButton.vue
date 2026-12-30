<script setup lang="ts">
import { useFullScreen } from './useFullScreen';

const { can, full, toggle } = useFullScreen();
/** A clicked button keeps listening to the space bar and Enter, which should go back to the game. */
function press(e: MouseEvent) { toggle(); if (e.detail) (e.currentTarget as HTMLElement).blur(); }
</script>

<template>
  <button v-if="can" id="full" :aria-label="full ? 'Leave full screen' : 'Full screen'" :title="full ? 'Leave full screen' : 'Full screen'" @click="press">
    <svg viewBox="0 0 24 24" aria-hidden="true"><path :d="full ? 'M9 4V9H4M15 4V9H20M9 20V15H4M15 20V15H20' : 'M4 9V4H9M20 9V4H15M4 15V20H9M20 15V20H15'" /></svg>
  </button>
</template>

<style>
#full { position: fixed; z-index: 1; left: max(20px, var(--notch-l)); top: max(20px, var(--notch-t)); display: grid; place-items: center; width: 44px; height: 44px; padding: 0; border-radius: 50%; background: var(--plum); color: #fff; }
#full:hover { background: #4C3266; }
#full svg { width: 22px; height: 22px; fill: none; stroke: currentColor; stroke-width: 3; stroke-linecap: round; stroke-linejoin: round; }
#full ~ #corner { margin-left: 52px; }
@media (max-height: 480px) { #full { top: max(10px, var(--notch-t)); } }
@media (max-width: 480px) { #full { left: max(10px, var(--notch-l)); } #full ~ #corner { margin-left: 50px; } }
</style>
