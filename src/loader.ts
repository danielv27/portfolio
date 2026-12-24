import { ref } from 'vue'

/** The loading screen itself is in index.html, so that it shows before anything else has arrived. */
declare global {
  interface Window {
    loader?: {
      reach(share: number): void
      /** Calls `opening` once the page starts to show, and is done when nothing covers it any more. */
      finish(opening: () => void): Promise<void>
    }
  }
}

/** True until the loading screen is gone. The opening waits for it. */
export const loading = ref(true)

/** After this long the page shows without the parts that are still on their way. */
const PATIENCE = 9000

const part = { fonts: 0.25, view: 0.6 }
let reached = 0.15

const arrived = (share: number) => {
  reached += share
  window.loader?.reach(reached)
}

/** Lifts the loading screen once the fonts and the 3D view are there. */
export async function load(view: Promise<unknown>) {
  document.documentElement.classList.add('loading')
  window.loader?.reach(reached)
  const fonts = Promise.all(['800 1em "Unbounded Variable"', '400 1em "Onest Variable"'].map((font) => document.fonts.load(font)))
  await Promise.race([
    Promise.allSettled([fonts.then(() => arrived(part.fonts)), view.then(() => arrived(part.view))]),
    new Promise((done) => setTimeout(done, PATIENCE)),
  ])
  const show = () => document.documentElement.classList.remove('loading')
  await window.loader?.finish(show)
  show()
  loading.value = false
}
