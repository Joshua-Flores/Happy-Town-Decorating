<script setup lang="ts">
import { computed, nextTick, onMounted, ref, useTemplateRef, watch } from 'vue';
import { touch } from '../device';
import { useGame } from './useGame';
import { forTouch } from './words';

const { game, state } = useGame();
const go = useTemplateRef('go'), started = ref({ town: false, job: false, home: false, shop: false, zoo: false, office: false }); // which of them you have played already
const again = computed(() => started.value[state.value.place]);
const decorating = computed(() => state.value.place === 'job' || state.value.place === 'home' || !!state.value.office?.decorating);
/** What to press, and what it does. A phone has no keys, so there it is all dragging and tapping. */
const help = computed((): [string[], string][] => {
  const { place, office, shop } = state.value, boss = office?.boss, click = touch ? ['Tap'] : ['Click'];
  const act = (withKey: string, withFinger: string): [string[], string] => (touch ? [['Tap'], withFinger] : [['E'], withKey]);
  const rows: [string[], string][] = [[['Drag'], 'Look around'], touch ? [['Tap'], place === 'town' || place === 'job' || place === 'zoo' ? 'The ground, to walk there' : 'The floor, to walk there'] : [['W', 'A', 'S', 'D'], 'Walk, or click the ground']];
  if (decorating.value) {
    rows.push([click, forTouch(`Choose ${place === 'job' ? 'a decoration' : 'something'}, then click where it goes`)]);
    if (place === 'home') rows.push(act('See all the things you can add', '“All things”, to see everything you can add'));
    if (office) rows.push(act(`Talk to ${boss} when he is close`, `${boss}, to talk when he is close`));
    rows.push([click, `Something ${place === 'home' ? 'in your house' : office ? 'in your office' : 'on the street'}, to move, turn or delete it`]);
  } else if (place === 'shop') rows.push([click, 'Something you like, to see it up close'], act(`Talk to ${shop?.keeper}, and see everything`, `${shop?.keeper}, to talk and see everything`));
  else if (office) rows.push(act(`Talk to ${boss} when you are close to him`, `${boss}, to talk when you are close to him`));
  else if (place === 'zoo') {
    if (!touch) rows.push([['E'], 'Learn about the animals when you are at their fence']);
    rows.push([click, 'An animal, a sign or a person, to find out more']);
  } else {
    if (!touch) rows.push([['Shift'], 'Hold it to run']);
    rows.push([click, 'A person or a door, to talk or go in']);
  }
  return rows;
});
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
        <template v-for="[keys, what] in help" :key="what"><dt><kbd v-for="k in keys" :key="k">{{ k }}</kbd></dt><dd>{{ what }}</dd></template>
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
