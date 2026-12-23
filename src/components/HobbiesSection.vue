<template>
  <section id="hobbies" ref="section" class="stage-content">
    <div class="step step-hold step-hobbies">
      <div class="step-inner">
        <div class="step-text">
          <h2>Away from the keyboard</h2>
          <ul class="mt-6" :class="{ picked: hobby >= 0 }">
            <li v-for="(item, i) in hobbies" :key="item">
              <button
                type="button"
                class="name"
                :class="{ active: hobby === i }"
                :aria-pressed="hobby === i"
                @click="hobby = i"
                @focus="hobby = i"
                @pointerenter="hobby = i"
                @pointerleave="onLeave"
              >{{ item }}</button>
            </li>
          </ul>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import { hobby, leaving } from '@/scene/play'

// In the order of the objects in the 3D view.
const hobbies = ['Guitar', 'Padel', 'Gym', 'Running', 'Gaming']

const section = ref<HTMLElement>()

/** Once the step has scrolled past, the objects move up with the text. */
function onScroll() {
  const past = window.innerHeight - section.value!.getBoundingClientRect().bottom
  leaving.value = Math.max(0, past) / window.innerHeight
}

function onLeave(event: PointerEvent) {
  if (event.pointerType === 'mouse') hobby.value = -1
}

onMounted(() => {
  onScroll()
  window.addEventListener('scroll', onScroll, { passive: true })
})
onUnmounted(() => window.removeEventListener('scroll', onScroll))
</script>

<style scoped>
.name {
  display: block;
  padding-block: 0.3rem;
  font-family: 'Unbounded Variable', sans-serif;
  font-size: clamp(1.5rem, 2.8vw, 2.6rem);
  font-weight: 700;
  letter-spacing: -0.03em;
  line-height: 1.25;
  transition: opacity 0.3s, color 0.3s;
}

.picked .name:not(.active) {
  opacity: 0.62;
}

.name.active {
  color: #1746c7;
}
</style>
