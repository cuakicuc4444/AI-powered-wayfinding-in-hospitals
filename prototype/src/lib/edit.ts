/**
 * Sửa bản đồ. Mỗi hàm nhận một bản đồ và trả về bản mới, không đụng bản cũ.
 * Lối đi luôn nằm ngang hoặc dọc, tọa độ bắt theo nửa mét.
 */
import type { MapData, MapEdge, MapNode, Point, Room } from './types'

export const GRID = 0.5
const DOOR_REACH = 6
const SNAP = 1.2

export const snap = (n: number) => Math.round(n / GRID) * GRID
export const isPath = (e: MapEdge) => e.kind === 'walk' && !e.id.startsWith('vao:')
/** Thang và cửa ra vào nối với nhau hoặc với bên ngoài, nên giữ nguyên chỗ. */
export const isFixed = (r: Room) => r.kind === 'lift' || r.kind === 'stairs' || r.kind === 'exit'
export const needsDoor = (r: Room) => r.kind === 'dest' || r.kind === 'wc' || r.kind === 'desk'

const copy = (map: MapData): MapData => structuredClone(map)
const nodeOf = (map: MapData, id: string) => map.nodes.find((n) => n.id === id)!
export const endsOf = (map: MapData, e: MapEdge): [MapNode, MapNode] => [nodeOf(map, e.a), nodeOf(map, e.b)]
const between = (v: number, a: number, b: number) => v >= Math.min(a, b) && v <= Math.max(a, b)

export function pathsOn(map: MapData, floor: number) {
  return map.edges.filter((e) => isPath(e) && nodeOf(map, e.a).floor === floor)
}

function lies(map: MapData, e: MapEdge, [x, y]: Point) {
  const [a, b] = endsOf(map, e)
  return a.x === b.x ? x === a.x && between(y, a.y, b.y) : y === a.y && between(x, a.x, b.x)
}

/** Mã đoạn không phụ thuộc chiều vẽ, để dời đi rồi dời về vẫn là đoạn cũ. */
function path(a: MapNode, b: MapNode, corridor?: string): MapEdge {
  const [p, q] = a.x + a.y <= b.x + b.y ? [a, b] : [b, a]
  return { id: `${p.id}~${q.id}`, a: p.id, b: q.id, kind: 'walk', length: Math.hypot(q.x - p.x, q.y - p.y), corridor }
}

/** Nút tại một điểm; nếu điểm nằm giữa lối đi thì tách lối đi làm hai. */
function nodeAt(map: MapData, floor: number, [x, y]: Point): MapNode {
  const found = map.nodes.find((n) => n.floor === floor && !n.roomId && n.x === x && n.y === y)
  if (found) return found
  const node: MapNode = { id: `${floor}:${x},${y}`, floor, x, y }
  const edge = pathsOn(map, floor).find((e) => lies(map, e, [x, y]))
  map.nodes.push(node)
  if (edge) {
    const [a, b] = endsOf(map, edge)
    map.edges = map.edges.filter((e) => e !== edge)
    map.edges.push(path(a, node, edge.corridor), path(node, b, edge.corridor))
  }
  return node
}

/** Bỏ nút không còn dùng và nối lại các đoạn thẳng hàng. */
function tidy(map: MapData) {
  for (const node of [...map.nodes]) {
    if (node.roomId) continue
    const at = map.edges.filter((e) => e.a === node.id || e.b === node.id)
    if (!at.length) {
      map.nodes = map.nodes.filter((n) => n !== node)
      continue
    }
    if (at.length !== 2 || node.landmark || !at.every(isPath) || at[0].corridor !== at[1].corridor) continue
    const [p, q] = at.map((e) => nodeOf(map, e.a === node.id ? e.b : e.a))
    if (p.x !== q.x && p.y !== q.y) continue
    map.edges = map.edges.filter((e) => !at.includes(e))
    map.edges.push(path(p, q, at[0].corridor))
    map.nodes = map.nodes.filter((n) => n !== node)
  }
  return map
}

export type Side = 'bac' | 'nam' | 'tay' | 'dong'
const outward: Record<Side, Point> = { bac: [0, -1], nam: [0, 1], tay: [-1, 0], dong: [1, 0] }

export function doorSide(room: Room): Side | undefined {
  if (!room.door) return
  const [x, y, w, h] = room.rect
  const [dx, dy] = room.door
  if (dy === y) return 'bac'
  if (dy === y + h) return 'nam'
  if (dx === x) return 'tay'
  if (dx === x + w) return 'dong'
}

/** Điểm trên tường, chừa góc phòng. `along` tính từ góc trái hoặc góc trên. */
export function wallPoint([x, y, w, h]: Room['rect'], side: Side, along: number): Point {
  const length = side === 'bac' || side === 'nam' ? w : h
  const d = snap(Math.min(Math.max(along, 1), length - 1))
  if (side === 'bac') return [x + d, y]
  if (side === 'nam') return [x + d, y + h]
  return side === 'tay' ? [x, y + d] : [x + w, y + d]
}

