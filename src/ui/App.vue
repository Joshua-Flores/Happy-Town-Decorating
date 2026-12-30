<script setup lang="ts">
import CharacterMaker from './CharacterMaker.vue';
import DecorationTray from './DecorationTray.vue';
import DrawCard from './DrawCard.vue';
import FullScreenButton from './FullScreenButton.vue';
import GameMenu from './GameMenu.vue';
import HousePicker from './HousePicker.vue';
import HouseTray from './HouseTray.vue';
import ItemButtons from './ItemButtons.vue';
import LookPanel from './LookPanel.vue';
import NameCard from './NameCard.vue';
import PandaButtons from './PandaButtons.vue';
import PandaMaker from './PandaMaker.vue';
import PhotoCard from './PhotoCard.vue';
import PlaceHint from './PlaceHint.vue';
import ShopCard from './ShopCard.vue';
import ShopPicker from './ShopPicker.vue';
import SpeechBubble from './SpeechBubble.vue';
import TownButtons from './TownButtons.vue';
import TurnSideways from './TurnSideways.vue';
import WishList from './WishList.vue';
import ZooCard from './ZooCard.vue';
import { useGame } from './useGame';
import { useTaps } from './useTaps';

const { game, state } = useGame();
useTaps(game);
const look = new URLSearchParams(location.search).has('look');
</script>

<template>
  <!-- Kept ready while you make your character, so its pictures have loaded by the time it shows. -->
  <div v-show="!state.making">
    <SpeechBubble />
    <TownButtons v-if="state.place === 'town' || state.place === 'shop' || state.place === 'zoo' || state.place === 'office'" :class="{ above: state.office?.decorating }" />
    <WishList v-show="state.place === 'job' || state.office?.theme" />
    <DecorationTray v-show="state.place === 'job'" />
    <HouseTray v-if="state.place === 'home' || (state.office?.decorating && !state.talk)" />
    <NameCard v-if="state.office?.naming" />
    <DrawCard v-if="state.drawing" />
    <HousePicker v-if="state.picking" />
    <template v-if="state.shop">
      <ShopCard v-if="state.shop.looking" :key="state.shop.looking" :id="state.shop.looking" />
      <ShopPicker v-else-if="state.shop.browsing" />
    </template>
    <ZooCard v-if="state.animal" :key="state.animal" :id="state.animal" />
    <PlaceHint />
    <ItemButtons />
    <PandaButtons />
  </div>
  <CharacterMaker v-if="state.making === 'you'" />
  <PandaMaker v-if="state.making === 'panda'" />
  <FullScreenButton />
  <GameMenu />
  <PhotoCard />
  <TurnSideways />
  <LookPanel v-if="look" />
  <div id="fade" :class="{ on: state.faded }" aria-hidden="true" />
</template>
