<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { FURNITURE } from '../data/furniture';
import type { Used } from '../game/api';
import { useGame } from './useGame';
import { useTrayPress } from './useTrayPress';
import { useThingPictures } from './useThingPictures';

const { game, state } = useGame(), { picture, ask } = useThingPictures(game);
/** The name over the button you point at. */
const label = ref<{ name: string; x: number } | null>(null);
/** In the office: only what belongs to the theme. At home: what she used last, and a button for all the rest. */
const things = computed(() => state.value.office?.things ?? state.value.used);
watch(things, (now, before) => { if (JSON.stringify(now) !== JSON.stringify(before)) ask(now); }, { immediate: true });

function point(e: Event, { id }: Used) { const r = (e.currentTarget as HTMLElement).getBoundingClientRect(); label.value = { name: FURNITURE[id].name, x: r.left + r.width / 2 }; }
const tray = useTrayPress<Used>(game, ({ id, color }, x, y) => game.pressTray(id, x, y, color));
</script>

<template>
  <div id="housetray" role="group" :class="{ rows: state.office }" :aria-label="state.office ? `Things for your office: ${state.office.theme}` : `Things for your ${state.home}`" @pointerleave="label = null">
    <button v-if="!state.office" class="all" @click="game.openPicker()">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4H10V10H4ZM14 4H20V10H14ZM4 14H10V20H4ZM14 14H20V20H14Z" /></svg>All things
    </button>
    <button v-for="u in things" :key="u.id" class="thing" data-sound="own" :aria-label="FURNITURE[u.id].name" :aria-pressed="state.holding === u.id" @pointerenter="point($event, u)" @focus="point($event, u)" @blur="label = null" @pointerdown="tray.down($event, u)" @pointermove="tray.move($event, u)" @pointerup="tray.up($event, u)" @pointercancel="tray.cancel(); label = null" @click="tray.click($event, () => game.placeFromKeyboard(u.id, u.color))">
      <img v-if="picture(u)" :src="picture(u)" alt="" draggable="false">
    </button>
  </div>
  <div v-if="label && !state.hint" id="thingname" :style="{ left: `${label.x}px` }">{{ label.name }}</div>
</template>

<style scoped>
#housetray { position: fixed; left: 50%; bottom: calc(10px + var(--notch-b)); transform: translateX(-50%); display: flex; gap: 4px; width: max-content; max-width: calc(100vw - 20px - var(--notch-l) - var(--notch-r)); padding: 6px; border-radius: 18px; background: var(--plum); color: #fff; overflow-x: auto; scrollbar-width: none; }
#housetray.rows { flex-wrap: wrap; justify-content: center; max-width: min(calc(100vw - 20px), 1140px); overflow: visible; }
.rows + #thingname { bottom: auto; top: calc(100vh - 116px); }
.all { flex: none; display: flex; align-items: center; gap: 8px; height: 52px; margin-right: 4px; padding: 4px 16px 0 12px; border-radius: 13px; background: var(--gold); color: var(--ink); font: 400 19px "Bagel Fat One", Grandstander, sans-serif; white-space: nowrap; }
.all svg { width: 24px; height: 24px; margin-top: -4px; fill: currentColor; stroke: currentColor; stroke-width: 2; stroke-linejoin: round; }
.all:hover { filter: brightness(1.06); }
.thing { flex: none; width: 52px; height: 52px; padding: 0; border-radius: 13px; background: #F3E4EC; overflow: hidden; touch-action: none; }
.thing:hover { box-shadow: 0 0 0 3px #B99BC8; }
.thing[aria-pressed=true] { box-shadow: 0 0 0 4px var(--gold); }
button:focus-visible { outline-offset: -4px; }
.thing img { display: block; width: 100%; height: 100%; }
#thingname { position: fixed; bottom: calc(82px + var(--notch-b)); transform: translateX(-50%); padding: 5px 11px 2px; border-radius: 12px; background: var(--ink); color: #fff; font-size: 15px; white-space: nowrap; pointer-events: none; }
/* With fingers it is always one row, and sliding sideways shows the rest. */
@media (pointer: coarse) {
  #housetray, #housetray.rows { flex-wrap: nowrap; justify-content: flex-start; overflow: auto hidden; }
  .thing { touch-action: pan-x; }
  .rows + #thingname { top: auto; bottom: calc(82px + var(--notch-b)); }
}
</style>