export function nearestWall(rect: Room['rect'], [px, py]: Point): Point {
  const [x, y, w, h] = rect
  const gaps: [Side, number][] = [['bac', Math.abs(py - y)], ['nam', Math.abs(py - y - h)], ['tay', Math.abs(px - x)], ['dong', Math.abs(px - x - w)]]
  const [side] = gaps.sort((a, b) => a[1] - b[1])[0]
  return wallPoint(rect, side, side === 'bac' || side === 'nam' ? px - x : py - y)
}

/** Lối đi gần nhất mà cửa nhìn thẳng ra. */
function facing(map: MapData, room: Room): Point | undefined {
  const side = doorSide(room)
  if (!side) return
  const [nx, ny] = outward[side]
  const [dx, dy] = room.door!
  let best: { gap: number; foot: Point } | undefined
  for (const e of pathsOn(map, room.floor)) {
    const [a, b] = endsOf(map, e)
    const vertical = a.x === b.x
    if (vertical !== (nx !== 0) || !between(vertical ? dy : dx, vertical ? a.y : a.x, vertical ? b.y : b.x)) continue
    const gap = vertical ? (a.x - dx) * nx : (a.y - dy) * ny
    if (gap > 0 && gap <= DOOR_REACH && (!best || gap < best.gap)) best = { gap, foot: vertical ? [a.x, dy] : [dx, a.y] }
  }
  return best?.foot
}

/** Nối cửa phòng vào lối đi trước cửa. Không có lối đi thì để hở, bước kiểm tra sẽ báo. */
function connect(map: MapData, id: string) {
  const room = map.rooms.find((r) => r.id === id)
  map.edges = map.edges.filter((e) => e.id !== `vao:${id}`)
  map.nodes = map.nodes.filter((n) => n.id !== `cua:${id}`)
  if (!room?.door) return
  const door: MapNode = { id: `cua:${id}`, floor: room.floor, x: room.door[0], y: room.door[1], roomId: id }
  map.nodes.push(door)
  const spot = facing(map, room)
  if (!spot) return
  const foot = nodeAt(map, room.floor, spot)
  map.edges.push({ id: `vao:${id}`, a: foot.id, b: door.id, kind: 'walk', length: Math.hypot(door.x - foot.x, door.y - foot.y), corridor: `Lối vào ${room.ref}` })
}

const autoRef = (name: string, kind: Room['kind']) => (!name ? 'phòng mới' : kind === 'dest' && !/^phòng /i.test(name) ? `phòng ${name}` : name[0].toLowerCase() + name.slice(1))

export function addRoom(map: MapData, floor: number, rect: Room['rect']): { map: MapData; id: string } {
  const next = copy(map)
  let n = 1
  while (next.rooms.some((r) => r.id === `phong-${n}`)) n++
  const room: Room = { id: `phong-${n}`, name: '', ref: autoRef('', 'dest'), floor, kind: 'dest', rect }
  next.rooms.push(room)
  // Thử bốn phía, lấy phía gần lối đi nhất.
  const options = (Object.keys(outward) as Side[]).flatMap((side) => {
    const door = wallPoint(rect, side, (side === 'bac' || side === 'nam' ? rect[2] : rect[3]) / 2)
    const foot = facing(next, { ...room, door })
    return foot ? [{ door, gap: Math.hypot(foot[0] - door[0], foot[1] - door[1]) }] : []
  })
  room.door = options.sort((a, b) => a.gap - b.gap)[0]?.door
  connect(next, room.id)
  return { map: next, id: room.id }
}

export function updateRoom(map: MapData, id: string, change: Partial<Pick<Room, 'name' | 'code' | 'ref' | 'kind' | 'aliases'>>): MapData {
  const next = copy(map)
  const room = next.rooms.find((r) => r.id === id)!
  const old = { ...room }
  Object.assign(room, change)
  if (!room.code) delete room.code
  if (change.ref === undefined && (!old.ref || old.ref === autoRef(old.name, old.kind))) room.ref = autoRef(room.name, room.kind)
  // Mốc ở ngã rẽ gọi tên phòng này thì đổi theo, kẻo khách đi tìm một cái tên không còn.
  if (old.ref && old.ref !== room.ref) for (const n of next.nodes) if (n.floor === room.floor && n.landmark === old.ref) n.landmark = room.ref
  if (!needsDoor(room) && !isFixed(room)) delete room.door
  if (!isFixed(room)) connect(next, id)
  return tidy(next)
}

export function reshapeRoom(map: MapData, id: string, rect: Room['rect']): MapData {
  const next = copy(map)
  const room = next.rooms.find((r) => r.id === id)!
  const side = doorSide(room)
  if (side && room.door) {
    const across = side === 'bac' || side === 'nam'
    room.door = wallPoint(rect, side, across ? room.door[0] - room.rect[0] : room.door[1] - room.rect[1])
  }
  room.rect = rect
  connect(next, id)
  return tidy(next)
}

