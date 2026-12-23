import { computed, reactive, ref } from 'vue'

/** Numbers and requests shared by the 3D demos and the text beside them. */
export const orders = reactive({ requested: 0, waiting: 0, done: 0 })
export const containers = reactive({ requested: 0, running: 30, total: 30, restarted: 0 })

/** Hobbies by position: gym, running, padel, guitar, games. Pointing at one goes before the one scrolled to. */
export const pointed = ref(-1)
export const scrolled = ref(-1)
export const hobby = computed(() => (pointed.value >= 0 ? pointed.value : scrolled.value))
