<script setup lang="ts">
import { computed, nextTick, onMounted, ref, useTemplateRef, watch } from 'vue';
import { useGame } from './useGame';

const { game, state } = useGame();
const go = useTemplateRef('go'), started = ref({ town: false, job: false, home: false, shop: false, zoo: false, office: false }); // which of them you have played already
const again = computed(() => started.value[state.value.place]);
const decorating = computed(() => state.value.place === 'job' || state.value.place === 'home' || !!state.value.office?.decorating);
const focus = () => void nextTick(() => go.value?.focus());
onMounted(focus);
watch(() => state.value.menuOpen, (open) => { if (open) focus(); });
function play() { started.value[state.value.place] = true; game.closeMenu(); }
function clear() { game.clearStreet(); game.closeMenu(); }
</script>

<template>
  <div v-if="!state.menuOpen && !state.making && !state.talk && !state.photo" id="corner">
    <button @click="game.openMenu()">Menu</button>
    <button v-if="state.place !== 'town'" @click="game.leave()">Back to town</button>
    <p v-if="!decorating" class="money"><span>You have </span>${{ state.money }}</p>
  </div>
  <div v-else-if="state.menuOpen" id="menu" @keydown.esc="play">
    <section role="dialog" aria-modal="true" aria-labelledby="how">
      <h2 id="how">{{ decorating ? 'How to decorate' : 'How to play' }}</h2>
      <dl>
        <dt><kbd>Drag</kbd></dt><dd>Look around</dd>
        <dt><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd></dt><dd>Walk, or click the ground</dd>
        <template v-if="decorating">
          <dt><kbd>Click</kbd></dt><dd>Choose {{ state.place === 'job' ? 'a decoration' : 'something' }}, then click where it goes</dd>
          <template v-if="state.place === 'home'"><dt><kbd>E</kbd></dt><dd>See all the things you can add</dd></template>
          <template v-if="state.office"><dt><kbd>E</kbd></dt><dd>Talk to {{ state.office.boss }} when he is close</dd></template>
          <dt><kbd>Click</kbd></dt><dd>Something {{ state.place === 'home' ? 'in your house' : state.office ? 'in your office' : 'on the street' }}, to move, turn or delete it</dd>
        </template>
        <template v-else-if="state.place === 'shop'">
          <dt><kbd>Click</kbd></dt><dd>Something you like, to see it up close</dd>
          <dt><kbd>E</kbd></dt><dd>Talk to {{ state.shop?.keeper }}, and see everything</dd>
        </template>
        <template v-else-if="state.office">
          <dt><kbd>E</kbd></dt><dd>Talk to {{ state.office.boss }} when you are close to him</dd>
        </template>
        <template v-else-if="state.place === 'zoo'">
          <dt><kbd>E</kbd></dt><dd>Learn about the animals when you are at their fence</dd>
          <dt><kbd>Click</kbd></dt><dd>An animal, a sign or a person, to find out more</dd>
        </template>
        <template v-else>
          <dt><kbd>Shift</kbd></dt><dd>Hold it to run</dd>
          <dt><kbd>Click</kbd></dt><dd>A person or a door, to talk or go in</dd>
        </template>
      </dl>
      <button ref="go" class="go" @click="play">{{ decorating ? (again ? 'Keep decorating' : 'Start decorating') : state.place === 'shop' ? 'Keep shopping' : again ? 'Keep exploring' : 'Start exploring' }}</button>
      <div class="more">
        <button @click="game.openMaker()">Change your character</button>
        <button :aria-pressed="!state.soundOn" @click="game.toggleSound()">{{ state.soundOn ? 'Sound on' : 'Sound off' }}</button>
        <button v-if="again && state.place === 'job'" @click="clear">Clear the street</button>
      </div>
    </section>
  </div>
</template>
