<template>
  <article id="homelab" class="pointer-events-auto bg-blue-pale py-24 md:py-36">
    <div class="page grid items-center gap-16 md:gap-12 lg:grid-cols-[1fr_1.15fr] lg:gap-16">
      <div>
        <h2 class="text-4xl font-extrabold md:text-6xl">My homelab</h2>
        <p class="mt-6 max-w-[48ch] text-lg md:text-xl md:leading-relaxed">
          You learn the most about software by keeping it running. More than 30 containers on a server at home are good practice
          for what comes after a release: updates, monitoring and the odd outage.
        </p>
        <TechList class="mt-7" :names="['Proxmox', 'Linux', 'Docker', 'Tailscale']" />

        <h3 class="mt-12 text-xl font-bold md:text-2xl">Reaching it from anywhere</h3>
        <p class="mt-3 max-w-[48ch]">
          When I'm out, my phone and laptop connect through Tailscale, a VPN. Everything then opens at the same addresses
          as at home.
        </p>
        <div class="route" aria-hidden="true">
          <span class="end">My phone</span>
          <span class="tunnel"><i /></span>
          <span class="end">My server</span>
        </div>
      </div>

      <dl class="rack bleed">
        <div v-for="(service, unit) in services" :key="service.name" class="unit">
          <TechLogo :name="service.name" class="logo" />
          <div>
            <dt>{{ service.name }}</dt>
            <dd>{{ service.text }}</dd>
          </div>
          <i class="light" :style="{ animationDelay: `${-unit * 0.83}s` }" aria-hidden="true" />
        </div>
      </dl>
    </div>

    <div class="page mt-24 md:mt-28">
      <h3 class="text-2xl font-bold md:text-4xl">Apps made for it</h3>
      <p class="mt-4 max-w-[62ch] md:text-lg">Small tools for everyday problems, designed for my own use and built with Claude, an AI model.</p>
      <div class="bleed mt-10 grid gap-5 md:gap-6 lg:grid-cols-2 lg:gap-8">
        <figure v-for="app in phoneApps" :key="app.name" class="phone-app" :class="app.class">
          <figcaption>
            <h4 class="font-display text-2xl font-bold tracking-tight md:text-3xl">{{ app.name }}</h4>
            <p class="mt-3 text-lg">{{ app.text }}</p>
          </figcaption>
          <img :src="app.image" :alt="app.alt" width="780" height="1688" loading="lazy" />
        </figure>
        <figure v-for="app in wideApps" :key="app.name" class="overflow-hidden rounded-[2rem] bg-white">
          <img :src="app.image" :alt="app.alt" width="1280" height="750" loading="lazy" class="aspect-[1280/750] w-full object-cover" />
          <figcaption class="p-6 md:p-8">
            <h4 class="font-display text-xl font-bold tracking-tight md:text-2xl">{{ app.name }}</h4>
            <p class="mt-2">{{ app.text }}</p>
          </figcaption>
        </figure>
      </div>
    </div>
  </article>
</template>

<script setup lang="ts">
import TechList from '@components/TechList.vue'
import TechLogo from '@components/TechLogo.vue'
import codingSessions from '@assets/coding-sessions.webp'
import dutchPractice from '@assets/dutch-practice.webp'
import foodLog from '@assets/food-log.webp'
import lift from '@assets/lift.webp'
import isle from '@assets/isle.webp'
import livingWindow from '@assets/living-window.webp'
import type { Tech } from '@/data/logos'

const services: { name: Tech; text: string }[] = [
  { name: 'Home Assistant', text: 'Runs my smart home.' },
  { name: 'Matter', text: 'Connects smart devices of different brands.' },
  { name: 'AdGuard', text: 'Blocks ads and handles DNS for my whole network.' },
  { name: 'Caddy', text: 'Gives every service its own address.' },
  { name: 'Uptime Kuma', text: 'Checks that everything is up, with a status page.' },
  { name: 'Beszel', text: 'Tracks the load of the server and each container.' },
  { name: 'Dozzle', text: 'Shows the logs of every container, live.' },
  { name: 'Homepage', text: 'Puts it all on one dashboard.' },
]

