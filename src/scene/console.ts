import * as THREE from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { loading } from '../loader'
import { act, introduce, leaving } from './play'
import { createBlueprint } from './blueprint'
import { createPort } from './port'
import { createOrders } from './orders'
import { createHobbies } from './hobbies'
import { RAYMAN, steps, type Step } from './steps'
import { createField, type Field } from './field'
import { createDrive } from './drive'
import type { Press } from './fight'
import { createScreen } from './screen'

const PIANO = '#08080b'
const GRAPHITE = '#24242b'
const BOARD = '#0b57b8'

const clamp01 = (v: number) => Math.min(1, Math.max(0, v))
const MOVES = ['punch', 'kick', 'cast', 'jump'] as const
const mix = (a: number, b: number, t: number) => a + (b - a) * t
/** Rest on each step for a while, then move to the next one. */
const smooth = (t: number) => THREE.MathUtils.smoothstep(t, 0, 1)
const settle = (t: number) => {
  const x = clamp01((t - 0.18) / 0.64)
  return x * x * x * (x * (x * 6 - 15) + 10)
}

function pill(width: number, height: number, radius: number) {
  const s = new THREE.Shape()
  const w = width / 2
  const h = height / 2
  s.moveTo(-w + radius, -h)
  s.lineTo(w - radius, -h)
  s.absarc(w - radius, -h + radius, radius, -Math.PI / 2, 0, false)
  s.lineTo(w, h - radius)
  s.absarc(w - radius, h - radius, radius, 0, Math.PI / 2, false)
  s.lineTo(-w + radius, h)
  s.absarc(-w + radius, h - radius, radius, Math.PI / 2, Math.PI, false)
  s.lineTo(-w, -h + radius)
  s.absarc(-w + radius, -h + radius, radius, Math.PI, Math.PI * 1.5, false)
  return s
}

// Proportions follow the first PS Vita: 182 x 83.5 x 18.6 mm with a 5-inch 16:9 screen.
const W = 6.6
const H = 3.03
/** The ends start here and are a little flatter than a circle. */
const BEND = 1.9
const FLAT = 2.3
/** How far the front steps in at the corners, for the triggers at the top and the strap loops at the bottom. */
const TRIGGER = 0.25
const LOOP = 0.34

/** Height of the console's edge at a distance from its middle. */
function edgeAt(x: number, inset: number, step: number) {
  const h = H / 2 - inset
  const reach = W / 2 - BEND - inset
  const oval = x > BEND ? h * Math.pow(Math.max(0, 1 - Math.pow((x - BEND) / reach, FLAT)), 1 / FLAT) : h
  if (!step) return oval
  const start = 1.98 - inset
  const stepped = h - step * THREE.MathUtils.smoothstep(x, start, start + 0.27) - Math.max(0, x - start - 0.2) * 0.12
  // A soft corner where the step meets the rounded end.
  const blend = Math.max(0, 0.07 - Math.abs(oval - stepped)) / 0.07
  return x <= start ? h : Math.min(oval, stepped) - blend * blend * 0.0175
}

/** Outline of the console, anticlockwise. */
function contour(inset = 0, top = 0, bottom = 0) {
  const reach = W / 2 - BEND - inset
  const xs: number[] = []
  for (let i = 0; i <= 26; i++) xs.push(BEND + reach * Math.pow(Math.cos((i / 26) * 1.12), 2 / FLAT))
  const from = xs[xs.length - 1]
  for (let i = 1; i <= 34; i++) xs.push(from + (1.75 - from) * (i / 34))
  const quarter = (step: number) => xs.map((x) => new THREE.Vector2(x, edgeAt(x, inset, step)))
  const upper = quarter(top)
  const lower = quarter(bottom).slice(1)
  return [
    ...upper,
    ...upper.slice(1).reverse().map(({ x, y }) => new THREE.Vector2(-x, y)),
    new THREE.Vector2(-W / 2 + inset, 0),
    ...lower.map(({ x, y }) => new THREE.Vector2(-x, -y)),
    ...lower.slice().reverse().map(({ x, y }) => new THREE.Vector2(x, -y)),
  ]
}

/** The strip between two edges of the console, from one distance to another. */
function strip(from: number, to: number, outer: (x: number) => number, inner: (x: number) => number) {
  const xs = Array.from({ length: 25 }, (_, i) => from + ((to - from) * i) / 24)
  return [...xs.map((x) => new THREE.Vector2(x, inner(x))), ...xs.reverse().map((x) => new THREE.Vector2(x, outer(x)))]
}

function plate(shape: THREE.Shape, depth: number, bevel = 0.05) {
  const g = new THREE.ExtrudeGeometry(shape, {
    depth, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 5, curveSegments: 40,
  })
  g.translate(0, 0, -depth / 2)
  return g
}

function texture(canvas: HTMLCanvasElement) {
  const t = new THREE.CanvasTexture(canvas)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  return t
}

function drawing(width: number, height: number, draw: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas')
  c.width = width
  c.height = height
  draw(c.getContext('2d')!)
  return texture(c)
}

