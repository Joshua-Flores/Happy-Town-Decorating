<script setup lang="ts">
import { onMounted, reactive, ref, watch } from 'vue';
import type { Choice } from '../data/looks';
import { NAME_LONG, PANDA_NAMES, PANDA_PARTS, PANDA_SECTIONS, type PandaLook, type PandaPart } from '../data/panda';
import ChoiceGroup from './ChoiceGroup.vue';
import MakerPanel from './MakerPanel.vue';
import { useGame } from './useGame';

const { game, state } = useGame();
const { met } = state.value.panda, pictures = reactive<Record<string, string>>({}), name = ref(met ? state.value.panda.name : '');
const choices = (part: PandaPart) => PANDA_PARTS[part] as readonly Choice[];

function draw() {
  const { look } = state.value.panda;
  game.pandaPictures(PANDA_SECTIONS.flatMap(({ part, crop }) => choices(part).map((c) => ({ key: `${part}/${c.id}`, look: { ...look, [part]: c.id } as PandaLook, crop }))), (key, src) => { pictures[key] = src; });
}
onMounted(draw);
watch(() => state.value.panda.look, draw);

function surprise() {
  game.surprisePanda();
  const others = PANDA_NAMES.filter((n) => n !== name.value);
  if (!met) name.value = others[Math.floor(Math.random() * others.length)]; // once it has a name, only she changes it
}
function done() { game.namePanda(name.value); game.closeMaker(); }
</script>

<template>
  <MakerPanel :title="met ? 'Change your panda' : 'Meet your panda!'">
    <template #top><label>Name<input v-model="name" :maxlength="NAME_LONG" :placeholder="PANDA_NAMES[0]" autocomplete="off" spellcheck="false" @keydown.enter="done"></label></template>
    <ChoiceGroup v-for="{ part, name: title } in PANDA_SECTIONS" :key="part" :part :name="title" :choices="choices(part)" :chosen="state.panda.look[part]" :pictures @pick="game.setPanda(part, $event)" />
    <template #buttons>
      <button @click="surprise">Surprise me</button>
      <button class="go" @click="done">{{ met ? 'All done!' : 'That’s my panda!' }}</button>
    </template>
  </MakerPanel>
</template>

<style scoped>
label { display: flex; align-items: center; gap: 12px; padding: 0 24px 10px; }
input { flex: 1; height: 48px; padding: 4px 16px 0; border: 3px solid #E3D3E0; border-radius: 16px; color: inherit; background: #fff; font: 400 21px "Bagel Fat One", Grandstander, sans-serif; user-select: text; -webkit-user-select: text; }
input:focus { border-color: var(--plum); outline: none; }
input::placeholder { color: #A898AC; }
@media (max-height: 480px) { label { padding: 0 20px 6px; } input { height: 42px; } }
@media (max-width: 480px) { label { flex-direction: column; align-items: stretch; gap: 4px; padding-inline: 12px; } input { flex: none; } }
</style>
