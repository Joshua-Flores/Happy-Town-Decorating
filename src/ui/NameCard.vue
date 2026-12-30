<script setup lang="ts">
import { onMounted, ref, useTemplateRef } from 'vue';
import { useGame } from './useGame';

const { game, state } = useGame();
const dialog = useTemplateRef('dialog'), field = useTemplateRef('field'), name = ref(state.value.office?.owner ?? '');
onMounted(() => { dialog.value?.show(); field.value?.focus(); });
</script>

<template>
  <!-- Not a modal one, so she still sees what the boss is saying. -->
  <dialog id="doorname" ref="dialog" aria-labelledby="doorname-title" @keydown.esc="game.nameOffice(null)" @keydown.stop>
    <form @submit.prevent="game.nameOffice(name)">
      <h2 id="doorname-title"><label for="owner">The name on your door</label></h2>
      <input id="owner" ref="field" v-model="name" maxlength="14" autocomplete="off" spellcheck="false" placeholder="Type a name">
      <p>{{ name.trim() || 'Your name' }}’s office</p>
      <div>
        <button type="submit" class="go" :disabled="!name.trim()">Put it up!</button>
        <button type="button" @click="game.nameOffice(null)">Not now</button>
      </div>
    </form>
  </dialog>
</template>

<style scoped>
#doorname { position: fixed; inset: auto 0 26px; width: min(400px, calc(100vw - 32px)); margin: 0 auto; padding: 20px 24px; border: 0; border-radius: 26px; background: var(--plum); color: #fff; font: inherit; text-align: center; }
h2 { font-size: 24px; }
input { width: 100%; height: 54px; margin-top: 12px; padding: 4px 16px 0; border: 0; border-radius: 16px; background: #fff; color: var(--ink); font: inherit; font-size: 22px; text-align: center; }
input:focus-visible { outline: 4px solid #7FE3D0; outline-offset: 2px; }
p { margin: 12px 0; padding: 9px 12px 5px; border: 3px solid var(--gold); border-radius: 8px; background: #FFF3DE; color: var(--ink); font: 400 24px "Bagel Fat One", Grandstander, sans-serif; overflow-wrap: anywhere; }
div { display: flex; justify-content: center; gap: 10px; }
button { min-height: 50px; padding: 4px 24px 0; border-radius: 25px; background: #fff; color: var(--ink); font-size: 18px; }
.go { background: var(--gold); }
.go:disabled { opacity: .5; cursor: default; }
</style>
