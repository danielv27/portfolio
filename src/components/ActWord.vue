<template><button type="button" class="act" :class="{ on: act === name && busy }" @pointerenter="onEnter" @pointerleave="onLeave" @click="onClick"><slot /></button></template>

<script setup lang="ts">
import { act, busy, perform, type Act } from '@/scene/play'

const props = defineProps<{ name: Act }>()

function onEnter(event: PointerEvent) {
  if (event.pointerType === 'mouse') perform(props.name)
}

function onLeave(event: PointerEvent) {
  if (event.pointerType === 'mouse') perform('deploy', 700)
}

/** A tap has no end, so the console closes again by itself. */
function onClick() {
  perform(props.name, props.name === 'deploy' ? 900 : 2600)
}
</script>

<style scoped>
.act {
  padding: 0 0.1em;
  margin: 0 -0.04em;
  border-radius: 0.18em;
  color: #1746c7;
  font: inherit;
  letter-spacing: inherit;
  background: linear-gradient(#1746c7, #1746c7) no-repeat 0 100% / 100% 0.09em;
  transition: background-size 0.35s cubic-bezier(0.16, 1, 0.3, 1), color 0.2s;
}

.act.on {
  color: #fff;
  background-size: 100% 100%;
}
</style>
