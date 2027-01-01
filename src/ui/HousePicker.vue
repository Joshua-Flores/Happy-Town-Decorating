<script lang="ts">
import { ref } from 'vue';
import type { ColorId } from '../data/colors';

/** Remembered while she plays, so that she can keep taking things from the same tab in the same color. */
const tab = ref(0), color = ref<ColorId | null>(null);
</script>

<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, useTemplateRef, watch } from 'vue';
import { FURNITURE, type FurnitureId } from '../data/furniture';
import { thingOf } from '../data/books';
import { BOOK_TAB, hers, PICKER, search, STORE_TAB } from '../data/picker';
import type { Used } from '../game/api';
import ColorSwatches from './ColorSwatches.vue';
import { useGame } from './useGame';
import { useThingPictures } from './useThingPictures';

const { game, state } = useGame(), { picture, ask } = useThingPictures(game);
const text = ref(''), dialog = useTemplateRef('dialog'), list = useTemplateRef('list'), tabs = useTemplateRef('tabs');
const groups = computed(() => hers(text.value.trim() ? search(text.value, (id) => FURNITURE[id].name) : PICKER[tab.value].groups, [...state.value.owned, ...state.value.borrowed.map(thingOf)]));
/** What it says while a tab has nothing in it. */
const EMPTY: Record<string, string> = { [STORE_TAB]: 'There is nothing here yet. What you buy at the furniture store in town will be here.', [BOOK_TAB]: 'There is nothing here yet. Books you borrow from the library in New York will be here.' };
const inColor = (id: FurnitureId): Used => (color.value && FURNITURE[id].paint ? { id, color: color.value } : { id });
watch([groups, color], () => ask(groups.value.flatMap((g) => g.things.map(inColor))), { immediate: true });
watch(groups, () => { if (list.value) list.value.scrollTop = 0; });

function open(n: number) { tab.value = n; text.value = ''; }
function pick(e: MouseEvent, id: FurnitureId) {
  const thing = inColor(id);
  // detail is 0 when the button was pressed from the keyboard. Then it goes right in front of you.
  if (e.detail === 0) { game.closePicker(); game.placeFromKeyboard(id, thing.color); } else game.pickThing(thing, e.clientX, e.clientY);
}
function key(e: KeyboardEvent) {
  if (e.key.toLowerCase() !== 'e' || e.repeat || e.metaKey || e.ctrlKey || e.altKey || e.target instanceof HTMLInputElement) return;
  e.preventDefault();
  game.closePicker();
}
onMounted(() => {
  dialog.value?.showModal();
  void nextTick(() => tabs.value?.[tab.value]?.focus());
  addEventListener('keydown', key);
});
onUnmounted(() => removeEventListener('keydown', key));
</script>

<template>
  <dialog id="picker" ref="dialog" aria-label="All things" @cancel.prevent="game.closePicker()" @click.self="game.closePicker()">
    <div class="box">
      <header>
        <h2>All things</h2>
        <input v-model="text" type="search" placeholder="Search" aria-label="Search" autocomplete="off" spellcheck="false" @keydown.esc.prevent="game.closePicker()">
        <ColorSwatches :color="color" @pick="color = $event" />
        <button class="close" aria-label="Close" @click="game.closePicker()"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6L18 18M18 6L6 18" /></svg></button>
      </header>
      <nav aria-label="Kinds of things"><button v-for="(t, n) in PICKER" :key="t.name" ref="tabs" :aria-pressed="!text.trim() && tab === n" @click="open(n)">{{ t.name }}</button></nav>
      <div ref="list" class="list">
        <p v-if="!groups.length">{{ (!text.trim() && EMPTY[PICKER[tab].name]) || 'Nothing found. Try another word.' }}</p>
        <section v-for="g in groups" :key="g.name + g.things[0]" :aria-label="g.name">
          <h3>{{ g.name }}</h3>
          <div class="things">
            <button v-for="id in g.things" :key="id" data-sound="own" @click="pick($event, id)">
              <span class="picture"><img v-if="picture(inColor(id))" :src="picture(inColor(id))" alt="" draggable="false"></span>{{ FURNITURE[id].name }}
            </button>
          </div>
        </section>
      </div>
    </div>
  </dialog>
</template>

