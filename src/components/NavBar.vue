<template>
  <header class="pointer-events-none fixed inset-x-0 top-0 z-20 text-ink">
    <nav class="flex items-center justify-between px-6 py-4 md:px-12" aria-label="Main">
      <a href="#top" aria-label="Daniel Verner, back to top" class="pointer-events-auto flex h-[3.25rem] items-center rounded-full bg-white px-5">
        <span class="logo" :style="{ maskImage: `url(${logo})`, WebkitMaskImage: `url(${logo})` }" />
      </a>
      <div class="menu pointer-events-auto flex items-center rounded-full bg-white p-1 font-semibold text-ink lg:pl-7">
        <a v-for="item in items" :key="item.href" :href="item.href" class="hidden whitespace-nowrap py-2 decoration-2 underline-offset-8 hover:underline lg:block">
          {{ item.label }}
        </a>
        <a href="resume.pdf" target="_blank" rel="noopener" class="btn btn-solid min-h-11 px-5">
          Resume
        </a>
      </div>
    </nav>
  </header>
</template>

<script setup lang="ts">
import logo from '@assets/logo.png'

const items = [
  { label: 'Experience', href: '#experience' },
  { label: 'Degrees', href: '#education' },
  { label: 'Thesis work', href: '#thesis' },
  { label: 'Homelab', href: '#homelab' },
  { label: 'Open source', href: '#open-source' },
  { label: 'Hobbies', href: '#hobbies' },
  { label: 'Contact', href: '#contact' },
]
</script>

<style scoped>
.menu {
  gap: clamp(0.875rem, 3.5vw - 1.4rem, 1.75rem);
}

.logo {
  display: block;
  width: 4.25rem;
  aspect-ratio: 811 / 307;
  background: currentColor;
  mask-size: contain;
  -webkit-mask-size: contain;
  mask-repeat: no-repeat;
  -webkit-mask-repeat: no-repeat;
}
</style>
