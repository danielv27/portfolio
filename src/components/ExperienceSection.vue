<template>
  <section id="experience" class="pointer-events-auto bg-paper py-24 md:py-36">
    <div class="page">
      <h2 class="mb-10 text-4xl font-extrabold md:mb-20 md:text-6xl">Experience</h2>
      <article v-for="(job, i) in jobs" :key="job.company" class="job bleed" :class="job.class" :style="{ '--i': i }">
        <div>
          <h3>
            <a :href="job.link" target="_blank" rel="noopener" class="inline-block transition-opacity hover:opacity-80">
              <img :src="job.logo" :alt="job.company" class="w-auto" :class="job.logoSize" />
            </a>
          </h3>
          <p class="mt-6 font-semibold">{{ job.role }}</p>
          <p class="flex flex-wrap gap-x-4">
            <span>{{ period(job) }} <span class="whitespace-nowrap">({{ duration(job) }})</span></span>
            <a v-if="job.product" :href="job.product.link" target="_blank" rel="noopener" class="font-semibold underline decoration-2 underline-offset-4">{{ job.product.name }}</a>
          </p>
          <ul class="mt-8 max-w-[56ch] list-disc space-y-4 pl-5 md:mt-7 md:space-y-2.5">
            <li v-for="point in job.points" :key="point" class="pl-1">{{ point }}</li>
          </ul>
        </div>
        <JobVisual :name="job.visual" />
      </article>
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
  /** Year and month. Without an end it's the current job. */
  start: [number, number]
  end?: [number, number]
  link: string
  points: string[]
  product?: { name: string; link: string }
  visual: Visual
  class: string
  logo: string
  logoSize: string
}

const monthName = ([year, month]: [number, number]) =>
  new Date(year, month - 1).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })

const period = ({ start, end }: Job) => `${monthName(start)} to ${end ? monthName(end) : 'now'}`

/** Counts the first and the last month, like LinkedIn does. */
function duration({ start, end }: Job) {
  const today = new Date()
  const [year, month] = end ?? [today.getFullYear(), today.getMonth() + 1]
  const total = (year - start[0]) * 12 + month - start[1] + 1
  const parts = [[Math.floor(total / 12), 'year'], [total % 12, 'month']] as const
  return parts.filter(([n]) => n).map(([n, unit]) => `${n} ${unit}${n > 1 ? 's' : ''}`).join(' ')
}

const jobs: Job[] = [
  {
    company: 'MyParcel',
    logo: myparcel,
    logoSize: 'h-8 md:h-10',
    visual: 'flow',
    class: 'bg-[#0f7859] text-white',
    role: 'Software Engineer',
    start: [2025, 1],
    link: 'https://www.myparcel.com',
    points: [
      'Design and build integrations with carriers, marketplaces and warehouses, including labels and returns',
      'Built the warehouse integrations from scratch, with a template that sets up new services automatically',
      'Build the web apps that customers and staff use to manage shipments and track orders',
      'Maintain the pipelines that test every service, check its security and release it',
      'Help customers when something goes wrong and fix the cause in production',
    ],
  },
  {
    company: 'DongIT',
    logo: dongit,
    logoSize: 'h-10 md:h-12',
    visual: 'scan',
    class: 'bg-ink text-white',
    role: 'Software Engineer',
    start: [2023, 8],
    end: [2024, 12],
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
    start: [2022, 2],
    end: [2023, 7],
    link: 'https://www.capisoft.nl',
    points: [
      'Built complete web, mobile and desktop apps for clients, both frontend and backend',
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
