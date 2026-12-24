<template>
  <div id="thesis" class="pointer-events-auto bg-paper py-24 md:py-36">
    <div class="page">
      <h2 class="text-4xl font-extrabold md:text-6xl">Thesis work</h2>

      <article id="ast-insight" class="thesis bleed mt-14 scroll-mt-28 rounded-[2rem] bg-ink px-6 py-10 text-white md:mt-20 md:p-12 lg:py-10">
        <div class="grid items-center gap-12 lg:grid-cols-[1fr_1.15fr] lg:gap-16">
          <div>
            <h3 class="text-3xl font-extrabold md:text-4xl">AST Insight</h3>
            <p class="mt-3 text-cobalt-pale">Master's thesis, University of Amsterdam, 2024</p>
            <p class="mt-6 md:text-lg lg:mt-5 lg:text-base xl:text-lg">
              Finds buffer overflows, a common security hole in C, and suggests how to fix them.
            </p>
            <p class="mt-6 font-display text-xl font-bold md:text-2xl">Found 852 bugs that three existing tools missed</p>
            <TechList class="mt-7 lg:mt-6" :names="['Python', 'C', 'Vue.js']" />
            <p class="mt-7 flex flex-wrap gap-x-7 gap-y-3 lg:mt-6">
              <a class="link" href="https://github.com/danielv27/AST-Insight" target="_blank" rel="noopener">See AST Insight</a>
            </p>
          </div>
          <figure class="hidden min-w-0 md:block">
            <pre class="code bg-[#172b4f]" tabindex="0" aria-label="Example C code"><code><span>void fill() {</span>
<span>  char *buffer = <mark :class="fix === 'buffer' ? 'good' : fix === 'bug' && 'bad'">malloc({{ fix === 'buffer' ? 30 : 12 }})</mark>;</span>
<span>  for (int i = 0; <mark :class="fix === 'loop' ? 'good' : fix === 'bug' && 'bad'">i &lt; {{ fix === 'loop' ? 12 : 30 }}</mark>; i++) {</span>
<span>    buffer[i] = 'b';</span>
<span>  }</span>
<span>}</span></code></pre>
            <figcaption class="mt-5">
              <div class="flex flex-wrap gap-2" role="group" aria-label="Suggested fixes">
                <button v-for="option in fixes" :key="option.id" type="button" class="choice" :aria-pressed="fix === option.id" @click="fix = option.id">
                  {{ option.label }}
                </button>
              </div>
              <p class="mt-4 min-h-[3.2em] text-cobalt-pale" aria-live="polite">{{ fixes.find((f) => f.id === fix)?.text }}</p>
            </figcaption>
          </figure>
        </div>
      </article>

      <article id="continuum" class="thesis bleed mt-5 scroll-mt-28 rounded-[2rem] bg-white px-6 py-10 md:mt-6 md:p-12 lg:py-10 lg:mt-8">
        <div class="grid items-center gap-12 lg:grid-cols-[1fr_1.15fr] lg:gap-16">
          <div>
            <h3 class="text-3xl font-extrabold md:text-4xl">Continuum</h3>
            <p class="mt-3">Bachelor's thesis, Vrije Universiteit Amsterdam, 2023</p>
            <p class="mt-6 md:text-lg lg:mt-5 lg:text-base xl:text-lg">
              A small language for setting up cloud and edge clusters that points out mistakes while you type.
            </p>
            <p class="mt-6 font-display text-xl font-bold md:text-2xl">Merged into the research group's project</p>
            <TechList class="mt-7 lg:mt-6" :names="['TypeScript', 'Node.js']" />
            <p class="mt-7 flex flex-wrap gap-x-7 gap-y-3 lg:mt-6">
              <a class="link" href="https://github.com/atlarge-research/continuum/pull/16" target="_blank" rel="noopener">See the merged pull request</a>
            </p>
          </div>
          <figure class="hidden min-w-0 md:block">
            <pre class="code bg-ink text-white" tabindex="0" aria-label="Example configuration"><code v-if="typed"><span>new Configuration({</span>
<span>  infrastructure: {</span>
<span>    provider: <mark class="bad">'aws'</mark>,</span>
<span>    nodes: { cloud: 2, edge: 0, endpoint: 1 },</span>
<span>  },</span>
<span>})</span></code><code v-else><span>[infrastructure]</span>
<span>provider = aws</span>
<span>cloud_nodes = 2</span>
<span>edge_nodes = 0</span>
<span>endpoint_nodes = 1</span>
<span> </span></code></pre>
            <figcaption class="mt-5">
              <div class="flex flex-wrap gap-2" role="group" aria-label="Way of configuring">
                <button type="button" class="choice" :aria-pressed="!typed" @click="typed = false">Before</button>
                <button type="button" class="choice" :aria-pressed="typed" @click="typed = true">With the language</button>
              </div>
              <p class="mt-4 min-h-[3.2em]" aria-live="polite">
                <template v-if="typed">
                  The editor marks the mistake straight away and lists what is allowed.
                </template>
                <template v-else>
                  Nothing looks wrong here, until the run stops with an error.
                </template>
              </p>
            </figcaption>
          </figure>
        </div>
      </article>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import TechList from '@components/TechList.vue'

// The bug and both fixes are real output of the tool.
const fixes = [
  { id: 'bug', label: 'The bug', text: 'The loop writes 30 characters into a buffer that has room for 12.' },
  { id: 'buffer', label: 'Fix 1', text: 'Make the buffer bigger, so that it holds everything the loop writes.' },
  { id: 'loop', label: 'Fix 2', text: 'Stop the loop earlier, so that it stays inside the buffer.' },
] as const

const fix = ref<(typeof fixes)[number]['id']>('bug')
const typed = ref(false)
</script>

<style scoped>
@media (min-width: 1024px) {
  .thesis {
    display: grid;
    align-items: center;
    min-height: 32rem;
  }
}

/* The second card slides over the first, like the jobs do, where a whole card fits in the window. */
@media (min-width: 1280px) and (min-height: 720px), (min-width: 1024px) and (min-height: 850px) {
  .thesis {
    position: sticky;
    top: 5.5rem;
  }

  .thesis:first-of-type {
    margin-bottom: 1rem;
  }

  /* The distance gives time to read the first card before the second one arrives. */
  .thesis + .thesis {
    top: 6.5rem;
    margin-top: 60vh;
  }

  /* And both stay for a while before the page moves on. */
  .page::after {
    content: '';
    display: block;
    height: 35vh;
  }
}

.code {
  overflow-x: auto;
  border-radius: 1rem;
  padding: 1.5rem;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: clamp(0.72rem, 2.9vw, 1rem);
  line-height: 1.9;
}

@media (min-width: 1024px) {
  .code {
    padding: 1.15rem 1.5rem;
    font-size: 0.9375rem;
    line-height: 1.7;
  }
}

mark {
  border-radius: 0.35rem;
  background: transparent;
  color: inherit;
  transition: background-color 0.3s, color 0.3s;
}

mark.bad {
  background: #ff7d70;
  color: #0c1a33;
}

mark.good {
  background: #bfe3ff;
  color: #0c1a33;
}

.choice {
  min-height: 2.75rem;
  border-radius: 999px;
  padding-inline: 1.15rem;
  font-weight: 600;
  box-shadow: inset 0 0 0 2px currentColor;
  touch-action: manipulation;
  transition: background-color 0.25s, color 0.25s;
}

.choice[aria-pressed='true'] {
  background: #2f6bf2;
  box-shadow: none;
  color: #fff;
}
</style>
