<template>
  <section id="hobbies" ref="section" class="stage-content">
    <div class="step step-hold step-hobbies">
      <div class="step-inner">
        <div class="step-text">
          <h2>Away from the keyboard</h2>
          <ul class="mt-6">
            <li v-for="(item, i) in hobbies" :key="item">
              <button
                type="button"
                class="name"
                :class="{ active: hobby === i }"
                :aria-pressed="hobby === i"
                @click="show(i)"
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
import { hobby, leaving, pointed, scrolled } from '@/scene/play'

// In the order of the objects in the 3D view.
const hobbies = ['Gym', 'Running', 'Padel', 'Guitar', 'Gaming']

const section = ref<HTMLElement>()

/** The step stays in place while the page scrolls past, and each hobby gets an equal part of that. */
const room = () => section.value!.offsetHeight - window.innerHeight

function onScroll() {
  const past = -section.value!.getBoundingClientRect().top
  const part = past / room()
  leaving.value = Math.max(0, past - room()) / window.innerHeight
  // Nothing is picked until the step is in place, so the first one comes forward in view too.
  scrolled.value = part < -0.01 ? -1 : Math.min(hobbies.length - 1, Math.max(0, Math.floor(part * hobbies.length)))
}

function show(i: number) {
  pointed.value = -1
  const top = section.value!.getBoundingClientRect().top + window.scrollY
  window.scrollTo({ top: top + ((i + 0.5) / hobbies.length) * room() })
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
  opacity: 0.62;
  transition: opacity 0.3s, color 0.3s;
}

.name:hover,
.name.active {
  opacity: 1;
}

.name.active {
  color: #1746c7;
}
</style>
