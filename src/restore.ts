const KEY = 'scroll'

/**
 * Keeps the visitor's place on a refresh. The browser would do this itself, but it scrolls there
 * step by step while the page is still being built. Call before mounting, and the result after.
 */
export function keepPlace() {
  const [entry] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[]
  const saved = entry?.type === 'reload' || entry?.type === 'back_forward' ? sessionStorage.getItem(KEY) : null
  const { hash } = location

  history.scrollRestoration = 'manual'
  // Without this the browser goes to the section in the address instead of the visitor's place.
  if (hash) history.replaceState(history.state, '', location.pathname + location.search)

  window.addEventListener('pagehide', () => {
    sessionStorage.setItem(KEY, String(window.scrollY))
    history.scrollRestoration = 'manual'
  })

  return () => {
    const place = () => {
      if (saved !== null) window.scrollTo(0, Number(saved))
      else if (hash) document.getElementById(hash.slice(1))?.scrollIntoView()
    }
    place()

    const settle = () => requestAnimationFrame(() => {
      if (hash) history.replaceState(history.state, '', hash)
      // From here on the back button works as usual, and nearby links scroll smoothly.
      history.scrollRestoration = 'auto'
      document.documentElement.classList.add('settled')
    })
    if (document.readyState === 'complete') settle()
    else window.addEventListener('load', settle, { once: true })
  }
}
