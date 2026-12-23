<template>
  <section id="experience" class="pointer-events-auto">
    <div class="bg-cobalt py-24 text-white md:py-36">
      <div class="page">
        <h2 class="text-4xl font-extrabold md:text-6xl">What you can expect</h2>
        <p class="mt-6 max-w-[62ch] text-lg md:text-xl md:leading-relaxed">
          Good software comes from teams that can change it with confidence. That's what I work towards, whatever the stack.
        </p>

        <dl class="mt-12 grid gap-x-16 gap-y-12 md:mt-16 md:gap-y-10 md:grid-cols-2">
          <div v-for="value in values" :key="value.title">
            <dt class="font-display text-xl font-bold tracking-tight md:text-2xl">{{ value.title }}</dt>
            <dd class="mt-3 max-w-[52ch] text-lg text-cobalt-pale">{{ value.text }}</dd>
          </div>
        </dl>
      </div>
    </div>

    <div class="bg-paper py-24 text-ink md:py-36">
      <div class="page">
        <h2 class="mb-10 text-3xl font-extrabold md:mb-0 md:text-5xl">Experience</h2>
        <article v-for="(job, i) in jobs" :key="job.company" class="job bleed" :class="job.class" :style="{ '--i': i }">
          <div>
            <h3>
              <a :href="job.link" target="_blank" rel="noopener" class="inline-block transition-opacity hover:opacity-80">
                <img :src="job.logo" :alt="job.company" class="w-auto" :class="job.logoSize" />
              </a>
            </h3>
            <p class="mt-6 font-semibold">{{ job.role }}</p>
            <p class="flex flex-wrap gap-x-4">
              {{ job.period }}
              <a v-if="job.product" :href="job.product.link" target="_blank" rel="noopener" class="font-semibold underline decoration-2 underline-offset-4">{{ job.product.name }}</a>
            </p>
            <ul class="mt-8 max-w-[56ch] list-disc space-y-4 pl-5 md:mt-7 md:space-y-2.5">
              <li v-for="point in job.points" :key="point" class="pl-1">{{ point }}</li>
            </ul>
          </div>
          <JobVisual :name="job.visual" />
        </article>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import capisoft from '@/assets/companies/capisoft.webp'
import dongit from '@/assets/companies/dongit.svg'
import myparcel from '@/assets/companies/myparcel.svg'
import JobVisual, { type Visual } from '@components/JobVisual.vue'

interface Job {
  company: string
  role: string
  period: string
  link: string
  points: string[]
  product?: { name: string; link: string }
  visual: Visual
  class: string
  logo: string
  logoSize: string
}

const values = [
  { title: 'Ownership to the end', text: "The work isn't done when the code is merged. It's done when it runs well in production and people can rely on it." },
  { title: 'Small, safe steps', text: 'Big changes go in piece by piece, so the product keeps working and there is always a way back.' },
  { title: 'Tests that earn trust', text: 'Automated tests let everyone change code without fear, including code they have never seen before.' },
  { title: 'A faster team', text: 'A good template, tool or pipeline helps every colleague, every day. That is often worth more than one more feature.' },
]

const jobs: Job[] = [
  {
    company: 'MyParcel',
    logo: myparcel,
    logoSize: 'h-8 md:h-10',
    visual: 'flow',
    class: 'bg-[#0f7859] text-white',
    role: 'Software Engineer',
    period: 'January 2025 to now',
    link: 'https://www.myparcel.com',
    points: [
      'Design and build integrations with carriers, marketplaces and warehouses, from label to return',
      'Built the warehouse integrations from scratch, with a template that sets up new services automatically',
      'Build the web apps that customers and staff use to manage shipments and track orders',
      'Maintain the pipelines that test every service, check its security and release it',
      "Led the team's move to AI, with agents that can safely use our internal systems",
    ],
  },
  {
    company: 'DongIT',
    logo: dongit,
    logoSize: 'h-10 md:h-12',
    visual: 'scan',
    class: 'bg-ink text-white',
    role: 'Software Engineer',
    period: 'August 2023 to December 2024',
    link: 'https://www.dongit.nl',
    product: { name: 'Security Reporter', link: 'https://securityreporter.com' },
    points: [
      'Core developer of Reporter, a platform for running and reporting penetration tests',
      'Moved its Laravel frontend to a Vue.js app step by step, while the old one kept running',
      'Set up Vitest and Playwright, and wrote the first frontend tests',
    ],
  },
  {
    company: 'Capisoft',
    logo: capisoft,
    logoSize: 'h-8 md:h-10',
    visual: 'devices',
    class: 'bg-blue-pale',
    role: 'Full-stack Developer',
    period: 'February 2022 to July 2023',
    link: 'https://www.capisoft.nl',
    points: [
      'Built web, mobile and desktop apps for clients from start to finish, frontend and backend',
      'Led frontend development and planned features together with stakeholders',
      'Took over existing codebases, adding tests before making changes',
    ],
  },
]
</script>

<style scoped>
.job {
  display: grid;
  gap: 3rem;
  margin-top: 1.25rem;
  border-radius: 2rem;
  padding: 2.5rem 1.5rem;
}

@media (min-width: 768px) {
  .job {
    padding: 2.5rem;
  }
}

@media (min-width: 1024px) {
  .job {
    grid-template-columns: 1.1fr 1fr;
    align-items: center;
    gap: 4rem;
    min-height: 35rem;
    margin-top: 2.5rem;
    border-radius: 2.5rem;
    padding: 3rem 3.5rem;
  }
}

/* Each card slides over the one before, which stays visible as an edge. */
@media (min-width: 1024px) and (min-height: 700px) {
  .job {
    position: sticky;
    top: calc(5.5rem + var(--i) * 1rem);
    /* Keeps the edges apart when the stack scrolls away. */
    margin-bottom: calc((2 - var(--i)) * 1rem);
  }
}
</style>
