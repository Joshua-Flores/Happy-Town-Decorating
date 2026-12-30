<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue';
import { canWear } from '../data/clothes';
import { PARTS, TABS, type Choice, type Look, type Part } from '../data/looks';
import ChoiceGroup from './ChoiceGroup.vue';
import MakerPanel from './MakerPanel.vue';
import { useGame } from './useGame';

const { game, state } = useGame();
const tab = ref(0), pictures = reactive<Record<string, string>>({});
/** What she can wear. Clothes from the shop are here once she has bought them. */
const choices = (part: Part) => (PARTS[part] as readonly Choice[]).filter((c) => canWear(part, c.id, state.value.owned));
const sections = computed(() => TABS[tab.value].parts.filter((p) => choices(p.part).length > 1 && (!p.colorOf || state.value.look[p.colorOf] !== 'none')));

// Every shape is shown as a picture of her wearing it, so they are drawn again whenever something else about her changes.
function draw() {
  const { look } = state.value;
  game.pictures(TABS[tab.value].parts.flatMap(({ part, crop = TABS[tab.value].frame }) => choices(part).filter((c) => !c.color).map((c) => ({ key: `${part}/${c.id}`, look: { ...look, [part]: c.id } as Look, crop }))), (key, src) => { pictures[key] = src; });
}
function open(n: number) { tab.value = n; game.frameLook(TABS[n].frame); draw(); }
onMounted(() => open(0));
watch(() => state.value.look, draw);
</script>

<template>
  <MakerPanel title="Make your character">
    <template #top><nav><button v-for="(t, n) in TABS" :key="t.name" :aria-pressed="tab === n" @click="open(n)">{{ t.name }}</button></nav></template>
    <div :key="tab"><ChoiceGroup v-for="{ part, name } in sections" :key="part" :part :name :choices="choices(part)" :chosen="state.look[part]" :pictures @pick="game.setLook(part, $event)" /></div>
    <template #buttons>
      <button @click="game.surpriseLook()">Surprise me</button>
      <button class="go" @click="game.closeMaker()">That's me!</button>
    </template>
  </MakerPanel>
</template>
