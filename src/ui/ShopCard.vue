<script setup lang="ts">
import { computed, nextTick, onMounted, ref, useTemplateRef, watch } from 'vue';
import { productOf } from '../data/clothes';
import type { ColorId } from '../data/colors';
import { FURNITURE } from '../data/furniture';
import { STORE_TAB } from '../data/picker';
import { isClothes, isFurniture, wareOf, type WareId } from '../data/wares';
import type { Picture } from '../game/api';
import ColorSwatches from './ColorSwatches.vue';
import { useClothesPictures, type Side } from './useClothesPictures';
import { useGame } from './useGame';
import { useThingPictures } from './useThingPictures';

const { id } = defineProps<{ id: WareId }>();
const { game, state } = useGame(), { pictures, draw } = useClothesPictures(game), { picture, ask } = useThingPictures(game);
const dialog = useTemplateRef('dialog'), first = useTemplateRef('first'), ware = wareOf(id), { name } = ware;
const clothes = isClothes(id) ? { id, product: productOf(id)! } : null, sides: Side[] = clothes?.product.back ? ['front', 'back'] : ['front'];
const mine = computed(() => state.value.owned.includes(id)), short = computed(() => ware.price - state.value.money), wears = computed(() => !!clothes && state.value.look[clothes.product.part] === id);
const bought = ref(false);

/** Furniture can be tried in every color before she buys it. The picture stays until the next one has arrived. */
const color = ref<ColorId | null>(null), shown = ref('');
const thing = computed<Picture | null>(() => (isFurniture(id) ? { id, ...(color.value && { color: color.value }), big: true } : null));
watch(thing, (t) => { if (t) ask([t]); }, { immediate: true });
watch(() => thing.value && picture(thing.value), (src) => { if (src) shown.value = src; }, { immediate: true });

function pay() { game.buy(id); bought.value = mine.value; }
onMounted(() => { dialog.value?.showModal(); first.value?.focus({ focusVisible: false } as FocusOptions); });
watch(() => state.value.look, () => { if (clothes) draw(sides.map((side) => ({ id: clothes.id, side })), true); }, { immediate: true });
watch(mine, () => void nextTick(() => first.value?.focus())); // the button that had the keyboard is gone
</script>

<template>
  <dialog id="thing" ref="dialog" aria-labelledby="thing-name" @cancel.prevent="game.lookAt(null)" @click.self="game.lookAt(null)">
    <div class="box">
      <div v-if="thing" class="thing">
        <img :src="shown || 'data:,'" :alt="name" draggable="false">
        <ColorSwatches v-if="isFurniture(id) && FURNITURE[id].paint" :color="color" @pick="color = $event" />
      </div>
      <div v-else class="pictures"><img v-for="side in sides" :key="side" :src="pictures[`${id}/${side}`] ?? 'data:,'" :alt="side === 'front' ? `You wearing it` : `You wearing it, from the back`" draggable="false"></div>
      <div class="words">
        <h2 id="thing-name">{{ name }}</h2>
        <p>“{{ ware.about }}”</p>
        <p class="price"><b v-if="!mine">${{ ware.price }}</b><span>You have ${{ state.money }}</span></p>
        <p v-if="bought" class="note" role="status">{{ clothes ? 'It’s yours! You can change its color where you change your character.' : `It’s yours! At home it’s in All things, under “${STORE_TAB}”. You can use it as many times as you want.` }}</p>
        <p v-else-if="!mine && short > 0" class="note">You need ${{ short }} more. You earn money when you decorate a party.</p>
        <div class="buttons">
          <button v-if="mine && clothes" ref="first" class="go" data-sound="own" @click="game.putOn(clothes.id, !wears)">{{ wears ? 'Take it off' : 'Put it on' }}</button>
          <button v-else-if="!mine && short <= 0" ref="first" class="go" data-sound="own" @click="pay">Buy it for ${{ ware.price }}</button>
          <button :ref="(mine ? !clothes : short > 0) ? 'first' : undefined" @click="game.lookAt(null)">{{ mine ? 'Keep looking' : 'Not now' }}</button>
        </div>
      </div>
    </div>
  </dialog>
</template>

<style scoped>
#thing { width: fit-content; max-width: calc(100vw - max(32px, 2 * var(--notch-l), 2 * var(--notch-r))); max-height: calc(100dvh - 32px); margin: auto; padding: 0; border: 0; border-radius: 26px; background: #fff; color: var(--ink); overflow: auto; font: inherit; }
#thing::backdrop { background: rgba(43, 27, 61, .55); }
.box { display: flex; flex-wrap: wrap; justify-content: center; gap: 24px; padding: 20px; }
.pictures { display: flex; align-items: center; gap: 10px; }
.pictures img { display: block; width: min(280px, 42vw); aspect-ratio: 1; border-radius: 18px; background: #F3E4EC; }
.thing { display: grid; justify-items: center; gap: 10px; width: min(380px, calc(100vw - 80px)); }
.thing img { display: block; width: 100%; aspect-ratio: 1; border-radius: 18px; background: #F3E4EC; }
.thing .swatches { justify-content: center; }
.words { display: flex; flex-direction: column; justify-content: center; width: 300px; }
h2 { color: var(--red); font-size: 30px; }
p { margin: 10px 0 0; }
.price { display: flex; align-items: center; gap: 12px; margin-top: 16px; }
.price b { padding: 7px 16px 3px; border-radius: 18px; background: #F3EAF1; font: 400 24px/1.2 "Bagel Fat One", Grandstander, sans-serif; }
.note { padding: 11px 14px 8px; border-radius: 14px; background: #F3EAF1; line-height: 1.25; }
.buttons { display: grid; gap: 8px; margin-top: 18px; }
.buttons button { min-height: 52px; padding: 4px 18px 0; border-radius: 26px; background: #F3EAF1; }
.buttons .go { background: var(--gold); font: 400 21px "Bagel Fat One", Grandstander, sans-serif; }
.buttons button:hover { filter: brightness(1.05); }
/* A phone on its side: the picture always fits, with the words beside it. */
@media (max-height: 480px) {
  #thing { max-height: calc(100dvh - 16px); }
  .box { flex-wrap: nowrap; gap: 18px; padding: 14px; }
  .pictures img { width: min(280px, 42vw, calc(100dvh - 48px)); }
  .pictures img:not(:only-child) { width: min(230px, 25vw); }
  .thing { align-content: center; width: min(422px, 50vw); }
  .thing img { width: min(100%, calc(100dvh - 48px)); }
  .thing img:not(:only-child) { width: min(100%, calc(100dvh - 150px)); }
  .words { flex: 0 1 320px; width: auto; }
  h2 { font-size: 25px; }
  p { margin-top: 6px; line-height: 1.2; }
  .price { margin-top: 8px; }
  .note { padding: 8px 12px 5px; font-size: 15px; }
  .buttons { gap: 6px; margin-top: 10px; }
  .buttons button { min-height: 46px; }
}
</style>
