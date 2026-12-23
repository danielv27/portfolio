<template>
  <div class="pointer-events-auto bg-paper py-24 md:py-36">
    <div class="page">
      <h2 class="text-4xl font-extrabold md:text-6xl">Thesis work</h2>

      <article id="ast-insight" class="bleed mt-14 scroll-mt-28 rounded-[2rem] bg-ink px-6 py-10 text-white md:mt-20 md:p-12">
        <div class="grid items-center gap-12 lg:grid-cols-[1fr_1.15fr] lg:gap-16">
          <div>
            <h3 class="text-3xl font-extrabold md:text-4xl">AST Insight</h3>
            <p class="mt-3 text-cobalt-pale">Master's thesis, University of Amsterdam, 2024</p>
            <p class="mt-6 md:text-lg">
              A buffer overflow happens when a program writes past the end of its memory, and attackers can use that to
              take over a system. AST Insight finds these bugs by reading the code, without running it, and suggests how
              to fix them.
            </p>
            <TechList class="mt-7" :names="['Python', 'C', 'Flask', 'Vue.js', 'TypeScript']" />
          </div>
          <figure class="min-w-0">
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
        <dl class="mt-12 grid gap-x-12 gap-y-10 md:gap-y-8 border-t border-cobalt pt-10 md:grid-cols-3">
          <div>
            <dt class="text-lg font-bold md:text-xl">852 overflows the others missed</dt>
            <dd class="mt-3 md:mt-2 text-cobalt-pale">
              Measured against Clang Static Analyzer, Infer and Cppcheck on the Juliet Test Suite, a public set of vulnerable C programs. Each tool caught different bugs, so it works best alongside them.
            </dd>
          </div>
          <div>
            <dt class="text-lg font-bold md:text-xl">Done in under 9 minutes</dt>
            <dd class="mt-3 md:mt-2 text-cobalt-pale">
              On the same tests, Infer took 67 minutes and Clang about 100. Cppcheck was the fastest, at 4.
            </dd>
          </div>
          <div>
            <dt class="text-lg font-bold md:text-xl">Fixes you can act on</dt>
            <dd class="mt-3 md:mt-2 text-cobalt-pale">
              It names the line and the variable, and often gives more than one way to solve the problem. You can use it
              from the command line, through an API or in a web editor.
            </dd>
          </div>
        </dl>
        <p class="mt-10 flex flex-wrap gap-x-7 gap-y-3">
          <a class="link" href="https://github.com/danielv27/AST-Insight" target="_blank" rel="noopener">See AST Insight</a>
          <a class="link" href="https://github.com/danielv27/AST-Insight-Frontend" target="_blank" rel="noopener">See its web editor</a>
        </p>
      </article>

      <article id="continuum" class="bleed mt-5 scroll-mt-28 rounded-[2rem] bg-white px-6 py-10 md:mt-6 md:p-12 lg:mt-8">
        <div class="grid items-center gap-12 lg:grid-cols-[1fr_1.15fr] lg:gap-16">
          <div>
            <h3 class="text-3xl font-extrabold md:text-4xl">Continuum</h3>
            <p class="mt-3">Bachelor's thesis, Vrije Universiteit Amsterdam, 2023</p>
            <p class="mt-6 md:text-lg">
              Researchers use Continuum to set up and benchmark cloud and edge clusters. A mistake in its configuration
              file only showed up once a run had started. This small language in TypeScript points out mistakes while you type.
            </p>
            <TechList class="mt-7" :names="['TypeScript', 'Node.js', 'Python']" />
          </div>
          <figure class="min-w-0">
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
              <p class="mt-4 min-h-[4.8em]" aria-live="polite">
                <template v-if="typed">
                  The editor marks the mistake straight away and lists what is allowed: "qemu", "gcp" or "baremetal".
                </template>
                <template v-else>
                  Nothing looks wrong here. The run then stops with "Invalid value for option
                  infrastructure-&gt;provider", and doesn't say which values are allowed.
                </template>
              </p>
            </figcaption>
          </figure>
        </div>
        <dl class="mt-12 grid gap-x-12 gap-y-10 md:gap-y-8 border-t border-cobalt-pale pt-10 md:grid-cols-3">
          <div>
            <dt class="text-lg font-bold md:text-xl">Part of the project</dt>
            <dd class="mt-3 md:mt-2">The AtLarge research group merged it in August 2023, and it still ships with Continuum.</dd>
          </div>
          <div>
            <dt class="text-lg font-bold md:text-xl">Two languages, one run</dt>
            <dd class="mt-3 md:mt-2">
              Continuum is written in Python. It runs the TypeScript configuration as a separate process and reads back
              the checked result.
            </dd>
          </div>
          <div>
            <dt class="text-lg font-bold md:text-xl">Templates to start from</dt>
            <dd class="mt-3 md:mt-2">With the VS Code snippets, you type one word and get a complete, working configuration.</dd>
          </div>
        </dl>
        <p class="mt-10">
          <a class="link" href="https://github.com/atlarge-research/continuum/pull/16" target="_blank" rel="noopener">See the merged pull request</a>
        </p>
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
.code {
  overflow-x: auto;
  border-radius: 1rem;
  padding: 1.5rem;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: clamp(0.72rem, 2.9vw, 1rem);
  line-height: 1.9;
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
