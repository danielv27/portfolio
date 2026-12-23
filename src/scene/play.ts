import { computed, reactive, ref } from 'vue'

/** Numbers and requests shared by the 3D demos and the text beside them. */
export const orders = reactive({ requested: 0, waiting: 0, done: 0 })
export const containers = reactive({ requested: 0, running: 30, total: 30, restarted: 0 })

/** Hobbies by position: gym, running, padel, guitar, games. Pointing at one goes before the one scrolled to. */
export const pointed = ref(-1)
export const scrolled = ref(-1)
/** How far the hobbies have moved up on their way out, in screens. */
export const leaving = ref(0)
export const hobby = computed(() => (pointed.value >= 0 ? pointed.value : scrolled.value))

/** What the console shows on the first page: a drawing, its parts, or the finished thing. */
export type Act = 'design' | 'build' | 'deploy'
export const act = ref<Act>('deploy')
/** Whether the word for the current act is lit. */
export const busy = ref(false)
let timer = 0

/** Shows an act. With a time in ms, the console goes back to normal after it. */
export function perform(next: Act, time = 0) {
  clearTimeout(timer)
  act.value = next
  busy.value = true
  if (time) timer = window.setTimeout(next === 'deploy' ? () => { busy.value = false } : () => perform('deploy', 900), time)
}

/** Plays all three once, when the page opens at the top. */
export function introduce() {
  perform('design')
  timer = window.setTimeout(() => {
    perform('build')
    timer = window.setTimeout(() => perform('deploy', 1100), 1900)
  }, 1900)
}
