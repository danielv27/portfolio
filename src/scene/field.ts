import * as THREE from 'three'
import rayman from '@/data/rayman.json'

/** 124 x 67 is exactly 8,308: one cell per function in the game. */
const COLUMNS = 124
const ROWS = 67

export interface Field {
  mesh: THREE.InstancedMesh<THREE.BufferGeometry, THREE.ShaderMaterial>
  update(fill: number, time: number): void
  pick(ray: THREE.Ray): number
  highlight(index: number): void
}

const vertexShader = /* glsl */ `
  attribute float aOrder;
  uniform float uLit;
  uniform float uTime;
  uniform float uHighlight;
  uniform float uDone;
  uniform float uGlow;
  varying float vLit;
  varying float vHot;
  varying float vShade;
  varying float vTone;
  void main() {
    float lit = smoothstep(0.0, 160.0, uLit - aOrder) * step(aOrder, uDone - 0.5);
    float front = uGlow * lit * (1.0 - smoothstep(0.0, 700.0, uLit - aOrder));
    float hot = 1.0 - step(0.5, abs(aOrder - uHighlight));
    vec3 cell = instanceMatrix[3].xyz;
    float wave = sin(cell.x * 9.0 + uTime * 1.3) * cos(cell.y * 11.0 - uTime * 0.9);
    float height = 0.12 + lit * (2.6 + wave * 2.1 + front * 5.0) + hot * 7.0;
    vec3 p = position;
    p.z = (p.z + 0.5) * height;
    vShade = normal.z > 0.5 ? 1.0 : (abs(normal.x) > 0.5 ? 0.55 : 0.72);
    vLit = lit;
    vHot = max(hot, front * 0.8);
    vTone = clamp(cell.x * 0.72 + 0.5 + wave * 0.12, 0.0, 1.0);
    gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(p, 1.0);
  }
`

const fragmentShader = /* glsl */ `
  uniform vec3 uOff;
  uniform vec3 uFrom;
  uniform vec3 uMid;
  uniform vec3 uTo;
  varying float vLit;
  varying float vHot;
  varying float vShade;
  varying float vTone;
  void main() {
    vec3 lit = vTone < 0.5 ? mix(uFrom, uMid, vTone * 2.0) : mix(uMid, uTo, vTone * 2.0 - 1.0);
    vec3 color = mix(uOff, lit, vLit);
    color = mix(color, vec3(1.0), vHot);
    gl_FragColor = vec4(color * vShade, 1.0);
    #include <colorspace_fragment>
  }
`

export function createField(width: number): Field {
  const pitch = width / COLUMNS
  const cells: { x: number; y: number; column: number; row: number; distance: number }[] = []
  for (let row = 0; row < ROWS; row++) {
    for (let column = 0; column < COLUMNS; column++) {
      const x = (column - (COLUMNS - 1) / 2) * pitch
      const y = (row - (ROWS - 1) / 2) * pitch
      cells.push({ x, y, column, row, distance: Math.hypot(x / COLUMNS, y / ROWS) })
    }
  }
  // Finished functions grow outwards from the middle, in address order.
  cells.sort((a, b) => a.distance - b.distance)

  const geometry = new THREE.BoxGeometry(1, 1, 1)
  const order = new Float32Array(cells.length)
  const orderAt = new Int32Array(cells.length)
  const material = new THREE.ShaderMaterial({
    vertexShader,
    fragmentShader,
    // Last in line, so the dimming around the chip leaves the cells alone.
    transparent: true,
    uniforms: {
      uLit: { value: 0 },
      uTime: { value: 0 },
      uHighlight: { value: -1 },
      uDone: { value: rayman.native },
      uGlow: { value: 1 },
      uOff: { value: new THREE.Color('#27437a') },
      uFrom: { value: new THREE.Color('#2fa4ff') },
      uMid: { value: new THREE.Color('#3cc4b4') },
      uTo: { value: new THREE.Color('#ff7d70') },
    },
  })
  const mesh = new THREE.InstancedMesh(geometry, material, cells.length)
  const matrix = new THREE.Matrix4()
  const size = pitch * 0.76
  cells.forEach((cell, i) => {
    matrix.makeScale(size, size, size)
    matrix.setPosition(cell.x, cell.y, 0)
    mesh.setMatrixAt(i, matrix)
    order[i] = i
    orderAt[cell.row * COLUMNS + cell.column] = i
  })
  geometry.setAttribute('aOrder', new THREE.InstancedBufferAttribute(order, 1))
  mesh.frustumCulled = false
  mesh.renderOrder = 3

  const plane = new THREE.Plane()
  const hit = new THREE.Vector3()
  const inverse = new THREE.Matrix4()
  const local = new THREE.Ray()

  return {
    mesh,
    update(fill, time) {
      material.uniforms.uLit.value = fill * (rayman.native + 160)
      material.uniforms.uGlow.value = 1 - fill ** 6
      material.uniforms.uTime.value = time
    },
    pick(ray) {
      local.copy(ray).applyMatrix4(inverse.copy(mesh.matrixWorld).invert())
      plane.set(new THREE.Vector3(0, 0, 1), -pitch)
      if (!local.intersectPlane(plane, hit)) return -1
      const column = Math.round(hit.x / pitch + (COLUMNS - 1) / 2)
      const row = Math.round(hit.y / pitch + (ROWS - 1) / 2)
      if (column < 0 || column >= COLUMNS || row < 0 || row >= ROWS) return -1
      const index = orderAt[row * COLUMNS + column]
      return index < rayman.native ? index : -1
    },
    highlight(index) {
      material.uniforms.uHighlight.value = index
    },
  }
}
