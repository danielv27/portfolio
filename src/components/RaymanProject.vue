<template>
  <article id="rayman" class="step step-hold step-rayman text-white">
    <div class="step-inner">
      <div class="step-text">
        <h3>Rayman 3 PS Vita port</h3>
        <p class="mt-5 md:text-lg">
          An experiment in how far AI can go with clear direction. Claude, an AI model, writes most of the code; the goals, decisions
          and testing are mine. Each cell is a function in the GameCube game. It lights up once the new C version gives the
          same results as the original in tests.
        </p>
        <p class="mt-5 font-display text-xl font-bold tabular-nums md:text-2xl">
          {{ format(count) }} of {{ format(rayman.total) }} done
        </p>
        <div class="readout mt-4" :class="{ empty: !picked }" aria-live="polite">
          <template v-if="picked">
            <code class="block break-all font-code text-coral">{{ picked[1] }}</code>
            <span class="text-cobalt-pale">
              At {{ picked[0] }}, {{ picked[3] }} instructions, compared over {{ format(picked[2]) }}
              {{ picked[2] === 1 ? 'call' : 'calls' }}
            </span>
          </template>
          <span v-else class="text-cobalt-pale">Pick a lit cell to see its function.</span>
        </div>
        <div class="mt-5 flex flex-wrap items-center gap-x-6 gap-y-3">
          <button type="button" class="btn bg-white text-ink hover:bg-coral" @click="pickRandom">Show me one</button>
          <a class="link" href="https://github.com/danielv27/rayman3-vita" target="_blank" rel="noopener">Read the code</a>
          <a class="link" href="https://github.com/danielv27/rayman3-vita/blob/main/CONTRIBUTING.md#how-this-project-is-made" target="_blank" rel="noopener">How it's made</a>
        </div>
        <p class="mt-6 text-sm text-cobalt-pale">
          Counted on {{ countDate }}. The first level runs on a Mac, but not on the Vita yet. Not affiliated with
          Ubisoft, which owns the Rayman trademark.
        </p>
      </div>
    </div>
  </article>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import rayman from '@/data/rayman.json'
import { count, functions, pickedIndex } from '@/scene/rayman'

const picked = computed(() => functions.value[pickedIndex.value])
const countDate = new Date(rayman.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
const format = (n: number) => n.toLocaleString('en-GB')

function pickRandom() {
  if (functions.value.length) pickedIndex.value = Math.floor(Math.random() * functions.value.length)
}
</script>
