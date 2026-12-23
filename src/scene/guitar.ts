import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

/**
 * A Les Paul Classic in a cherry burst. One unit is 10 cm. The neck runs along x,
 * and the low E string is on the +y side.
 */
const BRIDGE = 1.85
const NUT = 8.13
const SCALE = NUT - BRIDGE
const STRING_Z = 0.36
const BRIDGE_SPREAD = 0.26
const NUT_SPREAD = 0.175

const fret = (n: number) => NUT - SCALE * (1 - 2 ** (-n / 12))
/** Distance of a string from the centre line; 0 is the low E. */
const stringY = (i: number, x: number) => {
  const spread = THREE.MathUtils.lerp(BRIDGE_SPREAD, NUT_SPREAD, (x - BRIDGE) / SCALE)
  return spread * (1 - i * 0.4)
}
const neckHalf = (x: number) => THREE.MathUtils.lerp(0.285, 0.215, (x - fret(22)) / (NUT - fret(22)))

function bodyShape() {
  const s = new THREE.Shape()
  s.moveTo(0, 0)
  s.bezierCurveTo(0, -1.02, 0.5, -1.65, 1.25, -1.65)
  s.bezierCurveTo(2, -1.65, 2.15, -1.16, 2.75, -1.14)
  s.bezierCurveTo(3.2, -1.13, 3.35, -1.38, 3.7, -1.4)
  s.bezierCurveTo(4, -1.41, 4.16, -1.24, 4.14, -1.02)
  s.bezierCurveTo(4.12, -0.84, 3.98, -0.8, 3.88, -0.68)
  s.bezierCurveTo(3.76, -0.54, 3.78, -0.34, 3.9, -0.26)
  // Straight across underneath the neck, which hides this corner.
  s.lineTo(4.38, 0.3)
  s.bezierCurveTo(4.38, 1, 4.2, 1.38, 3.8, 1.4)
  s.bezierCurveTo(3.35, 1.42, 3.2, 1.13, 2.75, 1.14)
  s.bezierCurveTo(2.15, 1.16, 2, 1.65, 1.25, 1.65)
  s.bezierCurveTo(0.5, 1.65, 0, 1.02, 0, 0)
  return s
}

const arch = (r: number) => 0.11 * (Math.cos(Math.PI * Math.min(1, r)) + 1) * 0.5

