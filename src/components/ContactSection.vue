<template>
  <section id="contact" class="pointer-events-auto bg-mist pb-12 pt-24 md:pt-28 lg:grid lg:min-h-svh lg:items-center">
    <div class="page grid gap-14 lg:grid-cols-2 lg:gap-20">
      <div>
        <h2 class="text-4xl font-extrabold md:text-6xl">Let's build something</h2>
        <p class="mt-6 max-w-[48ch] text-lg">
          Looking for someone who takes an idea all the way to production, and makes the team faster on the way? Send a message
          and you'll get a reply by email.
        </p>
        <img :src="portrait" width="800" height="800" loading="lazy" alt="Daniel Verner" class="mt-8 aspect-square w-52 rounded-[2rem] object-cover lg:w-[clamp(10rem,30svh,18rem)]" />
        <p class="mt-8 flex gap-6">
          <a class="link" href="https://github.com/danielv27" target="_blank" rel="noopener">GitHub</a>
          <a class="link" href="https://www.linkedin.com/in/daniel-verner-0819591b8/" target="_blank" rel="noopener">LinkedIn</a>
        </p>
      </div>

      <form class="space-y-6" @submit.prevent="submit">
        <div>
          <label for="name">Name</label>
          <input id="name" v-model="form.name" name="name" type="text" autocomplete="name" required />
        </div>
        <div>
          <label for="email">Email</label>
          <input id="email" v-model="form.email" name="email" type="email" autocomplete="email" required />
        </div>
        <div>
          <label for="message">Message</label>
          <textarea id="message" v-model="form.message" name="message" class="message" required />
        </div>
        <button type="submit" class="btn btn-solid disabled:opacity-60" :disabled="status === 'sending'">
          {{ status === 'sending' ? 'Sending' : 'Send message' }}
        </button>
        <p role="status" class="min-h-7 font-semibold">
          <template v-if="status === 'sent'">Thanks, your message is on its way.</template>
          <template v-else-if="status === 'failed'">Your message wasn't sent. Check your connection and try again, or reach me on LinkedIn.</template>
        </p>
      </form>
    </div>
  </section>
</template>

<script setup lang="ts">
import { reactive, ref } from 'vue'
import portrait from '@assets/profile.jpg'

const form = reactive({ name: '', email: '', message: '' })
const status = ref<'idle' | 'sending' | 'sent' | 'failed'>('idle')

async function submit() {
  status.value = 'sending'
  const body = new FormData()
  body.append('access_key', 'dfb2a6be-e8a2-433c-8ebe-87d69628cd8e')
  body.append('subject', 'Portfolio contact form')
  for (const [key, value] of Object.entries(form)) body.append(key, value)

  try {
    const response = await fetch('https://api.web3forms.com/submit', { method: 'POST', body })
    const { success } = await response.json()
    if (!success) throw new Error('Rejected by Web3Forms')
    Object.assign(form, { name: '', email: '', message: '' })
    status.value = 'sent'
  } catch {
    status.value = 'failed'
  }
}
</script>

<style scoped>
label {
  display: block;
  margin-bottom: 0.5rem;
  font-weight: 600;
}

input,
textarea {
  display: block;
  width: 100%;
  border-radius: 1rem;
  border: 2px solid transparent;
  background: #fff;
  padding: 0.85rem 1.1rem;
  caret-color: #1746c7;
  transition: border-color 0.2s;
}

/* Short enough for the whole section to fit below the menu. */
.message {
  height: clamp(8rem, 24svh, 14rem);
}

input:focus-visible,
textarea:focus-visible {
  outline: none;
  border-color: #1746c7;
}
</style>
