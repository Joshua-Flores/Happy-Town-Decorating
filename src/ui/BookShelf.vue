<script setup lang="ts">
import { computed, onMounted, useTemplateRef } from 'vue';
import { CONFIG } from '../config';
import { BOOKS, bookOf } from '../data/books';
import BookCover from './BookCover.vue';
import { useGame } from './useGame';

const { game, state } = useGame(), dialog = useTemplateRef('dialog'), first = useTemplateRef<HTMLButtonElement[]>('first');
const mine = computed(() => state.value.shelf?.of === 'mine'), books = computed(() => (mine.value ? state.value.borrowed.map(bookOf) : BOOKS));
onMounted(() => { dialog.value?.showModal(); first.value?.[0]?.focus({ focusVisible: false } as FocusOptions); });
</script>

<template>
  <dialog id="shelf" ref="dialog" aria-labelledby="books" @cancel.prevent="game.showBooks(null)" @click.self="game.showBooks(null)">
    <div class="box">
      <header>
        <h2 id="books">{{ mine ? 'My library books' : 'All the books' }}</h2>
        <p class="purse">{{ state.borrowed.length }} of {{ CONFIG.library.most }}<span> borrowed</span></p>
        <button class="close" aria-label="Close" @click="game.showBooks(null)"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6L18 18M18 6L6 18" /></svg></button>
      </header>
      <div class="books">
        <button v-for="b in books" :key="b.id" ref="first" data-sound="own" :aria-label="`${b.title}, by ${b.by}${!mine && state.borrowed.includes(b.id) ? '. At your house' : ''}`" @click="game.lookAtBook(b.id)">
          <BookCover :id="b.id" />
          <b v-if="!mine && state.borrowed.includes(b.id)">At your house</b>
        </button>
      </div>
    </div>
  </dialog>
</template>

<style scoped>
#shelf { width: fit-content; max-width: min(980px, calc(100vw - max(32px, 2 * var(--notch-l), 2 * var(--notch-r)))); max-height: calc(100dvh - 32px); margin: auto; padding: 0; border: 0; border-radius: 26px; background: var(--plum); color: #fff; overflow: hidden; font: inherit; }
#shelf::backdrop { background: rgba(43, 27, 61, .55); }
.box { display: grid; grid-template-rows: auto minmax(0, 1fr); max-height: calc(100dvh - 32px); }
header { display: flex; align-items: center; gap: 14px; padding: 14px 14px 12px 24px; }
h2 { flex: 1; padding-top: 4px; font-size: 26px; white-space: nowrap; }
.purse { color: var(--ink); }
.close { flex: none; display: grid; place-items: center; width: 44px; height: 44px; padding: 0; border-radius: 50%; }
.close:hover { background: #4C3266; }
.close svg { width: 26px; height: 26px; fill: none; stroke: currentColor; stroke-width: 3.4; stroke-linecap: round; }
.books { display: flex; flex-wrap: wrap; justify-content: center; gap: 14px; padding: 20px; background: #FFF6E4; color: var(--ink); overflow-y: auto; }
.books button { position: relative; flex: none; width: 170px; padding: 0; border-radius: 8px; transition: translate .15s; }
.books button:hover { translate: 0 -4px; }
b { position: absolute; left: 50%; bottom: 14%; translate: -50% 0; padding: 6px 12px 2px; border-radius: 14px; background: #CDEFD9; font-size: 15px; line-height: 1.2; white-space: nowrap; }
@media (max-height: 480px) {
  #shelf, .box { max-height: calc(100dvh - 16px); }
  header { padding: 6px 10px 4px 20px; }
  h2 { font-size: 22px; }
  .books { gap: 12px; padding: 12px; }
  .books button { width: 134px; }
  b { font-size: 13px; }
}
@media (max-width: 480px) { header { gap: 8px; padding-left: 16px; } h2 { font-size: 20px; } .purse { padding-inline: 12px; } .purse span { display: none; } .books button { width: 136px; } }
</style>
