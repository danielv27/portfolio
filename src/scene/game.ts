import * as THREE from 'three'

/** Brick breaker on the console's screen. Every level spells a frontend tool. */
const WORDS = ['VUE', 'REACT', 'TAILWIND', 'TYPESCRIPT']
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

export interface Area { left: number; right: number; bottom: number; top: number }

export interface Game {
  uniforms: Record<string, { value: unknown }>
  setArea(area: Area): void
  /** Hand the paddle to the visitor, in screen units with a height of 1. */
  steer(x: number): void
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
  let aim = -1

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
    aim = -1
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

  function aimed() {
    if (aim < 0 || !alive[aim]) {
      const left = [...alive.keys()].filter((i) => alive[i])
      aim = left.length ? left[Math.floor(Math.random() * left.length)] : -1
    }
    if (aim < 0) return 0
    const x = grid.x + ((aim % COLS) + 0.5) * grid.z
    const y = grid.y - (Math.floor(aim / COLS) + 0.5) * grid.z
    return THREE.MathUtils.clamp(Math.atan2(x - ball.x, y - paddle.y) / MAX_ANGLE, -0.9, 0.9)
  }

  function hit() {
    for (const [dx, dy] of [[0, BALL], [0, -BALL], [BALL, 0], [-BALL, 0]]) {
      const column = Math.floor((ball.x + dx - grid.x) / grid.z)
      const row = Math.floor((grid.y - ball.y - dy) / grid.z)
      if (column < 0 || column >= size.x || row < 0 || row >= ROWS) continue
      const i = row * COLS + column
      if (!alive[i]) continue
      alive[i] = 0
      falling[i] = 1
      if (dx) velocity.x = -Math.sign(dx) * Math.abs(velocity.x)
      else velocity.y = -Math.sign(dy) * Math.abs(velocity.y)
      return
    }
  }

  function step(dt: number) {
    ball.addScaledVector(velocity, SPEED * dt)
    if (ball.x < area.left + BALL) velocity.x = Math.abs(velocity.x)
    if (ball.x > area.right - BALL) velocity.x = -Math.abs(velocity.x)
    if (ball.y > area.top + 0.04) velocity.y = -Math.abs(velocity.y)
    hit()
    // Never let the ball settle into a flat path.
    if (Math.abs(velocity.y) < 0.25) velocity.setY(0.25 * (Math.sign(velocity.y) || 1)).normalize()
    if (velocity.y < 0 && ball.y < paddle.y + BALL + 0.012 && ball.y > paddle.y - 0.02 && Math.abs(ball.x - paddle.x) < paddle.z + BALL) {
      const angle = THREE.MathUtils.clamp((ball.x - paddle.x) / paddle.z, -1, 1) * MAX_ANGLE
      velocity.set(Math.sin(angle), Math.cos(angle))
      aim = -1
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
      uBall: { value: ball },
      uPaddle: { value: paddle },
      uTrail: { value: trail },
    },
    setArea(next) {
      if (area.left === next.left && area.right === next.right && area.top === next.top && area.bottom === next.bottom) return
      Object.assign(area, next)
      layout()
      serve()
    },
    steer(x) {
      steered = 3
      goal = x
    },
    update(dt, auto) {
      steered = Math.max(0, steered - dt)
      if (!auto && !steered) return
      const target = steered ? goal : ball.x - aimed() * paddle.z
      paddle.x = THREE.MathUtils.damp(paddle.x, target, steered ? 28 : velocity.y < 0 ? 12 : 2, dt)
      paddle.x = THREE.MathUtils.clamp(paddle.x, area.left + paddle.z, area.right - paddle.z)
      for (let i = 0; i < falling.length; i++) falling[i] = Math.max(0, falling[i] - dt * 4)
      if (pause > 0) {
        pause -= dt
        ball.x = paddle.x
        trail.forEach((p) => p.copy(ball))
      } else {
        for (let i = 0; i < 4; i++) step(dt / 4)
        trail.unshift(trail.pop()!.copy(ball))
        if (!alive.includes(1) && !falling.some((v) => v > 0)) {
          level = (level + 1) % WORDS.length
          load()
        }
      }
      write()
    },
    dispose: () => bricks.dispose(),
  }
}
