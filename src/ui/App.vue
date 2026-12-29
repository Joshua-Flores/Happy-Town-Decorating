<script setup lang="ts">
import CharacterMaker from './CharacterMaker.vue';
import DecorationTray from './DecorationTray.vue';
import GameMenu from './GameMenu.vue';
import HouseTray from './HouseTray.vue';
import ItemButtons from './ItemButtons.vue';
import LookPanel from './LookPanel.vue';
import PhotoCard from './PhotoCard.vue';
import PlaceHint from './PlaceHint.vue';
import SpeechBubble from './SpeechBubble.vue';
import TownButtons from './TownButtons.vue';
import WishList from './WishList.vue';
import { useGame } from './useGame';

const { state } = useGame();
const look = new URLSearchParams(location.search).has('look');
</script>

<template>
  <!-- Kept ready while you make your character, so its pictures have loaded by the time it shows. -->
  <div v-show="!state.makerOpen">
    <SpeechBubble />
    <TownButtons v-if="state.place === 'town'" />
    <div v-show="state.place === 'job'">
      <WishList />
      <DecorationTray />
    </div>
    <HouseTray v-if="state.place === 'home'" />
    <PlaceHint />
    <ItemButtons />
  </div>
  <CharacterMaker v-if="state.makerOpen" />
  <GameMenu />
  <PhotoCard />
  <LookPanel v-if="look" />
  <div id="fade" :class="{ on: state.faded }" aria-hidden="true" />
</template>
