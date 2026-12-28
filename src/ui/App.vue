<script setup lang="ts">
import DecorationTray from './DecorationTray.vue';
import GameMenu from './GameMenu.vue';
import ItemButtons from './ItemButtons.vue';
import LookPanel from './LookPanel.vue';
import PhotoCard from './PhotoCard.vue';
import SpeechBubble from './SpeechBubble.vue';
import WishList from './WishList.vue';

const look = new URLSearchParams(location.search).has('look');
</script>

<template>
  <SpeechBubble />
  <WishList />
  <DecorationTray />
  <ItemButtons />
  <GameMenu />
  <PhotoCard />
  <LookPanel v-if="look" />
</template>
