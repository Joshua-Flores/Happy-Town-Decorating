<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue';
import { FASHION_TABS } from '../data/fashion';
import { PARTS, type Look } from '../data/looks';
import CheckBox from './CheckBox.vue';
import ChoiceGroup from './ChoiceGroup.vue';
import MakerPanel from './MakerPanel.vue';
import { useGame } from './useGame';

const { game, state } = useGame(), tab = ref(0), pictures = reactive<Record<string, string>>({});
const look = computed(() => state.value.fashion!.models[state.value.fashion!.model].look);
const sections = computed(() => FASHION_TABS[tab.value].parts.filter((p) => !p.colorOf || look.value[p.colorOf] !== 'none'));
const granted = computed(() => state.value.tasks.filter((t) => t.done).length), ready = computed(() => granted.value === state.value.tasks.length);

// Every shape is shown as a picture of the model wearing it, just like when you make your character.
function draw() {
  const { parts, frame } = FASHION_TABS[tab.value];
  game.pictures(parts.flatMap(({ part, crop = frame }) => PARTS[part].filter((c) => !('color' in c)).map((c) => ({ key: `${part}/${c.id}`, look: { ...look.value, [part]: c.id } as Look, crop }))), (key, src) => { pictures[key] = src; });
}
function open(n: number) { tab.value = n; game.frameModel(FASHION_TABS[n].frame); draw(); }
onMounted(() => open(0));
watch(look, draw);
</script>

<template>
  <MakerPanel v-if="state.fashion" :title="state.fashion.theme">
    <template #top>
      <ul class="wishes" aria-label="Wishes"><li v-for="t in state.tasks" :key="t.text" :class="{ on: t.done }"><CheckBox /><span>{{ t.text }}</span><b v-if="t.need > 1">{{ t.have }} of {{ t.need }}</b></li></ul>
      <nav aria-label="Models"><button v-for="(m, n) in state.fashion.models" :key="m.name" :aria-pressed="state.fashion.model === n" @click="game.pickModel(n)">{{ m.name }}</button></nav>
      <nav class="tabs" aria-label="What to change"><button v-for="(t, n) in FASHION_TABS" :key="t.name" :aria-pressed="tab === n" @click="open(n)">{{ t.name }}</button></nav>
    </template>
    <div :key="tab"><ChoiceGroup v-for="{ part, name } in sections" :key="part" :part :name :choices="PARTS[part]" :chosen="look[part]" :pictures @pick="game.dressModel(part, $event)" /></div>
    <template #buttons>
      <button @click="game.leave()">Later</button>
      <button class="go" :disabled="!ready" @click="game.startShow()">{{ ready ? 'Start the show!' : `${granted} of ${state.tasks.length} wishes` }}</button>
    </template>
  </MakerPanel>
</template>

<style scoped>
.wishes { margin: 0; padding: 0 22px 10px; list-style: none; }
.wishes li { display: flex; align-items: center; gap: 8px; padding: 2px 0; line-height: 1.2; }
.wishes svg { flex: none; width: 22px; height: 22px; }
.wishes svg :deep(path) { visibility: hidden; }
.wishes .on svg :deep(path) { visibility: visible; }
.wishes b { margin-left: auto; white-space: nowrap; opacity: .75; }
#maker .tabs button { background: #FBE3EE; }
#maker .tabs button[aria-pressed=true] { background: #C73C7C; color: #fff; }
#maker .go:disabled { background: #F3EAF1; opacity: .75; cursor: default; }
@media (max-height: 480px) { .wishes { display: flex; flex-wrap: wrap; gap: 0 14px; padding-bottom: 5px; font-size: 14px; } .wishes b { margin-left: 0; } }
</style>
