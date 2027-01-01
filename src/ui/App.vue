<script setup lang="ts">
import BookCard from './BookCard.vue';
import BookReader from './BookReader.vue';
import BookShelf from './BookShelf.vue';
import CharacterMaker from './CharacterMaker.vue';
import DecorationTray from './DecorationTray.vue';
import DrawCard from './DrawCard.vue';
import FashionPanel from './FashionPanel.vue';
import FullScreenButton from './FullScreenButton.vue';
import GameMenu from './GameMenu.vue';
import HousePicker from './HousePicker.vue';
import HouseTray from './HouseTray.vue';
import ItemButtons from './ItemButtons.vue';
import LookPanel from './LookPanel.vue';
import MapCard from './MapCard.vue';
import NameCard from './NameCard.vue';
import PandaButtons from './PandaButtons.vue';
import PandaMaker from './PandaMaker.vue';
import PhotoCard from './PhotoCard.vue';
import PlaceHint from './PlaceHint.vue';
import ShopCard from './ShopCard.vue';
import ShopPicker from './ShopPicker.vue';
import SleepScreen from './SleepScreen.vue';
import SkateButtons from './SkateButtons.vue';
import SpeechBubble from './SpeechBubble.vue';
import TowerPanel from './TowerPanel.vue';
import TownButtons from './TownButtons.vue';
import TurnSideways from './TurnSideways.vue';
import WishList from './WishList.vue';
import ZamboniPanel from './ZamboniPanel.vue';
import ZooCard from './ZooCard.vue';
import { useGame } from './useGame';
import { useTaps } from './useTaps';

const { game, state } = useGame();
useTaps(game);
const look = new URLSearchParams(location.search).has('look');
</script>

<template>
  <!-- Kept ready while you make your character, so its pictures have loaded by the time it shows. -->
  <div v-show="!state.making && !state.lights && !state.sleeping && !state.eating && state.fashion?.step !== 'dress'">
    <SpeechBubble />
    <TownButtons v-if="state.place === 'town' || state.place === 'shop' || state.place === 'zoo' || state.place === 'office' || state.place === 'city' || state.place === 'bus' || state.place === 'fashion' || state.place === 'library'" :class="{ above: state.office?.decorating }" />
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
    <BookReader v-if="state.reading" :key="state.reading.book" />
    <BookCard v-else-if="state.shelf?.looking" :key="state.shelf.looking" :id="state.shelf.looking" />
    <BookShelf v-else-if="state.shelf" :key="state.shelf.of ?? ''" />
    <MapCard v-if="state.map" />
    <ZooCard v-if="state.animal" :key="state.animal" :id="state.animal" />
    <SkateButtons v-if="state.skating && !state.menuOpen && !state.faded" />
    <ZamboniPanel v-if="state.driving && !state.menuOpen && !state.map && !state.faded" />
    <PlaceHint />
    <ItemButtons />
    <PandaButtons />
  </div>
  <CharacterMaker v-if="state.making === 'you'" />
  <TowerPanel v-if="state.lights" />
  <FashionPanel v-if="state.fashion?.step === 'dress' && !state.menuOpen && !state.faded" />
  <PandaMaker v-if="state.making === 'panda'" />
  <FullScreenButton />
  <GameMenu />
  <PhotoCard />
  <TurnSideways />
  <LookPanel v-if="look" />
  <SleepScreen />
  <div v-if="state.eating" class="words" role="status">{{ state.eating.drink ? 'Drinking' : 'Eating' }}: {{ state.eating.name }}</div>
  <div id="fade" :class="{ on: state.faded }" aria-hidden="true" />
</template>

<style scoped>
.words { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
</style>
