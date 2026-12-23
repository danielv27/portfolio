<template>
  <ul class="tech" aria-label="Technologies">
    <li v-for="name in names" :key="name">
      <span class="tile"><TechLogo :name="name" /></span>
      {{ name }}
    </li>
  </ul>
</template>

<script setup lang="ts">
import TechLogo from '@components/TechLogo.vue'
import type { Tech } from '@/data/logos'

defineProps<{ names: Tech[] }>()
</script>

<style scoped>
.tech {
  display: flex;
  flex-wrap: wrap;
  gap: 0.6rem 1.25rem;
  font-weight: 600;
}

.tech li {
  display: flex;
  align-items: center;
  gap: 0.6rem;
}

/* Always dark, so every brand colour stays readable. */
.tile {
  display: grid;
  place-items: center;
  width: 2.25rem;
  height: 2.25rem;
  border-radius: 0.6rem;
  background: #0c1a33;
}

.tile svg {
  width: 1.35rem;
  height: 1.35rem;
}

@media (max-aspect-ratio: 21/20) and (max-width: 500px) {
  .step-hold .tech {
    gap: 0.4rem 0.9rem;
    font-size: 0.9375rem;
  }

  .step-hold .tile {
    width: 1.75rem;
    height: 1.75rem;
  }

  .step-hold .tile svg {
    width: 1.1rem;
    height: 1.1rem;
  }
}
</style>
