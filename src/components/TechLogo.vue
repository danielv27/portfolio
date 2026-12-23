<template>
  <svg :viewBox="logo.box ?? '0 0 24 24'" aria-hidden="true"><path :d="logo.path" :fill="logo.color" fill-rule="evenodd" /></svg>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { logos, type Tech } from '@/data/logos'

const props = defineProps<{ name: Tech }>()
const logo = computed<{ color: string; path: string; box?: string }>(() => logos[props.name])
</script>
