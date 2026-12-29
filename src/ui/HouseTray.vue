<script setup lang="ts">
import { onMounted, reactive, ref, useTemplateRef } from 'vue';
import { FURNITURE, HOUSE_TABS, type FurnitureId } from '../data/furniture';
import { useGame } from './useGame';

const { game, state } = useGame();
const tab = ref(0), pictures = reactive<Partial<Record<FurnitureId, string>>>({}), row = useTemplateRef('row');
/** The name over the button you point at. It is drawn outside the row, because the row scrolls and would cut it off. */
const label = ref<{ name: string; x: number } | null>(null);

function open(n: number) {
  tab.value = n;
  label.value = null;
  if (row.value) row.value.scrollLeft = 0;
  game.thingPictures(HOUSE_TABS[n].things, (id, src) => { pictures[id] = src; });
}
onMounted(() => open(0));

function point(e: Event, id: FurnitureId) { const r = (e.currentTarget as HTMLElement).getBoundingClientRect(); label.value = { name: FURNITURE[id].name, x: r.left + r.width / 2 }; }
function press(e: PointerEvent, id: FurnitureId) {
  if (e.button !== 0) return;
  // Let go of the pointer so that dragging into the room reaches the canvas.
  (e.currentTarget as HTMLElement).releasePointerCapture?.(e.pointerId);
  game.pressTray(id, e.clientX, e.clientY);
}
// detail is 0 when the button was pressed from the keyboard.
function click(e: MouseEvent, id: FurnitureId) { if (e.detail === 0) game.placeFromKeyboard(id); else game.focus(); }
function wheel(e: WheelEvent) { if (row.value) row.value.scrollLeft += e.deltaY + e.deltaX; label.value = null; }
</script>

<template>
  <div id="housetray">
    <nav><button v-for="(t, n) in HOUSE_TABS" :key="t.name" :aria-pressed="tab === n" @click="open(n); game.focus()">{{ t.name }}</button></nav>
    <div ref="row" class="row" role="group" :aria-label="HOUSE_TABS[tab].name" @wheel.prevent="wheel" @pointerleave="label = null">
      <button v-for="id in HOUSE_TABS[tab].things" :key="id" data-sound="own" :aria-label="FURNITURE[id].name" :aria-pressed="state.holding === id" @pointerenter="point($event, id)" @focus="point($event, id)" @blur="label = null" @pointerdown="press($event, id)" @click="click($event, id)">
        <img v-if="pictures[id]" :src="pictures[id]" alt="" draggable="false">
      </button>
    </div>
  </div>
  <div v-if="label && !state.hint" id="thingname" :style="{ left: `${label.x}px` }">{{ label.name }}</div>
</template>

<style scoped>
#housetray { position: fixed; left: 50%; bottom: 10px; transform: translateX(-50%); width: max-content; max-width: calc(100vw - 20px); padding: 5px; border-radius: 18px; background: var(--plum); color: #fff; }
nav { display: flex; justify-content: center; gap: 2px; padding-bottom: 4px; }
nav button { height: 32px; padding: 4px 12px 0; border-radius: 12px; font-size: 15px; white-space: nowrap; }
nav button:hover { background: #4C3266; }
nav button[aria-pressed=true] { background: #fff; color: var(--ink); }
.row { display: flex; gap: 4px; padding: 3px; overflow-x: auto; scrollbar-width: none; }
.row::before, .row::after { content: ""; margin: auto; }
.row button { flex: none; width: 52px; height: 52px; padding: 0; border-radius: 13px; background: #F3E4EC; overflow: hidden; touch-action: none; }
.row button:hover { box-shadow: 0 0 0 3px #B99BC8; }
.row button[aria-pressed=true] { box-shadow: 0 0 0 4px var(--gold); }
.row button:focus-visible { outline-offset: -4px; }
.row img { display: block; width: 100%; height: 100%; }
#thingname { position: fixed; bottom: 118px; transform: translateX(-50%); padding: 5px 11px 2px; border-radius: 12px; background: var(--ink); color: #fff; font-size: 15px; white-space: nowrap; pointer-events: none; }
@media (max-width: 860px) { nav { justify-content: flex-start; overflow-x: auto; scrollbar-width: none; } nav button { flex: none; padding-inline: 9px; } }
</style>
