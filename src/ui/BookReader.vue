<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, useTemplateRef, watch } from 'vue';
import { CONFIG } from '../config';
import { bookOf } from '../data/books';
import { pageKey } from '../game/api';
import BookCover from './BookCover.vue';
import { useGame } from './useGame';

const { game, state } = useGame(), dialog = useTemplateRef('dialog'), ahead = useTemplateRef('ahead');
const id = state.value.reading!.book, book = bookOf(id), last = book.pages.length;
const page = computed(() => state.value.reading?.page ?? 0), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
/** The leaf that is turning: between which pages, and which way. Under it, the book already shows what comes next. */
const leaf = ref<{ from: number; to: number; on: boolean; n: number } | null>(null);
let ends = 0, count = 0;
watch(page, (to, from) => {
  clearTimeout(ends);
  if (calm) return;
  leaf.value = { from, to, on: to > from, n: ++count };
  ends = window.setTimeout(() => { leaf.value = null; }, CONFIG.library.page * 1000);
});
/** Which page's picture lies on the left, and which page's words lie on the right. */
const left = computed(() => (leaf.value?.on ? leaf.value.from : page.value)), right = computed(() => (leaf.value && !leaf.value.on ? leaf.value.from : page.value));
const words = (n: number) => book.pages[n]?.text.split('\n\n') ?? [], picture = (n: number) => state.value.bookPictures[pageKey(id, n)];
const here = computed(() => state.value.place === 'library'), mine = computed(() => state.value.borrowed.includes(id)), full = computed(() => state.value.borrowed.length >= CONFIG.library.most);

