import { ref } from 'vue'
import rayman from '@/data/rayman.json'

/** Address, name, calls compared, instructions in the original. */
export type GameFunction = [string, string, number, string]

/** Shared by the 3D scene, which lights the cells, and the text beside it. */
export const count = ref(rayman.native)
export const functions = ref<GameFunction[]>([])
export const pickedIndex = ref(-1)
