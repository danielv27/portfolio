import { ref } from 'vue'

/** Goes up each time the page has moved without scrolling through what is in between. */
export const jumps = ref(0)

const EASE = 'cubic-bezier(0.76, 0, 0.24, 1)'
let target: HTMLElement | null = null

/** Links to a section go behind a curtain, unless the page is already there. */
async function onClick(event: MouseEvent) {
  if (event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
  const hash = (event.target as Element).closest?.('a')?.getAttribute('href')
  if (!hash || !/^#./.test(hash)) return
  const section = document.getElementById(hash.slice(1))
  if (!section || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  if (!target && Math.abs(section.getBoundingClientRect().top) < window.innerHeight * 0.1) return

  event.preventDefault()
  const busy = target !== null
  target = section
  if (busy) return

  const curtain = document.createElement('div')
  curtain.className = 'curtain'
  document.body.append(curtain)
  try {
    await curtain.animate({ transform: ['translateY(100%)', 'none'] }, { duration: 380, easing: EASE, fill: 'forwards' }).finished
    const root = document.documentElement
    root.style.scrollBehavior = 'auto'
    // The address also moves keyboard focus on to the section.
    location.hash = target.id
    target.scrollIntoView()
    root.style.scrollBehavior = ''
    target = null
    jumps.value++
    // Two frames, so the 3D view is drawn in its new place before it shows.
    await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))
    await curtain.animate({ transform: ['none', 'translateY(-100%)'] }, { duration: 480, easing: EASE, fill: 'forwards' }).finished
  } finally {
    target = null
    curtain.remove()
  }
}

document.addEventListener('click', onClick)
