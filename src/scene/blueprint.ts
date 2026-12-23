import * as THREE from 'three'

type Drawing = (width: number, height: number, draw: (g: CanvasRenderingContext2D) => void) => THREE.CanvasTexture

const INK = '#1746c7'

/** A line drawing of the console. A cut through the model divides the drawing from the solid parts. */
export function createBlueprint(
  root: THREE.Group, front: THREE.Group, back: THREE.Group,
  { width, height, top, drawing, pill, contour, steps }: {
    width: number; height: number; top: number; drawing: Drawing
    pill: (width: number, height: number, radius: number) => THREE.Shape
    contour: (inset?: number, top?: number, bottom?: number) => THREE.Vector2[]
    steps: [number, number]
  },
) {
  const solid = new THREE.Plane(new THREE.Vector3(-1, 0, 0), 1e3)
  const drawn = new THREE.Plane(new THREE.Vector3(1, 0, 0), -1e3)
  const ink = new THREE.LineBasicMaterial({ color: INK, clippingPlanes: [drawn], toneMapped: false })
  const lines: THREE.Object3D[] = []

  root.traverse((part) => {
    if (part instanceof THREE.Mesh) part.material.clippingPlanes = [solid]
  })

  /** Joins points into segments, so everything on one layer is drawn at once. */
  const layer = (group: THREE.Group, outlines: { points: THREE.Vector2[]; z: number; x?: number; y?: number; open?: boolean }[]) => {
    const points: THREE.Vector3[] = []
    for (const { points: line, z, x = 0, y = 0, open } of outlines) {
      line.forEach((a, i) => {
        if (open && i === line.length - 1) return
        const b = line[(i + 1) % line.length]
        points.push(new THREE.Vector3(a.x + x, a.y + y, z), new THREE.Vector3(b.x + x, b.y + y, z))
      })
    }
    const drawn = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(points), ink)
    group.add(drawn)
    lines.push(drawn)
  }
  const at = (...points: [number, number][]) => points.map(([a, b]) => new THREE.Vector2(a, b))
  const circle = (r: number, sides = 48) => Array.from({ length: sides }, (_, i) => {
    const angle = (i / sides) * Math.PI * 2 + Math.PI / 2
    return new THREE.Vector2(Math.cos(angle) * r, Math.sin(angle) * r)
  })
  const box = (w: number, h: number) => at([-w, -h], [w, -h], [w, h], [-w, h])
  const arms = at([-0.34, -0.11], [-0.11, -0.11], [-0.11, -0.34], [0.11, -0.34], [0.11, -0.11], [0.34, -0.11],
    [0.34, 0.11], [0.11, 0.11], [0.11, 0.34], [-0.11, 0.34], [-0.11, 0.11], [-0.34, 0.11])
  const buttons = [[2.6, 0.77, circle(0.07, 3)], [2.87, 0.5, circle(0.055, 32)], [2.33, 0.5, box(0.05, 0.05)]] as const
  layer(front, [
    { points: contour(0.01, ...steps), z: top }, { points: contour(0.1, ...steps), z: top }, { points: contour(), z: 0.1 },
    { points: box(2, 1.133), z: top, y: 0.03 },
    { points: at([-2, -1.103], [2, 1.163]), z: top, open: true }, { points: at([-2, 1.163], [2, -1.103]), z: top, open: true },
    { points: circle(0.44), z: top, x: -2.6, y: 0.5 }, { points: arms, z: top + 0.1, x: -2.6, y: 0.5 },
    ...[-2.52, 2.52].flatMap((x) => [0.29, 0.235, 0.17].map((r, i) => ({ points: circle(r), z: top + i * 0.08, x, y: -0.36 }))),
    ...[[2.6, 0.77], [2.87, 0.5], [2.6, 0.23], [2.33, 0.5]].map(([x, y]) => ({ points: circle(0.14), z: top + 0.09, x, y })),
    ...buttons.map(([x, y, points]) => ({ points, z: top + 0.09, x, y })),
    { points: at([-0.05, -0.05], [0.05, 0.05]), z: top + 0.09, x: 2.6, y: 0.23, open: true },
    { points: at([-0.05, 0.05], [0.05, -0.05]), z: top + 0.09, x: 2.6, y: 0.23, open: true },
    ...[[-2.52, 0.4], [2.24, 0.3], [2.58, 0.3]].map(([x, w]) => ({ points: pill(w, 0.14, 0.07).getPoints(12), z: top + 0.03, x, y: -0.89 })),
    ...Array.from({ length: 12 }, (_, i) => ({
      points: circle(0.025, 10), z: top, x: (i < 6 ? -1 : 1) * (2.92 + (i % 3) * 0.085), y: -0.32 - Math.floor((i % 6) / 3) * 0.085,
    })),
    { points: circle(0.06, 20), z: top, x: 2.2, y: 1.1 },
  ])
  layer(back, [{ points: contour(), z: -0.25 }, { points: contour(0.05), z: -0.42 }])

  // The real thing is 182 by 83.5 mm.
  const x = width / 2
  const y = height / 2
  const gap = 0.36
  // Lower, clear of the back shell that shows under the front.
  const low = 0.62
  const tick = 0.09
  const measures = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints([
    [-x, -y - low], [-0.62, -y - low], [0.62, -y - low], [x, -y - low],
    [-x, -y - low - tick], [-x, -y - low + tick], [x, -y - low - tick], [x, -y - low + tick],
    [-x - gap, -y], [-x - gap, -0.62], [-x - gap, 0.62], [-x - gap, y],
    [-x - gap - tick, -y], [-x - gap + tick, -y], [-x - gap - tick, y], [-x - gap + tick, y],
  ].map(([a, b]) => new THREE.Vector3(a, b, top))), ink)
  front.add(measures)
  lines.push(measures)
  for (const [text, place, turn] of [['182 mm', [0, -y - low], 0], ['83.5 mm', [-x - gap, 0], Math.PI / 2]] as const) {
    const label = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.3), new THREE.MeshBasicMaterial({
      map: drawing(512, 128, (g) => {
        g.fillStyle = INK
        g.font = '600 84px "Onest Variable", sans-serif'
        g.textAlign = 'center'
        g.textBaseline = 'middle'
        g.fillText(text, 256, 68)
      }),
      transparent: true, depthWrite: false, toneMapped: false, clippingPlanes: [drawn],
    }))
    label.position.set(place[0], place[1], top)
    label.rotation.z = turn
    front.add(label)
    lines.push(label)
  }

  const axis = new THREE.Vector3()
  return {
    /** 0 is the solid console, 1 the drawing. In between the cut moves across it. */
    update(share: number, scale: number) {
      const visible = share > 0.001
      for (const line of lines) line.visible = visible
      axis.set(1, 0, 0).applyQuaternion(root.quaternion)
      const cut = visible ? axis.dot(root.position) + THREE.MathUtils.lerp(x + 0.7, -x - 0.7, share) * scale : 1e3
      solid.normal.copy(axis).negate()
      solid.constant = cut
      drawn.normal.copy(axis)
      drawn.constant = -cut
    },
  }
}
