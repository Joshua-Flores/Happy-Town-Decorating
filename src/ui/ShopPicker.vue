<script setup lang="ts">
import { onMounted, useTemplateRef } from 'vue';
import { isClothes, isFurniture, wareOf } from '../data/wares';
import { useClothesPictures } from './useClothesPictures';
import { useGame } from './useGame';
import { useThingPictures } from './useThingPictures';

const { game, state } = useGame(), { pictures, draw } = useClothesPictures(game), { picture, ask } = useThingPictures(game);
const dialog = useTemplateRef('dialog'), first = useTemplateRef<HTMLButtonElement[]>('first'), shop = state.value.shop!;
const wares = shop.sells.map(wareOf).sort((a, b) => a.price - b.price), side = (id: string) => (id === 'backpack' ? 'back' as const : 'front' as const);
const src = (id: (typeof wares)[number]['id']) => (isFurniture(id) ? picture({ id }) : pictures[`${id}/${side(id)}`]);
onMounted(() => {
  dialog.value?.showModal();
  first.value?.[0]?.focus({ focusVisible: false } as FocusOptions);
  const ids = wares.map((w) => w.id), clothes = ids.filter(isClothes), furniture = ids.filter(isFurniture);
  if (clothes.length) draw(clothes.map((id) => ({ id, side: side(id) })));
  if (furniture.length) ask(furniture.map((id) => ({ id })));
});
</script>

<template>
  <dialog id="shop" ref="dialog" aria-labelledby="everything" @cancel.prevent="game.browse(false)" @click.self="game.browse(false)">
    <div class="box">
      <header>
        <h2 id="everything">Everything {{ shop.keeper }} makes</h2>
        <p class="purse">You have ${{ state.money }}</p>
        <button class="close" aria-label="Close" @click="game.browse(false)"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6L18 18M18 6L6 18" /></svg></button>
      </header>
      <div class="things">
        <button v-for="p in wares" :key="p.id" ref="first" data-sound="own" @click="game.lookAt(p.id)">
          <span class="picture"><img v-if="src(p.id)" :src="src(p.id)" alt="" draggable="false"></span>
          <span class="name">{{ p.name }}</span> <b :class="{ mine: state.owned.includes(p.id) }">{{ state.owned.includes(p.id) ? 'Yours' : `$${p.price}` }}</b>
        </button>
      </div>
    </div>
  </dialog>
</template>

<style scoped>
#shop { width: min(860px, calc(100vw - max(32px, 2 * var(--notch-l), 2 * var(--notch-r)))); max-width: none; max-height: calc(100dvh - 32px); margin: auto; padding: 0; border: 0; border-radius: 26px; background: var(--plum); color: #fff; overflow: hidden; font: inherit; }
#shop::backdrop { background: rgba(43, 27, 61, .55); }
.box { display: grid; grid-template-rows: auto minmax(0, 1fr); max-height: calc(100dvh - 32px); }
header { display: flex; align-items: center; gap: 14px; padding: 14px 14px 12px 24px; }
h2 { flex: 1; padding-top: 4px; font-size: 26px; }
.purse { color: var(--ink); }
.close { flex: none; display: grid; place-items: center; width: 44px; height: 44px; padding: 0; border-radius: 50%; }
.close:hover { background: #4C3266; }
.close svg { width: 26px; height: 26px; fill: none; stroke: currentColor; stroke-width: 3.4; stroke-linecap: round; }
.things { display: grid; grid-template-columns: repeat(auto-fill, minmax(148px, 1fr)); gap: 10px; padding: 18px; background: #fff; color: var(--ink); overflow-y: auto; }
.things button { display: grid; justify-items: center; align-content: start; gap: 6px; padding: 8px 6px 12px; border-radius: 20px; }
.things button:hover { background: #F1E6EE; }
.picture { display: block; width: 132px; height: 132px; border-radius: 16px; background: #F3E4EC; overflow: hidden; }
.picture img { display: block; width: 100%; height: 100%; }
.name { padding-top: 2px; line-height: 1.1; }
b { padding: 5px 14px 2px; border-radius: 14px; background: var(--gold); font-size: 17px; line-height: 1.2; }
b.mine { background: #CDEFD9; }
@media (max-height: 480px) {
  #shop, .box { max-height: calc(100dvh - 16px); }
  header { padding: 6px 10px 4px 20px; }
  h2 { font-size: 22px; }
  .things { padding: 10px; }
}
@media (max-width: 480px) { header { gap: 8px; padding-left: 16px; } h2 { font-size: 20px; } .purse { padding-inline: 12px; } }
</style>