const wideApps = [
  {
    name: 'Isle',
    text: 'A 3D pirate game for the browser. You sail between islands, gather a crew and piece together a torn treasure map.',
    image: isle,
    alt: 'A pirate on a wooden pier, looking at a village on a green island',
  },
  {
    name: 'Living window',
    text: "A display under my TV with the real sky, weather and state of the house. The sun and moon are where they are outside.",
    image: livingWindow,
    alt: 'Dutch rooftops at dusk with the time, the weather and the room temperature',
  },
]

const phoneApps = [
  {
    name: 'Lift',
    text: 'Reads my gym log and plans the next session, set by set. Every change comes with the reason for it.',
    image: lift,
    alt: 'Lift with the next push session: new weights for each set and why they go up',
    class: 'bg-cobalt text-white',
  },
  {
    name: 'Food log',
    text: "Logs a meal in a few taps and shows what's left for the day. An AI assistant can answer questions about the same data.",
    image: foodLog,
    alt: 'Food log with the calories, protein, carbs and fat eaten today',
    class: 'bg-white',
  },
  {
    name: 'Dutch practice',
    text: 'Ten minutes a day on the Dutch words I actually hear, starting with the ones I hear most.',
    image: dutchPractice,
    alt: 'Dutch practice, drawn as a school notebook, with four words done and the fifth waiting',
    class: 'bg-paper',
  },
  {
    name: 'Coding sessions',
    text: "Every AI coding session on the server in one list, with the ones that need an answer on top. It works from my phone.",
    image: codingSessions,
    alt: 'Coding sessions as units in a server rack, one of them waiting for an answer',
    class: 'bg-ink text-white',
  },
]
</script>

<style scoped>
.phone-app {
  display: grid;
  gap: 2.5rem;
  overflow: hidden;
  border-radius: 2rem;
  padding: 2.5rem 1.5rem 0;
}

/* The phone runs off the bottom of its card. */
.phone-app img {
  width: min(100%, 18rem);
  height: 24rem;
  margin-inline: auto;
  border: 0.45rem solid #060d1c;
  border-bottom: 0;
  border-radius: 2.2rem 2.2rem 0 0;
  object-fit: cover;
  object-position: top;
}

.phone-app.bg-ink img {
  border-color: #2b4680;
}

@media (min-width: 640px) {
  .phone-app {
    grid-template-columns: 1fr 17rem;
    padding: 2.5rem 2.5rem 0;
  }

  .phone-app img {
    width: 17rem;
    height: 27rem;
  }
}

.rack {
  display: grid;
  gap: 0.6rem;
  border-radius: 2rem;
  background: #0c1a33;
  padding: 1rem;
  color: #fff;
}

.unit {
  display: grid;
  grid-template-columns: 2.25rem 1fr auto;
  align-items: center;
  gap: 1.1rem;
  border-radius: 1.1rem;
  background: #172b4f;
  padding: 0.85rem 1.25rem;
}

.logo {
  width: 2.25rem;
  height: 2.25rem;
}

.unit dt {
  font-size: 1.0625rem;
  font-weight: 700;
}

.unit dd {
  color: #cddcff;
  line-height: 1.4;
}

.light {
  width: 0.6rem;
  height: 0.6rem;
  border-radius: 50%;
  background: #bfe3ff;
  animation: blink 4s infinite;
}

@media (max-width: 767px) {
  .rack {
    padding: 0.75rem;
  }

  .unit {
    padding: 1.1rem 1.1rem;
  }

  .unit dd {
    margin-top: 0.15rem;
  }
}

.route {
  display: flex;
  align-items: center;
  max-width: 30rem;
  margin-top: 1.5rem;
  font-weight: 600;
}

.end {
  flex-shrink: 0;
  border-radius: 999px;
  background: #0c1a33;
  padding: 0.6rem 1.1rem;
  color: #fff;
}

.tunnel {
  position: relative;
  flex: 1;
  height: 0.9rem;
  overflow: hidden;
  background: #2f6bf2;
}

.tunnel i {
  position: absolute;
  inset: 0;
  background: radial-gradient(circle, #fff 0.18rem, transparent 0.22rem) 0 50% / 1.5rem 100%;
  animation: travel 1.1s linear infinite;
}

@keyframes travel {
  to {
    background-position-x: 1.5rem;
  }
}

@keyframes blink {
  0%, 62%, 74%, 100% {
    opacity: 1;
  }

  68% {
    opacity: 0.25;
  }
}
</style>
