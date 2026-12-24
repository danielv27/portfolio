<template>
  <h1 ref="title" aria-label="Daniel Verner">
    <span v-for="(word, w) in ['Daniel', 'Verner']" :key="word" class="word" aria-hidden="true">
      <span
        v-for="(letter, i) in word" :key="i" ref="letters" class="letter"
        :style="{ animationDelay: `${(w * 3 + i) * 70}ms` }"
      >{{ letter }}</span>
    </span>
  </h1>
  <p class="role">
    <strong>Full-stack software engineer</strong>
    <span class="place">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a7.5 7.5 0 0 0-7.5 7.5C4.5 15 12 22 12 22s7.5-7 7.5-12.5A7.5 7.5 0 0 0 12 2Zm0 10.3a2.8 2.8 0 1 1 0-5.6 2.8 2.8 0 0 1 0 5.6Z" fill="currentColor" /></svg>
      Amsterdam
    </span>
  </p>
  <p class="claim">
    <ActWord name="design">Design</ActWord>, <ActWord name="build">Build</ActWord> and <ActWord name="deploy">Deploy</ActWord> secure, reliable software.
  </p>
</template>

<script setup lang="ts">
import { onMounted, onUnmounted, ref, watch } from 'vue'
import ActWord from '@components/ActWord.vue'
import { loading } from '@/loader'

const WEIGHT = 800
const title = ref<HTMLElement>()
const letters = ref<HTMLElement[]>([])
let weights: number[] = []
let centres: { x: number; y: number }[] = []
let pointer: { x: number; y: number } | undefined
let frame = 0

/** Letters get thinner close to the mouse. Their places at rest are used, so they don't chase their own movement. */
function measure() {
  if (weights.some((w) => w < WEIGHT - 1)) return
  const box = title.value!.getBoundingClientRect()
  centres = letters.value.map((el) => {
    const r = el.getBoundingClientRect()
    return { x: r.left + r.width / 2 - box.left, y: r.top + r.height / 2 - box.top }
  })
}

function draw() {
  frame = 0
  const box = title.value!.getBoundingClientRect()
  const reach = box.height * 0.8
  let moving = false
  letters.value.forEach((el, i) => {
    const away = pointer ? Math.hypot(pointer.x - box.left - centres[i].x, pointer.y - box.top - centres[i].y) : Infinity
    const goal = WEIGHT - 580 * Math.max(0, 1 - away / reach)
    weights[i] += (goal - weights[i]) * 0.16
    if (Math.abs(goal - weights[i]) > 1) moving = true
    else weights[i] = goal
    el.style.fontWeight = String(Math.round(weights[i]))
  })
  if (moving) frame = requestAnimationFrame(draw)
}

function onMove(event: PointerEvent) {
  if (event.pointerType !== 'mouse' || window.scrollY > window.innerHeight) return
  if (!pointer) measure()
  pointer = { x: event.clientX, y: event.clientY }
  frame ||= requestAnimationFrame(draw)
}

function onLeave() {
  pointer = undefined
  frame ||= requestAnimationFrame(draw)
}

onMounted(() => {
  weights = letters.value.map(() => WEIGHT)
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  // The letters come in first.
  const listen = () => setTimeout(() => {
    if (!title.value) return
    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('resize', measure)
    document.documentElement.addEventListener('pointerleave', onLeave)
  }, 1700)
  watch(loading, (busy) => { if (!busy) listen() }, { immediate: true })
})

onUnmounted(() => {
  cancelAnimationFrame(frame)
  window.removeEventListener('pointermove', onMove)
  window.removeEventListener('resize', measure)
  document.documentElement.removeEventListener('pointerleave', onLeave)
})
</script>

<style scoped>
.word {
  display: block;
  white-space: nowrap;
}

.letter {
  display: inline-block;
}

.role {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.25rem 1.1rem;
  margin-top: 1.4rem;
  font-size: 1.25rem;
}

.role strong {
  font-weight: 700;
}

.place {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
}

.place svg {
  width: 1.05em;
  height: 1.05em;
  color: #1746c7;
}

.claim {
  margin-top: 1.75rem;
  font-size: clamp(1.6rem, 2.5vw, 2.25rem);
  font-weight: 600;
  line-height: 1.3;
  letter-spacing: -0.015em;
}

@media (max-aspect-ratio: 21/20) {
  .role {
    margin-top: 0.9rem;
    font-size: 0.9375rem;
  }

  .claim {
    margin-top: 1rem;
    font-size: 1.5rem;
  }
}

@media (prefers-reduced-motion: no-preference) {
  .letter {
    animation: arrive 0.9s cubic-bezier(0.16, 1, 0.3, 1) backwards;
  }

  .role,
  .claim {
    animation: rise 0.8s 0.75s cubic-bezier(0.16, 1, 0.3, 1) backwards;
  }

  .claim {
    animation-delay: 0.95s;
  }
}

@keyframes arrive {
  from {
    font-weight: 200;
    opacity: 0;
    transform: translateY(0.35em);
  }
}

@keyframes rise {
  from {
    opacity: 0;
    transform: translateY(1rem);
  }
}
</style>
