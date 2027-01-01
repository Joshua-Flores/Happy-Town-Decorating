<script setup lang="ts">
import { computed, onMounted, useTemplateRef } from 'vue';
import { bookOf, type BookId } from '../data/books';
import { CONFIG } from '../config';
import { library } from '../data/library';
import BookCover from './BookCover.vue';
import { useGame } from './useGame';

const { id } = defineProps<{ id: BookId }>();
const { game, state } = useGame(), dialog = useTemplateRef('dialog'), first = useTemplateRef('first'), book = bookOf(id);
const mine = computed(() => state.value.borrowed.includes(id)), here = computed(() => state.value.place === 'library'), full = computed(() => state.value.borrowed.length >= CONFIG.library.most);
onMounted(() => { dialog.value?.showModal(); first.value?.focus({ focusVisible: false } as FocusOptions); });
</script>

<template>
  <dialog id="book" ref="dialog" aria-labelledby="book-title" @cancel.prevent="game.lookAtBook(null)" @click.self="game.lookAtBook(null)">
    <div class="box">
      <BookCover :id="id" class="big" />
      <div class="words">
        <h2 id="book-title">{{ book.title }}</h2>
        <p class="by">by {{ book.by }}</p>
        <p>{{ book.about }}</p>
        <p v-if="here && !mine && full" class="note">{{ library.keeper.says.full }}</p>
        <div class="buttons">
          <button ref="first" class="go" data-sound="own" @click="game.readBook(id)">Read it</button>
          <button v-if="here && mine" data-sound="own" @click="game.returnBook(id)">Give it back</button>
          <button v-else-if="here && !full" data-sound="own" @click="game.borrowBook(id)">Take it home</button>
          <button @click="game.lookAtBook(null)">Not now</button>
        </div>
      </div>
    </div>
  </dialog>
</template>

<style scoped>
#book { width: fit-content; max-width: calc(100vw - max(32px, 2 * var(--notch-l), 2 * var(--notch-r))); max-height: calc(100dvh - 32px); margin: auto; padding: 0; border: 0; border-radius: 26px; background: #fff; color: var(--ink); overflow: auto; font: inherit; }
#book::backdrop { background: rgba(43, 27, 61, .55); }
.box { display: flex; flex-wrap: wrap; justify-content: center; gap: 26px; padding: 24px; }
.big { width: min(300px, 62vw); }
.words { display: flex; flex-direction: column; justify-content: center; width: 300px; }
h2 { color: var(--red); font-size: 30px; }
p { margin: 12px 0 0; }
.by { margin-top: 6px; color: #75647F; }
.note { padding: 11px 14px 8px; border-radius: 14px; background: #F3EAF1; line-height: 1.25; }
.buttons { display: grid; gap: 8px; margin-top: 20px; }
.buttons button { min-height: 52px; padding: 4px 18px 0; border-radius: 26px; background: #F3EAF1; }
.buttons .go { background: var(--gold); font: 400 21px "Bagel Fat One", Grandstander, sans-serif; }
.buttons button:hover { filter: brightness(1.05); }
@media (max-height: 480px) {
  #book { max-height: calc(100dvh - 16px); }
  .box { flex-wrap: nowrap; gap: 20px; padding: 14px; }
  .big { flex: none; align-self: center; width: min(250px, 30vw, calc((100dvh - 50px) * .74)); }
  .words { flex: 0 1 340px; width: auto; }
  h2 { font-size: 24px; }
  p { margin-top: 6px; line-height: 1.2; }
  .by { margin-top: 2px; }
  .note { padding: 8px 12px 5px; font-size: 15px; }
  .buttons { gap: 6px; margin-top: 10px; }
  .buttons button { min-height: 44px; }
}
</style>
