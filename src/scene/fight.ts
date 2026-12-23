import * as THREE from 'three'

/** Two stickmen fighting on the console's screen. They fight by themselves until a visitor uses the buttons. */
const W = 960
const H = 544
const GROUND = 452
/** How much larger the fight is drawn than its scenery, and the edges of what is in view then. */
const ZOOM = 1.35
const LEFT = (W - W / ZOOM) / 2
const RIGHT = W - LEFT
const COLORS = ['#7fd4ff', '#ff8a6b']

/** Angles from straight down, forwards is positive: lean, then upper and lower part of front arm, back arm, front leg, back leg. */
type Pose = number[]
const POSES = {
  guard: [0.12, 0.6, 2.2, 0.1, 2.0, 0.5, -0.05, -0.3, -0.65],
  wind: [-0.08, -0.7, 1.4, 0.5, 2.1, 0.4, -0.2, -0.4, -0.7],
  jab: [0.32, 1.5, 1.57, -0.4, 1.7, 0.75, 0.05, -0.6, -0.85],
  cross: [0.45, 0.2, 2.1, 1.5, 1.55, 0.8, 0.0, -0.7, -0.9],
  chamber: [-0.15, 0.5, 2.0, -0.2, 1.5, 1.5, -0.4, -0.05, -0.3],
  kick: [-0.5, -0.4, 0.9, -0.9, 0.2, 1.75, 1.7, -0.1, -0.2],
  crouch: [0.5, -0.5, 0.9, -0.3, 1.2, 1.1, -0.6, 0.3, -1.1],
  upper: [-0.12, 2.8, 2.95, -0.6, 0.4, 0.5, -0.3, -0.2, -0.7],
  air: [0.15, 1.0, 2.0, -0.7, 0.6, 1.1, -0.5, 0.3, -1.1],
  flying: [-0.35, 0.3, 1.6, -0.9, 0.1, 1.4, 1.35, 0.7, -0.9],
  gather: [-0.2, -0.9, 0.5, -1.1, 0.3, 0.6, -0.1, -0.5, -0.8],
  cast: [0.3, 1.5, 1.55, 1.35, 1.5, 0.8, 0.05, -0.65, -0.9],
  block: [-0.05, 1.1, 2.75, 0.8, 2.6, 0.6, -0.3, -0.2, -0.8],
  hurt: [-0.5, 1.0, 1.5, 0.6, 1.1, 0.6, 0.2, 0.1, -0.4],
  down: [-1.5, -1.9, -1.5, -1.2, -1.6, 1.5, 1.45, 1.35, 1.2],
  rise: [0.7, 0.3, 0.1, -0.2, 0.0, 1.4, -0.3, 0.2, -1.4],
  cheer: [-0.05, 2.7, 3.0, -2.7, -3.0, 0.25, 0.1, -0.25, -0.1],
} satisfies Record<string, Pose>
type PoseName = keyof typeof POSES

interface Move {
  /** Poses with the moment each one starts. */
  keys: [number, PoseName][]
  length: number
  /** When it can hit, how far, and at what height above the ground. */
  hit?: [number, number]
  reach?: number
  damage?: number
  push?: number
  lift?: number
  /** The hand or foot that strikes: its place in the list of joints. */
  limb?: number
}
const MOVES = {
  jab: { keys: [[0, 'wind'], [0.08, 'jab'], [0.2, 'guard']], length: 0.27, hit: [0.09, 0.2], reach: 98, damage: 5, push: 90, limb: 4 },
  cross: { keys: [[0, 'jab'], [0.07, 'cross'], [0.22, 'guard']], length: 0.32, hit: [0.09, 0.22], reach: 104, damage: 7, push: 160, limb: 6 },
  kick: { keys: [[0, 'chamber'], [0.13, 'kick'], [0.32, 'chamber'], [0.4, 'guard']], length: 0.48, hit: [0.15, 0.3], reach: 122, damage: 10, push: 330, limb: 8 },
  upper: { keys: [[0, 'crouch'], [0.15, 'upper'], [0.46, 'guard']], length: 0.6, hit: [0.16, 0.34], reach: 92, damage: 14, push: 200, lift: 620, limb: 4 },
  cast: { keys: [[0, 'gather'], [0.26, 'cast'], [0.52, 'guard']], length: 0.6, limb: 4 },
} satisfies Record<string, Move>
type MoveName = keyof typeof MOVES

