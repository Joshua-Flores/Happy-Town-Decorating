<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, useTemplateRef, watch } from 'vue';
import { city } from '../data/city';
import { MAPS } from '../data/maps';
import { town } from '../data/town';
import { layoutOf, paintMap } from '../models/mapPicture';
import { PICTURES } from '../models/labels';
import { useGame } from './useGame';

/** The unfolded map: where she is, and a pin on every place she can go straight to. */
const { game, state } = useGame();
const { world: id, at, facing } = state.value.map!;
const world = id === city.id ? city : town, map = MAPS[id];
const dialog = useTemplateRef('dialog'), paper = useTemplateRef('paper'), face = ref('');
const room = ref(measure());
/** What the window leaves for the paper, inside its white edge. */
function measure() { const css = getComputedStyle(document.documentElement), n = (k: string) => parseFloat(css.getPropertyValue(`--notch-${k}`)) || 0, small = innerHeight < 480 || innerWidth < 480; return { wide: innerWidth - (small ? 28 : 76) - 2 * Math.max(n('l'), n('r')), high: innerHeight - (small ? 24 : 96) - n('t') - n('b'), small }; }
const layout = computed(() => layoutOf(map, room.value));
const you = computed(() => { const [x, y] = layout.value.to(at); return { x, y, way: layout.value.way(facing) }; });
/** The front ones over the ones behind them. */
const pins = computed(() => map.spots.map((s) => { const [x, y] = layout.value.to(s.pin); return { ...s, x, y }; }).sort((a, b) => a.y - b.y));

const paint = () => { if (paper.value) paintMap(paper.value, world, map, layout.value, Math.min(2, devicePixelRatio || 1)); };
const draw = (picture: keyof typeof PICTURES) => (el: unknown) => { if (!(el instanceof HTMLCanvasElement) || el.dataset.drawn) return; el.dataset.drawn = 'yes'; el.width = el.height = 96; const x = el.getContext('2d')!; x.scale(0.96, 0.96); PICTURES[picture](x); };
const resize = () => { room.value = measure(); };
watch(layout, paint, { flush: 'post' });
onMounted(() => { dialog.value?.showModal(); dialog.value?.focus(); paint(); addEventListener('resize', resize); game.pictures([{ key: 'map', look: state.value.look, crop: 'face' }], (_, src) => { face.value = src; }); });
onBeforeUnmount(() => removeEventListener('resize', resize));
</script>

<template>
  <dialog id="map" ref="dialog" tabindex="-1" aria-labelledby="map-name" :class="{ small: room.small }" @cancel.prevent="game.closeMap()" @click.self="game.closeMap()" @keydown.m="!$event.repeat && game.closeMap()">
    <div class="sheet">
      <div class="land" :style="{ width: `${layout.wide}px`, height: `${layout.high}px` }">
        <canvas ref="paper" aria-hidden="true" />
        <button v-for="p in pins" :key="p.name" class="pin" :style="{ left: `${p.x}px`, top: `${p.y}px` }" :aria-label="`Go to ${p.name}`" @click="game.travel(p.name)">
          <span class="drop"><canvas :ref="draw(p.picture)" /></span>
        </button>
        <div class="you" role="img" aria-label="You are here" :style="{ left: `${you.x}px`, top: `${you.y}px` }">
          <i :style="{ transform: `rotate(${you.way}rad)` }" /><span><img v-if="face" :src="face" alt="" draggable="false"></span>
        </div>
        <!-- On top of everything, so that every name can be read. -->
        <span v-for="p in pins" :key="p.name" class="name" aria-hidden="true" :style="{ left: `${p.x}px`, top: `${p.y}px` }" @click="game.travel(p.name)">{{ p.name }}</span>
      </div>
      <h2 id="map-name">{{ world.name }}</h2>
      <button class="shut" aria-label="Close the map" title="Close the map" @click="game.closeMap()"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6L18 18M18 6L6 18" /></svg></button>
    </div>
  </dialog>
</template>

