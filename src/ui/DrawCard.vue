<script setup lang="ts">
import { onMounted, ref, useTemplateRef } from 'vue';
import { CONFIG } from '../config';
import { useGame } from './useGame';

const { size: [W, H], brushes } = CONFIG.office.drawing;
const COLORS = [['Black', '#33283C'], ['Brown', '#8A5A3A'], ['Red', '#E03A2E'], ['Orange', '#FF9A2B'], ['Yellow', '#FFD23D'], ['Green', '#4FAE5F'], ['Teal', '#2FA3A0'], ['Blue', '#4C86DB'], ['Purple', '#8D62C9'], ['Pink', '#F487B0'], ['Peach', '#F6CDAE'], ['White', '#FFFFFF']] as const;
const SIZES = ['Thin', 'Medium', 'Thick'];

const { game, state } = useGame();
const dialog = useTemplateRef('dialog'), paper = useTemplateRef('paper');
const color = ref<string>(COLORS[2][1]), brush = ref(1), steps = ref(0);
let x: CanvasRenderingContext2D, before: ImageData[] = [], last: [number, number] | null = null;

function blank() { x.fillStyle = '#FFFFFF'; x.fillRect(0, 0, W, H); }
onMounted(() => {
  dialog.value?.showModal();
  x = paper.value!.getContext('2d', { willReadFrequently: true })!;
  x.lineCap = x.lineJoin = 'round';
  blank();
  const src = state.value.drawing?.src;
  if (src) { const old = new Image(); old.onload = () => { if (!steps.value) x.drawImage(old, 0, 0, W, H); }; old.src = src; }
});
function remember() { before.push(x.getImageData(0, 0, W, H)); if (before.length > 20) before.shift(); steps.value = before.length; }
function at(e: PointerEvent): [number, number] { const r = paper.value!.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * W, ((e.clientY - r.top) / r.height) * H]; }
function line(to: [number, number]) { x.strokeStyle = color.value; x.lineWidth = brushes[brush.value]; x.beginPath(); x.moveTo(...(last ?? to)); x.lineTo(...to); x.stroke(); last = to; }
function down(e: PointerEvent) { if (e.button !== 0) return; paper.value!.setPointerCapture(e.pointerId); remember(); last = null; line(at(e)); }
function move(e: PointerEvent) { if (!last) return; for (const p of e.getCoalescedEvents?.() ?? []) line(at(p)); line(at(e)); }
function undo() { const old = before.pop(); if (old) x.putImageData(old, 0, 0); steps.value = before.length; }
function clear() { remember(); blank(); }
function done() { game.endDrawing(paper.value!.toDataURL('image/jpeg', 0.86)); }
</script>

<template>
  <dialog id="draw" ref="dialog" aria-label="Draw a picture" @cancel.prevent="game.endDrawing(null)">
    <div class="box">
      <canvas ref="paper" :width="W" :height="H" aria-label="Your paper. Hold the mouse button down and move to draw." @pointerdown="down" @pointermove="move" @pointerup="last = null" @pointercancel="last = null" />
      <div class="tools">
        <h2>Draw a picture</h2>
        <div class="colors" role="group" aria-label="Color">
          <button v-for="[name, c] in COLORS" :key="c" :aria-label="name" :aria-pressed="color === c" @click="color = c"><i :style="{ background: c }" /></button>
        </div>
        <div class="brushes" role="group" aria-label="Brush">
          <button v-for="(b, i) in brushes" :key="b" :aria-label="SIZES[i]" :aria-pressed="brush === i" @click="brush = i"><i :style="{ width: `${10 + i * 9}px`, height: `${10 + i * 9}px`, background: color }" /></button>
        </div>
        <div class="fix"><button :disabled="!steps" @click="undo">Undo</button><button @click="clear">New paper</button></div>
        <button class="go" @click="done">Hang it up!</button>
        <button class="no" @click="game.endDrawing(null)">Not now</button>
      </div>
    </div>
  </dialog>
</template>

<style scoped>
#draw { width: fit-content; max-width: calc(100vw - max(24px, 2 * var(--notch-l), 2 * var(--notch-r))); max-height: calc(100dvh - 24px); margin: auto; padding: 0; border: 0; border-radius: 26px; background: var(--plum); color: #fff; overflow: auto; font: inherit; }
#draw::backdrop { background: rgba(43, 27, 61, .5); }
.box { display: flex; flex-wrap: wrap; justify-content: center; gap: 20px; padding: 20px; }
canvas { display: block; width: min(660px, 88vw, calc((100dvh - 64px) * 4 / 3)); aspect-ratio: 4 / 3; border-radius: 12px; background: #fff; cursor: crosshair; touch-action: none; }
.tools { display: flex; flex-direction: column; gap: 12px; width: 216px; }
h2 { font-size: 24px; text-align: center; }
.colors { display: grid; grid-template-columns: repeat(4, 1fr); gap: 4px; }
.colors button, .brushes button { display: grid; place-items: center; height: 48px; padding: 0; border-radius: 14px; }
.colors i { width: 34px; height: 34px; border-radius: 50%; box-shadow: 0 0 0 2px rgba(255, 255, 255, .45); }
button[aria-pressed=true] { background: rgba(255, 255, 255, .28); box-shadow: 0 0 0 3px var(--gold); }
.brushes { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; }
.brushes button { background: #F6EEF2; }
.brushes i { border-radius: 50%; box-shadow: 0 0 0 1.5px rgba(43, 27, 61, .25); }
.fix { display: flex; gap: 8px; }
.fix button { flex: 1; min-height: 46px; padding: 4px 6px 0; border-radius: 23px; background: rgba(255, 255, 255, .16); white-space: nowrap; }
.fix button:disabled { opacity: .45; cursor: default; }
.go { min-height: 54px; margin-top: auto; padding: 4px 0 0; border-radius: 27px; background: var(--gold); color: var(--ink); font: 400 21px "Bagel Fat One", Grandstander, sans-serif; }
.no { min-height: 40px; text-decoration: underline; }
/* A phone on its side: the paper and all the tools fit beside each other. */
@media (max-height: 480px) {
  #draw { max-height: calc(100dvh - 12px); }
  .box { flex-wrap: nowrap; gap: 14px; padding: 10px; }
  canvas { flex: none; width: min(50vw, calc((100dvh - 32px) * 4 / 3)); align-self: center; }
  .tools { gap: 6px; width: 264px; }
  h2 { display: none; }
  .colors { grid-template-columns: repeat(6, 1fr); gap: 2px; }
  .colors button { height: 42px; }
  .colors i { width: 30px; height: 30px; }
  .brushes button { height: 42px; }
  .fix button { min-height: 42px; }
  .go { min-height: 46px; }
  .no { min-height: 36px; }
}
</style>
