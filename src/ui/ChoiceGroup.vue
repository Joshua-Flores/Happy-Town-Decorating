<script setup lang="ts">
import type { Choice } from '../data/looks';

/** One row of things to choose from: colored dots, or pictures of how each would look. */
defineProps<{ part: string; name: string; choices: readonly Choice[]; chosen: string; pictures: Record<string, string> }>();
defineEmits<{ pick: [id: string] }>();
</script>

<template>
  <div role="group" :aria-label="name">
    <h2>{{ name }}</h2>
    <div :class="choices[0].color ? 'colors' : 'shapes'">
      <button v-for="c in choices" :key="c.id" :aria-pressed="chosen === c.id" :aria-label="c.name" :title="c.name" @click="$emit('pick', c.id)">
        <i v-if="c.color" :style="{ background: c.color }" />
        <template v-else><img v-if="pictures[`${part}/${c.id}`]" :src="pictures[`${part}/${c.id}`]" alt="" draggable="false"><i v-else /></template>
      </button>
    </div>
  </div>
</template>