type State = 'free' | 'air' | 'block' | 'hurt' | 'down' | 'rise' | 'won' | MoveName

interface Fighter {
  side: number
  x: number
  /** Height above the ground. */
  z: number
  vx: number
  vz: number
  facing: number
  health: number
  shown: number
  state: State
  time: number
  struck: boolean
  flying: boolean
  walk: number
  stride: number
  think: number
  chain: number
  pose: Pose
  trail: [number, number][]
}

interface Ball { x: number; y: number; vx: number; side: number; age: number }
interface Spark { x: number; y: number; vx: number; vy: number; age: number; life: number; color: string; size: number }

export type Press = 'punch' | 'kick' | 'jump' | 'cast'

const fighter = (side: number): Fighter => ({
  side, x: side ? RIGHT + 70 : LEFT - 70, z: 0, vx: 0, vz: 0, facing: side ? -1 : 1, health: 100, shown: 100,
  state: 'free', time: 0, struck: false, flying: false, walk: 0, stride: 0, think: 0.3 + side * 0.15, chain: 0, pose: [...POSES.guard], trail: [],
})

/** Joints: hip, neck, head, elbow, hand, elbow, hand, knee, foot, knee, foot. */
function joints(f: Fighter): [number, number][] {
  const [lean, a1, a2, b1, b2, c1, c2, d1, d2] = f.pose
  const from = ([x, y]: [number, number], angle: number, length: number): [number, number] =>
    [x + Math.sin(angle) * length * f.facing, y + Math.cos(angle) * length]
  const hip: [number, number] = [0, 0]
  const neck = from(hip, Math.PI - lean, 62)
  const head = from(neck, Math.PI - lean * 0.7, 25)
  const shoulder = from(hip, Math.PI - lean, 55)
  const elbow = from(shoulder, a1, 31)
  const elbow2 = from(shoulder, b1, 31)
  const knee = from(hip, c1, 41)
  const knee2 = from(hip, d1, 41)
  const all = [hip, neck, head, elbow, from(elbow, a2, 31), elbow2, from(elbow2, b2, 31), knee, from(knee, c2, 41), knee2, from(knee2, d2, 41)]
  // The lowest point rests on the ground.
  const low = Math.max(...all.map(([, y], i) => y + (i === 2 ? 17 : 0)))
  return all.map(([x, y]) => [x + f.x, y + GROUND - 5 - low - f.z])
}

