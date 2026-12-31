<script setup lang="ts">
import { CONFIG } from '../config';
import { useGame } from './useGame';

// Someone to turn around on the left, and choices on the right. For your character and for your panda.
defineProps<{ title: string; /** What is on the left can't be turned around. */ still?: boolean }>();
const { game } = useGame();
let from: number | null = null;
function grab(e: PointerEvent) { if (e.button !== 0) return; from = e.clientX; (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); }
function drag(e: PointerEvent) { if (from === null) return; game.spinLook((e.clientX - from) * CONFIG.maker.spin); from = e.clientX; }
</script>

<template>
  <div id="maker">
    <div v-if="still" />
    <div v-else id="stage" @pointerdown="grab" @pointermove="drag" @pointerup="from = null" @pointercancel="from = null">
      <div id="spin">
        <button aria-label="Turn left" @pointerdown.stop @click="game.spinLook(-Math.PI / 4)"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 4L7 12L15 20" /></svg></button>
        <span>Drag to turn</span>
        <button aria-label="Turn right" @pointerdown.stop @click="game.spinLook(Math.PI / 4)"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4L17 12L9 20" /></svg></button>
      </div>
    </div>
    <section aria-labelledby="make">
      <h1 id="make">{{ title }}</h1>
      <slot name="top" />
      <div class="choices"><slot /></div>
      <footer><slot name="buttons" /></footer>
    </section>
  </div>
</template>

<style>
#maker { position: fixed; inset: 0; display: grid; grid-template-columns: 1fr min(470px, 52vw); }
#stage { position: relative; cursor: grab; touch-action: none; }
#stage:active { cursor: grabbing; }
#spin { position: absolute; left: 0; right: 0; bottom: 22px; display: flex; justify-content: center; align-items: center; gap: 10px; }
#spin span { padding: 6px 14px 3px; border-radius: 15px; background: var(--ink); color: #fff; font-size: 15px; pointer-events: none; }
#spin button { display: grid; place-items: center; width: 48px; height: 48px; border-radius: 50%; background: #fff; }
#spin svg { width: 24px; height: 24px; fill: none; stroke: currentColor; stroke-width: 4; stroke-linecap: round; stroke-linejoin: round; }
#maker section { display: flex; flex-direction: column; min-height: 0; margin: max(16px, var(--notch-t)) max(16px, var(--notch-r)) max(16px, var(--notch-b)) 0; border-radius: 26px; background: #fff; overflow: hidden; }
#maker h1 { padding: 20px 24px 12px; color: var(--red); font-size: 26px; }
#maker nav { display: flex; gap: 4px; padding: 0 16px 12px; }
#maker nav button { flex: 1; height: 44px; padding: 4px 4px 0; border-radius: 14px; background: #F3EAF1; }
#maker nav button:hover { background: #E8D9E6; }
#maker nav button[aria-pressed=true] { background: var(--plum); color: #fff; }
#maker .choices { flex: 1; min-height: 0; padding: 4px 20px 18px; overflow-y: auto; }
#maker h2 { margin: 12px 0 8px; font: 700 17px/1.2 Grandstander, sans-serif; }
#maker .shapes { display: grid; grid-template-columns: repeat(auto-fill, minmax(76px, 1fr)); gap: 8px; }
#maker .shapes button { padding: 0; aspect-ratio: 1; border-radius: 16px; background: #F3E4EC; overflow: hidden; }
#maker .shapes img { display: block; width: 100%; height: 100%; }
#maker .colors { display: flex; flex-wrap: wrap; gap: 6px; }
#maker .colors button { width: 46px; height: 46px; padding: 5px; border-radius: 50%; }
#maker .colors i { display: block; width: 100%; height: 100%; border-radius: 50%; box-shadow: inset 0 0 0 2px rgba(43, 27, 61, .16); }
#maker .shapes button:hover, #maker .colors button:hover { box-shadow: 0 0 0 3px #D9C3D6; }
#maker .shapes button[aria-pressed=true], #maker .colors button[aria-pressed=true] { box-shadow: 0 0 0 4px var(--plum); }
#maker footer { display: flex; gap: 10px; padding: 12px 16px 16px; border-top: 2px solid #F3EAF1; }
#maker footer button { flex: 1; height: 56px; padding: 4px 8px 0; border-radius: 28px; background: #F3EAF1; }
#maker footer .go { flex: 1.5; background: var(--gold); font: 400 22px "Bagel Fat One", Grandstander, sans-serif; }
@media (max-height: 700px) { #maker h1 { padding: 14px 24px 8px; font-size: 22px; } #maker footer button { height: 48px; } }
/* A phone on its side. */
@media (max-height: 480px) {
  #maker section { margin-top: 8px; margin-bottom: max(8px, var(--notch-b)); border-radius: 22px; }
  #maker h1 { padding: 10px 20px 5px; font-size: 19px; }
  #maker nav { padding-bottom: 6px; }
  #maker nav button { height: 42px; font-size: 16px; }
  #maker .choices { padding-top: 0; }
  #maker h2 { margin: 8px 0 6px; }
  #maker footer { padding: 7px 12px 8px; }
  #maker footer button { height: 44px; white-space: nowrap; }
  #maker footer .go { font-size: clamp(17px, 2.6vw, 22px); }
  #spin { bottom: max(12px, var(--notch-b)); }
}
/* A phone that is upright. */
@media (max-width: 480px) {
  #maker { grid-template-columns: 1fr 56vw; }
  #maker section { margin-right: 8px; }
  #maker h1 { padding-inline: 14px; }
  #maker nav, #maker footer { flex-wrap: wrap; padding-inline: 10px; }
  #maker nav button { flex: 1 0 auto; padding-inline: 10px; }
  #maker footer button, #maker footer .go { flex: 1 0 100%; font-size: 18px; }
  #maker .choices { padding-inline: 12px; }
  #spin span { display: none; }
}
</style>
