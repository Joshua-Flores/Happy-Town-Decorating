<script setup lang="ts">
import { computed, onMounted, ref, useTemplateRef } from 'vue';
import type { AnimalId } from '../data/zoo';
import { useGame } from './useGame';

const { id } = defineProps<{ id: AnimalId }>();
const { game } = useGame();
const dialog = useTemplateRef('dialog'), first = useTemplateRef('first'), src = ref(''), n = ref(0);
const home = game.animals.find((h) => h.animal === id)!, fact = computed(() => home.facts[n.value]);

onMounted(() => { dialog.value?.showModal(); first.value?.focus({ focusVisible: false } as FocusOptions); game.animalPicture(id, (s) => { src.value = s; }); });
</script>

<template>
  <dialog id="animal" ref="dialog" aria-labelledby="animal-name" @cancel.prevent="game.lookAtAnimal(null)" @click.self="game.lookAtAnimal(null)">
    <div class="box">
      <img :src="src || 'data:,'" :class="{ ready: src }" alt="" draggable="false">
      <div class="words">
        <h2 id="animal-name">{{ home.name }}</h2>
        <p class="fact" role="status">{{ fact }}</p>
        <p class="count">Fact {{ n + 1 }} of {{ home.facts.length }}</p>
        <div class="buttons">
          <button ref="first" class="go" @click="n = (n + 1) % home.facts.length">Another fact</button>
          <button @click="game.lookAtAnimal(null)">Keep looking around</button>
        </div>
      </div>
    </div>
  </dialog>
</template>

<style scoped>
#animal { width: fit-content; max-width: calc(100vw - max(32px, 2 * var(--notch-l), 2 * var(--notch-r))); max-height: calc(100dvh - 32px); margin: auto; padding: 0; border: 0; border-radius: 26px; background: #fff; color: var(--ink); overflow: auto; font: inherit; }
#animal::backdrop { background: rgba(43, 27, 61, .4); }
.box { display: flex; flex-wrap: wrap; justify-content: center; gap: 26px; padding: 20px; }
img { display: block; width: min(320px, 80vw); aspect-ratio: 1; border-radius: 18px; background: #F3E4EC; opacity: 0; }
img.ready { opacity: 1; }
.words { display: flex; flex-direction: column; justify-content: center; width: 330px; }
h2 { color: var(--red); font-size: 32px; }
.fact { min-height: 6.4em; margin: 12px 0 0; font-size: 20px; line-height: 1.35; }
.count { margin: 6px 0 0; opacity: .7; }
.buttons { display: grid; gap: 8px; margin-top: 18px; }
.buttons button { min-height: 52px; padding: 4px 18px 0; border-radius: 26px; background: #F3EAF1; }
.buttons .go { background: var(--gold); font: 400 21px "Bagel Fat One", Grandstander, sans-serif; }
.buttons button:hover { filter: brightness(1.05); }
/* A phone on its side: the picture always fits, with the words beside it. */
@media (max-height: 480px) {
  #animal { max-height: calc(100dvh - 16px); }
  .box { flex-wrap: nowrap; gap: 20px; padding: 14px; }
  img { flex: none; width: min(320px, 42vw, calc(100dvh - 48px)); }
  .words { flex: 0 1 350px; width: auto; }
  h2 { font-size: 26px; }
  .fact { min-height: 6.4em; margin-top: 6px; font-size: 17px; line-height: 1.3; }
  .count { margin-top: 2px; }
  .buttons { gap: 6px; margin-top: 8px; }
  .buttons button { min-height: 44px; }
}
</style>
