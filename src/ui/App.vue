<script setup lang="ts">
import DecorationTray from './DecorationTray.vue';
import HappyMeter from './HappyMeter.vue';
import HelpCard from './HelpCard.vue';
import LookPanel from './LookPanel.vue';
import PhotoCard from './PhotoCard.vue';
import SideButtons from './SideButtons.vue';
import SpeechBubble from './SpeechBubble.vue';
import WishList from './WishList.vue';

const look = new URLSearchParams(location.search).has('look');
</script>

<template>
  <HappyMeter />
  <HelpCard />
  <WishList />
  <SpeechBubble />
  <SideButtons />
  <DecorationTray />
  <PhotoCard />
  <LookPanel v-if="look" />
</template>