<style scoped>
#map { width: fit-content; max-width: none; max-height: none; margin: auto; padding: 0; border: 0; background: none; color: var(--ink); overflow: visible; outline: none; font: inherit; }
#map::backdrop { background: rgba(43, 27, 61, .55); }
.sheet { position: relative; padding: 16px; background: #fff; box-shadow: 9px 10px 0 rgba(43, 27, 61, .35); animation: unfold .22s ease-out; }
@keyframes unfold { from { transform: scaleX(.3); opacity: 0; } }
.land { position: relative; }
.land > canvas { display: block; width: 100%; height: 100%; }
h2 { position: absolute; left: 0; bottom: 0; padding: 12px 24px 14px 20px; border-radius: 0 20px 0 0; background: #fff; color: var(--red); font-size: 30px; pointer-events: none; }
.pin { position: absolute; display: grid; justify-items: center; width: 60px; margin-left: -30px; padding: 0; transform: translateY(-68px); }
.pin:hover, .pin:focus-visible { z-index: 2; }
.pin:focus-visible { outline: none; }
.drop { position: relative; display: grid; place-items: center; width: 58px; height: 58px; border: 4px solid var(--plum); border-radius: 50%; background: #fff; transition: transform .12s; transform-origin: 50% 68px; }
.drop::after { content: ""; position: absolute; left: 50%; top: calc(100% + 2px); margin-left: -9px; border: 9px solid transparent; border-top: 11px solid var(--plum); border-bottom: 0; }
.drop canvas { width: 34px; height: 34px; }
.pin:hover .drop, .pin:focus-visible .drop { transform: scale(1.14); background: var(--gold); }
.pin:focus-visible .drop { box-shadow: 0 0 0 4px #7FE3D0; }
.name { position: absolute; z-index: 3; transform: translate(-50%, 4px); cursor: pointer; padding: 4px 10px 1px; border-radius: 12px; background: var(--plum); color: #fff; font-size: 15px; line-height: 1.2; white-space: nowrap; }
.you { position: absolute; z-index: 1; width: 0; height: 0; pointer-events: none; }
.you span { position: absolute; left: -24px; top: -24px; display: block; width: 48px; height: 48px; border: 4px solid var(--red); border-radius: 50%; background: #FFE9B8; overflow: hidden; }
.you img { display: block; width: 100%; height: 100%; object-fit: cover; }
.you i { position: absolute; left: -36px; top: -36px; width: 72px; height: 72px; }
.you i::before { content: ""; position: absolute; left: 50%; top: 0; margin-left: -11px; border: 11px solid transparent; border-bottom: 14px solid var(--red); border-top: 0; }
.you::before { content: ""; position: absolute; left: -24px; top: -24px; width: 48px; height: 48px; border-radius: 50%; background: var(--red); animation: here 1.8s ease-out infinite; }
@keyframes here { from { transform: scale(1); opacity: .55; } to { transform: scale(2.1); opacity: 0; } }
.shut { position: absolute; right: -14px; bottom: -14px; display: grid; place-items: center; width: 64px; height: 64px; padding: 0; border: 5px solid var(--plum); border-radius: 50%; background: #fff; }
.shut:hover { background: var(--gold); }
.shut svg { width: 32px; height: 32px; fill: none; stroke: var(--plum); stroke-width: 4; stroke-linecap: round; }
.small .sheet { padding: 6px; }
.small h2 { padding: 7px 16px 6px 10px; font-size: 20px; border-radius: 0 14px 0 0; }
.small .pin { width: 44px; margin-left: -22px; transform: translateY(-50px); }
.small .drop { width: 44px; height: 44px; border-width: 3px; transform-origin: 50% 50px; }
.small .drop::after { margin-left: -6px; border-width: 6px; border-top-width: 7px; border-bottom: 0; }
.small .drop canvas { width: 25px; height: 25px; }
.small .name { padding: 3px 6px 0; font-size: 11.5px; border-radius: 9px; }
.small .you span, .small .you::before { left: -17px; top: -17px; width: 34px; height: 34px; border-width: 3px; }
.small .you i { left: -26px; top: -26px; width: 52px; height: 52px; }
.small .you i::before { margin-left: -8px; border-width: 8px; border-bottom-width: 10px; border-top: 0; }
.small .shut { right: 0; bottom: 0; width: 48px; height: 48px; border-width: 4px; }
</style>
