<script setup lang="ts">
import { computed } from 'vue';
import { bookOf, type BookId } from '../data/books';
import { pageKey } from '../game/api';
import { useGame } from './useGame';

/** The front of a book, the same as on the rack in the library. Its words get bigger with it. */
const { id } = defineProps<{ id: BookId }>();
const { state } = useGame(), book = computed(() => bookOf(id)), picture = computed(() => state.value.bookPictures[pageKey(id, book.value.front)]);
</script>

<template>
  <span class="cover" aria-hidden="true"><span class="front" :style="{ background: book.color }">
    <span class="title" :class="{ long: book.title.length > 22 }">{{ book.title }}</span>
    <span class="picture"><img v-if="picture" :src="picture" alt="" draggable="false"></span>
    <span class="by">{{ book.by }}</span>
  </span></span>
</template>

<style scoped>
.cover { display: block; container-type: inline-size; aspect-ratio: 384 / 518; }
.front { position: relative; display: grid; grid-template-rows: 29% 51% 1fr; height: 100%; padding: 4cqw 8cqw 5cqw; border-radius: 1.5cqw 4cqw 4cqw 1.5cqw; color: #fff; text-align: center; box-shadow: inset 5cqw 0 0 -2.5cqw rgba(43, 27, 61, .22), 0 1.5cqw 0 rgba(43, 27, 61, .28); overflow: hidden; }
.front::after { content: ""; position: absolute; inset: 3.4cqw; border: 1cqw solid rgba(255, 255, 255, .38); border-radius: 2cqw; }
.title { align-self: center; font: 400 11cqw/1.08 "Bagel Fat One", Grandstander, sans-serif; text-wrap: balance; }
.title.long { font-size: 9.6cqw; }
.picture { border-radius: 5cqw; background: rgba(255, 255, 255, .25); overflow: hidden; }
.picture img { display: block; width: 100%; height: 100%; object-fit: cover; }
.by { align-self: center; font-size: 6.4cqw; line-height: 1; }
</style>