/** The carved maple top: rings from the middle to the edge, coloured as a burst. */
function carvedTop(shape: THREE.Shape) {
  const outline = shape.getPoints(28)
  if (outline[0].distanceTo(outline[outline.length - 1]) < 1e-4) outline.pop()
  const RINGS = 26
  const centre = new THREE.Vector2(2.1, 0)
  const positions: number[] = []
  const colors: number[] = []
  const uvs: number[] = []
  const index: number[] = []
  const amber = new THREE.Color('#ffc04d')
  const orange = new THREE.Color('#e8651a')
  const cherry = new THREE.Color('#5e0b10')
  const color = new THREE.Color()
  for (let ring = 0; ring <= RINGS; ring++) {
    const r = ring / RINGS
    for (const p of outline) {
      const x = centre.x + (p.x - centre.x) * r * 0.982
      const y = centre.y + (p.y - centre.y) * r * 0.982
      positions.push(x, y, arch(r))
      uvs.push(x / 4.4, (y + 1.65) / 3.3)
      color.copy(amber).lerp(orange, THREE.MathUtils.smoothstep(r, 0.35, 0.78)).lerp(cherry, THREE.MathUtils.smoothstep(r, 0.68, 0.98))
      colors.push(color.r, color.g, color.b)
    }
  }
  const n = outline.length
  for (let ring = 0; ring < RINGS; ring++) {
    for (let i = 0; i < n; i++) {
      const a = ring * n + i
      const b = ring * n + ((i + 1) % n)
      index.push(a, a + n, b, b, a + n, b + n)
    }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}

function canvasTexture(width: number, height: number, draw: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas')
  c.width = width
  c.height = height
  draw(c.getContext('2d')!)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  return t
}

/** Figured maple, mirrored along the centre seam. */
const flame = () => canvasTexture(1024, 768, (g) => {
  g.fillStyle = '#fff'
  g.fillRect(0, 0, 1024, 768)
  for (let x = -60; x < 1090; x += 13) {
    const wide = 5 + 6 * Math.abs(Math.sin(x * 1.7))
    g.strokeStyle = `rgb(92 40 8 / ${0.1 + 0.16 * Math.abs(Math.sin(x * 0.61))})`
    g.lineWidth = wide
    for (const side of [1, -1]) {
      g.beginPath()
      for (let y = 0; y <= 390; y += 13) {
        g.lineTo(x + y * 0.1 + Math.sin(y * 0.021) * 7, 384 + side * y)
      }
      g.stroke()
    }
  }
})

export function createGuitar() {
  const root = new THREE.Group()
  const material = (params: THREE.MeshPhysicalMaterialParameters) => new THREE.MeshPhysicalMaterial({ roughness: 0.4, ...params })
  const add = (geometry: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0, parent: THREE.Object3D = root) => {
    const mesh = new THREE.Mesh(geometry, m)
    mesh.position.set(x, y, z)
    parent.add(mesh)
    return mesh
  }
  const upright = (geometry: THREE.BufferGeometry) => geometry.rotateX(Math.PI / 2)
  const slab = (shape: THREE.Shape, depth: number, bevel = 0) => new THREE.ExtrudeGeometry(shape, {
    depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelOffset: -bevel, bevelSegments: 5, curveSegments: 28,
  })
  const polygon = (points: [number, number][]) => new THREE.Shape(points.map((p) => new THREE.Vector2(...p)))

  const mahogany = material({ color: '#5a1512', roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.08 })
  const cream = material({ color: '#efe0b4', roughness: 0.4, clearcoat: 0.6 })
  const chrome = material({ color: '#d9dbe2', roughness: 0.2, metalness: 1 })
  const black = material({ color: '#0c0b0d', roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.06 })
  const rosewood = material({ color: '#2f1a12', roughness: 0.65 })
  const pearl = material({ color: '#e6ebe4', roughness: 0.25, iridescence: 0.8, clearcoat: 0.6 })
  const gold = material({ color: '#e0a83a', roughness: 0.25, metalness: 0.45, clearcoat: 1 })
  const top = material({ map: flame(), vertexColors: true, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.05 })

  // Body: mahogany back, cream binding, carved top.
  const shape = bodyShape()
  add(slab(shape, 0.36, 0.07), mahogany, 0, 0, -0.5)
  add(slab(shape, 0.06, 0.012), cream, 0, 0, -0.07)
  add(carvedTop(shape), top, 0, 0, 0.004)

  // Neck, bound fretboard, frets and trapezoid inlays.
  const END = fret(22) - 0.04
  const board = (grow: number) => polygon([
    [END - grow, -neckHalf(END) - grow], [NUT, -neckHalf(NUT) - grow], [NUT, neckHalf(NUT) + grow], [END - grow, neckHalf(END) + grow],
  ])
  add(slab(polygon([[3.9, -0.26], [NUT + 0.1, -0.2], [NUT + 0.1, 0.2], [3.9, 0.26]]), 0.14, 0.08), mahogany, 0, 0, -0.05)
  add(slab(board(0.018), 0.07), cream, 0, 0, 0.18)
  add(slab(board(0), 0.012), rosewood, 0, 0, 0.247)
  for (let n = 1; n <= 22; n++) {
    add(new THREE.CylinderGeometry(0.013, 0.013, neckHalf(fret(n)) * 2, 8), chrome, fret(n), 0, 0.262)
  }
  for (const n of [3, 5, 7, 9, 12, 15, 17, 19, 21]) {
    const from = fret(n)
    const width = (fret(n - 1) - from) * 0.66
    const x = (fret(n - 1) + from) / 2 - width / 2
    const h = neckHalf(from) * 0.68
    add(slab(polygon([[x, -h], [x + width, -h * 0.8], [x + width, h * 0.8], [x, h]]), 0.003), pearl, 0, 0, 0.258)
  }
  add(new RoundedBoxGeometry(0.06, 0.45, 0.12, 3, 0.015), cream, NUT + 0.02, 0, 0.28)

  // Headstock, tilted back from the nut.
  const head = new THREE.Group()
  head.position.set(NUT + 0.04, 0, 0.24)
  head.rotation.y = 0.24
  root.add(head)
  const outline = new THREE.Shape()
  outline.moveTo(0, -0.22)
  outline.bezierCurveTo(0.14, -0.22, 0.16, -0.36, 0.3, -0.38)
  outline.lineTo(1.5, -0.5)
  outline.bezierCurveTo(1.72, -0.5, 1.68, -0.3, 1.84, -0.24)
  outline.bezierCurveTo(1.9, -0.16, 1.8, -0.06, 1.74, 0)
  outline.bezierCurveTo(1.8, 0.06, 1.9, 0.16, 1.84, 0.24)
  outline.bezierCurveTo(1.68, 0.3, 1.72, 0.5, 1.5, 0.5)
  outline.lineTo(0.3, 0.38)
  outline.bezierCurveTo(0.16, 0.36, 0.14, 0.22, 0, 0.22)
  add(slab(outline, 0.14, 0.02), black, 0, 0, -0.16, head)
  const cover = new THREE.Shape()
  cover.moveTo(0.1, -0.1)
  cover.quadraticCurveTo(0.42, -0.12, 0.5, 0)
  cover.quadraticCurveTo(0.42, 0.12, 0.1, 0.1)
  add(slab(cover, 0.02), cream, 0, 0, -0.018, head)
  const key = new THREE.SphereGeometry(0.1, 20, 14).scale(0.95, 1.05, 0.55)
  const posts: [number, number][] = []
  for (const side of [1, -1]) {
    for (let n = 0; n < 3; n++) {
      const x = 0.45 + n * 0.43
      add(upright(new THREE.CylinderGeometry(0.075, 0.075, 0.025, 24)), chrome, x, side * 0.29, 0, head)
      add(upright(new THREE.CylinderGeometry(0.032, 0.036, 0.14, 18)), chrome, x, side * 0.29, 0.06, head)
      add(new THREE.CylinderGeometry(0.022, 0.022, 0.22, 10), chrome, x, side * 0.53, -0.1, head)
      add(key, cream, x, side * 0.7, -0.1, head)
      posts.push([x, side * 0.29])
    }
  }

  // Pickguard, open-coil humbuckers, bridge, tailpiece, knobs and switch.
  const guard = new THREE.Shape()
  guard.moveTo(2.0, -0.4)
  guard.lineTo(3.55, -0.4)
  guard.bezierCurveTo(3.6, -0.6, 3.52, -0.8, 3.3, -0.88)
  guard.bezierCurveTo(2.95, -0.98, 2.6, -0.9, 2.3, -0.82)
  guard.bezierCurveTo(2.05, -0.75, 2.0, -0.6, 2.0, -0.4)
  add(slab(guard, 0.02, 0.008), cream, 0, 0, 0.15)
  const coil = new RoundedBoxGeometry(0.165, 0.66, 0.07, 3, 0.03)
  const pole = upright(new THREE.CylinderGeometry(0.02, 0.02, 0.012, 14))
  for (const x of [2.22, 3.38]) {
    add(new RoundedBoxGeometry(0.46, 0.92, 0.12, 4, 0.035), cream, x, 0, 0.14)
    add(coil, black, x - 0.09, 0, 0.215)
    add(coil, cream, x + 0.09, 0, 0.215)
    for (let i = 0; i < 6; i++) {
      add(pole, chrome, x - 0.09, stringY(i, x), 0.254)
      add(pole, chrome, x + 0.09, stringY(i, x), 0.254)
    }
  }
  add(new RoundedBoxGeometry(0.14, 0.78, 0.12, 3, 0.03), chrome, BRIDGE, 0, 0.25).rotation.z = 0.04
  for (let i = 0; i < 6; i++) add(new THREE.BoxGeometry(0.05, 0.05, 0.06), chrome, BRIDGE, stringY(i, BRIDGE), 0.315)
  add(new RoundedBoxGeometry(0.17, 0.9, 0.12, 4, 0.05), chrome, 1.42, 0, 0.24)
  for (const y of [-0.42, 0.42]) {
    add(upright(new THREE.CylinderGeometry(0.07, 0.07, 0.2, 24)), chrome, 1.42, y, 0.2)
    add(upright(new THREE.CylinderGeometry(0.05, 0.05, 0.2, 24)), chrome, BRIDGE, y * 0.88, 0.18)
  }
  const knob = upright(new THREE.CylinderGeometry(0.095, 0.125, 0.13, 40))
  const brim = upright(new THREE.CylinderGeometry(0.145, 0.15, 0.03, 40))
  for (const [x, y] of [[1.38, -0.84], [0.78, -0.72], [1.18, -1.28], [0.58, -1.14]]) {
    add(brim, gold, x, y, 0.09)
    add(knob, gold, x, y, 0.15)
    add(upright(new THREE.CylinderGeometry(0.07, 0.07, 0.006, 32)), chrome, x, y, 0.217)
  }
  add(upright(new THREE.CylinderGeometry(0.17, 0.17, 0.015, 40)), cream, 3.62, 0.88, 0.085)
  add(upright(new THREE.CylinderGeometry(0.06, 0.06, 0.05, 24)), chrome, 3.62, 0.88, 0.11)
  const stick = add(upright(new THREE.CylinderGeometry(0.035, 0.022, 0.24, 18)), cream, 3.66, 0.88, 0.2)
  stick.rotation.y = 0.35

  // Strings: tailpiece, bridge, nut, post.
  const tail = new THREE.Vector3()
  for (let i = 0; i < 6; i++) {
    const half = 0.0125 - i * 0.0013
    const link = (from: THREE.Vector3, to: THREE.Vector3) => {
      const rod = new THREE.CylinderGeometry(half * 0.8, half * 0.8, from.distanceTo(to), 6)
      const piece = add(rod, chrome)
      piece.position.copy(from).add(to).multiplyScalar(0.5)
      piece.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tail.copy(to).sub(from).normalize())
    }
    const saddle = new THREE.Vector3(BRIDGE, stringY(i, BRIDGE), STRING_Z)
    const slot = new THREE.Vector3(NUT, stringY(i, NUT), 0.35)
    link(new THREE.Vector3(1.42, stringY(i, BRIDGE), 0.27), saddle)
    link(saddle, slot)
    // Low strings wind on the bass side, the nearest post first.
    const [px, py] = posts[i < 3 ? i : 3 + (5 - i)]
    head.updateMatrix()
    link(slot, new THREE.Vector3(px, py * 0.88, 0.07).applyMatrix4(head.matrix))
  }

  return root
}