export function createFight(still: boolean) {
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const g = canvas.getContext('2d')!
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.generateMipmaps = false
  texture.minFilter = THREE.LinearFilter

  let fighters = [fighter(0), fighter(1)]
  let balls: Ball[] = []
  let sparks: Spark[] = []
  let freeze = 0
  let shake = 0
  let over = 0
  let flash = 0
  let clock = 0
  /** Seconds left in which the visitor plays the blue one. */
  let played = 0
  let direction = 0
  let wish: Press | undefined

  const scenery = document.createElement('canvas')
  scenery.width = W + 40
  scenery.height = H + 40
  paintScenery(scenery.getContext('2d')!)

  const other = (f: Fighter) => fighters[1 - f.side]
  const enter = (f: Fighter, state: State) => {
    f.state = state
    f.time = 0
    f.struck = false
    f.trail = []
  }

  function burst(x: number, y: number, color: string, count: number, force: number) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2
      const speed = force * (0.35 + Math.random() * 0.65)
      sparks.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - force * 0.2, age: 0, life: 0.2 + Math.random() * 0.25, color, size: 3 + Math.random() * 4 })
    }
  }
  function dust(x: number, count = 6) {
    for (let i = 0; i < count; i++) {
      sparks.push({ x: x + (Math.random() - 0.5) * 40, y: GROUND - 3, vx: (Math.random() - 0.5) * 240, vy: -Math.random() * 90, age: 0, life: 0.25 + Math.random() * 0.25, color: '#c9b8d6', size: 3 + Math.random() * 3 })
    }
  }

  function strike(from: number, target: Fighter, x: number, y: number, { damage, push, lift }: { damage: number; push: number; lift: number }) {
    if (target.state === 'block' && !lift) {
      target.health -= damage * 0.15
      target.vx = from * push * 0.6
      burst(x, y, '#ffffff', 5, 200)
      freeze = 0.03
      return
    }
    target.health = Math.max(0, target.health - damage)
    target.facing = -from
    const falls = lift || target.health <= 0 || target.z > 0
    enter(target, falls ? 'down' : 'hurt')
    target.vx = from * (falls ? push + 130 : push)
    target.vz = falls ? Math.max(lift, 380) : 0
    target.flying = false
    burst(x, y, '#fff3c4', falls ? 18 : 9, falls ? 620 : 400)
    freeze = falls ? 0.1 : 0.05
    shake = falls ? 11 : 5
    if (target.health <= 0) {
      freeze = 0.28
      flash = 1
      over = 0.001
    }
  }

  const begin = (f: Fighter, move: MoveName) => {
    enter(f, move)
    f.facing = Math.sign(other(f).x - f.x) || f.facing
    if (move !== 'cast') f.vx = f.facing * (move === 'kick' ? 190 : 130)
    if (move === 'upper') f.vz = 0
  }
  const jump = (f: Fighter, run: number) => {
    enter(f, 'air')
    f.vz = 760
    f.vx = run
    f.flying = false
    dust(f.x, 4)
  }

  function choose(f: Fighter, dt: number) {
    const foe = other(f)
    const gap = Math.abs(foe.x - f.x)
    const towards = Math.sign(foe.x - f.x) || 1
    f.think -= dt
    // Someone else's attack can be blocked, but not always.
    if (foe.state in MOVES && foe.time < 0.06 && gap < 135 && Math.random() < 0.09) {
      enter(f, 'block')
      return
    }
    if (f.think > 0) return
    f.think = 0.1 + Math.random() * 0.22
    const luck = Math.random()
    if (foe.state === 'down' || foe.state === 'rise') {
      f.walk = gap < 170 ? -towards * 0.6 : 0
    } else if (gap > 300) {
      if (luck < 0.3 && f.x > LEFT + 60 && f.x < RIGHT - 60) begin(f, 'cast')
      else f.walk = towards * 1.5
    } else if (gap > 118) {
      if (luck < 0.2) jump(f, towards * (gap + 120))
      else if (luck < 0.28) begin(f, 'cast')
      else f.walk = towards
    } else {
      f.walk = 0
      if (luck < 0.45) begin(f, 'jab')
      else if (luck < 0.68) begin(f, 'kick')
      else if (luck < 0.8) begin(f, 'upper')
      else if (luck < 0.9) f.walk = -towards
      else enter(f, 'block')
    }
  }

  function obey(f: Fighter) {
    f.walk = Math.abs(direction) > 0.25 ? direction * 1.35 : 0
    const press = wish
    wish = undefined
    if (press === 'punch') begin(f, 'jab')
    else if (press === 'kick') begin(f, 'kick')
    else if (press === 'cast') begin(f, 'cast')
    else if (press === 'jump') jump(f, f.walk * 260)
  }

  function advance(f: Fighter, dt: number) {
    const foe = other(f)
    const mine = f.side === 0 && played > 0
    f.time += dt
    f.shown = THREE.MathUtils.damp(f.shown, f.health, 6, dt)
    let goal: Pose = POSES.guard
    let speed = 22

    if (f.state === 'free') {
      if (over) f.walk = 0
      else if (mine) obey(f)
      else choose(f, dt)
      if (f.state === 'free') {
        f.facing = Math.sign(foe.x - f.x) || f.facing
        f.vx = THREE.MathUtils.damp(f.vx, f.walk * 215, 12, dt)
        if (Math.abs(f.vx) > 30) {
          f.stride += (f.vx * f.facing * dt) / 34
          const swing = Math.sin(f.stride)
          const lift = Math.cos(f.stride)
          const run = Math.min(1, Math.abs(f.vx) / 300)
          goal = [0.12 + run * 0.25, -swing * 0.8, 1.2 - swing * 0.5, swing * 0.8, 1.2 + swing * 0.5,
            swing * 0.75, swing * 0.75 - 0.25 - Math.max(0, lift) * 1.1, -swing * 0.75, -swing * 0.75 - 0.25 - Math.max(0, -lift) * 1.1]
          speed = 30
        } else {
          const breath = Math.sin(clock * 5 + f.side * 2) * 0.06
          goal = goal.map((a, i) => a + (i < 5 ? breath : 0))
        }
      }
    } else if (f.state === 'air') {
      goal = f.flying ? POSES.flying : POSES.air
      if (mine && wish) {
        f.flying = f.flying || wish === 'kick' || wish === 'punch'
        wish = undefined
      }
      if (!mine && !f.flying && f.vz < 250 && Math.abs(foe.x - f.x) < 190) f.flying = true
      if (f.flying && !f.struck && foe.state !== 'down' && Math.abs(foe.x - f.x) < 92 && f.z < 130) {
        f.struck = true
        strike(f.facing, foe, foe.x - f.facing * 12, GROUND - 95 - f.z * 0.4, { damage: 12, push: 260, lift: 480 })
      }
    } else if (f.state === 'block') {
      goal = POSES.block
      f.vx = THREE.MathUtils.damp(f.vx, 0, 10, dt)
      if (f.time > 0.42) enter(f, 'free')
    } else if (f.state === 'hurt') {
      goal = POSES.hurt
      speed = 34
      f.vx = THREE.MathUtils.damp(f.vx, 0, 8, dt)
      if (f.time > 0.3) enter(f, 'free')
    } else if (f.state === 'down') {
      goal = POSES.down
      speed = 13
      if (f.z <= 0) f.vx = THREE.MathUtils.damp(f.vx, 0, 6, dt)
      if (f.health > 0 && f.z <= 0 && f.time > 1.05) enter(f, 'rise')
    } else if (f.state === 'rise') {
      goal = POSES.rise
      speed = 14
      if (f.time > 0.32) enter(f, 'free')
    } else if (f.state === 'won') {
      goal = POSES.cheer
      speed = 12
      if (f.z <= 0 && f.time % 0.55 < dt) f.vz = 330
    } else {
      const move: Move = MOVES[f.state]
      goal = POSES[move.keys.reduce((name, [at, next]) => (f.time >= at ? next : name), move.keys[0][1])]
      speed = 38
      f.vx = THREE.MathUtils.damp(f.vx, 0, 7, dt)
      if (f.state === 'upper' && f.time > 0.15 && !f.vz && f.z <= 0 && f.time < 0.25) f.vz = 420
      if (f.state === 'cast' && f.time > 0.28 && !f.struck) {
        f.struck = true
        balls.push({ x: f.x + f.facing * 78, y: GROUND - 118, vx: f.facing * 560, side: f.side, age: 0 })
      }
      if (move.hit && !f.struck && f.time >= move.hit[0] && f.time <= move.hit[1]) {
        const gap = (foe.x - f.x) * f.facing
        if (gap > -10 && gap < move.reach! && foe.z < 95 && foe.state !== 'down' && foe.state !== 'rise') {
          f.struck = true
          strike(f.facing, foe, foe.x - f.facing * 14, GROUND - (f.state === 'kick' ? 95 : 118), { damage: move.damage!, push: move.push!, lift: move.lift ?? 0 })
        }
      }
      if (f.time >= move.length && f.z <= 0) {
        // A jab that lands goes on into a cross, and then a kick or an uppercut.
        const next: MoveName | undefined = !f.struck || over || f.state === 'cast' ? undefined
          : f.state === 'jab' ? 'cross' : f.state === 'cross' ? (Math.random() < 0.5 ? 'kick' : 'upper') : undefined
        if (next && (!mine || wish === 'punch' || wish === 'kick')) {
          wish = mine ? undefined : wish
          begin(f, next)
        } else enter(f, 'free')
      }
    }

    // Movement.
    f.x += f.vx * dt
    if (f.z > 0 || f.vz > 0) {
      f.vz -= 2100 * dt
      f.z += f.vz * dt
      if (f.z <= 0) {
        f.z = 0
        dust(f.x, f.state === 'down' ? 10 : 4)
        if (f.state === 'down' && f.vz < -420) {
          f.vz = -f.vz * 0.35
          shake = Math.max(shake, 5)
        } else f.vz = 0
        if (f.state === 'air') enter(f, 'free')
      }
    }
    // Everyone comes in from the sides, so the walls only count once inside.
    const room = f.state === 'down' ? 105 : 46
    if (f.x < LEFT + room && f.vx < 0) f.x = Math.min(LEFT + room, f.x - f.vx * dt)
    if (f.x > RIGHT - room && f.vx > 0) f.x = Math.max(RIGHT - room, f.x - f.vx * dt)
    for (let i = 0; i < f.pose.length; i++) f.pose[i] = THREE.MathUtils.damp(f.pose[i], goal[i], speed, dt)
  }

  function step(dt: number) {
    clock += dt
    shake = Math.max(0, shake - dt * 40)
    flash = Math.max(0, flash - dt * 3.5)
    if (freeze > 0) {
      freeze -= dt
      return
    }
    played = Math.max(0, played - dt)
    fighters.forEach((f) => advance(f, dt))

    // Nobody stands inside the other.
    const [a, b] = fighters
    const gap = b.x - a.x
    if (Math.abs(gap) < 52 && a.z < 60 && b.z < 60 && a.state !== 'down' && b.state !== 'down') {
      const apart = ((52 - Math.abs(gap)) / 2) * (Math.sign(gap) || 1)
      a.x -= apart
      b.x += apart
    }

    for (const ball of balls) {
      ball.x += ball.vx * dt
      ball.age += dt
      const target = fighters[1 - ball.side]
      if (Math.abs(target.x - ball.x) < 34 && target.z < 100 && target.state !== 'down') {
        ball.age = 9
        burst(ball.x, ball.y, COLORS[ball.side], 16, 480)
        strike(Math.sign(ball.vx), target, ball.x, ball.y, { damage: 9, push: 300, lift: target.state === 'block' ? 0 : 420 })
      }
    }
    // Two that meet cancel each other out.
    if (balls.length > 1 && balls[0].side !== balls[1].side && Math.abs(balls[0].x - balls[1].x) < 34) {
      burst(balls[0].x, balls[0].y, '#ffffff', 24, 620)
      shake = 7
      balls = []
    }
    balls = balls.filter((ball) => ball.age < 3 && ball.x > -60 && ball.x < W + 60)
    for (const s of sparks) {
      s.age += dt
      s.x += s.vx * dt
      s.y += s.vy * dt
      s.vy += 700 * dt
    }
    sparks = sparks.filter((s) => s.age < s.life)

    if (over) {
      over += dt
      const winner = fighters.find((f) => f.health > 0)
      if (winner && over > 0.6 && winner.state !== 'won' && winner.z <= 0) enter(winner, 'won')
      if (over > 3) {
        over = 0
        balls = []
        fighters = [fighter(0), fighter(1)]
      }
    }
  }

  function draw() {
    g.setTransform(1, 0, 0, 1, 0, 0)
    const sx = shake ? (Math.random() - 0.5) * shake * 2 : 0
    const sy = shake ? (Math.random() - 0.5) * shake : 0
    g.drawImage(scenery, sx - 20, sy - 20)
    g.translate(W / 2 + sx, GROUND + sy)
    g.scale(ZOOM, ZOOM)
    g.translate(-W / 2, -GROUND)
    g.lineCap = 'round'
    g.lineJoin = 'round'

    for (const f of fighters) {
      g.fillStyle = `rgb(8 10 32 / ${0.45 - Math.min(0.3, f.z / 500)})`
      g.beginPath()
      g.ellipse(f.x, GROUND + 3, 46 - Math.min(20, f.z / 9), 8, 0, 0, Math.PI * 2)
      g.fill()
    }
    // Whoever is attacking stands in front.
    const order = fighters[0].state in MOVES ? [fighters[1], fighters[0]] : fighters
    order.forEach(drawFighter)

    for (const ball of balls) {
      const size = 17 + Math.sin(ball.age * 40) * 2.5
      const glow = g.createRadialGradient(ball.x, ball.y, 2, ball.x, ball.y, size * 2.6)
      glow.addColorStop(0, '#ffffff')
      glow.addColorStop(0.32, COLORS[ball.side])
      glow.addColorStop(1, `${COLORS[ball.side]}00`)
      g.fillStyle = glow
      g.beginPath()
      g.ellipse(ball.x - Math.sign(ball.vx) * 12, ball.y, size * 3.4, size * 2.2, 0, 0, Math.PI * 2)
      g.fill()
    }
    for (const s of sparks) {
      const left = 1 - s.age / s.life
      g.strokeStyle = s.color
      g.globalAlpha = left
      g.lineWidth = s.size * left + 0.5
      g.beginPath()
      g.moveTo(s.x, s.y)
      g.lineTo(s.x - s.vx * 0.035, s.y - s.vy * 0.035)
      g.stroke()
    }
    g.globalAlpha = 1
    g.setTransform(1, 0, 0, 1, 0, 0)
    drawBars()
    if (over > 0.25 && over < 2.6) {
      const size = 120 + 90 * Math.pow(Math.max(0, 1 - (over - 0.25) * 5), 2)
      g.font = `900 ${size}px "Unbounded Variable", sans-serif`
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      g.lineWidth = 18
      g.strokeStyle = '#0c1a33'
      g.strokeText('KO', W / 2, 150)
      g.fillStyle = '#ffffff'
      g.fillText('KO', W / 2, 150)
    }
    if (flash > 0) {
      g.fillStyle = `rgb(255 255 255 / ${flash * 0.6})`
      g.fillRect(0, 0, W, H)
    }
    texture.needsUpdate = true
  }

  function drawFighter(f: Fighter) {
    const p = joints(f)
    const color = COLORS[f.side]
    const move: Move | undefined = f.state in MOVES ? MOVES[f.state as MoveName] : f.state === 'air' && f.flying ? { keys: [], length: 1, hit: [0, 1], limb: 8 } : undefined
    // A swoosh behind the hand or foot that strikes.
    if (move?.hit && f.time >= move.hit[0] - 0.05) f.trail.unshift(p[move.limb!])
    f.trail.length = Math.min(f.trail.length, move ? 7 : Math.max(0, f.trail.length - 1))
    for (let i = 1; i < f.trail.length; i++) {
      g.strokeStyle = color
      g.globalAlpha = 0.5 * (1 - i / f.trail.length)
      g.lineWidth = 20 * (1 - i / f.trail.length) + 3
      g.beginPath()
      g.moveTo(...f.trail[i - 1])
      g.lineTo(...f.trail[i])
      g.stroke()
    }
    g.globalAlpha = 1

    const [hip, neck, head, elbow, hand, elbow2, hand2, knee, foot, knee2, foot2] = p
    const shoulder: [number, number] = [neck[0] + (hip[0] - neck[0]) * 0.11, neck[1] + (hip[1] - neck[1]) * 0.11]
    const limbs: [number, number][][] = [[shoulder, elbow2, hand2], [hip, knee2, foot2], [hip, neck], [hip, knee, foot], [shoulder, elbow, hand]]
    const line = (points: [number, number][], style: string, width: number) => {
      g.strokeStyle = style
      g.lineWidth = width
      g.beginPath()
      points.forEach((q, i) => (i ? g.lineTo(...q) : g.moveTo(...q)))
      g.stroke()
    }
    const body = f.state === 'hurt' && f.time < 0.08 ? '#ffffff' : color
    // A dark edge first, so they stay clear of the background and each other.
    limbs.forEach((l) => line(l, '#0c1230', 19))
    g.fillStyle = '#0c1230'
    g.beginPath()
    g.arc(...head, 22, 0, Math.PI * 2)
    g.fill()
    limbs.forEach((l) => line(l, body, 11))
    g.fillStyle = body
    g.beginPath()
    g.arc(...head, 17.5, 0, Math.PI * 2)
    g.fill()
    // A headband that waves behind them.
    const wave = Math.sin(clock * 11 + f.side) * 5
    const back = -f.facing
    line([[head[0] + f.facing * 16, head[1] - 5], [head[0] + back * 16, head[1] - 5]], '#ffffff', 6)
    line([[head[0] + back * 16, head[1] - 5], [head[0] + back * 30 - f.vx * 0.02, head[1] - 3 + wave], [head[0] + back * 44 - f.vx * 0.04, head[1] + 3 - wave]], '#ffffff', 5)
    if (f.state === 'cast' && f.time < 0.28) {
      const size = f.time * 130
      const glow = g.createRadialGradient(...hand, 0, ...hand, size)
      glow.addColorStop(0, '#ffffff')
      glow.addColorStop(1, `${color}00`)
      g.fillStyle = glow
      g.beginPath()
      g.arc(...hand, size, 0, Math.PI * 2)
      g.fill()
    }
  }

  function drawBars() {
    for (const f of fighters) {
      const width = 380
      const x = f.side ? W - 36 - width : 36
      const bar = (share: number, style: string) => {
        g.fillStyle = style
        const w = Math.max(0, (width * share) / 100)
        g.beginPath()
        g.roundRect(f.side ? x : x + width - w, 34, w, 24, Math.min(12, w / 2))
        g.fill()
      }
      g.fillStyle = 'rgb(8 10 32 / 0.65)'
      g.beginPath()
      g.roundRect(x - 6, 28, width + 12, 36, 18)
      g.fill()
      bar(f.shown, '#ffffff')
      bar(f.health, COLORS[f.side])
    }
  }

  // Without motion the screen shows one moment from the middle of a fight.
  if (still) {
    fighters[0].x = 415
    fighters[1].x = 520
    fighters[0].pose = [...POSES.kick]
    fighters[1].pose = [...POSES.hurt]
    fighters[1].health = fighters[1].shown = 62
    burst(505, GROUND - 95, '#fff3c4', 14, 500)
    sparks.forEach((s) => { s.x += s.vx * 0.06; s.y += s.vy * 0.06; s.age = 0.05 })
  }
  draw()

  return {
    texture,
    update(dt: number) {
      if (still) return
      // Small, equal steps keep the hits the same on slow and fast screens.
      const parts = Math.max(1, Math.ceil(dt / 0.009))
      for (let i = 0; i < parts; i++) step(dt / parts)
      draw()
    },
    /** The stick or the cross walks. */
    steer(x: number) {
      direction = x
      if (Math.abs(x) > 0.25) played = 5
    },
    press(move: Press) {
      played = 5
      wish = move
    },
    dispose: () => texture.dispose(),
  }
}

