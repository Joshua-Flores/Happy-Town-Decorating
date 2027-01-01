<script setup lang="ts">
import { computed, nextTick, onMounted, ref, useTemplateRef, watch } from 'vue';
import { townMap } from '../data/maps';
import { touch } from '../device';
import { useGame } from './useGame';
import { forTouch } from './words';

const { game, state } = useGame();
const go = useTemplateRef('go'), started = ref(new Set<string>()); // which of them you have played already
/** Her two homes count as two places. */
const here = computed(() => (state.value.driving ? 'zamboni' : state.value.skating ? 'rink' : state.value.place === 'home' ? state.value.home : state.value.place)), penthouse = computed(() => here.value === 'penthouse');
const again = computed(() => started.value.has(here.value));
const back = computed(() => (penthouse.value || state.value.skating || state.value.driving || state.value.place === 'fashion' || state.value.place === 'library' ? 'the city' : state.value.place === 'city' ? 'Happy Town' : 'town'));
const decorating = computed(() => state.value.place === 'job' || state.value.place === 'home' || !!state.value.office?.decorating);
/** She has a map, and is somewhere it shows. */
const mapped = computed(() => state.value.owned.includes(townMap.id) && (state.value.place === 'town' || state.value.place === 'city'));
/** Where she can take a library book and read, while she has one. */
const books = computed(() => state.value.borrowed.length > 0 && !state.value.driving && !state.value.skating && ['town', 'city', 'home', 'library'].includes(state.value.place));
/** What to press, and what it does. A phone has no keys, so there it is all dragging and tapping. */
const help = computed((): [string[], string][] => {
  const { place, office, shop } = state.value, outside = place === 'town' || place === 'job' || place === 'zoo' || place === 'city', boss = office?.boss, click = touch ? ['Tap'] : ['Click'];
  const act = (withKey: string, withFinger: string): [string[], string] => (touch ? [['Tap'], withFinger] : [['E'], withKey]);
  const rows: [string[], string][] = [[['Drag'], 'Look around'], touch ? [['Tap'], outside ? 'The ground, to walk there' : 'The floor, to walk there'] : [['W', 'A', 'S', 'D'], 'Walk, or click the ground']];
  if (state.value.driving) return [rows[0], touch ? [['Tap'], 'The ice, to drive there'] : [['W', 'A', 'S', 'D'], 'Drive, or click the ice'], [['White'], 'Dirty ice in the little picture. Blue is clean'], act('Stop driving', '“Stop driving”, to get off')];
  if (state.value.skating) {
    const ice: [string[], string][] = [rows[0], touch ? [['Tap'], 'The ice, to glide there'] : [['W', 'A', 'S', 'D'], 'Skate, or click the ice']];
    return [...ice, touch ? [['Tap'], 'A trick, to do it'] : [['1', '–', '8'], 'Tricks. Space is a jump'], act('Leave the ice', '“Leave the ice”, to stop')];
  }
  if (place === 'fashion') return [[click, 'A model’s name, to dress her'], [click, 'Clothes and colors, to try them on'], [['Drag'], 'The model, to turn her around']];
  if (place === 'library') return [...rows, [click, 'A book, to read it or take it home'], [click, 'The “Returns” box, to bring a book back'], act('Talk to Ms. Okafor, the librarian', 'Ms. Okafor, the librarian, to talk')];
  if (place === 'bus') return [rows[0], act('Skip the ride', '“Skip the ride”, to be there right away')];
  if (decorating.value) {
    rows.push([click, forTouch(`Choose ${place === 'job' ? 'a decoration' : 'something'}, then click where it goes`)]);
    if (place === 'home') rows.push(act('See all the things you can add', '“All things”, to see everything you can add'));
    if (place === 'home') rows.push([click, '“Sleep” on a bed, to sleep until the morning'], [click, '“Eat” or “Drink” on food, to have some']);
    if (office) rows.push(act(`Talk to ${boss} when he is close`, `${boss}, to talk when he is close`));
    rows.push([click, `Something ${place === 'home' ? (penthouse.value ? 'in your penthouse' : 'in your house') : office ? 'in your office' : 'on the street'}, to move, turn or delete it`]);
  } else if (place === 'shop') rows.push([click, 'Something you like, to see it up close'], act(`Talk to ${shop?.keeper}, and see everything`, `${shop?.keeper}, to talk and see everything`));
  else if (office) rows.push(act(`Talk to ${boss} when you are close to him`, `${boss}, to talk when you are close to him`));
  else if (place === 'zoo') {
    if (!touch) rows.push([['E'], 'Learn about the animals when you are at their fence']);
    rows.push([click, 'An animal, a sign or a person, to find out more']);
  } else {
    if (!touch) rows.push([['Shift'], 'Hold it to run']);
    rows.push([click, 'A person or a door, to talk or go in']);
    if (mapped.value) rows.push(act('Open your map', '“Map”, to go somewhere right away').map((v, i) => (i === 0 && !touch ? ['M'] : v)) as [string[], string]);
  }
  return rows;
});
const focus = () => void nextTick(() => go.value?.focus());
onMounted(focus);
watch(() => state.value.menuOpen, (open) => { if (open) focus(); });
function play() { started.value.add(here.value); game.closeMenu(); }
function clear() { game.clearStreet(); game.closeMenu(); }
</script>