<style scoped>
#picker { width: min(1120px, calc(100vw - max(32px, 2 * var(--notch-l), 2 * var(--notch-r)))); height: min(780px, calc(100dvh - 32px)); max-width: none; max-height: none; margin: auto; padding: 0; border: 0; border-radius: 26px; background: var(--plum); color: #fff; overflow: hidden; font: inherit; }
#picker::backdrop { background: rgba(43, 27, 61, .55); }
.box { display: grid; grid-template: auto minmax(0, 1fr) / 208px minmax(0, 1fr); height: 100%; }
header { grid-column: 1 / -1; display: flex; align-items: center; gap: 14px; padding: 14px 14px 12px 22px; }
h2 { flex: none; width: 172px; padding-top: 4px; font-size: 26px; }
input { flex: 1 1 120px; height: 44px; padding: 4px 16px 0; border: 0; border-radius: 22px; background: #fff; color: var(--ink); font: inherit; user-select: text; -webkit-user-select: text; }
input::placeholder { color: #75647F; }
input:focus-visible { outline: 4px solid #7FE3D0; outline-offset: 2px; }
.swatches { --dot: 33px; flex: none; padding: 4px 8px; border-radius: 22px; background: #fff; }
.close { flex: none; display: grid; place-items: center; width: 44px; height: 44px; padding: 0; border-radius: 50%; }
.close:hover { background: #4C3266; }
.close svg { width: 26px; height: 26px; fill: none; stroke: currentColor; stroke-width: 3.4; stroke-linecap: round; }
nav { display: flex; flex-direction: column; gap: 2px; padding: 0 10px 14px 12px; overflow-y: auto; scrollbar-width: thin; scrollbar-color: #7B6091 transparent; }
nav button { flex: 1 0 30px; max-height: 44px; padding: 4px 12px 0; border-radius: 12px; font-size: 16px; text-align: left; white-space: nowrap; }
nav button:hover { background: #4C3266; }
nav button[aria-pressed=true] { background: #fff; color: var(--ink); }
nav button:focus-visible { outline-offset: -4px; }
.list { padding: 4px 18px 18px; border-radius: 22px 0 0 0; background: #fff; color: var(--ink); overflow-y: auto; }
section { display: grid; grid-template-columns: 116px minmax(0, 1fr); gap: 12px; padding: 14px 0 10px; }
section + section { border-top: 2px solid #F1E6EE; }
h3 { margin: 0; padding-top: 10px; font: 400 18px/1.15 "Bagel Fat One", Grandstander, sans-serif; }
.things { display: grid; grid-template-columns: repeat(auto-fill, minmax(98px, 1fr)); gap: 6px; }
.things button { display: grid; justify-items: center; align-content: start; gap: 5px; padding: 6px 2px 5px; border-radius: 16px; font-size: 14px; line-height: 1.1; }
.things button:hover { background: #F1E6EE; }
.picture { display: block; width: 84px; height: 84px; border-radius: 14px; background: #F3E4EC; overflow: hidden; }
.picture img { display: block; width: 100%; height: 100%; }
p { padding: 30px 10px; text-align: center; }
@media (max-width: 1060px) {
  .box { grid-template: auto auto minmax(0, 1fr) / minmax(0, 1fr); }
  header { flex-wrap: wrap; gap: 10px; padding: 12px; }
  h2 { width: auto; font-size: 22px; }
  input { flex: 1; }
  .swatches { order: 1; flex: 1 0 100%; }
  nav { flex-direction: row; overflow-x: auto; padding: 0 12px 8px; scrollbar-width: none; }
  nav button { flex: none; height: 38px; }
  .list { border-radius: 0; }
  section { grid-template-columns: minmax(0, 1fr); gap: 4px; }
}
@media (pointer: coarse) { nav button { height: 44px; } }
/* A tablet: the colors are bigger, so they slide sideways to leave room for searching. */
@media (pointer: coarse) and (min-width: 1061px) {
  input { flex: 0 0 200px; }
  .swatches { flex: 1 1 0; flex-wrap: nowrap; padding: 1px 8px; overflow: auto hidden; scrollbar-width: none; }
  nav button { flex: none; height: 42px; }
}
/* A phone on its side: one row on top and the tabs on the left, so most of it is for the things. */
@media (max-height: 480px) {
  #picker { height: calc(100dvh - 16px); border-radius: 22px; }
  .box { grid-template: auto minmax(0, 1fr) / 172px minmax(0, 1fr); }
  header { flex-wrap: nowrap; padding: 6px 8px 6px 12px; }
  h2 { display: none; }
  input { flex: 0 0 154px; }
  .swatches { order: 0; flex: 1 1 0; flex-wrap: nowrap; padding: 1px 8px; overflow: auto hidden; scrollbar-width: none; }
  nav { flex-direction: column; padding: 0 8px 10px; overflow: hidden auto; }
  nav button { flex: none; height: 42px; font-size: 15px; }
  .list { padding: 0 12px 12px; border-radius: 18px 0 0 0; }
  section { padding: 8px 0; }
  h3 { padding-top: 4px; }
}
</style>
