import * as THREE from 'three'
import { orders } from './play'

type MaterialFactory = (params: THREE.MeshPhysicalMaterialParameters) => THREE.MeshPhysicalMaterial
type Point = [number, number]

const MAX = 600
/** Orders on their way to the queue or in it. The rest wait off the board, so the tower keeps its height. */
const ON_BOARD = 260
const PER_LAYER = 12
const SIZE = 0.085
const PER_SECOND = 16
/** The worker speeds up to this when the backlog grows. */
const TOP_SPEED = 60
/** The API takes an order in and passes it to the queue. */
const INBOUND: Point[] = [[-2.55, 0.73], [-1.36, 0.73], [1.08, 0.73]]
/** A worker picks it up and stores the result. */
const OUTBOUND: Point[] = [[1.36, 0.5], [1.36, -0.72], [-1.12, -0.72]]
const QUEUE: Point = [1.36, 0.73]

interface Order { stage: 'in' | 'waiting' | 'out'; travelled: number; lane: number; slot: number; sent: boolean; x: number; y: number; z: number }

const lengthOf = (path: Point[]) => path.slice(1).reduce((sum, p, i) => sum + Math.hypot(p[0] - path[i][0], p[1] - path[i][1]), 0)
const IN_LENGTH = lengthOf(INBOUND)
const OUT_LENGTH = lengthOf(OUTBOUND)

function along(path: Point[], distance: number): Point {
  for (let i = 0; i < path.length - 1; i++) {
    const [ax, ay] = path[i]
    const [bx, by] = path[i + 1]
    const length = Math.hypot(bx - ax, by - ay)
    if (distance <= length || i === path.length - 2) {
      const t = Math.min(1, distance / length)
      return [ax + (bx - ax) * t, ay + (by - ay) * t]
    }
    distance -= length
  }
  return path[path.length - 1]
}

/** Parcels crossing the mainboard: API, queue, worker, database. */
export function createOrders(material: MaterialFactory) {
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(SIZE, SIZE, SIZE), material({ color: '#ffffff', roughness: 0.55 }), MAX)
  mesh.frustumCulled = false
  const matrix = new THREE.Matrix4()
  const fresh = new THREE.Color('#ff7d70')
  const finished = new THREE.Color('#ffffff')
  for (let i = 0; i < MAX; i++) mesh.setColorAt(i, fresh)
  let live: Order[] = []
  let pending = 0
  let seen = orders.requested
  let nextIn = 0
  let nextOut = 0
  // Orders keep the slot they arrive in, and the tower sinks when its lowest layer is empty.
  let arrived = 0
  let served = 0

  return {
    mesh,
    update(dt: number, weight: number, still: boolean) {
      mesh.visible = weight > 0.02
      pending += (orders.requested - seen) * 100
      seen = orders.requested
      if (!mesh.visible) return

      let onBoard = live.filter((o) => o.stage !== 'out').length
      nextIn -= dt
      while (nextIn <= 0) {
        const sent = pending > 0
        if (live.length < MAX && onBoard < ON_BOARD && (sent || !still)) {
          live.push({ stage: 'in', travelled: 0, lane: (Math.random() - 0.5) * 0.16, slot: 0, sent, x: 0, y: 0, z: 0.12 })
          onBoard++
          if (sent) pending--
        }
        nextIn += pending > 0 ? 0.012 : 0.4
      }

      nextOut -= dt
      while (nextOut <= 0) {
        const next = live.find((o) => o.stage === 'waiting')
        if (next) {
          next.stage = 'out'
          next.travelled = 0
          served++
        }
        nextOut += 1 / Math.min(TOP_SPEED, PER_SECOND + (pending + arrived - served) / 12)
      }

      const lowest = Math.floor(served / PER_LAYER)
      const top = Math.max(0, Math.floor(arrived / PER_LAYER) - lowest) * 0.095
      let waiting = pending
      let completed = 0
      const ease = 1 - Math.exp(-dt * 16)
      live = live.filter((o) => {
        let x: number
        let y: number
        let z = 0.12
        if (o.stage === 'waiting') {
          x = QUEUE[0] + ((o.slot % 4) - 1.5) * 0.115
          y = QUEUE[1] + ((Math.floor(o.slot / 4) % 3) - 1) * 0.11
          z = 0.145 + (Math.floor(o.slot / PER_LAYER) - lowest) * 0.095
          waiting++
        } else {
          const inbound = o.stage === 'in'
          o.travelled += dt * (inbound ? 2.1 : 1.7)
          ;[x, y] = along(inbound ? INBOUND : OUTBOUND, o.travelled)
          x += inbound ? 0 : o.lane * 0.5
          y += o.lane
          // The last stretch climbs to the top of the tower.
          z = 0.14 + (inbound ? THREE.MathUtils.smoothstep(o.travelled, IN_LENGTH - 0.9, IN_LENGTH - 0.15) * top : 0)
          if (inbound && o.sent) waiting++
          if (inbound && o.travelled >= IN_LENGTH) {
            o.stage = 'waiting'
            o.slot = arrived++
          }
          if (!inbound && o.travelled >= OUT_LENGTH) {
            completed++
            return false
          }
        }
        if (o.travelled === 0 && o.stage === 'in') [o.x, o.y] = [x, y]
        const follow = o.stage === 'in' ? 1 : ease
        o.x += (x - o.x) * follow
        o.y += (y - o.y) * follow
        o.z += (z - o.z) * ease
        return true
      })
      live.forEach((o, i) => {
        const size = weight * (o.stage === 'in' ? Math.min(1, o.travelled * 6) : 1)
        matrix.makeScale(size, size, size).setPosition(o.x, o.y, o.z)
        mesh.setMatrixAt(i, matrix)
        mesh.setColorAt(i, o.stage === 'out' && o.travelled > 1.2 ? finished : fresh)
      })
      mesh.count = live.length
      mesh.instanceMatrix.needsUpdate = true
      mesh.instanceColor!.needsUpdate = true
      if (orders.waiting !== waiting) orders.waiting = waiting
      if (completed) orders.done += completed
    },
  }
}