/** Circuit board artwork: copper areas, traces, vias and part outlines. */
function boardTexture() {
  return drawing(3072, 1290, (g) => {
    const cx = 1536
    const cy = 645
    // Fixed seed, so the board looks the same on every visit.
    let seed = 7
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    g.fillStyle = BOARD
    g.fillRect(0, 0, 3072, 1290)
    g.fillStyle = '#0a4da3'
    for (let i = 0; i < 26; i++) g.fillRect(random() * 2900, random() * 1200, 120 + random() * 340, 60 + random() * 190)

    g.lineCap = 'round'
    g.lineJoin = 'round'
    const trace = (points: [number, number][]) => {
      g.beginPath()
      points.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)))
      g.stroke()
    }
    const via = (x: number, y: number, r = 6) => {
      g.fillStyle = '#e2b866'
      g.beginPath()
      g.arc(x, y, r, 0, Math.PI * 2)
      g.fill()
      g.fillStyle = '#062f66'
      g.beginPath()
      g.arc(x, y, r * 0.45, 0, Math.PI * 2)
      g.fill()
    }
    g.strokeStyle = '#3f8be6'
    g.lineWidth = 3
    for (const side of [-1, 1]) {
      for (let i = 0; i < 58; i++) {
        const k = i - 28.5
        const y0 = cy + k * 6.6
        const x1 = cx + side * (430 + Math.abs(k) * 6.6)
        const rise = k * 12
        const x2 = x1 + side * Math.abs(rise)
        const x3 = x2 + side * (90 + random() * 560)
        trace([[cx + side * 300, y0], [x1, y0], [x2, y0 + rise], [x3, y0 + rise]])
        via(x3, y0 + rise)
      }
      for (let i = 0; i < 40; i++) {
        const k = i - 19.5
        const x0 = cx + k * 12
        const y1 = cy + side * (300 + Math.abs(k) * 5)
        trace([[x0, cy + side * 200], [x0, y1], [x0 + k * 9, y1 + side * Math.abs(k * 9)]])
      }
    }
    for (let i = 0; i < 420; i++) via(random() * 3072, random() * 1290, 3 + random() * 2)

    g.strokeStyle = '#dcecff'
    g.fillStyle = '#dcecff'
    g.lineWidth = 3
    g.font = '600 26px ui-monospace, Menlo, monospace'
    for (const [x, y, w, h, name] of [
      [cx - 420, cy - 260, 840, 520, 'U1'], [690, 150, 300, 230, 'U2'], [2082, 150, 300, 230, 'U3'],
      [690, 900, 300, 230, 'U4'], [2082, 900, 300, 230, 'U5'],
    ] as const) {
      g.strokeRect(x, y, w, h)
      g.fillText(name, x + 8, y - 12)
    }
    g.fillText('DBV-1000  REV 3', 1290, 1095)
  })
}

const chipTexture = (lines: string[]) => drawing(512, 340, (g) => {
  g.fillStyle = '#16161b'
  g.fillRect(0, 0, 512, 340)
  g.fillStyle = '#9a9aa8'
  g.font = '500 44px ui-monospace, Menlo, monospace'
  lines.forEach((line, i) => g.fillText(line, 46, 120 + i * 64))
  g.beginPath()
  g.arc(54, 44, 13, 0, Math.PI * 2)
  g.fill()
})

type Shape = 'triangle' | 'circle' | 'cross' | 'square'

const shapeTexture = (shape: Shape, color: string) => drawing(128, 128, (g) => {
  g.strokeStyle = color
  g.lineWidth = 9
  g.lineJoin = 'round'
  g.lineCap = 'round'
  g.beginPath()
  if (shape === 'triangle') {
    g.moveTo(64, 26)
    g.lineTo(99, 86)
    g.lineTo(29, 86)
    g.closePath()
  } else if (shape === 'circle') {
    g.arc(64, 64, 34, 0, Math.PI * 2)
  } else if (shape === 'cross') {
    g.moveTo(34, 34)
    g.lineTo(94, 94)
    g.moveTo(94, 34)
    g.lineTo(34, 94)
  } else {
    g.rect(34, 34, 60, 60)
  }
  g.stroke()
})

const shadowTexture = () => drawing(512, 320, (g) => {
  g.filter = 'blur(38px)'
  g.fillStyle = '#0c1a33'
  g.beginPath()
  g.roundRect(90, 95, 332, 130, 65)
  g.fill()
})

interface Control {
  kind: 'button' | 'stick' | 'cross'
  group: THREE.Group
  target: THREE.Mesh
  color: string
  /** What the button does in the stickmen's fight. */
  move?: Press
  /** How far a button goes in. */
  travel: number
  held: boolean
  goal: THREE.Vector2
  at: THREE.Vector2
}

export interface ConsoleScene {
  setProgress(value: number): void
  setPointer(x: number, y: number): void
  setActive(value: boolean): void
  /** When the pictures for the screen are there. */
  loaded: Promise<unknown>
  /** Take the pose for the current progress at once. */
  snap(): void
  resize(): void
  /** Point at the game on the screen, which hands over the paddle near its line. */
  play(x: number, y: number): void
  /** Returns the index of the lit cell under the pointer, or -1. */
  pick(x: number, y: number): number
  highlight(index: number): void
  /** Presses the button or takes the stick at this point. False if there is none. */
  press(x: number, y: number): boolean
  drag(x: number, y: number): void
  release(): void
  /** Which kind of control is at this point. */
  touches(x: number, y: number): 'button' | 'stick' | 'cross' | undefined
  /** Which hobby's object is at this point, or -1. */
  hobby(x: number, y: number): number
  /** Whether a running container is at this point; `stop` knocks it out. */
  container(x: number, y: number, stop: boolean): boolean
  dispose(): void
}

