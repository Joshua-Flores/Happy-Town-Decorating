<script setup lang="ts">
import { onMounted, onScopeDispose, ref, useTemplateRef, watch } from 'vue';

// The game is made for a wide screen. On a phone or a tablet that is upright, this asks to turn it. She can also play on like this.
const upright = matchMedia('(pointer: coarse) and (orientation: portrait)'), show = ref(false), dialog = useTemplateRef('dialog');
let asked = false;
const look = () => { show.value = upright.matches && !asked; };
function playOn() { asked = true; look(); }
watch(dialog, (d) => { d?.showModal(); d?.focus(); }); // a real dialog, so it also covers the picker and the cards
onMounted(look);
upright.addEventListener('change', look);
onScopeDispose(() => upright.removeEventListener('change', look));
</script>

<template>
  <dialog v-if="show" id="sideways" ref="dialog" aria-labelledby="sideways-title" tabindex="-1" @cancel.prevent="playOn">
    <div class="box">
      <svg viewBox="0 0 200 200" aria-hidden="true">
        <path class="arrow" d="M158 46A78 78 0 0 1 178 100M178 100L166 88M178 100L189 87M42 154A78 78 0 0 1 22 100M22 100L11 113M22 100L34 112" />
        <g class="phone"><rect x="63" y="34" width="74" height="132" rx="15" /><rect class="screen" x="71" y="44" width="58" height="112" rx="7" /><path class="lantern" d="M100 72V82M100 118V128" /><ellipse class="lantern" cx="100" cy="100" rx="17" ry="18" /></g>
      </svg>
      <h2 id="sideways-title">Turn it sideways!</h2>
      <p>The town is wide, so you can see much more of it that way.</p>
      <p class="help">It doesn’t turn? Ask a grown-up to switch off the rotation lock.</p>
      <button @click="playOn">Play like this</button>
    </div>
  </dialog>
</template>

<style scoped>
#sideways { position: fixed; inset: 0; width: 100%; height: 100%; max-width: none; max-height: none; margin: 0; padding: 0; border: 0; background: var(--plum); color: #fff; font: inherit; font-size: 20px; outline: none; overflow: auto; }
.box { display: grid; justify-items: center; align-content: center; gap: 14px; min-height: 100%; padding: 28px; text-align: center; }
svg { width: min(230px, 60vw); }
.arrow { fill: none; stroke: #9A7BB5; stroke-width: 7; stroke-linecap: round; stroke-linejoin: round; }
.phone { transform: rotate(90deg); transform-origin: 100px 100px; animation: turn 3s ease-in-out infinite; }
rect { fill: #fff; }
.screen { fill: #F2A97E; }
.lantern { fill: var(--red); stroke: var(--gold); stroke-width: 5; stroke-linecap: round; }
h2 { font-size: 32px; color: var(--gold); }
p { max-width: 20em; margin: 0; }
.help { font-size: 16px; color: #D9C8E4; }
button { min-height: 48px; margin-top: 10px; padding: 4px 18px 0; text-decoration: underline; }
@keyframes turn { 0%, 15% { transform: rotate(0); } 50%, 85% { transform: rotate(90deg); } 100% { transform: rotate(90deg); opacity: 1; } }
</style>
