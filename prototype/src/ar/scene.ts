/** Cảnh hành lang 3D đóng vai hình camera, dựng thẳng từ dữ liệu bản đồ. */
import * as THREE from 'three'
import { legEnd, pointAt, project } from '../lib/progress'
import type { MapData, Point, Room } from '../lib/types'
import type { Simulator } from './simulator'

const EYE = 1.5
const WALL = 2.8
const FONT = '"Overpass Variable", "Segoe UI", sans-serif'
const SIGN = '#12479b'
const SIGN_HEX = 0x12479b
const CHEVRONS = 10
const CHEVRON_GAP = 1.25

const lambert = (color: number) => new THREE.MeshLambertMaterial({ color })
const flat = (color: number) => new THREE.MeshBasicMaterial({ color })

function drawn(width: number, height: number, draw: (c: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  draw(canvas.getContext('2d')!)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 8
  return texture
}

/** Biển trong tòa nhà: nền xám đậm, cố ý khác màu xanh của lớp chỉ đường. */
function buildingSign(room: Room) {
  return drawn(512, 176, (c) => {
    c.fillStyle = '#f7f8f8'
    c.fillRect(0, 0, 512, 176)
    c.fillStyle = '#2f3a42'
    c.fillRect(0, 0, room.code ? 132 : 20, 176)
    c.textBaseline = 'middle'
    if (room.code) {
      c.fillStyle = '#ffffff'
      c.textAlign = 'center'
      c.font = `700 60px ${FONT}`
      c.fillText(room.code, 66, 94)
    }
    const x = room.code ? 152 : 44
    const width = 500 - x
    c.fillStyle = '#1b252d'
    c.textAlign = 'left'
    let size = 62
    do c.font = `700 ${size}px ${FONT}`
    while (c.measureText(room.name).width > width && (size -= 2) > 34)
    if (c.measureText(room.name).width <= width) return c.fillText(room.name, x, 94)
    const words = room.name.split(' ')
    const half = Math.ceil(words.length / 2)
    c.font = `700 48px ${FONT}`
    c.fillText(words.slice(0, half).join(' '), x, 62)
    c.fillText(words.slice(half).join(' '), x, 122)
  })
}

type Plate = 'left' | 'right' | 'back' | 'straight' | 'arrive' | `floor-${number}`

/** Tấm biển ảo đứng ở chỗ rẽ, thang hoặc cửa phòng đích. */
function plate(kind: Plate) {
  return drawn(256, 256, (c) => {
    c.fillStyle = SIGN
    c.beginPath()
    c.roundRect(4, 4, 248, 248, 26)
    c.fill()
    c.strokeStyle = '#ffffff'
    c.lineWidth = 9
    c.beginPath()
    c.roundRect(18, 18, 220, 220, 16)
    c.stroke()
    c.fillStyle = '#ffffff'
    c.lineWidth = 26
    c.lineCap = 'round'
    c.lineJoin = 'round'
    if (kind.startsWith('floor-')) {
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.font = `800 168px ${FONT}`
      return c.fillText(kind.slice(6), 128, 142)
    }
    c.beginPath()
    if (kind === 'arrive') {
      c.arc(128, 106, 46, Math.PI * 0.85, Math.PI * 0.15)
      c.lineTo(128, 206)
      c.closePath()
      c.stroke()
      return
    }
    if (kind === 'straight') {
      c.moveTo(128, 198)
      c.lineTo(128, 62)
      c.moveTo(72, 116)
      c.lineTo(128, 60)
      c.lineTo(184, 116)
      return c.stroke()
    }
    if (kind === 'left') {
      c.translate(256, 0)
      c.scale(-1, 1)
    }
    if (kind === 'back') {
      c.moveTo(172, 196)
      c.lineTo(172, 118)
      c.arc(130, 112, 42, 0, Math.PI, true)
      c.lineTo(88, 180)
      c.moveTo(52, 146)
      c.lineTo(88, 184)
      c.lineTo(124, 146)
    } else {
      c.moveTo(74, 200)
      c.lineTo(74, 136)
      c.quadraticCurveTo(74, 104, 106, 104)
      c.lineTo(186, 104)
      c.moveTo(142, 56)
      c.lineTo(190, 104)
      c.lineTo(142, 152)
    }
    c.stroke()
  })
}

function chevron(scale: number) {
  const s = new THREE.Shape()
  const w = 0.42 * scale
  const t = 0.2
  s.moveTo(-w, -0.16)
  s.lineTo(0, 0.22 + (scale - 1) * 0.3)
  s.lineTo(w, -0.16)
  s.lineTo(w, -0.16 - t * scale)
  s.lineTo(0, 0.22 - t * scale)
  s.lineTo(-w, -0.16 - t * scale)
  s.closePath()
  return new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2)
}

