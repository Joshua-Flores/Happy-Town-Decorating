<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue';
import { PARTS, TABS, type Choice, type Look, type Part } from '../data/looks';
import { CONFIG } from '../config';
import { useGame } from './useGame';

const { game, state } = useGame();
const tab = ref(0), pictures = reactive<Record<string, string>>({});
const choices = (part: Part) => PARTS[part] as readonly Choice[];
const sections = computed(() => TABS[tab.value].parts.filter((p) => !p.colorOf || state.value.look[p.colorOf] !== 'none'));

// Every shape is shown as a picture of her wearing it, so they are drawn again whenever something else about her changes.
function draw() {
  const { look } = state.value;
  game.pictures(TABS[tab.value].parts.flatMap(({ part, crop = TABS[tab.value].frame }) => choices(part).filter((c) => !c.color).map((c) => ({ key: `${part}/${c.id}`, look: { ...look, [part]: c.id } as Look, crop }))), (key, src) => { pictures[key] = src; });
}
function open(n: number) { tab.value = n; game.frameLook(TABS[n].frame); draw(); }
onMounted(() => open(0));
watch(() => state.value.look, draw);

let from: number | null = null;
function grab(e: PointerEvent) { if (e.button !== 0) return; from = e.clientX; (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); }
function drag(e: PointerEvent) { if (from === null) return; game.spinLook((e.clientX - from) * CONFIG.maker.spin); from = e.clientX; }
</script>

<template>
  <div id="maker">
    <div id="stage" @pointerdown="grab" @pointermove="drag" @pointerup="from = null" @pointercancel="from = null">
      <div id="spin">
        <button aria-label="Turn left" @pointerdown.stop @click="game.spinLook(-Math.PI / 4)"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 4L7 12L15 20" /></svg></button>
        <span>Drag to turn</span>
        <button aria-label="Turn right" @pointerdown.stop @click="game.spinLook(Math.PI / 4)"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4L17 12L9 20" /></svg></button>
      </div>
    </div>
    <section aria-labelledby="make">
      <h1 id="make">Make your character</h1>
      <nav><button v-for="(t, n) in TABS" :key="t.name" :aria-pressed="tab === n" @click="open(n)">{{ t.name }}</button></nav>
      <div :key="tab" class="choices">
        <div v-for="{ part, name } in sections" :key="part" role="group" :aria-label="name">
          <h2>{{ name }}</h2>
          <div :class="choices(part)[0].color ? 'colors' : 'shapes'">
            <button v-for="c in choices(part)" :key="c.id" :aria-pressed="state.look[part] === c.id" :aria-label="c.name" :title="c.name" @click="game.setLook(part, c.id)">
              <i v-if="c.color" :style="{ background: c.color }" />
              <template v-else><img v-if="pictures[`${part}/${c.id}`]" :src="pictures[`${part}/${c.id}`]" alt="" draggable="false"><i v-else /></template>
            </button>
          </div>
        </div>
      </div>
      <footer>
        <button @click="game.surpriseLook()">Surprise me</button>
        <button class="go" @click="game.closeMaker()">That's me!</button>
      </footer>
    </section>
  </div>
</template>

<style scoped>
#maker { position: fixed; inset: 0; display: grid; grid-template-columns: 1fr min(470px, 52vw); }
#stage { position: relative; cursor: grab; touch-action: none; }
#stage:active { cursor: grabbing; }
#spin { position: absolute; left: 0; right: 0; bottom: 22px; display: flex; justify-content: center; align-items: center; gap: 10px; }
#spin span { padding: 6px 14px 3px; border-radius: 15px; background: var(--ink); color: #fff; font-size: 15px; pointer-events: none; }
#spin button { display: grid; place-items: center; width: 48px; height: 48px; border-radius: 50%; background: #fff; }
#spin svg { width: 24px; height: 24px; fill: none; stroke: currentColor; stroke-width: 4; stroke-linecap: round; stroke-linejoin: round; }
section { display: flex; flex-direction: column; min-height: 0; margin: 16px 16px 16px 0; border-radius: 26px; background: #fff; overflow: hidden; }
h1 { padding: 20px 24px 12px; color: var(--red); font-size: 26px; }
nav { display: flex; gap: 4px; padding: 0 16px 12px; }
nav button { flex: 1; height: 44px; padding: 4px 4px 0; border-radius: 14px; background: #F3EAF1; }
nav button:hover { background: #E8D9E6; }
nav button[aria-pressed=true] { background: var(--plum); color: #fff; }
.choices { flex: 1; min-height: 0; padding: 4px 20px 18px; overflow-y: auto; }
h2 { margin: 12px 0 8px; font: 700 17px/1.2 Grandstander, sans-serif; }
.shapes { display: grid; grid-template-columns: repeat(auto-fill, minmax(76px, 1fr)); gap: 8px; }
.shapes button { padding: 0; aspect-ratio: 1; border-radius: 16px; background: #F3E4EC; overflow: hidden; }
.shapes img { display: block; width: 100%; height: 100%; }
.colors { display: flex; flex-wrap: wrap; gap: 6px; }
.colors button { width: 46px; height: 46px; padding: 5px; border-radius: 50%; }
.colors i { display: block; width: 100%; height: 100%; border-radius: 50%; box-shadow: inset 0 0 0 2px rgba(43, 27, 61, .16); }
.shapes button:hover, .colors button:hover { box-shadow: 0 0 0 3px #D9C3D6; }
.shapes button[aria-pressed=true], .colors button[aria-pressed=true] { box-shadow: 0 0 0 4px var(--plum); }
footer { display: flex; gap: 10px; padding: 12px 16px 16px; border-top: 2px solid #F3EAF1; }
footer button { flex: 1; height: 56px; padding: 4px 8px 0; border-radius: 28px; background: #F3EAF1; }
footer .go { flex: 1.5; background: var(--gold); font: 400 22px "Bagel Fat One", Grandstander, sans-serif; }
@media (max-height: 700px) { h1 { padding: 14px 24px 8px; font-size: 22px; } footer button { height: 48px; } }
</style>
