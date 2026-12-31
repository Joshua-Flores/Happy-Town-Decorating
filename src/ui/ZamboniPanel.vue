<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, useTemplateRef, watch } from 'vue';
import { zamboniJob } from '../data/zamboni';
import { useGame } from './useGame';

/** What she has to do now, and a little picture of the ice from above that shows where it is still dirty. */
const { game, state } = useGame();
const paper = useTemplateRef('paper'), first = useTemplateRef('first');
/** Room around the ice for the spot where the Zamboni is parked, in squares, and how many pixels a square is. */
const ROOM = 9, BIG = 3, COLORS = ['', '#FFFFFF', '#4FB3E8'].map((c) => c && [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)));
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
let timer = 0;
const small = document.createElement('canvas');

function draw() {
  const canvas = paper.value, now = game.ice;
  if (!canvas || !now) return;
  const { cells, wide, deep, at, facing, home, last } = now, pen = small.getContext('2d')!, x = canvas.getContext('2d')!;
  if (small.width !== wide || small.height !== deep) { small.width = wide; small.height = deep; }
  const dots = pen.createImageData(wide, deep);
  cells.forEach((c, i) => { const rgb = COLORS[c]; if (rgb) dots.data.set([...(rgb as number[]), 255], i * 4); });
  pen.putImageData(dots, 0, 0);
  const w = (wide + ROOM * 2) * BIG, h = (deep + ROOM * 2) * BIG, spot = ([a, b]: readonly [number, number]): [number, number] => [(a * wide + ROOM) * BIG, (b * deep + ROOM) * BIG];
  if (canvas.width !== w) { canvas.width = w; canvas.height = h; }
  x.clearRect(0, 0, w, h);
  x.fillStyle = '#FFC83D'; x.beginPath(); x.arc(...spot(home), 15, 0, 7); x.fill();
  x.save(); x.shadowColor = '#8C7AA6'; x.shadowBlur = 3; x.drawImage(small, ROOM * BIG, ROOM * BIG, wide * BIG, deep * BIG); x.restore();
  // Only a few spots are left: a ring around the closest one.
  if (last) { const r = 20 + (still ? 0 : Math.sin(performance.now() / 180) * 5); for (const [wideLine, color] of [[11, '#2B1B3D'], [6, '#FFC83D']] as const) { x.strokeStyle = color; x.lineWidth = wideLine; x.beginPath(); x.arc(...spot(last), r, 0, 7); x.stroke(); } }
  x.save(); x.translate(...spot(at)); x.rotate(Math.PI - facing);
  x.fillStyle = '#C4202A'; x.strokeStyle = '#fff'; x.lineWidth = 4; x.lineJoin = 'round'; x.beginPath(); x.moveTo(0, -17); x.lineTo(12, 13); x.lineTo(0, 7); x.lineTo(-12, 13); x.closePath(); x.stroke(); x.fill(); x.restore();
}
onMounted(() => { draw(); timer = window.setInterval(draw, 100); });
onBeforeUnmount(() => clearInterval(timer));
watch(() => state.value.driving?.step, (s) => { if (s === 'paid') void nextTick(() => first.value?.focus({ focusVisible: false } as FocusOptions)); });
</script>

<template>
  <template v-if="state.driving">
    <section v-if="state.driving.step === 'paid'" id="paid" role="dialog" aria-labelledby="paid-title" @keydown.esc="game.endDrive(false)">
      <h2 id="paid-title">{{ zamboniJob.says.paid }}</h2>
      <p>You earned <b>${{ zamboniJob.pay }}</b></p>
      <div><button ref="first" @click="game.endDrive(true)">Skate on it</button><button @click="game.endDrive(false)">Hop off</button></div>
    </section>
    <section v-else id="drive" aria-label="Your job">
      <canvas ref="paper" role="img" aria-label="The ice from above. White is dirty, and blue is clean." />
      <div>
        <p aria-live="polite">{{ zamboniJob.says[state.driving.step] }}</p>
        <div class="bar" role="progressbar" aria-label="Clean ice" aria-valuemin="0" aria-valuemax="100" :aria-valuenow="state.driving.clean"><i :style="{ width: `${state.driving.clean}%` }" /></div>
        <p class="much"><span>{{ state.driving.clean }}%</span><span>Earn ${{ zamboniJob.pay }}</span></p>
      </div>
    </section>
  </template>
</template>

<style scoped>
#drive { position: fixed; right: max(20px, var(--notch-r)); top: max(20px, var(--notch-t)); display: flex; align-items: center; gap: 12px; padding: 10px 18px 10px 10px; border-radius: 22px; background: #fff; box-shadow: 0 5px 0 rgba(43, 27, 61, .35); pointer-events: none; }
#drive canvas { display: block; width: 158px; height: 78px; border-radius: 14px; background: #CDBFDD; }
#drive > div { width: 186px; }
#drive p { margin: 0; font-size: 18px; line-height: 1.15; }
.bar { height: 12px; margin: 7px 0 5px; border-radius: 6px; background: #E7DCEB; overflow: hidden; }
.bar i { display: block; height: 100%; border-radius: 6px; background: #4FB3E8; transition: width .2s; }
#drive .much { display: flex; justify-content: space-between; font-size: 15px; }
#paid { position: fixed; left: 50%; bottom: calc(26px + var(--notch-b)); transform: translateX(-50%); padding: 20px 26px 22px; border-radius: 26px; background: var(--plum); color: #fff; text-align: center; box-shadow: 0 5px 0 rgba(43, 27, 61, .35); }
#paid h2 { margin: 0; font-size: 26px; }
#paid p { margin: 4px 0 14px; font-size: 20px; }
#paid b { color: var(--gold); }
#paid div { display: flex; justify-content: center; gap: 10px; }
#paid button { height: 48px; padding: 4px 22px 0; border-radius: 24px; background: #fff; color: var(--ink); white-space: nowrap; }
#paid button:first-child { background: var(--gold); }
@media (max-width: 960px) { #drive { gap: 8px; padding: 7px 12px 7px 7px; border-radius: 18px; } #drive canvas { width: 118px; height: 58px; } #drive > div { width: 146px; } #drive p { font-size: 15px; } .bar { height: 9px; margin: 5px 0 3px; } #drive .much { font-size: 13px; } }
@media (max-width: 600px) { #drive { right: auto; left: 50%; top: calc(max(10px, var(--notch-t)) + 104px); transform: translateX(-50%); } }
</style>