export function setDoor(map: MapData, id: string, door: Point): MapData {
  const next = copy(map)
  next.rooms.find((r) => r.id === id)!.door = door
  connect(next, id)
  return tidy(next)
}

export function removeRoom(map: MapData, id: string): MapData {
  const next = copy(map)
  const room = next.rooms.find((r) => r.id === id)!
  next.rooms = next.rooms.filter((r) => r.id !== id)
  for (const n of next.nodes) if (n.floor === room.floor && room.ref && n.landmark === room.ref) delete n.landmark
  connect(next, id)
  return tidy(next)
}

/** Bắt điểm đang vẽ vào lối đi gần đó, để hai lối đi thật sự nối nhau. */
export function snapToPath(map: MapData, floor: number, [x, y]: Point): Point {
  let best: { gap: number; at: Point } | undefined
  const offer = (at: Point, bonus: number) => {
    const gap = Math.hypot(at[0] - x, at[1] - y)
    if (gap <= SNAP && (!best || gap - bonus < best.gap)) best = { gap: gap - bonus, at }
  }
  for (const e of pathsOn(map, floor)) {
    const [a, b] = endsOf(map, e)
    const clamp = (v: number, p: number, q: number) => Math.min(Math.max(snap(v), Math.min(p, q)), Math.max(p, q))
    offer(a.x === b.x ? [a.x, clamp(y, a.y, b.y)] : [clamp(x, a.x, b.x), a.y], 0)
    offer([a.x, a.y], 0.5)
    offer([b.x, b.y], 0.5)
  }
  return best?.at ?? [snap(x), snap(y)]
}

/** Ép nét vẽ về ngang hoặc dọc, bắt đầu cuối vào lối đi có sẵn. */
export function straighten(map: MapData, floor: number, from: Point, to: Point): [Point, Point] {
  const a = snapToPath(map, floor, from)
  const level = Math.abs(to[0] - a[0]) >= Math.abs(to[1] - a[1])
  const b = snapToPath(map, floor, level ? [to[0], a[1]] : [a[0], to[1]])
  return [a, level ? [b[0], a[1]] : [a[0], b[1]]]
}

export function addPath(map: MapData, floor: number, a: Point, b: Point, corridor = 'Lối đi mới'): MapData {
  const next = copy(map)
  const vertical = a[0] === b[0]
  const inside = ([x, y]: Point) => (vertical ? x === a[0] && between(y, a[1], b[1]) : y === a[1] && between(x, a[0], b[0]))
  const stops: Point[] = [a, b]
  for (const e of pathsOn(next, floor)) {
    const [p, q] = endsOf(next, e)
    for (const n of [p, q]) if (inside([n.x, n.y])) stops.push([n.x, n.y])
    if ((p.x === q.x) !== vertical) {
      const cross: Point = vertical ? [a[0], p.y] : [p.x, a[1]]
      if (inside(cross) && lies(next, e, cross)) stops.push(cross)
    }
  }
  const nodes = stops.map((s) => nodeAt(next, floor, s)).sort((p, q) => p.x + p.y - q.x - q.y)
  for (let i = 1; i < nodes.length; i++) {
    if (nodes[i] === nodes[i - 1]) continue
    const edge = path(nodes[i - 1], nodes[i], corridor)
    if (!next.edges.some((e) => e.id === edge.id)) next.edges.push(edge)
  }
  // Phòng trước đó chưa có lối đi nay có thể nối được.
  for (const r of next.rooms) if (r.floor === floor && r.door && !isFixed(r) && !next.edges.some((e) => e.id === `vao:${r.id}`)) connect(next, r.id)
  return tidy(next)
}

export function removePath(map: MapData, id: string): MapData {
  const next = copy(map)
  next.edges = next.edges.filter((e) => e.id !== id)
  return tidy(next)
}

export function renamePath(map: MapData, id: string, corridor: string): MapData {
  const next = copy(map)
  next.edges.find((e) => e.id === id)!.corridor = corridor
  return next
}

export function setLandmark(map: MapData, id: string, landmark: string): MapData {
  const next = copy(map)
  const node = nodeOf(next, id)
  if (landmark) node.landmark = landmark
  else delete node.landmark
  return next
}

/** Chỗ người đi phải chọn hướng hoặc đổi hướng. */
export function isJunction(map: MapData, node: MapNode) {
  if (node.roomId) return false
  const others = map.edges.filter((e) => isPath(e) && (e.a === node.id || e.b === node.id)).map((e) => nodeOf(map, e.a === node.id ? e.b : e.a))
  return others.length > 2 || (others.length === 2 && others[0].x !== others[1].x && others[0].y !== others[1].y)
}
