import * as THREE from 'three'

/** Brick breaker on the console's screen. Every level spells a frontend tool. */
const WORDS = ['REACT', 'VUE', 'TAILWIND', 'TYPESCRIPT']
const FONT: Record<string, string[]> = {
  A: ['010', '101', '111', '101', '101'],
  C: ['111', '100', '100', '100', '111'],
  D: ['110', '101', '101', '101', '110'],
  E: ['111', '100', '110', '100', '111'],
  I: ['1', '1', '1', '1', '1'],
  L: ['100', '100', '100', '100', '111'],
  N: ['1001', '1101', '1011', '1001', '1001'],
  P: ['111', '101', '111', '100', '100'],
  R: ['110', '101', '110', '101', '101'],
  S: ['111', '100', '111', '001', '111'],
  T: ['111', '010', '010', '010', '010'],
  U: ['101', '101', '101', '101', '111'],
  V: ['101', '101', '101', '101', '010'],
  W: ['10001', '10001', '10101', '10101', '01010'],
  Y: ['101', '101', '010', '010', '010'],
}
const COLS = 48
const ROWS = 5
const BALL = 0.013
const SPEED = 0.85
const MAX_ANGLE = 1.05
/** The ball moves in steps of this length, so a flight can be played ahead exactly. */
const STEP = 0.0035
/** How many angles the computer tries for each shot. */
const SHOTS = 81

interface Flight { ball: THREE.Vector2; velocity: THREE.Vector2; alive: Float32Array }

export interface Area { left: number; right: number; bottom: number; top: number }

export interface Game {
  uniforms: Record<string, { value: unknown }>
  setArea(area: Area): void
  /**
   * Where the visitor points, in screen units with a height of 1. They get the paddle once they come down to it,
   * and give it back by moving well above it.
   */
  steer(x: number, y: number): void
  update(dt: number, auto: boolean): void
  dispose(): void
}

