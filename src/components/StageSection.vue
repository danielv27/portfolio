<template>
  <div id="top" class="stage-content">
    <section class="step step-hero">
      <div class="step-inner">
        <div class="step-text">
          <HeroText />
          <div class="mt-8 flex flex-wrap gap-3">
            <a href="#experience" class="btn btn-solid">See my work</a>
            <a href="#contact" class="btn btn-line">Get in touch</a>
          </div>
        </div>
      </div>
    </section>

    <section v-for="layer in layers" :key="layer.title" class="step step-layer" :class="layer.class">
      <div class="step-inner">
        <div class="step-text">
          <h2>{{ layer.title }}</h2>
          <p class="mt-5 text-lg md:text-xl md:leading-relaxed">{{ layer.text }}</p>
          <TechList class="mt-5" :names="layer.tools" />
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
import HeroText from '@components/HeroText.vue'
import TechList from '@components/TechList.vue'
import type { Tech } from '@/data/logos'
import { containers, orders } from '@/scene/play'

const format = (n: number) => n.toLocaleString('en-GB')

const layers = [
  {
    title: 'Frontend',
    text: 'Fast, secure and accessible web apps for any screen, with server-side rendering and clear state management.',
    tools: ['React', 'Vue.js', 'TypeScript', 'Tailwind CSS'] as Tech[],
    class: 'step-hold text-white',
  },
  {
    title: 'Backend',
    text: 'APIs and databases designed to be secure and reliable, with caching and queues keeping everything fast.',
    tools: ['Laravel', 'Node.js', 'Python', 'PHP'] as Tech[],
    demo: {
      label: 'Send 100 orders',
      run: () => { orders.requested++ },
      status: computed(() => `${format(orders.waiting)} waiting, ${format(orders.done)} done`),
    },
    class: 'step-hold',
  },
  {
    title: 'Infrastructure',
    text: 'Pipelines that test, scan and release every change, and containers that recover on their own after a crash.',
    tools: ['AWS', 'Kubernetes', 'Terraform', 'GitHub Actions'] as Tech[],
    demo: {
      label: 'Knock one out',
      run: () => { containers.requested++ },
      status: computed(() => `${containers.running} of ${containers.total} running, ${containers.restarted} replaced`),
    },
    class: 'step-hold',
  },
]
</script>
