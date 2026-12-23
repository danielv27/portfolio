import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { containers } from './play'

interface Materials {
  solid(params: THREE.MeshPhysicalMaterialParameters): THREE.MeshPhysicalMaterial
  glow(params: THREE.MeshBasicMaterialParameters): THREE.MeshBasicMaterial
}

const COLUMNS = 6
const ROWS = 5
const TOTAL = COLUMNS * ROWS
const PITCH_X = 0.555
const PITCH_Y = 0.325
const LENGTH = 0.48
const WIDTH = 0.23
const DECK: [number, number] = [3.72, 1.96]
const DECK_TOP = -0.03
/** Height of a container's centre on the deck, and on the hook. */
const FLOOR = 0.09
const HOOK = 0.5
const BEAM = 0.92
/** Seconds for the crane to unfold and all containers to drop in. */
const BUILD = 2.2
const COLORS = ['#2f6bf2', '#ff7d70', '#0f7be0', '#f7f5ef', '#1746c7']
const RUNNING = new THREE.Color('#5dffc4')
const OFF = new THREE.Color('#22365c')
const DOWN = new THREE.Color('#ff5a4a')

const bayX = (i: number) => ((i % COLUMNS) - (COLUMNS - 1) / 2) * PITCH_X
const bayY = (i: number) => (Math.floor(i / COLUMNS) - (ROWS - 1) / 2) * PITCH_Y
const colorOf = (i: number) => COLORS[(i * 7 + Math.floor(i / COLUMNS)) % COLORS.length]

function texture(width: number, height: number, draw: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas')
  c.width = width
  c.height = height
  draw(c.getContext('2d')!)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  return t
}

const ribs = () => texture(128, 32, (g) => {
  for (let x = 0; x < 128; x += 8) {
    const shade = g.createLinearGradient(x, 0, x + 8, 0)
    shade.addColorStop(0, '#ffffff')
    shade.addColorStop(0.45, '#ffffff')
    shade.addColorStop(0.6, '#9a9aa6')
    shade.addColorStop(1, '#d8d8e0')
    g.fillStyle = shade
    g.fillRect(x, 0, 8, 32)
  }
})

/** The deck: a faint grid with a glowing, numbered bay for every container. */
const deckTexture = () => texture(DECK[0] * 400, DECK[1] * 400, (g) => {
  const [w, h] = [g.canvas.width, g.canvas.height]
  g.fillStyle = '#081428'
  g.fillRect(0, 0, w, h)
  g.strokeStyle = 'rgba(110, 160, 255, 0.16)'
  g.lineWidth = 2
  for (let x = w / 2 % 40; x < w; x += 40) g.strokeRect(x, -5, 0, h + 10)
  for (let y = h / 2 % 40; y < h; y += 40) g.strokeRect(-5, y, w + 10, 0)

  g.shadowColor = '#3d8bff'
  g.shadowBlur = 22
  g.strokeStyle = '#9cc4ff'
  g.lineWidth = 6
  g.beginPath()
  g.roundRect(18, 18, w - 36, h - 36, 26)
  g.stroke()

  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.font = '700 44px "Onest Variable", sans-serif'
  for (let i = 0; i < TOTAL; i++) {
    const x = w / 2 + bayX(i) * 400
    const y = h / 2 - bayY(i) * 400
    g.shadowColor = '#38b6ff'
    g.shadowBlur = 14
    g.strokeStyle = '#6fd0ff'
    g.lineWidth = 4
    g.beginPath()
    g.roundRect(x - 98, y - 48, 196, 96, 10)
    g.stroke()
    g.shadowBlur = 0
    g.fillStyle = 'rgba(111, 208, 255, 0.75)'
    g.fillText(String(i + 1).padStart(2, '0'), x, y + 3)
  }
})

const signTexture = () => texture(640, 96, (g) => {
  g.fillStyle = '#0c1a33'
  g.font = '800 62px "Unbounded Variable", sans-serif'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.fillText('PORT 443', 320, 50)
})

interface Box { state: 'up' | 'thrown' | 'gone'; age: number; spin: number }