export function createGame(): Game {
  const cells = new Uint8Array(COLS * ROWS)
  const bricks = new THREE.DataTexture(cells, COLS, ROWS, THREE.RedFormat)
  const alive = new Float32Array(COLS * ROWS)
  const falling = new Float32Array(COLS * ROWS)
  const grid = new THREE.Vector3()
  const size = new THREE.Vector2()
  const ball = new THREE.Vector2()
  const velocity = new THREE.Vector2()
  const paddle = new THREE.Vector3(0, 0, 0.075)
  const trail = Array.from({ length: 8 }, () => new THREE.Vector2())
  const area: Area = { left: 0.9, right: 1.7, bottom: 0.1, top: 0.86 }
  let level = 0
  let pause = 0
  let steered = 0
  let goal = 0
  /** Where the computer wants the paddle, once it has worked that out. */
  let plan: number | undefined
  let rally = 0
  let speed = SPEED
  let rest = 0
  const drawn = new THREE.Vector2()
  const live: Flight = { ball, velocity, alive }

  function layout() {
    const cell = Math.min((area.right - area.left) / size.x, area.right - area.left > 1.2 ? 0.085 : 0.06)
    grid.set((area.left + area.right - cell * size.x) / 2, area.top, cell)
    paddle.y = area.bottom
    paddle.x = THREE.MathUtils.clamp(paddle.x, area.left + paddle.z, area.right - paddle.z)
  }

  function serve() {
    ball.set(paddle.x, paddle.y + 0.04)
    trail.forEach((p) => p.copy(ball))
    velocity.set(0.35, 1).normalize()
    plan = undefined
    rally = 0
    rest = 0
  }

  function load() {
    alive.fill(0)
    falling.fill(0)
    let x = 0
    for (const letter of WORDS[level]) {
      const rows = FONT[letter]
      rows.forEach((row, y) => [...row].forEach((bit, i) => { if (bit === '1') alive[y * COLS + x + i] = 1 }))
      x += rows[0].length + 1
    }
    size.set(x - 1, ROWS)
    layout()
    serve()
    pause = 0.9
  }

  /** Breaks the brick the ball touches and returns its index, or -1. */
  function hit({ ball, velocity, alive }: Flight) {
    for (let side = 0; side < 4; side++) {
      const dx = side === 2 ? BALL : side === 3 ? -BALL : 0
      const dy = side === 0 ? BALL : side === 1 ? -BALL : 0
      const column = Math.floor((ball.x + dx - grid.x) / grid.z)
      const row = Math.floor((grid.y - ball.y - dy) / grid.z)
      if (column < 0 || column >= size.x || row < 0 || row >= ROWS) continue
      const i = row * COLS + column
      if (!alive[i]) continue
      alive[i] = 0
      if (dx) velocity.x = -Math.sign(dx) * Math.abs(velocity.x)
      else velocity.y = -Math.sign(dy) * Math.abs(velocity.y)
      return i
    }
    return -1
  }

  function fly(flight: Flight) {
    const { ball, velocity } = flight
    ball.addScaledVector(velocity, STEP)
    if (ball.x < area.left + BALL) velocity.x = Math.abs(velocity.x)
    if (ball.x > area.right - BALL) velocity.x = -Math.abs(velocity.x)
    if (ball.y > area.top + 0.04) velocity.y = -Math.abs(velocity.y)
    const broken = hit(flight)
    // Never let the ball settle into a flat path.
    if (Math.abs(velocity.y) < 0.25) velocity.setY(0.25 * (Math.sign(velocity.y) || 1)).normalize()
    return broken
  }

  const landed = ({ ball, velocity }: Flight) => velocity.y < 0 && ball.y < paddle.y + BALL + 0.012

  function shoot(velocity: THREE.Vector2, offset: number) {
    const angle = THREE.MathUtils.clamp(offset, -1, 1) * MAX_ANGLE
    velocity.set(Math.sin(angle), Math.cos(angle))
  }

  /** Plays a flight until the ball is back at the paddle or the last brick is gone. */
  function playOut(flight: Flight) {
    let left = 0
    for (const brick of flight.alive) left += brick
    let broken = 0
    let steps = 0
    while (steps < 4000 && broken < left && !landed(flight)) {
      if (fly(flight) >= 0) broken++
      steps++
    }
    return { broken, steps, cleared: broken === left }
  }

  /** Follows the ball to where it lands, tries every angle from there and returns the best place for the paddle. */
  function think() {
    const next: Flight = { ball: ball.clone(), velocity: velocity.clone(), alive: alive.slice() }
    if (playOut(next).cleared) {
      while (!landed(next)) fly(next)
      return THREE.MathUtils.clamp(next.ball.x, area.left + paddle.z, area.right - paddle.z)
    }
    const attempt: Flight = { ball: new THREE.Vector2(), velocity: new THREE.Vector2(), alive: new Float32Array(alive.length) }
    let best = -1
    let place = next.ball.x
    for (let i = 0; i < SHOTS; i++) {
      const offset = (i / (SHOTS - 1)) * 1.9 - 0.95
      const x = next.ball.x - offset * paddle.z
      if (x < area.left + paddle.z || x > area.right - paddle.z) continue
      attempt.ball.copy(next.ball)
      attempt.alive.set(next.alive)
      shoot(attempt.velocity, offset)
      const { broken, steps, cleared } = playOut(attempt)
      // Bricks per distance, with some chance so that a shot that breaks nothing isn't repeated forever.
      const score = (broken + (cleared ? 5 : 0) + Math.random() * 0.01) / (steps + 60)
      if (score > best) {
        best = score
        place = x
      }
    }
    return place
  }

  function step() {
    const broken = fly(live)
    if (broken >= 0) falling[broken] = 1
    if (landed(live) && ball.y > paddle.y - 0.02 && Math.abs(ball.x - paddle.x) < paddle.z + BALL) {
      shoot(velocity, (ball.x - paddle.x) / paddle.z)
      plan = undefined
      rally++
    }
    if (ball.y < area.bottom - 0.12) {
      serve()
      pause = 0.5
    }
  }

  function write() {
    for (let i = 0; i < cells.length; i++) cells[i] = alive[i] ? 255 : falling[i] * 200
    bricks.needsUpdate = true
  }

  load()
  write()

  return {
    uniforms: {
      uBricks: { value: bricks },
      uGrid: { value: grid },
      uSize: { value: size },
      uBall: { value: drawn },
      uPaddle: { value: paddle },
      uTrail: { value: trail },
    },
    setArea(next) {
      if (area.left === next.left && area.right === next.right && area.top === next.top && area.bottom === next.bottom) return
      Object.assign(area, next)
      layout()
      serve()
    },
    steer(x, y) {
      const beside = x < area.left - paddle.z || x > area.right + paddle.z
      if (beside || y > paddle.y + (steered ? 0.22 : 0.08)) {
        steered = 0
        return
      }
      steered = 3
      goal = x
    },
    update(dt, auto) {
      steered = Math.max(0, steered - dt)
      if (!auto && !steered) return
      if (steered) {
        plan = undefined
        rally = 0
      } else if (pause <= 0) plan ??= think()
      // On its own the game gets faster with every shot. It slows down again for a visitor.
      speed = THREE.MathUtils.damp(speed, SPEED * (1 + Math.min(rally, 10) * 0.08), 3, dt)
      paddle.x = THREE.MathUtils.damp(paddle.x, steered ? goal : plan ?? paddle.x, steered ? 28 : 14, dt)
      paddle.x = THREE.MathUtils.clamp(paddle.x, area.left + paddle.z, area.right - paddle.z)
      for (let i = 0; i < falling.length; i++) falling[i] = Math.max(0, falling[i] - dt * 4)
      if (pause > 0) {
        pause -= dt
        ball.x = paddle.x
        trail.forEach((p) => p.copy(ball))
      } else {
        rest += speed * dt
        for (; rest >= STEP && pause <= 0; rest -= STEP) step()
        trail.unshift(trail.pop()!.copy(ball))
        if (!alive.includes(1) && !falling.some((v) => v > 0)) {
          level = (level + 1) % WORDS.length
          load()
        }
      }
      drawn.copy(ball).addScaledVector(velocity, pause > 0 ? 0 : rest)
      write()
    },
    dispose: () => bricks.dispose(),
  }
}
