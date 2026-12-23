<template>
  <section id="education" class="pointer-events-auto bg-mist py-24 md:py-36">
    <div class="page">
      <h2 class="text-4xl font-extrabold md:text-6xl">Two degrees in Amsterdam</h2>

      <div class="bleed mt-14 grid gap-5 md:mt-20 md:gap-6 lg:grid-cols-2 lg:gap-8">
        <article v-for="degree in degrees" :key="degree.short" class="rounded-[2rem] px-6 py-10 md:p-12" :class="degree.class">
          <div class="flex flex-wrap items-start justify-between gap-3">
            <p class="font-display text-7xl font-extrabold leading-none tracking-tighter md:text-9xl" aria-hidden="true">{{ degree.short }}</p>
            <p v-if="degree.honour" class="whitespace-nowrap rounded-full bg-cobalt px-3 py-1.5 text-sm font-semibold text-white md:px-5 md:py-2 md:text-lg">{{ degree.honour }}</p>
          </div>
          <h3 class="mt-8 text-2xl font-bold md:text-3xl">{{ degree.title }}</h3>
          <p class="mt-3 text-lg font-semibold">{{ degree.place }}</p>
          <p class="mt-1">{{ degree.period }}</p>
          <p class="mt-6 max-w-[52ch] md:text-lg">{{ degree.text }}</p>
        </article>
      </div>

      <h3 class="mt-20 text-2xl font-bold md:mt-24 md:text-4xl">Alongside the studies</h3>
      <dl class="mt-8 grid gap-10 md:mt-10 md:grid-cols-2 lg:gap-8">
        <div v-for="role in roles" :key="role.title">
          <dt class="text-lg font-bold md:text-xl">{{ role.title }}</dt>
          <dd class="mt-3 md:mt-2 max-w-[52ch]">{{ role.text }}</dd>
        </div>
      </dl>
    </div>
  </section>
</template>

<script setup lang="ts">
const degrees = [
  {
    short: 'MSc',
    title: 'Software Engineering',
    place: 'University of Amsterdam',
    period: 'September 2023 to August 2024',
    text: 'Theory next to practice: the whole degree was combined with a job as a software engineer at DongIT. The thesis is a tool that finds security holes in C code and suggests fixes.',
    class: 'bg-ink text-white',
  },
  {
    short: 'BSc',
    title: 'Computer Science',
    honour: 'Cum laude',
    place: 'Vrije Universiteit Amsterdam',
    period: 'September 2020 to August 2023',
    text: "The thesis is a small language in TypeScript for configuring an open-source cloud and edge framework, made with the AtLarge research group.",
    class: 'bg-white',
  },
]

const roles = [
  {
    title: 'Teaching assistant, Vrije Universiteit',
    text: 'Explaining hard things simply, to small groups of Computer Science and AI students across many courses. September 2021 to January 2022.',
  },
  {
    title: 'Social coordinator, Vrije Universiteit',
    text: 'Planning and running activities that kept students connected outside the classroom. October 2020 to January 2022.',
  },
]
</script>
