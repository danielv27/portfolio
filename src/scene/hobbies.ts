import * as THREE from 'three'
import type { Drive } from './drive'
import { createGuitar } from './guitar'
import { hobby } from './play'

type MaterialFactory = (params: THREE.MeshPhysicalMaterialParameters) => THREE.MeshPhysicalMaterial

const flat = (geometry: THREE.BufferGeometry) => geometry.rotateX(Math.PI / 2)

function picture(size: number, draw: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas')
  c.width = c.height = size
  draw(c.getContext('2d')!)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  return new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false })
}

/** One small object for each hobby, all of about the same size. */
export function createHobbies(material: MaterialFactory, handheld: THREE.Group, drive: Drive) {
  const ink = material({ color: '#0c1a33', roughness: 0.4, clearcoat: 0.6 })
  const coral = material({ color: '#ff7d70', roughness: 0.4, clearcoat: 0.6 })
  const blue = material({ color: '#2f6bf2', roughness: 0.38, clearcoat: 0.8 })
  const white = material({ color: '#f7f5ef', roughness: 0.42, clearcoat: 0.5 })
  const steel = material({ color: '#c9ccd6', roughness: 0.28, metalness: 1 })
  const add = (parent: THREE.Object3D, geometry: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) => {
    const mesh = new THREE.Mesh(geometry, m)
    mesh.position.set(x, y, z)
    parent.add(mesh)
    return mesh
  }
  const slab = (shape: THREE.Shape, depth: number, bevel: number) => new THREE.ExtrudeGeometry(shape, {
    depth, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelOffset: -bevel, bevelSegments: 6, curveSegments: 32,
  }).translate(0, 0, -depth / 2)

  function dumbbell() {
    const g = new THREE.Group()
    const along = (geometry: THREE.BufferGeometry) => geometry.rotateZ(Math.PI / 2)
    add(g, along(new THREE.CylinderGeometry(0.1, 0.1, 1, 32)), steel)
    for (const side of [-1, 1]) {
      add(g, along(new THREE.CylinderGeometry(0.46, 0.46, 0.42, 6)), ink, side * 0.76)
      add(g, along(new THREE.CylinderGeometry(side > 0 ? 0.36 : 0.46, side > 0 ? 0.46 : 0.36, 0.09, 6)), ink, side * 0.505)
      add(g, along(new THREE.CylinderGeometry(side > 0 ? 0.46 : 0.36, side > 0 ? 0.36 : 0.46, 0.09, 6)), ink, side * 1.015)
      add(g, along(new THREE.CylinderGeometry(0.24, 0.24, 0.03, 40)), coral, side * 1.065)
    }
    return g
  }

  const hand = new THREE.Group()
  function stopwatch() {
    const g = new THREE.Group()
    add(g, flat(new THREE.CylinderGeometry(0.72, 0.72, 0.22, 72)), coral)
    add(g, new THREE.TorusGeometry(0.69, 0.07, 18, 72), steel, 0, 0, 0.11)
    add(g, new THREE.CircleGeometry(0.66, 64), picture(512, (c) => {
      c.translate(256, 256)
      c.fillStyle = '#ffffff'
      c.beginPath()
      c.arc(0, 0, 256, 0, Math.PI * 2)
      c.fill()
      c.fillStyle = '#0c1a33'
      for (let i = 0; i < 60; i++) {
        const major = i % 5 === 0
        c.fillRect(major ? -6 : -2, -232, major ? 12 : 4, major ? 44 : 20)
        c.rotate(Math.PI / 30)
      }
    }), 0, 0, 0.125)
    hand.position.z = 0.15
    add(hand, new THREE.BoxGeometry(0.035, 0.6, 0.015), coral, 0, 0.2)
    add(hand, flat(new THREE.CylinderGeometry(0.06, 0.06, 0.03, 24)), ink)
    g.add(hand)
    add(g, new THREE.CylinderGeometry(0.09, 0.09, 0.2, 24), steel, 0, 0.82)
    add(g, new THREE.CylinderGeometry(0.15, 0.15, 0.13, 32), ink, 0, 0.95)
    for (const side of [-1, 1]) {
      const button = add(g, new THREE.CylinderGeometry(0.075, 0.075, 0.18, 24), ink, side * 0.55, 0.6)
      button.rotation.z = side * -0.74
    }
    return g
  }

  function padel() {
    const g = new THREE.Group()
    const head = (k: number) => {
      const s = new THREE.Shape()
      const y = (v: number) => 0.2 + (v - 0.2) * k
      s.moveTo(-0.15 * k, y(-0.98))
      s.bezierCurveTo(-0.3 * k, y(-0.62), -0.8 * k, y(-0.4), -0.8 * k, y(0.22))
      s.bezierCurveTo(-0.8 * k, y(0.8), -0.42 * k, y(1.06), 0, y(1.06))
      s.bezierCurveTo(0.42 * k, y(1.06), 0.8 * k, y(0.8), 0.8 * k, y(0.22))
      s.bezierCurveTo(0.8 * k, y(-0.4), 0.3 * k, y(-0.62), 0.15 * k, y(-0.98))
      s.closePath()
      for (let row = -3; row <= 3; row++) {
        for (let column = -3; column <= 3; column++) {
          const [hx, hy] = [column * 0.165, 0.32 + row * 0.165]
          if (Math.hypot(hx, hy - 0.32) > 0.48) continue
          s.holes.push(new THREE.Path().absarc(hx, hy, 0.042, 0, Math.PI * 2, true))
        }
      }
      return s
    }
    add(g, slab(head(1), 0.1, 0.06), ink)
    add(g, slab(head(0.86), 0.21, 0.012), blue)
    add(g, new THREE.CapsuleGeometry(0.115, 0.78, 8, 28), white, 0, -1.4)
    for (let i = 0; i < 6; i++) add(g, flat(new THREE.TorusGeometry(0.116, 0.012, 8, 32)), blue, 0, -1.05 - i * 0.14).rotation.y = 0.18
    add(g, new THREE.CylinderGeometry(0.13, 0.14, 0.1, 32), ink, 0, -1.9)
    const ball = new THREE.Group()
    ball.position.set(0.95, -0.85, 0.25)
    add(ball, new THREE.SphereGeometry(0.27, 40, 28), material({ color: '#d8f03a', roughness: 0.8 }))
    const seam = new THREE.CatmullRomCurve3(Array.from({ length: 48 }, (_, i) => {
      const a = (i / 48) * Math.PI * 2
      return new THREE.Vector3(Math.cos(a) + 0.35 * Math.cos(3 * a), Math.sin(a) - 0.35 * Math.sin(3 * a), 1.2 * Math.sin(2 * a)).setLength(0.268)
    }), true)
    add(ball, new THREE.TubeGeometry(seam, 120, 0.013, 8, true), white)
    g.add(ball)
    return g
  }

  function guitar() {
    const g = new THREE.Group()
    const model = createGuitar()
    model.position.x = -4.6
    const holder = new THREE.Group()
    holder.scale.setScalar(0.36)
    holder.rotation.z = Math.PI / 2
    holder.add(model)
    g.add(holder)
    return g
  }

  const root = new THREE.Group()
  const place = (object: THREE.Group, x: number, y: number, scale: number, rotation: [number, number, number]) => {
    const holder = new THREE.Group()
    holder.position.set(x, y, 0)
    holder.add(object)
    object.rotation.set(...rotation)
    root.add(holder)
    return { holder, x, y, scale, lift: 0 }
  }
  // Gym, running, padel, guitar, games: from left to right and top to bottom, like the list.
  const items = [
    place(dumbbell(), -1.75, 2.0, 0.95, [0.35, -0.5, 0.3]),
    place(stopwatch(), 0.35, 1.75, 0.88, [-0.2, 0.35, -0.12]),
    place(padel(), -1.7, -0.45, 0.92, [-0.15, 0.4, 0.38]),
    place(guitar(), 1.95, 0.3, 0.92, [-0.1, -0.35, -0.5]),
    place(handheld, 0.75, -2.45, 0.92, [-0.4, -0.3, 0.14]),
  ]

  return {
    root,
    find(raycaster: THREE.Raycaster) {
      const [hit] = raycaster.intersectObjects(items.map((item) => item.holder), true)
      if (!hit) return -1
      return items.findIndex((item) => {
        let object: THREE.Object3D | null = hit.object
        while (object && object !== item.holder) object = object.parent
        return object !== null
      })
    },
    update(now: number, dt: number, still: boolean) {
      if (!root.visible) return
      items.forEach((item, i) => {
        const goal = hobby.value === i ? 1 : 0
        item.lift = still ? goal : THREE.MathUtils.damp(item.lift, goal, 7, dt)
        const drift = still ? 0 : Math.sin(now / 1500 + i * 1.9)
        item.holder.position.set(item.x, item.y + drift * 0.06, item.lift * 1.1)
        item.holder.rotation.set(drift * 0.04, Math.cos(now / 1900 + i) * (still ? 0 : 0.08) - item.lift * 0.35, 0)
        item.holder.scale.setScalar(item.scale * (1 + item.lift * 0.16))
      })
      if (!still) drive.update(dt, items[4].lift)
      hand.rotation.z = still ? -0.9 : -now / 1600
    },
  }
}