export class CorridorScene {
  private renderer: THREE.WebGLRenderer
  private scene = new THREE.Scene()
  private camera = new THREE.PerspectiveCamera(64, 1, 0.05, 80)
  private floors = new Map<number, THREE.Group>()
  private barriers = new THREE.Group()
  private chevrons: THREE.Group[] = []
  private plates = new Map<Plate, THREE.Texture>()
  private marker: THREE.Sprite
  private light = new THREE.HemisphereLight(0xffffff, 0xe4e2dc, 2.9)
  private sun = new THREE.DirectionalLight(0xffffff, 0.9)
  private closedKey = ''
  private stride = 0
  private previous: Point = [0, 0]

  constructor(
    canvas: HTMLCanvasElement,
    private map: MapData,
    private calm: boolean,
  ) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true })
    this.camera.rotation.order = 'YXZ'
    this.sun.position.set(4, 10, 7)
    this.scene.add(this.light, this.sun, this.barriers)
    for (const { level } of map.floors) {
      const group = this.buildFloor(level)
      this.floors.set(level, group)
      this.scene.add(group)
    }
    const outer = chevron(1.28)
    const inner = chevron(1)
    for (let i = 0; i < CHEVRONS; i++) {
      const g = new THREE.Group()
      const edge = new THREE.Mesh(outer, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, side: THREE.DoubleSide }))
      const face = new THREE.Mesh(inner, new THREE.MeshBasicMaterial({ color: SIGN_HEX, transparent: true, side: THREE.DoubleSide }))
      edge.position.y = 0.02
      face.position.y = 0.035
      g.add(edge, face)
      this.chevrons.push(g)
      this.scene.add(g)
    }
    this.marker = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true }))
    this.scene.add(this.marker)
  }

  private box(group: THREE.Group, [x, y, w, h]: readonly number[], bottom: number, height: number, material: THREE.Material) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, height, h), material)
    mesh.position.set(x + w / 2, bottom + height / 2, y + h / 2)
    group.add(mesh)
    return mesh
  }

  private buildFloor(level: number) {
    const group = new THREE.Group()
    const [width, depth] = this.map.size
    const wall = lambert(0xf1f1ec)
    const dado = lambert(0xbfd3ca)
    const rail = lambert(0x8a9a93)
    const skirting = lambert(0x5d6a66)
    const tile = drawn(128, 128, (c) => {
      c.fillStyle = '#d3d6d3'
      c.fillRect(0, 0, 128, 128)
      c.strokeStyle = '#bcc1be'
      c.lineWidth = 2
      c.strokeRect(0, 0, 128, 128)
    })
    tile.wrapS = tile.wrapT = THREE.RepeatWrapping
    tile.repeat.set(width / 0.8, depth / 0.8)
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(width, depth).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: tile }))
    ground.position.set(width / 2, 0, depth / 2)
    const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(width, depth).rotateX(Math.PI / 2), lambert(0xffffff))
    ceiling.position.set(width / 2, WALL, depth / 2)
    group.add(ground, ceiling)

    const solid = (rect: readonly [number, number, number, number]) => {
      const [x, y, w, h] = rect
      const grown = (by: number) => [x - by, y - by, w + by * 2, h + by * 2]
      this.box(group, rect, 0, WALL, wall)
      this.box(group, grown(0.012), 0, 1.05, dado)
      this.box(group, grown(0.05), 0.86, 0.12, rail)
      this.box(group, grown(0.02), 0, 0.12, skirting)
    }
    const thick = 0.3
    const entrance = this.map.rooms.find((r) => r.floor === level && r.kind === 'exit')
    solid([-thick, -thick, width + thick * 2, thick])
    solid([-thick, 0, thick, depth])
    solid([width, 0, thick, depth])
    if (entrance) {
      const [x, , w] = entrance.rect
      solid([-thick, depth, x + thick, thick])
      solid([x + w, depth, width - x - w + thick, thick])
      this.box(group, [x, depth + 0.05, w, 0.05], 0, WALL, flat(0xe6f1f7))
      for (let i = 0; i <= 2; i++) this.box(group, [x + (w / 2) * i - 0.04, depth - 0.02, 0.08, 0.1], 0, WALL, skirting)
    } else solid([-thick, depth, width + thick * 2, thick])

    for (const room of this.map.rooms.filter((r) => r.floor === level)) {
      if (room.kind === 'open' || room.kind === 'exit') continue
      if (room.kind === 'void') {
        const [x, y, w] = room.rect
        this.box(group, [x, y, w, 0.06], 0, 1.1, new THREE.MeshLambertMaterial({ color: 0xcfe0e6, transparent: true, opacity: 0.55 }))
        this.box(group, [x, y - 0.02, w, 0.1], 1.1, 0.06, rail)
        continue
      }
      if (room.kind === 'desk') {
        const [x, y, w, h] = room.rect
        this.box(group, [x, y, 0.7, h], 0, 1.05, lambert(0xa98d6b))
        this.box(group, [x - 0.08, y - 0.08, 0.9, h + 0.16], 1.05, 0.06, lambert(0xf4f4f1))
        this.box(group, [x + w - 0.1, y, 0.1, h], 0, WALL, wall)
        this.hang(group, room, [x + 0.3, y + h / 2], [1, 0], 2.25)
        continue
      }
      solid(room.rect)
      if (room.door) this.door(group, room)
    }

    const lamp = flat(0xffffff)
    for (const e of this.map.edges) {
      const a = this.node(e.a)
      const b = this.node(e.b)
      if (e.kind !== 'walk' || e.id.startsWith('vao:') || a.floor !== level) continue
      const alongX = a.y === b.y
      const from = alongX ? Math.min(a.x, b.x) : Math.min(a.y, b.y)
      const to = from + e.length
      for (let p = Math.ceil(from / 4) * 4; p < to; p += 4) this.box(group, alongX ? [p - 0.6, a.y - 0.15, 1.2, 0.3] : [a.x - 0.15, p - 0.6, 0.3, 1.2], WALL - 0.03, 0.03, lamp)
    }
    return group
  }

  private node(id: string) {
    return this.map.nodes.find((n) => n.id === id)!
  }

  private door(group: THREE.Group, room: Room) {
    const [dx, dy] = room.door!
    const [x, y, w] = room.rect
    const vertical = dx === x || dx === x + w
    // Pháp tuyến hướng ra hành lang.
    const out: Point = vertical ? [dx === x ? -1 : 1, 0] : [0, dy === y ? -1 : 1]
    const lift = room.kind === 'lift'
    const stairs = room.kind === 'stairs'
    const wide = lift || stairs ? 1.9 : 1.3
    const panel = (width: number, height: number, off: number, material: THREE.Material, shift = 0) => {
      const m = this.box(group, vertical ? [dx - off, dy - width / 2 + shift, off * 2, width] : [dx - width / 2 + shift, dy - off, width, off * 2], 0, height, material)
      return m
    }
    panel(wide + 0.2, 2.2, 0.07, lambert(0x74807c))
    panel(wide, 2.1, 0.085, lambert(lift ? 0xb4bcc0 : stairs ? 0x3b464b : 0xb59b78))
    if (lift) panel(0.03, 2.1, 0.09, lambert(0x6c767b))
    else if (!stairs) panel(0.07, 1.15, 0.1, lambert(0x4a5552), 0.5)

    const face = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 0.43), new THREE.MeshBasicMaterial({ map: buildingSign(room) }))
    face.position.set(dx + out[0] * 0.04, 2.46, dy + out[1] * 0.04)
    face.rotation.y = Math.atan2(out[0], out[1])
    group.add(face)
    // Biển vẫy: nhìn thấy khi đi dọc hành lang.
    const side: Point = [Math.abs(out[1]), Math.abs(out[0])]
    this.hang(group, room, [dx + out[0] * 0.58 + side[0] * 1.15, dy + out[1] * 0.58 + side[1] * 1.15], out, 2.32)
  }

  private hang(group: THREE.Group, room: Room, [x, z]: Point, along: Point, height: number) {
    const material = new THREE.MeshBasicMaterial({ map: buildingSign(room) })
    for (const turn of [0, Math.PI]) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.344), material)
      const angle = Math.atan2(along[1], along[0]) + turn
      m.position.set(x - Math.sin(angle) * -0.02, height, z + Math.cos(angle) * 0.02)
      m.rotation.y = -angle
      group.add(m)
    }
  }

  private texture(kind: Plate) {
    if (!this.plates.has(kind)) this.plates.set(kind, plate(kind))
    return this.plates.get(kind)!
  }

  resize(width: number, height: number) {
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
    this.renderer.setSize(width, height, false)
    this.camera.aspect = width / height
    this.camera.updateProjectionMatrix()
  }

  private showClosed(sim: Simulator) {
    const key = [...sim.closed].join()
    if (key === this.closedKey) return
    this.closedKey = key
    this.barriers.clear()
    const stripes = drawn(256, 48, (c) => {
      c.fillStyle = '#ffffff'
      c.fillRect(0, 0, 256, 48)
      c.fillStyle = '#b3261e'
      for (let x = -48; x < 256; x += 64) {
        c.beginPath()
        c.moveTo(x, 48)
        c.lineTo(x + 32, 48)
        c.lineTo(x + 64, 0)
        c.lineTo(x + 32, 0)
        c.fill()
      }
    })
    for (const id of sim.closed) {
      const e = this.map.edges.find((x) => x.id === id)!
      const a = this.node(e.a)
      const b = this.node(e.b)
      const g = new THREE.Group()
      const alongX = Math.abs(a.x - b.x) > Math.abs(a.y - b.y)
      const x = (a.x + b.x) / 2
      const z = (a.y + b.y) / 2
      for (const y of [0.55, 0.95]) this.box(g, alongX ? [x - 0.03, z - 1.3, 0.06, 2.6] : [x - 1.3, z - 0.03, 2.6, 0.06], y, 0.22, new THREE.MeshBasicMaterial({ map: stripes }))
      g.userData.floor = a.floor
      this.barriers.add(g)
    }
  }

  update(sim: Simulator, time: number) {
    const { position, floor, yaw } = sim.pose
    for (const [level, group] of this.floors) group.visible = level === floor
    this.showClosed(sim)
    for (const g of this.barriers.children) g.visible = g.userData.floor === floor

    this.stride += Math.hypot(position[0] - this.previous[0], position[1] - this.previous[1])
    this.previous = position
    const bob = this.calm ? 0 : Math.sin(this.stride * 4.2) * 0.018
    // Khi quét, tay người dùng lia máy nhẹ sang hai bên.
    const sway = sim.phase === 'scan' && !this.calm ? Math.sin(time * 1.3) * 0.45 : 0
    this.camera.position.set(position[0], EYE + bob, position[1])
    this.camera.rotation.set(sim.phase === 'arrived' || sim.phase === 'transfer' ? 0.02 : -0.16, yaw + sway, 0)

    this.light.intensity = sim.dark ? 0.12 : 2.9
    this.sun.intensity = sim.dark ? 0.04 : 0.9
    this.scene.background = new THREE.Color(sim.dark ? 0x07090a : 0xdfe5e7)

    this.guide(sim, time)
    this.renderer.render(this.scene, this.camera)
  }

  private guide(sim: Simulator, time: number) {
    const live = !sim.lost && !sim.dark && !!sim.route && !!sim.progress && ['walk', 'transfer', 'arrived'].includes(sim.phase)
    this.marker.visible = live
    if (!live) {
      for (const g of this.chevrons) g.visible = false
      return
    }
    const nodes = sim.route!.legs[sim.leg]
    const here = project(nodes, sim.pose.position).d
    const end = legEnd(sim.route!, sim.leg)
    const total = nodes.slice(1).reduce((sum, n, i) => sum + Math.hypot(n.x - nodes[i].x, n.y - nodes[i].y), 0)
    // Mũi tên đứng yên trên sàn, người đi qua chúng.
    const first = Math.ceil((here + 0.9) / CHEVRON_GAP) * CHEVRON_GAP
    this.chevrons.forEach((g, i) => {
      const d = first + i * CHEVRON_GAP
      g.visible = d < Math.min(total, end + 1) - 0.1 && sim.phase === 'walk'
      if (!g.visible) return
      const { point, heading } = pointAt(nodes, d)
      g.position.set(point[0], 0, point[1])
      g.rotation.y = Math.atan2(-heading[0], -heading[1])
      const wave = this.calm ? 1 : 0.88 + 0.12 * Math.max(0, Math.sin(time * 4 - i * 0.8))
      const fade = Math.min(1, (CHEVRONS - i) / 3) * wave
      for (const m of g.children) ((m as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = fade
    })

    const step = sim.progress!.next
    const { point } = pointAt(nodes, step.at)
    const before = pointAt(nodes, Math.max(step.at - 0.1, 0)).heading
    const atDoor = step.kind === 'lift' || step.kind === 'stairs' || step.kind === 'arrive'
    const kind: Plate = step.kind === 'arrive' ? 'arrive' : step.toFloor ? `floor-${step.toFloor}` : step.turn
    this.marker.material.map = this.texture(kind)
    this.marker.material.needsUpdate = true
    const door = nodes.at(-1)!
    if (atDoor) this.marker.position.set(door.x - (door.x - point[0]) * 0.35, 1.62, door.y - (door.y - point[1]) * 0.35)
    else this.marker.position.set(point[0] + (before[0] || 0) * 0.9, 1.72, point[1] + (before[1] || 0) * 0.9)
    // Giữ cỡ biển trên màn hình gần như không đổi: xa vẫn đọc được, gần không che cửa.
    const far = Math.hypot(this.marker.position.x - sim.pose.position[0], this.marker.position.z - sim.pose.position[1])
    const size = Math.min(Math.max(far * 0.15, 0.24), 1.3)
    this.marker.scale.set(size, size, 1)
    this.marker.visible = step.at - here < 16 && step.at - here > (atDoor ? -1 : 0.6)
  }

  dispose() {
    this.scene.traverse((o) => {
      if (!(o instanceof THREE.Mesh) && !(o instanceof THREE.Sprite)) return
      o.geometry.dispose()
      const m = o.material as THREE.MeshBasicMaterial
      m.map?.dispose()
      m.dispose()
    })
    for (const t of this.plates.values()) t.dispose()
    this.renderer.dispose()
  }
}
