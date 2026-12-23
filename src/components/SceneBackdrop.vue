<template>
  <div class="backdrop" :style="{ backgroundColor: ground }" aria-hidden="true">
    <canvas ref="canvas" :class="{ ready }" @pointermove="onHover" @pointerdown="onPress" @pointerup="onRelease" @pointercancel="onRelease" @pointerleave="onLeave" />
  </div>
</template>

<script setup lang="ts">
import { onMounted, onUnmounted, ref, watch } from 'vue'
import logo from '@assets/logo.png'
import portrait from '@assets/profile-cutout.webp'
import rayman from '@/data/rayman.json'
import { jumps } from '@/jump'
import { count, functions, pickedIndex } from '@/scene/rayman'
import { hobby } from '@/scene/play'
import { steps, SWAP } from '@/scene/steps'
import type { ConsoleScene } from '@/scene/console'

const canvas = ref<HTMLCanvasElement>()
const ready = ref(false)
const ground = ref(steps[0].ground)

let scene: ConsoleScene | undefined
let inners: HTMLElement[] = []
let observer: IntersectionObserver | undefined
let gone = false
let progress = 0
let holding = false

const channels = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))

function onScroll() {
  const middle = window.innerHeight / 2
  const centres = inners.map((el) => {
    const { top, height } = el.getBoundingClientRect()
    return top + height / 2
  })
  progress = 0
  for (let i = 0; i < centres.length - 1; i++) {
    if (centres[i] <= middle) progress = i + Math.min(1, (middle - centres[i]) / (centres[i + 1] - centres[i]))
  }
  scene?.setProgress(progress)

  const i = Math.min(steps.length - 2, Math.floor(progress))
  const t = Math.min(1, Math.max(0, (progress - i - 0.4) / 0.2))
  const from = channels(steps[i].ground)
  const to = channels(steps[i + 1].ground)
  ground.value = `rgb(${from.map((c, k) => Math.round(c + (to[k] - c) * t)).join(' ')})`
}

function toNdc(event: PointerEvent): [number, number] {
  return [(event.clientX / window.innerWidth) * 2 - 1, 1 - (event.clientY / window.innerHeight) * 2]
}

function onPointer(event: PointerEvent) {
  if (event.pointerType === 'mouse') scene?.setPointer(...toNdc(event))
}

function onHover(event: PointerEvent) {
  if (holding) {
    scene?.drag(...toNdc(event))
    return
  }
  scene?.play(...toNdc(event))
  const control = scene?.touches(...toNdc(event))
  const clickable = control || scene?.container(...toNdc(event), false)
  canvas.value!.style.cursor = control === 'stick' ? 'grab' : clickable ? 'pointer' : ''
  if (progress > SWAP) hobby.value = scene?.hobby(...toNdc(event)) ?? -1
  const index = scene?.pick(...toNdc(event)) ?? -1
  if (index >= 0) pickedIndex.value = index
}

function onPress(event: PointerEvent) {
  onHover(event)
  scene?.container(...toNdc(event), true)
  holding = scene?.press(...toNdc(event)) ?? false
  if (!holding) return
  canvas.value!.setPointerCapture(event.pointerId)
  if (canvas.value!.style.cursor === 'grab') canvas.value!.style.cursor = 'grabbing'
}

function onRelease(event: PointerEvent) {
  if (!holding) return
  holding = false
  scene?.release()
  if (event.pointerType === 'mouse') onHover(event)
}

/** A finger always leaves after a tap, so what it picked stays. */
function onLeave(event: PointerEvent) {
  if (event.pointerType === 'mouse') hobby.value = -1
}

/** Keeps the page still while a finger is on a stick or button. */
function onTouch(event: TouchEvent) {
  const { clientX, clientY } = event.touches[0]
  if (scene?.touches((clientX / window.innerWidth) * 2 - 1, 1 - (clientY / window.innerHeight) * 2)) event.preventDefault()
}

watch(jumps, () => {
  onScroll()
  scene?.snap()
})

watch(pickedIndex, (index) => scene?.highlight(index))

function onResize() {
  scene?.resize()
  onScroll()
}

onMounted(async () => {
  // The steps live in the sections that scroll over this backdrop.
  inners = [...document.querySelectorAll<HTMLElement>('.step-inner')]
  onScroll()
  window.addEventListener('scroll', onScroll, { passive: true })
  window.addEventListener('resize', onResize)
  window.addEventListener('pointermove', onPointer, { passive: true })
  canvas.value!.addEventListener('touchstart', onTouch, { passive: false })

  fetch(`${import.meta.env.BASE_URL}rayman-functions.json`)
    .then((r) => (r.ok ? r.json() : []))
    .then((data) => { functions.value = data })
    .catch(() => { /* The section still reads without the function names. */ })

  try {
    const { createConsole } = await import('@/scene/console')
    if (gone) return
    scene = createConsole(canvas.value!, {
      portrait,
      logo,
      reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
      onFill: (share) => { count.value = Math.round(share * rayman.native) },
    })
    onScroll()
    // Start in the pose for this part of the page, also after a refresh halfway down.
    scene.snap()
    ready.value = true
    // Other sections cover the backdrop, so drawing stops until a step is back in view.
    const visible = new Set<Element>()
    observer = new IntersectionObserver((entries) => {
      for (const entry of entries) visible[entry.isIntersecting ? 'add' : 'delete'](entry.target)
      scene?.setActive(visible.size > 0)
    })
    document.querySelectorAll('.step').forEach((step) => observer!.observe(step))
  } catch (error) {
    console.warn('3D view unavailable, showing the text only.', error)
  }
})

onUnmounted(() => {
  gone = true
  window.removeEventListener('scroll', onScroll)
  window.removeEventListener('resize', onResize)
  window.removeEventListener('pointermove', onPointer)
  observer?.disconnect()
  scene?.dispose()
})
</script>

<style scoped>
.backdrop {
  position: fixed;
  inset: 0;
}

canvas {
  display: block;
  width: 100%;
  height: 100vh;
  height: 100lvh;
  opacity: 0;
  transition: opacity 0.9s cubic-bezier(0.16, 1, 0.3, 1);
  touch-action: pan-y;
}

canvas.ready {
  opacity: 1;
}
</style>