function turn(by: 1 | -1) { game.turnTo(page.value + by); }
function key(e: KeyboardEvent) {
  const by = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
  if (!by || e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
  e.preventDefault();
  turn(by);
}
onMounted(() => { dialog.value?.showModal(); ahead.value?.focus({ focusVisible: false } as FocusOptions); addEventListener('keydown', key); });
onUnmounted(() => { clearTimeout(ends); removeEventListener('keydown', key); });
</script>

<template>
  <dialog id="reader" ref="dialog" :aria-label="book.title" @cancel.prevent="game.closeBook()" @click.self="game.closeBook()">
    <div class="book" :style="{ '--cover': book.color, '--turn': `${CONFIG.library.page}s` }">
      <div class="page left" @click="turn(-1)">
        <div v-if="left < last" class="frame"><img v-if="picture(left)" :src="picture(left)" alt="" draggable="false"></div>
        <BookCover v-else :id="id" class="small" />
      </div>
      <div class="page right" @click="turn(1)">
        <template v-if="right < last"><div class="text" aria-live="polite"><p v-for="(t, i) in words(right)" :key="i">{{ t }}</p></div><span class="number"><span class="hide">Page </span>{{ right + 1 }}<span class="hide"> of {{ last }}</span></span></template>
        <div v-else class="end" @click.stop>
          <div role="status"><h2>The end</h2></div>
          <button class="go" data-sound="own" @click="game.closeBook()">Close the book</button>
          <button data-sound="own" @click="game.turnTo(0)">Read it again</button>
          <button v-if="here && !mine && !full" data-sound="own" @click="game.closeBook(); game.borrowBook(id)">Take it home</button>
        </div>
      </div>
      <div v-if="leaf" :key="leaf.n" class="leaf" :class="leaf.on ? 'on' : 'back'" aria-hidden="true">
        <div class="page right">
          <template v-if="Math.min(leaf.from, leaf.to) < last"><div class="text"><p v-for="(t, i) in words(Math.min(leaf.from, leaf.to))" :key="i">{{ t }}</p></div><span class="number">{{ Math.min(leaf.from, leaf.to) + 1 }}</span></template>
        </div>
        <div class="page left">
          <div v-if="Math.max(leaf.from, leaf.to) < last" class="frame"><img v-if="picture(Math.max(leaf.from, leaf.to))" :src="picture(Math.max(leaf.from, leaf.to))" alt="" draggable="false"></div>
          <BookCover v-else :id="id" class="small" />
        </div>
      </div>
      <button class="arrow before" aria-label="Page before" data-sound="own" :disabled="page === 0" @click="turn(-1)"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 4L7 12L15 20" /></svg></button>
      <button ref="ahead" class="arrow next" aria-label="Next page" data-sound="own" :disabled="page === last" @click="turn(1)"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4L17 12L9 20" /></svg></button>
    </div>
    <button class="close" aria-label="Close the book" data-sound="own" @click="game.closeBook()"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6L18 18M18 6L6 18" /></svg></button>
  </dialog>
</template>

<style scoped>
#reader { display: grid; place-items: center; width: 100vw; max-width: none; height: 100dvh; max-height: none; margin: 0; padding: 0; border: 0; background: none; color: var(--ink); overflow: hidden; font: inherit; }
#reader::backdrop { background: rgba(43, 27, 61, .72); }
/* One page is a little wider than it is high. All sizes inside go along with the book. */
.book { --w: min(1180px, 100vw - 2 * max(64px, var(--notch-l), var(--notch-r)), (100dvh - 84px) * 2.06); --u: calc(var(--w) / 100); position: relative; display: grid; grid-template-columns: 1fr 1fr; width: var(--w); height: calc(var(--w) / 2.06); perspective: calc(var(--w) * 1.9); animation: open .3s ease-out; }
.book::before { content: ""; position: absolute; inset: calc(var(--u) * -1.3); border-radius: calc(var(--u) * 1.6); background: var(--cover); box-shadow: 0 calc(var(--u) * .9) 0 rgba(20, 10, 32, .4); }
@keyframes open { from { transform: scale(.86); opacity: 0; } }
.page { position: relative; display: grid; align-items: center; height: 100%; background: #FFF9EC; cursor: pointer; overflow: hidden; }
.page.left { padding: 0 calc(var(--u) * 2.6) 0 calc(var(--u) * 2.2); border-radius: calc(var(--u) * .9) 0 0 calc(var(--u) * .9); box-shadow: inset calc(var(--u) * -2.4) 0 calc(var(--u) * 2.4) calc(var(--u) * -1.6) rgba(94, 60, 30, .42); }
.page.right { padding: calc(var(--u) * 2.4) calc(var(--u) * 4) calc(var(--u) * 4.4) calc(var(--u) * 4.4); border-radius: 0 calc(var(--u) * .9) calc(var(--u) * .9) 0; box-shadow: inset calc(var(--u) * 2.4) 0 calc(var(--u) * 2.4) calc(var(--u) * -1.6) rgba(94, 60, 30, .42); }
.frame { aspect-ratio: 4 / 3; border-radius: calc(var(--u) * 1.2); background: #F0E2CC; overflow: hidden; }
.frame img { display: block; width: 100%; height: 100%; }
.text { font-size: calc(var(--u) * 2.3); font-weight: 600; line-height: 1.42; text-wrap: pretty; }
.text p { margin: 0; }
.text p + p { margin-top: .6em; }
.number { position: absolute; left: 50%; bottom: calc(var(--u) * 1.2); translate: -50% 0; color: #75647F; font-size: max(12px, calc(var(--u) * 1.5)); }
.hide { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
.small { justify-self: center; width: 62%; }
.end { display: grid; justify-items: center; gap: calc(var(--u) * 1); cursor: default; }
.end h2 { margin-bottom: calc(var(--u) * 1.4); color: var(--red); font-size: calc(var(--u) * 5.4); }
.end button { width: min(100%, 260px); min-height: 44px; height: calc(var(--u) * 4.6); padding: 4px 18px 0; border-radius: 30px; background: #F3EAF1; }
.end .go { background: var(--gold); font: 400 20px "Bagel Fat One", Grandstander, sans-serif; }
.end button:hover { filter: brightness(1.05); }
.leaf { position: absolute; inset: 0 0 0 50%; transform-style: preserve-3d; transform-origin: 0 50%; pointer-events: none; }
.leaf .page { position: absolute; inset: 0; backface-visibility: hidden; -webkit-backface-visibility: hidden; }
.leaf .left { transform: rotateY(180deg); }
.leaf.on { animation: turn var(--turn) cubic-bezier(.45, .05, .4, 1) both; }
.leaf.back { animation: turn var(--turn) cubic-bezier(.6, 0, .55, .95) reverse both; }
@keyframes turn { from { transform: rotateY(0); } to { transform: rotateY(-180deg); } }
.arrow, .close { display: grid; place-items: center; width: 52px; height: 52px; padding: 0; border-radius: 50%; }
.arrow { position: absolute; top: 50%; translate: 0 -50%; background: var(--gold); box-shadow: 0 4px 0 rgba(20, 10, 32, .4); }
.before { left: -42px; }
.next { right: -42px; }
.arrow:hover { filter: brightness(1.06); }
.arrow:disabled { visibility: hidden; }
.close { position: fixed; top: max(12px, var(--notch-t)); right: max(12px, var(--notch-r)); width: 48px; height: 48px; background: var(--plum); color: #fff; }
.close:hover { background: #4C3266; }
svg { width: 28px; height: 28px; fill: none; stroke: currentColor; stroke-width: 3.6; stroke-linecap: round; stroke-linejoin: round; }
@media (max-height: 480px) {
  .book { --w: min(100vw - 2 * max(54px, var(--notch-l)), (100dvh - 34px) * 2.06); }
  .text { font-size: max(15px, calc(var(--u) * 2.3)); line-height: 1.32; }
  .page.right { padding: calc(var(--u) * 1.6) calc(var(--u) * 3) calc(var(--u) * 3.4) calc(var(--u) * 3.6); }
  .close { top: max(6px, var(--notch-t)); right: max(6px, var(--notch-r)); width: 44px; height: 44px; }
  .arrow { width: 46px; height: 46px; }
}
</style>
