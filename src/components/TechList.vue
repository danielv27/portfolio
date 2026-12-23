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

/* Beside or under the 3D stage the list always stays on one row. */
.step .tech {
  flex-wrap: nowrap;
  gap: 1rem;
  font-size: clamp(0.8rem, 1.05vw, 1rem);
  white-space: nowrap;
}

.step .tech li {
  gap: 0.5rem;
}

.step .tile {
  width: clamp(1.5rem, 2.2vw, 2.25rem);
  height: clamp(1.5rem, 2.2vw, 2.25rem);
}

.step .tile svg {
  width: 60%;
  height: 60%;
}

@media (max-aspect-ratio: 21/20) {
  .step .tech {
    gap: 1.25rem;
    font-size: 0.8125rem;
  }

  .step .tech li {
    flex-direction: column;
    gap: 0.3rem;
  }

  .step .tile {
    width: 2rem;
    height: 2rem;
  }
}
</style>
