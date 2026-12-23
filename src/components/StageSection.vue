<template>
  <div id="top" class="stage-content">
    <section class="step step-hero">
      <div class="step-inner">
        <div class="step-text">
          <h1>Daniel<br>Verner</h1>
          <p class="mt-6 text-xl md:text-2xl md:leading-snug">
            Full-stack software engineer in Amsterdam. I make software that's easy to use, reliable in production and clear to
            the next person who works on it.
          </p>
          <div class="mt-8 flex flex-wrap gap-3">
            <a href="#experience" class="btn btn-solid">See my work</a>
            <a href="#contact" class="btn btn-line">Get in touch</a>
          </div>
        </div>
      </div>
    </section>

    <section v-for="layer in layers" :key="layer.title" class="step" :class="layer.class">
      <div class="step-inner">
        <div class="step-text">
          <h2>{{ layer.title }}</h2>
          <p class="mt-5 text-lg md:text-xl md:leading-relaxed">{{ layer.text }}</p>
          <TechList class="mt-5" :names="layer.tools" />
          <p v-if="layer.visual" class="mt-5">{{ layer.visual }}</p>
          <div v-if="layer.demo" class="step-demo mt-5 flex flex-wrap items-center gap-x-5 gap-y-3">
            <button type="button" class="btn btn-solid" @click="layer.demo.run">{{ layer.demo.label }}</button>
            <p class="font-semibold tabular-nums">{{ layer.demo.status.value }}</p>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import TechList from '@components/TechList.vue'
import type { Tech } from '@/data/logos'
import { containers, orders } from '@/scene/play'

const format = (n: number) => n.toLocaleString('en-GB')

const layers = [
  {
    title: 'Frontend',
    text: "A good interface needs no explanation. It responds quickly, and it's made of parts the whole team can reuse.",
    tools: ['Vue.js', 'React', 'TypeScript', 'Tailwind CSS'] as Tech[],
    class: 'step-hold text-white',
  },
  {
    title: 'Backend',
    text: 'Reliability and security start in the design. A clear architecture keeps a system easy to change years later.',
    tools: ['Laravel', 'Node.js', 'Python', 'PHP'] as Tech[],
    visual: "A good backend stays calm when everyone shows up at once.",
    demo: {
      label: 'Send 100 orders',
      run: () => { orders.requested++ },
      status: computed(() => `${format(orders.waiting)} waiting, ${format(orders.done)} done`),
    },
    class: 'step-hold',
  },
  {
    title: 'Infrastructure',
    text: 'A release should be routine. Good pipelines and internal tools let a team ship often, without holding its breath.',
    tools: ['Docker', 'Kubernetes', 'Linux', 'GitHub Actions'] as Tech[],
    visual: "When something breaks, it should recover before anyone notices.",
    demo: {
      label: 'Knock one out',
      run: () => { containers.requested++ },
      status: computed(() => `${containers.running} of ${containers.total} running, ${containers.restarted} replaced`),
    },
    class: 'step-hold',
  },
]
</script>