function paintScenery(g: CanvasRenderingContext2D) {
  const w = g.canvas.width
  const h = g.canvas.height
  const floor = GROUND + 20
  const sky = g.createLinearGradient(0, 0, 0, floor)
  sky.addColorStop(0, '#141b4d')
  sky.addColorStop(0.55, '#4a3f8f')
  sky.addColorStop(1, '#e58a7b')
  g.fillStyle = sky
  g.fillRect(0, 0, w, h)
  g.fillStyle = '#ffe3b8'
  g.beginPath()
  g.arc(w / 2, 265, 92, 0, Math.PI * 2)
  g.fill()
  let seed = 11
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  g.fillStyle = '#ffffff'
  for (let i = 0; i < 60; i++) {
    g.globalAlpha = 0.25 + random() * 0.6
    g.fillRect(random() * w, random() * 210, 2.5, 2.5)
  }
  g.globalAlpha = 1
  for (const [color, base, rise, count] of [['#5b4a96', 330, 120, 7], ['#39367c', 385, 85, 10]] as const) {
    g.fillStyle = color
    g.beginPath()
    g.moveTo(0, floor)
    for (let i = 0; i <= count; i++) {
      const x = (i / count) * w
      g.lineTo(x - w / count / 2, base - random() * rise)
      g.lineTo(x, base + 25)
    }
    g.lineTo(w, floor)
    g.fill()
  }
  const ground = g.createLinearGradient(0, floor - 30, 0, h)
  ground.addColorStop(0, '#2b2a63')
  ground.addColorStop(1, '#171a45')
  g.fillStyle = ground
  g.fillRect(0, floor - 34, w, h)
  g.fillStyle = '#6a5fb0'
  g.fillRect(0, floor - 34, w, 5)
}