export function createConsole(
  canvas: HTMLCanvasElement,
  options: { portrait: string; logo: string; reducedMotion: boolean; onFill: (share: number) => void },
): ConsoleScene {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' })
  renderer.toneMapping = THREE.NeutralToneMapping
  renderer.toneMappingExposure = 1

  const scene = new THREE.Scene()
  const pmrem = new THREE.PMREMGenerator(renderer)
  const environment = pmrem.fromScene(new RoomEnvironment(), 0.03)
  scene.environment = environment.texture
  scene.environmentIntensity = 0.6
  pmrem.dispose()

  const key = new THREE.DirectionalLight('#ffffff', 1.55)
  key.position.set(-4, 7, 8)
  const rim = new THREE.DirectionalLight('#ffd9d4', 0.6)
  rim.position.set(7, -2, 4)
  scene.add(key, rim)

  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 80)
  camera.position.z = 16

  const root = new THREE.Group()
  const front = new THREE.Group()
  const board = new THREE.Group()
  const power = new THREE.Group()
  const back = new THREE.Group()
  root.add(front, board, power, back)
  scene.add(root)

  // Everything except the function field fades out during the dive into the chip.
  const material = (params: THREE.MeshPhysicalMaterialParameters) => {
    const m = new THREE.MeshPhysicalMaterial({ roughness: 0.4, ...params })
    return m
  }
  const add = (group: THREE.Group, geometry: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) => {
    const mesh = new THREE.Mesh(geometry, m)
    mesh.position.set(x, y, z)
    group.add(mesh)
    return mesh
  }

  const piano = material({ color: PIANO, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 0.9 })
  const matte = material({ color: GRAPHITE, roughness: 0.62 })
  const rubber = material({ color: '#17171c', roughness: 0.75 })
  const chrome = material({ color: '#cfd2da', roughness: 0.22, metalness: 1, envMapIntensity: 1.8 })
  const steel = material({ color: '#b9bcc6', roughness: 0.42, metalness: 0.9, envMapIntensity: 1.5 })
  const hole = material({ color: '#4a4a55', roughness: 0.9 })
  const smoke = material({ color: '#3a3a46', roughness: 0.08, transparent: true, opacity: 0.76, clearcoat: 1, envMapIntensity: 1.6 })
  const decal = (map: THREE.Texture) => {
    const m = new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false })
    return m
  }
  const facing = (geometry: THREE.BufferGeometry) => geometry.rotateX(Math.PI / 2)

  // Front: glass, screen, metal rim and controls.
  add(front, plate(new THREE.Shape(contour(0.06, TRIGGER, LOOP)), 0.06, 0.055), piano, 0, 0, 0.27)
  const rimShape = new THREE.Shape(contour(0.025, TRIGGER))
  rimShape.holes.push(new THREE.Path(contour(0.15, TRIGGER, LOOP).reverse()))
  // The openings for a strap, in the bottom corners.
  const loop = strip(2.2, 2.86, (x) => edgeAt(x, 0.085, 0), (x) => edgeAt(x, -0.015, LOOP))
  rimShape.holes.push(new THREE.Path(loop.map(({ x, y }) => new THREE.Vector2(x, -y))))
  rimShape.holes.push(new THREE.Path(loop.map(({ x, y }) => new THREE.Vector2(-x, -y)).reverse()))
  add(front, plate(rimShape, 0.1, 0.03), chrome, 0, 0, 0.13)

  const screen = createScreen(options.portrait, options.logo, options.reducedMotion)
  const TOP = 0.357
  const display = add(front, new THREE.PlaneGeometry(4.0, 2.267), screen.material, 0, 0.03, TOP)
  // A clear sheet over the screen catches the room lights like glass.
  const glass = material({
    color: '#ffffff', transparent: true, opacity: 0.07, roughness: 0.04, clearcoat: 1, clearcoatRoughness: 0, envMapIntensity: 2.4,
  })
  glass.depthWrite = false
  add(front, new THREE.PlaneGeometry(4.0, 2.267), glass, 0, 0.03, TOP + 0.004)

  const dish = facing(new THREE.CylinderGeometry(0.44, 0.44, 0.012, 56))
  add(front, dish, matte, -2.6, 0.5, TOP)
  // Everything you can press or push has its own group and a larger, unseen target.
  const controls: Control[] = []
  const control = (kind: Control['kind'], x: number, y: number, reach: number, color = '#9cc4ff') => {
    const group = new THREE.Group()
    group.position.set(x, y, TOP)
    front.add(group)
    const target = new THREE.Mesh(new THREE.CircleGeometry(reach, 24), rubber)
    target.position.set(x, y, TOP + 0.12)
    target.visible = false
    front.add(target)
    controls.push({ kind, group, target, color, travel: 0.055, held: false, goal: new THREE.Vector2(), at: new THREE.Vector2() })
    return group
  }
  const cross = control('cross', -2.6, 0.5, 0.46)
  const armLong = new RoundedBoxGeometry(0.68, 0.225, 0.1, 4, 0.04)
  add(cross, armLong, piano, 0, 0, 0.045)
  add(cross, armLong, piano, 0, 0, 0.045).rotation.z = Math.PI / 2
  const arrow = new THREE.CircleGeometry(0.042, 3)
  for (let i = 0; i < 4; i++) {
    const angle = (i * Math.PI) / 2
    add(cross, arrow, hole, Math.cos(angle) * 0.25, Math.sin(angle) * 0.25, 0.097).rotation.z = angle
  }

  const button = facing(new THREE.CylinderGeometry(0.132, 0.14, 0.1, 48))
  const collar = new THREE.TorusGeometry(0.15, 0.012, 10, 48)
  const shapePlane = new THREE.PlaneGeometry(0.2, 0.2)
  for (const [x, y, shape, color, move] of [
    [2.6, 0.77, 'triangle', '#4fd6b0', 'cast'], [2.87, 0.5, 'circle', '#ff6f66', 'kick'],
    [2.6, 0.23, 'cross', '#7fb4ff', 'jump'], [2.33, 0.5, 'square', '#f29ad0', 'punch'],
  ] as const) {
    add(front, collar, matte, x, y, TOP)
    const key = control('button', x, y, 0.19, color)
    controls[controls.length - 1].move = move
    add(key, button, piano, 0, 0, 0.04)
    add(key, shapePlane, decal(shapeTexture(shape, color)), 0, 0, 0.093)
  }

  // Low, wide sticks with a dished rubber top.
  const well = new THREE.TorusGeometry(0.29, 0.022, 12, 64)
  const stem = facing(new THREE.CylinderGeometry(0.13, 0.2, 0.12, 40))
  const cap = facing(new THREE.CylinderGeometry(0.235, 0.22, 0.05, 56))
  const lip = new THREE.TorusGeometry(0.205, 0.03, 14, 56)
  for (const x of [-2.52, 2.52]) {
    add(front, well, matte, x, -0.36, TOP)
    const stick = control('stick', x, -0.36, 0.34)
    add(stick, stem, matte, 0, 0, 0.06)
    add(stick, cap, rubber, 0, 0, 0.13)
    add(stick, lip, rubber, 0, 0, 0.155)
  }

  const speakerHole = facing(new THREE.CylinderGeometry(0.025, 0.025, 0.008, 16))
  const speakers = new THREE.InstancedMesh(speakerHole, hole, 12)
  const m4 = new THREE.Matrix4()
  for (let i = 0; i < 12; i++) {
    const side = i < 6 ? -1 : 1
    m4.makeTranslation(side * (2.92 + (i % 3) * 0.085), -0.32 - Math.floor((i % 6) / 3) * 0.085, TOP)
    speakers.setMatrixAt(i, m4)
  }
  front.add(speakers)

  // Glossy ovals right below the sticks: home on the left, select and start on the right.
  const edge = material({ color: '#4b4b57', roughness: 0.35, metalness: 0.8 })
  const small = (x: number, width: number, label: THREE.Texture) => {
    const y = -0.89
    add(front, plate(pill(width + 0.014, 0.15, 0.075), 0.004, 0.006), edge, x, y, TOP)
    const key = control('button', x, y, 0.19)
    const { target } = Object.assign(controls[controls.length - 1], { travel: 0.028 })
    target.scale.y = 0.65
    add(key, plate(pill(width - 0.026, 0.11, 0.055), 0.036, 0.014), piano, 0, 0, 0.016)
    add(key, new THREE.PlaneGeometry(0.32, 0.08), decal(label), 0, 0, 0.052)
  }
  const print = (text: string) => drawing(512, 128, (g) => {
    g.fillStyle = '#e6e6ef'
    g.font = '600 76px "Onest Variable", sans-serif'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fillText(text, 256, 68)
  })
  const mark = drawing(512, 128, () => {})
  new THREE.ImageLoader().load(options.logo, (logo) => {
    const g = (mark.image as HTMLCanvasElement).getContext('2d')!
    const height = (330 * logo.height) / logo.width
    g.drawImage(logo, 91, 64 - height / 2, 330, height)
    mark.needsUpdate = true
  })
  small(-2.52, 0.4, mark)
  small(2.24, 0.3, print('SELECT'))
  small(2.58, 0.3, print('START'))
  add(front, facing(new THREE.CylinderGeometry(0.06, 0.06, 0.01, 32)), matte, 2.2, 1.1, TOP)
  add(front, facing(new THREE.CylinderGeometry(0.026, 0.026, 0.014, 24)), hole, 2.2, 1.1, TOP)

  // Clear triggers fill the steps at the top.
  const trigger = strip(2.04, 2.95, (x) => edgeAt(x, 0.02, 0), (x) => edgeAt(x, 0.13, TRIGGER))
  for (const side of [-1, 1]) {
    const shape = trigger.map(({ x, y }) => new THREE.Vector2(side * x, y))
    add(front, plate(new THREE.Shape(side > 0 ? shape : shape.reverse()), 0.24, 0.03), smoke, 0, 0, 0.09)
  }
  // Power and volume keys on the top edge.
  for (const x of [-1.35, 0.95, 1.25]) add(front, new RoundedBoxGeometry(0.24, 0.06, 0.09, 3, 0.02), steel, x, H / 2 - 0.02, 0.12)

  // Mainboard.
  const outline = pill(6.02, 2.5, 1.22)
  add(board, plate(outline, 0.03, 0.012), material({ color: '#083f86', roughness: 0.5 }), 0, 0, 0)
  const art = new THREE.ShapeGeometry(outline, 40)
  const pos = art.attributes.position
  const uv = art.attributes.uv
  for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / 6.02 + 0.5, pos.getY(i) / 2.5 + 0.5)
  add(board, art, material({ map: boardTexture(), roughness: 0.38, clearcoat: 0.5, clearcoatRoughness: 0.3 }), 0, 0, 0.028)

  const chip = new THREE.Group()
  chip.position.set(0, 0, 0.02)
  board.add(chip)
  add(chip, new RoundedBoxGeometry(1.56, 0.94, 0.05, 3, 0.012), material({ color: '#0d3b2c', roughness: 0.5 }), 0, 0, 0.02)
  const lid = add(chip, new RoundedBoxGeometry(1.44, 0.82, 0.06, 3, 0.02), steel, 0, 0, 0.085)
  const field: Field = createField(1.38)
  field.mesh.position.z = 0.05
  chip.add(field.mesh)

  const memory = new RoundedBoxGeometry(0.52, 0.36, 0.06, 3, 0.012)
  const memoryTop = new THREE.PlaneGeometry(0.5, 0.34)
  const dark = material({ color: '#16161b', roughness: 0.5 })
  for (const [x, y, ...lines] of [
    [-1.36, 0.73, 'API', 'LARAVEL'], [1.36, 0.73, 'QUEUE', 'NODE.JS'], [-1.36, -0.72, 'DATA', 'SQL'], [1.36, -0.72, 'WORKER', 'PYTHON'],
  ] as [number, number, string, string][]) {
    add(board, memory, dark, x, y, 0.06)
    add(board, memoryTop, decal(chipTexture(lines)), x, y, 0.0925)
  }

  // Shield cans, connectors and rows of small ceramic parts.
  const can = new RoundedBoxGeometry(0.62, 0.5, 0.08, 3, 0.02)
  add(board, can, steel, -2.3, 0.02, 0.07)
  add(board, can, steel, 2.3, 0.02, 0.07)
  const socket = new RoundedBoxGeometry(0.46, 0.1, 0.07, 2, 0.012)
  for (const [x, y] of [[-0.5, 1.08], [0.5, 1.08], [-0.5, -1.02], [0.5, -1.02]]) add(board, socket, rubber, x, y, 0.065)
  const COUNT = 150
  const ceramic = material({ color: '#b99a72', roughness: 0.5 })
  const parts = new THREE.InstancedMesh(new RoundedBoxGeometry(0.066, 0.034, 0.034, 1, 0.006), ceramic, COUNT)
  const ends = new THREE.InstancedMesh(new THREE.BoxGeometry(0.078, 0.03, 0.028), steel, COUNT)
  for (let i = 0; i < COUNT; i++) {
    const side = i % 2 ? 1 : -1
    const n = Math.floor(i / 2)
    const group = Math.floor(n / 15)
    const column = n % 5
    const row = Math.floor((n % 15) / 5)
    const [gx, gy] = [[1.72, 0.54], [1.72, -0.42], [2.2, 0.8], [1.8, -0.86], [0.84, 0.36]][group]
    m4.makeRotationZ(group % 2 ? Math.PI / 2 : 0)
    m4.setPosition(side * (gx + column * 0.095), gy - row * 0.085, 0.045)
    parts.setMatrixAt(i, m4)
    ends.setMatrixAt(i, m4)
  }
  board.add(parts, ends)

  // Power: a metal frame that carries the container port.
  add(power, plate(pill(6.02, 2.5, 1.22), 0.03, 0.012), steel, 0, 0, -0.2)
  const port = createPort({
    solid: material,
    glow(params) {
      const m = new THREE.MeshBasicMaterial({ toneMapped: false, ...params })
      return m
    },
  })
  power.add(port.root)

  // Back shell, seen from the inside: tray, ribs and screw posts.
  add(back, plate(new THREE.Shape(contour(0.02)), 0.08, 0.08), matte, 0, 0, -0.32)
  add(back, plate(new THREE.Shape(contour(0.2)), 0.02, 0.01), rubber, 0, 0, -0.232)
  for (const x of [-1.6, -0.8, 0, 0.8, 1.6]) add(back, new THREE.BoxGeometry(0.035, 2.3, 0.03), matte, x, 0, -0.215)
  for (const y of [-0.6, 0.6]) add(back, new THREE.BoxGeometry(4.6, 0.035, 0.03), matte, 0, y, -0.215)
  const post = facing(new THREE.CylinderGeometry(0.07, 0.08, 0.06, 28))
  for (const [x, y] of [[-2.75, 0.55], [2.75, 0.55], [-2.75, -0.55], [2.75, -0.55], [-1.7, 1.18], [1.7, 1.18], [-1.7, -1.18], [1.7, -1.18]]) {
    add(back, post, steel, x, y, -0.2)
  }

  // Drawn over the console but under the cells, which keep their full colour.
  const veil = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(steps[RAYMAN].ground) }, uOpacity: { value: 0 } },
    vertexShader: 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uOpacity;
      void main() {
        gl_FragColor = vec4(uColor, uOpacity);
        #include <colorspace_fragment>
      }
    `,
    transparent: true,
    depthTest: false,
    depthWrite: false,
  }))
  veil.frustumCulled = false
  veil.renderOrder = 2
  scene.add(veil)

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(10.4, 6.5),
    new THREE.MeshBasicMaterial({ map: shadowTexture(), transparent: true, depthWrite: false, toneMapped: false }),
  )
  shadow.renderOrder = -1
  scene.add(shadow)

  const orders = createOrders(material)
  board.add(orders.mesh)

  // A closed copy of the console lies among the hobbies.
  const handheld = new THREE.Group()
  const copy = new THREE.Group()
  copy.add(front.clone(), back.clone())
  add(copy, plate(new THREE.Shape(contour(0.15)), 0.36, 0.02), matte, 0, 0, -0.2)
  const drive = createDrive()
  copy.traverse((part) => {
    if (part instanceof THREE.Mesh && part.material === screen.material) part.material = drive.material
  })
  copy.scale.setScalar(0.4)
  handheld.add(copy)
  const hobbies = createHobbies(material, handheld, drive)
  hobbies.root.visible = false
  scene.add(hobbies.root)

  renderer.localClippingEnabled = true
  const blueprint = createBlueprint(root, front, back, { width: W, height: H, top: TOP, drawing, pill, contour, steps: [TRIGGER, LOOP] })
  // How far the acts of the first page have come, from 0 to 1.
  let drawn = 0
  let opened = 0
  let lit = 1
  let introduced = false
  let staged = false
  /** How much of the line drawing is there. */
  let sketched = 1

  let progress = 0
  let shown = 0
  let active = true
  let frame = 0
  let last = performance.now()
  let fill = 0
  let playing = false
  let backend = 0
  let infrastructure = 0
  let portOpen = false
  let width = 1
  let height = 1
  const pointer = new THREE.Vector2()
  const eased = new THREE.Vector2()
  const quatA = new THREE.Quaternion()
  const quatB = new THREE.Quaternion()
  const euler = new THREE.Euler()
  const parts3d = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.78, -0.12, 0.42))
  const focus = new THREE.Vector3()
  const target = new THREE.Vector3()

  const tall = steps.map((step) => ({ ...step, ...step.tall }))

  function pose(now: number) {
    const i = Math.min(steps.length - 2, Math.floor(shown))
    const raw = shown - i
    const t = options.reducedMotion ? Math.round(raw) : settle(raw)
    const wide = width / height > 1.05
    const [a, b] = wide ? [steps[i], steps[i + 1]] : [tall[i], tall[i + 1]]
    const near = (step: number) => (i === step - 1 ? t : i === step ? 1 - t : 0)
    backend = near(2)
    infrastructure = near(3)

    front.position.z = mix(a.front, b.front, t)
    board.position.z = mix(a.board, b.board, t)
    power.position.z = mix(a.power, b.power, t)
    back.position.z = mix(a.back, b.back, t)
    // On a narrow view the text is above it, so the lower layers stay close to the mainboard.
    if (!wide) {
      const opener = near(4)
      power.position.z += backend * 1.1 + opener * 1.5
      back.position.z += backend * 2.2 + infrastructure * 0.9 + opener * 2.4
    }
    const cleared = (part: 'front' | 'board') => (wide ? 0 : mix(a.clear?.[part] ? 18 : 0, b.clear?.[part] ? 18 : 0, t))
    front.position.y = cleared('front')
    board.position.y = cleared('board')

    // The acts only play on the first page and fade out as soon as it scrolls away.
    const first = i === 0 ? 1 - smooth(clamp01(t * 3)) : 0
    const apart = smooth(opened) * first
    front.position.z += apart * 2.3
    board.position.z += apart * 0.3
    power.position.z -= apart * 0.9
    back.position.z -= apart * 1.9

    quatA.setFromEuler(euler.set(...a.rotation))
    quatA.slerp(parts3d, apart)
    quatB.setFromEuler(euler.set(...b.rotation))
    root.quaternion.slerpQuaternions(quatA, quatB, t)
    const sway = options.reducedMotion ? 0 : Math.sin(now / 2600) * 0.035
    const dive = i === RAYMAN - 1 ? t : i === RAYMAN ? 1 - t : 0
    const zoom = (a.zoom ? 1 - t : 0) + (b.zoom ? t : 0)
    const tilt = (1 - dive * 0.65) * (1 - zoom)
    quatA.setFromEuler(euler.set(-eased.y * 0.2 * tilt, eased.x * 0.32 * tilt + sway * tilt, 0))
    root.quaternion.premultiply(quatA)

    const viewHeight = 2 * camera.position.z * Math.tan((camera.fov * Math.PI) / 360)
    const viewWidth = viewHeight * (width / height)
    // Small phones have less room under the text, and tablets have more.
    const short = clamp01((width / height - 0.46) / 0.1)
    const tablet = clamp01((width / height - 0.6) / 0.1)
    const fit = wide ? Math.min(1, (viewWidth * 0.54) / 7) : Math.min(1, (viewWidth * 0.94) / 7)
    const filled = Math.max(viewWidth / 4, viewHeight / 2.267) * 1.02
    // On the first page the console is larger.
    const large = wide ? 1.05 : 1
    const hero = i === 0 ? 1 - t : 0
    const scaleOf = (step: Step) => (step.zoom ? filled : step.scale * fit * (step === steps[0] ? large : 1))
    const scale = Math.exp(mix(Math.log(scaleOf(a)), Math.log(scaleOf(b)), t)) 
      * (1 - apart * (wide ? 0.22 : 0.34)) * (1 - smooth(drawn) * first * (wide ? 0.12 : 0.24))
    root.scale.setScalar(scale)

    focus.set(...a.focus).lerp(target.set(...b.focus), t)
    focus.multiplyScalar(scale).applyQuaternion(root.quaternion)
    target.set(wide ? viewWidth * (0.215 - hero * 0.02) * (1 - zoom) : 0, wide ? 0 : -viewHeight * (0.24 + short * 0.03 - tablet * 0.09 + dive * 0.05) * (1 - zoom), 0)
    if (!options.reducedMotion) target.y += Math.sin(now / 1700) * 0.07 * (1 - dive) * (1 - zoom)
    root.position.copy(target).sub(focus)
    blueprint.update(smooth(drawn) * first, scale, smooth(sketched))
    screen.power(mix(1, lit, first))

    // The soft shadow behind the closed console goes as soon as it opens.
    const closed = i === 0 ? 1 - clamp01(t * 2.5) : i === RAYMAN ? clamp01(t * 2.5 - 1.5) : i > RAYMAN ? 1 : 0
    const final = i === steps.length - 2
    // Both move with the page: the text of the two steps is 1.45 screens apart.
    const moved = options.reducedMotion ? t : raw
    const leave = final ? Math.min(1.2, moved * 1.45) : 0
    const below = final ? (1 - moved) * 1.45 : 2
    const arrived = below < 1.2
    root.position.y += leave * viewHeight
    shadow.visible = closed > 0 && leave < 1.2
    shadow.material.opacity = closed * 0.42 * (1 - smooth(drawn) * first) * (1 - apart * 0.8)
    shadow.scale.setScalar(scale)
    shadow.rotation.z = 0.09
    shadow.position.set(target.x + 0.15 * scale, target.y - 0.95 * scale + leave * viewHeight, -2.2)

    root.visible = leave < 1.2
    hobbies.root.visible = arrived
    if (arrived) {
      const size = wide ? Math.min(0.95, viewWidth * 0.068) : Math.min(viewWidth * 0.15, viewHeight * (0.072 - short * 0.011 + tablet * 0.018))
      hobbies.root.scale.setScalar(size)
      hobbies.root.rotation.set(-eased.y * 0.12, eased.x * 0.2, 0)
      hobbies.root.position.set(wide ? viewWidth * 0.215 : 0, (wide ? viewHeight * -0.03 : viewHeight * (-0.21 - short * 0.03 + tablet * 0.07)) + (leaving.value - below) * viewHeight, 0)
    }

    // The lid lifts and slides off the chip, and the lights go down around it.
    const slide = smooth((dive - 0.2) / 0.6)
    lid.position.set(0, slide * 3.4, 0.085 + smooth(dive / 0.35) * 0.5)
    lid.visible = slide < 1
    veil.material.uniforms.uOpacity.value = smooth((dive - 0.08) / 0.55) * 0.87
    veil.visible = dive > 0.08
    // The game sits beside the text on a wide view and under it on a narrow one.
    const halfWidth = (viewWidth / filled) * 0.2206
    const halfHeight = (viewHeight / filled) * 0.2206
    screen.game.setArea(wide
      ? { left: 0.882 - halfWidth * 0.04, right: 0.882 + halfWidth * 0.9, bottom: 0.5 - halfHeight * 0.78, top: 0.5 + halfHeight * 0.62 }
      : { left: 0.882 - halfWidth * 0.88, right: 0.882 + halfWidth * 0.88, bottom: 0.5 - halfHeight * 0.76, top: 0.5 + halfHeight * 0.06 })
    screen.show(clamp01((zoom - 0.1) / 0.8), shown > RAYMAN)
    playing = zoom > 0.9
    // Facing the camera, the glass would mirror the brightest lamp in the room.
    scene.environmentIntensity = mix(final ? 0.6 - moved * 0.1 : 0.6, 0.07, clamp01(zoom * 2.5))
    screen.update(options.reducedMotion ? 4 : now / 1000, 1)
    field.mesh.visible = dive > 0.02
    return dive
  }

  const raycaster = new THREE.Raycaster()
  const ndc = new THREE.Vector2()
  let held: Control | undefined
  const inverse = new THREE.Matrix4()
  const plane = new THREE.Plane()
  const point = new THREE.Vector3()
  const sway = new THREE.Vector2()

  /** Where the pointer is on the console's front, measured from the control. */
  function push(found: Control, x: number, y: number) {
    raycaster.setFromCamera(ndc.set(x, y), camera)
    raycaster.ray.applyMatrix4(inverse.copy(front.matrixWorld).invert())
    plane.set(point.set(0, 0, 1), -(TOP + 0.12))
    if (!raycaster.ray.intersectPlane(plane, point)) return
    found.goal.set(point.x - found.group.position.x, point.y - found.group.position.y)
    if (found.kind === 'stick') found.goal.divideScalar(0.24).clampLength(0, 1)
    if (found.kind === 'cross') {
      const sideways = Math.abs(found.goal.x) > Math.abs(found.goal.y)
      found.goal.set(sideways ? Math.sign(found.goal.x) : 0, sideways ? 0 : Math.sign(found.goal.y))
    }
  }

  function findControl(x: number, y: number) {
    // Only while the console is closed, on the first page and with OpenLF2.
    if (!root.visible || drawn > 0.1 || opened > 0.1 || Math.min(shown, Math.abs(shown - RAYMAN - 1)) > 0.3) return undefined
    raycaster.setFromCamera(ndc.set(x, y), camera)
    const [hit] = raycaster.intersectObjects(controls.map((c) => c.target))
    return controls.find((c) => c.target === hit?.object)
  }

  let tapped = 0
  /** OpenLF2 has the screen from halfway the way in until the console has left. */
  const fighting = () => root.visible && shown > RAYMAN + 0.3

  function moveControls(dt: number) {
    sway.set(0, 0)
    for (const { kind, group, travel, held: down, goal, at } of controls) {
      const speed = options.reducedMotion ? 60 : down ? 26 : 13
      if (kind === 'button') {
        at.x = THREE.MathUtils.damp(at.x, down ? 1 : 0, speed, dt)
        group.position.z = TOP - at.x * travel
        continue
      }
      at.x = THREE.MathUtils.damp(at.x, down ? goal.x : 0, speed, dt)
      at.y = THREE.MathUtils.damp(at.y, down ? goal.y : 0, speed, dt)
      const tilt = kind === 'stick' ? 0.42 : 0.1
      group.rotation.set(-at.y * tilt, at.x * tilt, 0)
      sway.add(at)
    }
    screen.steer(sway.x, sway.y, dt)
    if (fighting()) screen.fight.steer(sway.x)
  }

  function tick(now: number) {
    frame = 0
    if (!active) return
    // A frame's timestamp can be earlier than the moment the loop was started.
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000))
    last = now
    shown = options.reducedMotion ? progress : THREE.MathUtils.damp(shown, progress, 9, dt)
    eased.x = THREE.MathUtils.damp(eased.x, pointer.x, 4, dt)
    eased.y = THREE.MathUtils.damp(eased.y, pointer.y, 4, dt)
    // The drawing is ready behind the loading screen, and the opening starts when that is gone.
    if (!staged) {
      staged = true
      if (!options.reducedMotion && progress < 0.1) {
        drawn = 1
        lit = 0
        sketched = 0
      } else introduced = true
    }
    if (!introduced && !loading.value) {
      introduced = true
      introduce()
    }
    const rate = options.reducedMotion ? 1 : dt / 0.85
    const towards = (value: number, goal: number, by: number) => value + THREE.MathUtils.clamp(goal - value, -by, by)
    if (introduced) {
      sketched = Math.min(1, sketched + dt / 1.5)
      drawn = towards(drawn, act.value === 'design' ? 1 : 0, rate)
      opened = towards(opened, act.value === 'build' ? 1 : 0, rate)
      if (act.value !== 'deploy') lit = towards(lit, 0, rate * 3)
      else if (opened < 0.15 && drawn < 0.15) lit = towards(lit, 1, rate * 1.2)
    }
    const dive = pose(now)
    moveControls(dt)
    orders.update(dt, backend, options.reducedMotion)
    portOpen = infrastructure > (portOpen ? 0.3 : 0.9)
    port.update(dt, clamp01((board.position.z - power.position.z) / 1.15), portOpen, options.reducedMotion)
    hobbies.update(now, dt, options.reducedMotion)
    if (fighting()) screen.fight.update(dt)
    if (playing) screen.game.update(dt, !options.reducedMotion)
    const goal = dive > 0.6 ? 1 : 0
    fill = options.reducedMotion ? goal : THREE.MathUtils.damp(fill, goal, goal ? 1.7 : 5, dt)
    if (goal && fill > 0.998) fill = 1
    field.update(fill, options.reducedMotion ? 0 : now / 1000)
    options.onFill(fill)
    renderer.render(scene, camera)
    frame = requestAnimationFrame(tick)
  }
  const start = () => {
    if (frame || !active) return
    last = performance.now()
    frame = requestAnimationFrame(tick)
  }

  function resize() {
    width = canvas.clientWidth || 1
    height = canvas.clientHeight || 1
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, width < 768 ? 1.75 : 2))
    renderer.setSize(width, height, false)
    camera.aspect = width / height
    camera.updateProjectionMatrix()
  }

  function snap() {
    // Coming from further on, the port has long been cleared.
    if (Math.abs(progress - 3) > 0.5) port.clear()
    shown = progress
  }


  resize()
  start()

  return {
    loaded: screen.loaded,
    setProgress: (v) => { progress = Math.min(steps.length - 1, Math.max(0, v)) },
    setPointer: (x, y) => { if (!options.reducedMotion) pointer.set(x, y) },
    setActive: (v) => {
      // Back in view: start from the right pose instead of catching up.
      if (v && !active) snap()
      active = v
      if (v) start()
    },
    snap,
    resize,
    pick(x, y) {
      if (Math.abs(shown - RAYMAN) > 0.2) return -1
      raycaster.setFromCamera(ndc.set(x, y), camera)
      return field.pick(raycaster.ray)
    },
    play(x, y) {
      if (!playing) return
      raycaster.setFromCamera(ndc.set(x, y), camera)
      const [touch] = raycaster.intersectObject(display)
      if (touch?.uv) screen.game.steer(touch.uv.x * 1.7647, touch.uv.y)
    },
    highlight: field.highlight,
    press(x, y) {
      held = findControl(x, y)
      // Up close the buttons are out of view, so a tap on the fight does the moves in turn.
      if (!held && fighting() && width / height <= 1.05 && raycaster.intersectObject(display).length) {
        screen.fight.press(MOVES[tapped++ % MOVES.length])
      }
      if (!held) return false
      held.held = true
      push(held, x, y)
      if (held.kind !== 'stick') screen.pulse(held.color)
      if (held.move && fighting()) screen.fight.press(held.move)
      return true
    },
    drag(x, y) {
      if (held) push(held, x, y)
    },
    release() {
      if (held) held.held = false
      held = undefined
    },
    touches: (x, y) => findControl(x, y)?.kind,
    container(x, y, stop) {
      if (infrastructure < 0.8) return false
      raycaster.setFromCamera(ndc.set(x, y), camera)
      const found = port.find(raycaster)
      if (stop) port.stop(found)
      return found >= 0
    },
    hobby(x, y) {
      if (!hobbies.root.visible) return -1
      raycaster.setFromCamera(ndc.set(x, y), camera)
      return hobbies.find(raycaster)
    },
    dispose() {
      active = false
      cancelAnimationFrame(frame)
      scene.traverse((o) => {
        if (!(o instanceof THREE.Mesh)) return
        o.geometry.dispose()
        o.material.map?.dispose()
        o.material.dispose()
      })
      screen.dispose()
      environment.dispose()
      renderer.dispose()
    },
  }
}
