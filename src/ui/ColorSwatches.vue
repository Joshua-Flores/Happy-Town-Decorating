<script setup lang="ts">
import { HOUSE_COLORS, type ColorId } from '../data/colors';

defineProps<{ color: ColorId | null; quiet?: boolean }>();
defineEmits<{ pick: [color: ColorId | null] }>();
</script>

<template>
  <div class="swatches" role="group" aria-label="Color">
    <button class="own" aria-label="Its own color" :aria-pressed="!color" :data-sound="quiet ? 'own' : null" @click="$emit('pick', null)"><i /></button>
    <button v-for="c in HOUSE_COLORS" :key="c.id" :aria-label="c.name" :aria-pressed="color === c.id" :data-sound="quiet ? 'own' : null" @click="$emit('pick', c.id)"><i :style="{ background: c.color }" /></button>
  </div>
</template>

<style scoped>
.swatches { display: flex; flex-wrap: wrap; }
.swatches button { flex: none; display: grid; place-items: center; width: var(--dot, 36px); height: 36px; min-width: 0; padding: 0; border-radius: 50%; }
i { width: 26px; height: 26px; border-radius: 50%; box-shadow: inset 0 0 0 1.5px rgba(43, 27, 61, .28); }
.own i { background: conic-gradient(#F0718A, #FFC94F, #8AD19B, #7DBDEB, #B99BE8, #F0718A); }
button:hover i { transform: scale(1.12); }
button[aria-pressed=true] i { box-shadow: 0 0 0 3px #fff, 0 0 0 6px var(--ink); }
button:focus-visible { outline-offset: -2px; }
/* Big enough for a finger. */
@media (pointer: coarse) { .swatches button { width: 42px; height: 42px; } i { width: 30px; height: 30px; } }
</style>
