/** One entry per scroll step: hero, frontend, backend, infrastructure, projects, Rayman 3, OpenLF2, hobbies. */
export interface Step {
  ground: string
  /** Distance of each layer from the mainboard along the console's depth axis. */
  front: number
  board: number
  power: number
  back: number
  /** Point in console space the view centres on. */
  focus: [number, number, number]
  rotation: [number, number, number]
  scale: number
  /** The view fills with the screen, whatever the scale says. */
  zoom?: boolean
}

export const RAYMAN = 5
/** Progress from which the hobbies are in view, on their way in after OpenLF2. */
export const SWAP = 6.3

export const steps: Step[] = [
  { ground: '#bfe3ff', front: 0, board: 0, power: 0, back: 0, focus: [0, 0, 0], rotation: [-0.34, -0.46, 0.12], scale: 1 },
  { ground: '#0c1a33', front: 0, board: 0, power: 0, back: 0, focus: [0, 0.03, 0.357], rotation: [0, 0, 0], scale: 3, zoom: true },
  { ground: '#f7f5ef', front: 4.3, board: 0, power: -2.3, back: -3.6, focus: [0, 0, 0.2], rotation: [-0.86, 0, 0.42], scale: 1.08 },
  { ground: '#d6dfeb', front: 10.5, board: 4.9, power: 0, back: -1.7, focus: [0, 0, 0], rotation: [-0.86, 0, 0.6], scale: 1.16 },
  { ground: '#f7f5ef', front: 9, board: 0, power: -3, back: -4.5, focus: [0, 0, -0.4], rotation: [-0.8, 0, 0.5], scale: 1.16 },
  { ground: '#0c1a33', front: 9, board: 0, power: -3, back: -4.5, focus: [0, 0, 0.1], rotation: [-0.8, 0, 0.3], scale: 4.7 },
  { ground: '#bfe3ff', front: 0, board: 0, power: 0, back: 0, focus: [0, 0, 0], rotation: [-0.3, -0.3, 0.07], scale: 0.97 },
  // The console leaves upwards and the hobbies come in from below.
  { ground: '#f7f5ef', front: 0, board: 0, power: 0, back: 0, focus: [0, 0, 0], rotation: [-0.3, -0.3, 0.07], scale: 0.97 },
]