<template>
  <div v-if="!state.menuOpen && !state.making && !state.lights && !state.sleeping && !state.eating && !state.talk && !state.photo && !state.map && !state.reading && !state.shelf" id="corner">
    <button @click="game.openMenu()">Menu</button>
    <button v-if="mapped" aria-haspopup="dialog" @click="game.openMap()">Map</button>
    <button v-if="state.place !== 'town' && state.place !== 'bus'" @click="game.leave()"><span :class="{ roomy: state.place === 'city' }">Back to </span>{{ back }}</button>
    <button v-if="books" aria-haspopup="dialog" @click="game.showBooks('mine')">My books</button>
    <button v-if="state.night !== null && (state.place === 'city' || penthouse)" class="night" :aria-label="state.night ? 'Make it day' : 'Make it night'" :title="state.night ? 'Make it day' : 'Make it night'" @click="game.setNight(!state.night)"><svg viewBox="0 0 24 24" aria-hidden="true"><path v-if="state.night" d="M12 7A5 5 0 1 1 12 17A5 5 0 1 1 12 7M12 1.5V3.5M12 20.5V22.5M1.5 12H3.5M20.5 12H22.5M4.6 4.6L6 6M18 18L19.4 19.4M4.6 19.4L6 18M18 6L19.4 4.6" /><path v-else d="M20 14.5A8.5 8.5 0 1 1 10 4A7 7 0 0 0 20 14.5Z" /></svg></button>
    <p v-if="!decorating" class="money"><span>You have </span>${{ state.money }}</p>
  </div>
  <div v-else-if="state.menuOpen" id="menu" @keydown.esc="play">
    <section role="dialog" aria-modal="true" aria-labelledby="how">
      <h2 id="how">{{ decorating ? 'How to decorate' : 'How to play' }}</h2>
      <dl>
        <template v-for="[keys, what] in help" :key="what"><dt><kbd v-for="k in keys" :key="k">{{ k }}</kbd></dt><dd>{{ what }}</dd></template>
      </dl>
      <button ref="go" class="go" @click="play">{{ decorating ? (again ? 'Keep decorating' : 'Start decorating') : state.place === 'shop' ? 'Keep shopping' : state.place === 'fashion' ? 'Keep going' : state.place === 'library' ? 'Keep looking' : state.driving ? 'Keep driving' : state.skating ? 'Keep skating' : state.place === 'bus' ? 'Keep riding' : again ? 'Keep exploring' : 'Start exploring' }}</button>
      <div class="more">
        <button @click="game.openMaker()">Change your character</button>
        <button :aria-pressed="!state.soundOn" @click="game.toggleSound()">{{ state.soundOn ? 'Sound on' : 'Sound off' }}</button>
        <button v-if="again && state.place === 'job'" @click="clear">Clear the street</button>
      </div>
    </section>
  </div>
</template>