/** A container port. Whatever is knocked out, the crane replaces. */
export function createPort({ solid, glow }: Materials) {
  const root = new THREE.Group()
  const add = (parent: THREE.Object3D, geometry: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) => {
    const mesh = new THREE.Mesh(geometry, m)
    mesh.position.set(x, y, z)
    parent.add(mesh)
    return mesh
  }
  const ink = solid({ color: '#101a2c', roughness: 0.45 })
  const steel = solid({ color: '#b9bcc6', roughness: 0.42, metalness: 0.9 })
  const paint = solid({ color: '#ff7d70', roughness: 0.42 })
  const white = solid({ color: '#f7f5ef', roughness: 0.5 })

  add(root, new RoundedBoxGeometry(DECK[0], DECK[1], 0.16, 4, 0.05), ink, 0, 0, DECK_TOP - 0.082)
  add(root, new THREE.PlaneGeometry(DECK[0] - 0.08, DECK[1] - 0.08), glow({ map: deckTexture() }), 0, 0, DECK_TOP + 0.002)
  add(root, new THREE.PlaneGeometry(0.9, 0.135), glow({ map: signTexture(), transparent: true, depthWrite: false }), 0, -1.115, -0.165)
  for (const y of [-0.9, 0.9]) add(root, new THREE.BoxGeometry(DECK[0] - 0.2, 0.03, 0.03), steel, 0, y, DECK_TOP + 0.015)

  // Cooling fans, one at each end.
  const blade = new THREE.BoxGeometry(0.24, 0.1, 0.014)
  blade.rotateX(0.6)
  blade.translate(0.17, 0, 0)
  const drum = new THREE.CylinderGeometry(0.4, 0.4, 0.06, 56).rotateX(Math.PI / 2)
  const hub = new THREE.CylinderGeometry(0.08, 0.09, 0.09, 32).rotateX(Math.PI / 2)
  const halo = glow({ color: '#6fd0ff' })
  const fans = [-2.38, 2.38].map((x) => {
    add(root, drum, ink, x, 0, -0.16)
    add(root, new THREE.TorusGeometry(0.4, 0.028, 12, 64), steel, x, 0, -0.1)
    add(root, new THREE.TorusGeometry(0.355, 0.011, 8, 64), halo, x, 0, -0.085)
    const fan = new THREE.Group()
    fan.position.set(x, 0, -0.09)
    for (let i = 0; i < 7; i++) add(fan, blade, white).rotation.z = (i / 7) * Math.PI * 2
    add(fan, hub, paint)
    root.add(fan)
    return fan
  })

  const box = new THREE.BoxGeometry(LENGTH, WIDTH, WIDTH)
  const skin = ribs()
  const mesh = new THREE.InstancedMesh(box, solid({ map: skin, roughness: 0.5 }), TOTAL)
  const lights = new THREE.InstancedMesh(new THREE.BoxGeometry(0.34, 0.024, 0.02), glow({}), TOTAL)
  mesh.frustumCulled = lights.frustumCulled = false
  root.add(mesh, lights)
  const color = new THREE.Color()
  const matrix = new THREE.Matrix4()
  for (let i = 0; i < TOTAL; i++) {
    mesh.setColorAt(i, color.set(colorOf(i)))
    lights.setMatrixAt(i, matrix.makeTranslation(bayX(i), bayY(i) - PITCH_Y / 2, DECK_TOP + 0.012))
    lights.setColorAt(i, RUNNING)
  }

  // The crane rides along the deck, its trolley across, and the cargo hangs from the trolley.
  const crane = new THREE.Group()
  root.add(crane)
  const legHeight = BEAM - DECK_TOP
  for (const y of [-0.9, 0.9]) {
    add(crane, new RoundedBoxGeometry(0.46, 0.09, 0.09, 2, 0.02), ink, 0, y, DECK_TOP + 0.07)
    for (const x of [-0.17, 0.17]) add(crane, new THREE.BoxGeometry(0.05, 0.05, legHeight), paint, x, y, DECK_TOP + legHeight / 2)
    add(crane, new THREE.BoxGeometry(0.39, 0.05, 0.05), paint, 0, y, BEAM * 0.55)
  }
  for (const x of [-0.17, 0.17]) add(crane, new THREE.BoxGeometry(0.06, 1.95, 0.08), paint, x, 0, BEAM)
  const beacon = add(crane, new THREE.SphereGeometry(0.035, 16, 12), glow({ color: '#ffffff' }), 0.17, 0.9, BEAM + 0.07)
  const trolley = new THREE.Group()
  crane.add(trolley)
  add(trolley, new RoundedBoxGeometry(0.44, 0.2, 0.09, 2, 0.02), white, 0, 0, BEAM + 0.07)
  const rope = new THREE.BoxGeometry(0.012, 0.012, 1)
  const ropes = [-0.13, 0.13].map((x) => add(trolley, rope, ink, x, 0, 0))
  const spreader = add(trolley, new THREE.BoxGeometry(0.42, 0.16, 0.03), ink)
  const cargoSkin = solid({ map: skin, roughness: 0.5 })
  const cargo = add(trolley, box, cargoSkin)

  const boxes: Box[] = Array.from({ length: TOTAL }, () => ({ state: 'up', age: 0, spin: 1 }))
  const gaps: number[] = []
  const holder = new THREE.Object3D()
  let seen = containers.requested
  let phase: 'travel' | 'lower' | 'lift' = 'travel'
  let x = -1
  let y = 0.2
  let hook = HOOK
  let load = 1
  let time = 0
  let built = 0

  function stop(i: number) {
    if (boxes[i]?.state !== 'up') return
    boxes[i] = { state: 'thrown', age: 0, spin: Math.random() < 0.5 ? -1 : 1 }
    gaps.push(i)
  }

  function replace() {
    const i = gaps.shift()!
    boxes[i].state = 'up'
    containers.restarted++
  }

  function operate(dt: number) {
    const job = gaps[0]
    // It works faster when there is more to do.
    const pace = Math.min(4, 1 + Math.max(0, gaps.length - 1) * 0.3)
    if (phase === 'travel') {
      const [toX, toY] = job === undefined ? [Math.sin(time * 0.32) * 1.35, Math.sin(time * 0.47) * 0.6] : [bayX(job), bayY(job)]
      const speed = job === undefined ? 1.2 : 7 * pace
      x = THREE.MathUtils.damp(x, toX, speed, dt)
      y = THREE.MathUtils.damp(y, toY, speed, dt)
      if (job === undefined) return
      cargoSkin.color.set(colorOf(job))
      if (boxes[job].state === 'gone' && Math.hypot(toX - x, toY - y) < 0.012) {
        x = toX
        y = toY
        phase = 'lower'
      }
    } else if (phase === 'lower') {
      hook = Math.max(FLOOR, hook - dt * 1.5 * pace)
      if (hook === FLOOR) {
        replace()
        load = 0
        phase = 'lift'
      }
    } else {
      hook = Math.min(HOOK, hook + dt * 1.9 * pace)
      if (hook === HOOK) load = Math.min(1, load + dt * 7 * pace)
      if (load === 1) phase = 'travel'
    }
  }

  return {
    root,
    stop,
    clear() { built = 0 },
    find(raycaster: THREE.Raycaster) {
      if (built < BUILD) return -1
      mesh.computeBoundingSphere()
      const [hit] = raycaster.intersectObject(mesh)
      return hit?.instanceId !== undefined && boxes[hit.instanceId].state === 'up' ? hit.instanceId : -1
    },
    /** The deck is empty until `open`. `room` goes from 0 to 1 as the layer above moves out of the way. */
    update(dt: number, room: number, open: boolean, still: boolean) {
      if (still) built = open ? BUILD : 0
      else built = THREE.MathUtils.clamp(built + (open ? dt : -dt * 5), 0, BUILD)
      for (; built === BUILD && seen < containers.requested; seen++) {
        const up = [...boxes.keys()].filter((i) => boxes[i].state === 'up')
        if (up.length) stop(up[Math.floor(Math.random() * up.length)])
      }
      root.visible = room > 0.01
      if (!root.visible) return
      time += dt

      for (const b of boxes) {
        b.age += dt
        if (b.state === 'thrown' && b.age > (still ? 0 : 0.75)) b.state = 'gone'
      }
      if (built < BUILD) { /* The crane starts once everything is in place. */ }
      else if (!still) operate(dt)
      else if (gaps.length && boxes[gaps[0]].age > 0.8) replace()

      const blink = still || Math.sin(time * 9) > 0
      let running = 0
      boxes.forEach((b, i) => {
        // They fall into place one after another, with a small bounce.
        const t = THREE.MathUtils.clamp((built - 0.35 - i * 0.045) / 0.5, 0, 1)
        const fall = t < 0.6 ? (1 - (t / 0.6) ** 2) * 1.5 : Math.sin(((t - 0.6) / 0.4) * Math.PI) * 0.08
        const landed = t >= 0.6
        if (landed && b.state === 'up') running++
        let z = FLOOR + fall
        let size = b.state === 'gone' ? 0 : Math.min(1, t * 5)
        holder.rotation.set(0, 0, 0)
        if (b.state === 'thrown') {
          z += b.age * 3.4 - b.age * b.age * 1.6
          size = 1 - THREE.MathUtils.smoothstep(b.age, 0.45, 0.75)
          holder.rotation.set(b.age * 5 * b.spin, b.age * 3, b.age * 2 * b.spin)
        }
        holder.position.set(bayX(i), bayY(i), z)
        holder.scale.setScalar(Math.max(0.0001, size))
        holder.updateMatrix()
        mesh.setMatrixAt(i, holder.matrix)
        lights.setColorAt(i, !landed ? OFF : b.state === 'up' ? RUNNING : blink ? DOWN : color.set('#4a1420'))
      })
      mesh.instanceMatrix.needsUpdate = true
      lights.instanceColor!.needsUpdate = true

      const unfold = THREE.MathUtils.smoothstep(built, 0, 0.45)
      crane.visible = unfold > 0
      crane.scale.z = Math.max(0.001, room * unfold)
      crane.position.x = x
      trolley.position.y = y
      cargo.position.z = hook
      cargo.scale.setScalar(Math.max(0.0001, load))
      spreader.position.z = hook + WIDTH / 2 + 0.018
      const length = BEAM - spreader.position.z
      for (const r of ropes) {
        r.scale.z = length
        r.position.z = BEAM - length / 2
      }
      beacon.visible = gaps.length === 0 || blink
      if (!still) fans.forEach((fan, i) => { fan.rotation.z += dt * (i ? -5 : 5) })

      if (containers.running !== running) containers.running = running
    },
  }
}
