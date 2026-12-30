/** Kiểm tra bản nháp, so với bản đang dùng, và giữ lối đóng khi đổi bản đồ. */
import { endsOf, isJunction, isPath, needsDoor, pathsOn } from './edit'
import { findRoute, shortestPath } from './route'
import type { MapData, MapEdge, MapNode, Point, Room } from './types'

export interface Issue {
  level: 'error' | 'warning'
  text: string
  floor: number
  /** Thứ cần chọn trên bản đồ để sửa. */
  pick?: string
}

const label = (r: Room) => r.name || 'Phòng chưa đặt tên'
const solid = (r: Room) => r.kind !== 'open' && r.kind !== 'exit'
const entrance = (map: MapData) => map.rooms.find((r) => r.kind === 'exit')

/** Tên gọi của một nút: mốc nhìn thấy, hoặc phòng ngay cạnh. */
function nameAt(map: MapData, n: MapNode) {
  if (n.landmark) return n.landmark
  const door = map.edges.find((e) => e.id.startsWith('vao:') && e.a === n.id)
  return map.rooms.find((r) => r.id === door?.id.slice(4))?.ref
}

export function edgeName(map: MapData, e: MapEdge) {
  if (e.kind !== 'walk') return e.corridor ?? ''
  const names = endsOf(map, e).map((n) => nameAt(map, n)).filter(Boolean)
  const where = names.length === 2 ? `, từ ${names[0]} đến ${names[1]}` : names.length ? `, gần ${names[0]}` : ''
  return `${e.corridor}${where}`
}

function crosses(map: MapData, e: MapEdge, room: Room) {
  const [a, b] = endsOf(map, e)
  const [x, y, w, h] = room.rect
  const steps = Math.max(Math.ceil(e.length * 4), 1)
  for (let i = 1; i < steps; i++) {
    const px = a.x + ((b.x - a.x) * i) / steps
    const py = a.y + ((b.y - a.y) * i) / steps
    if (px > x + 0.01 && px < x + w - 0.01 && py > y + 0.01 && py < y + h - 0.01) return true
  }
  return false
}

export function checkMap(map: MapData): Issue[] {
  const issues: Issue[] = []
  const error = (text: string, floor: number, pick?: string) => issues.push({ level: 'error', text, floor, pick })
  const start = entrance(map)
  const foot = start && map.edges.find((e) => e.id === `vao:${start.id}`)?.a

  map.rooms.forEach((r, i) => {
    const pick = `phong:${r.id}`
    const [x, y, w, h] = r.rect
    if (needsDoor(r)) {
      if (!r.name) error('Có phòng chưa đặt tên.', r.floor, pick)
      if (!r.door) error(`${label(r)} chưa có cửa.`, r.floor, pick)
      else if (!map.edges.some((e) => e.id === `vao:${r.id}`)) error(`Cửa ${label(r)} không mở ra lối đi nào.`, r.floor, pick)
      else if (foot && !shortestPath(map, foot, `cua:${r.id}`, new Set())) error(`Từ cửa chính không đi tới được ${label(r)}.`, r.floor, pick)
    }
    if (x < 0 || y < 0 || x + w > map.size[0] || y + h > map.size[1]) error(`${label(r)} nằm ngoài tòa nhà.`, r.floor, pick)
    for (const other of map.rooms.slice(i + 1)) {
      if (other.floor !== r.floor || !solid(r) || !solid(other)) continue
      const [ox, oy, ow, oh] = other.rect
      if (x < ox + ow && ox < x + w && y < oy + oh && oy < y + h) error(`${label(r)} và ${label(other)} chồng lên nhau.`, r.floor, pick)
    }
    const twin = r.code && map.rooms.slice(i + 1).find((o) => o.code === r.code)
    if (twin) error(`${label(r)} và ${label(twin)} cùng mang số ${r.code}.`, r.floor, pick)
  })

  for (const e of map.edges) {
    if (e.kind !== 'walk') continue
    const floor = endsOf(map, e)[0].floor
    const own = e.id.startsWith('vao:') ? e.id.slice(4) : undefined
    const room = map.rooms.find((r) => r.floor === floor && solid(r) && r.id !== own && crosses(map, e, r))
    if (room) error(`${own ? e.corridor : (e.corridor ?? 'Lối đi')} đi xuyên qua ${label(room)}.`, floor, own ? `phong:${own}` : `loi:${e.id}`)
  }

  for (const n of map.nodes) {
    if (n.landmark || !isJunction(map, n)) continue
    const near = map.rooms
      .filter((r) => r.floor === n.floor && r.door && r.name)
      .sort((a, b) => Math.hypot(a.door![0] - n.x, a.door![1] - n.y) - Math.hypot(b.door![0] - n.x, b.door![1] - n.y))[0]
    issues.push({ level: 'warning', text: `Ngã rẽ gần ${near?.name ?? 'lối đi mới'} chưa có mốc. Khách chỉ nghe "Rẽ trái", không biết rẽ ở đâu.`, floor: n.floor, pick: `nga:${n.id}` })
  }
  // Một lối đi gồm nhiều đoạn, nên cùng một lỗi có thể gặp lại.
  return issues.filter((x, i) => issues.findIndex((y) => y.text === x.text && y.floor === x.floor && (y.level === 'error' || y.pick === x.pick)) === i)
}

/** Đóng thêm các đoạn này thì khách vào từ cửa chính bị ảnh hưởng thế nào. */
export function closureImpact(map: MapData, before: ReadonlySet<string>, after: ReadonlySet<string>) {
  const start = entrance(map)
  const lost: Room[] = []
  const longer: { room: Room; by: number }[] = []
  if (!start) return { lost, longer }
  for (const room of map.rooms) {
    if (!room.door || room.id === start.id || !needsDoor(room)) continue
    const old = findRoute(map, start.id, room.id, before)
    if (!old.ok) continue
    const now = findRoute(map, start.id, room.id, after)
    if (!now.ok) lost.push(room)
    else if (now.route.length - old.route.length >= 5) longer.push({ room, by: now.route.length - old.route.length })
  }
  return { lost, longer: longer.sort((a, b) => b.by - a.by) }
}

const cells = (map: MapData) => {
  const set = new Map<string, { floor: number; corridor: string }>()
  for (const { level } of map.floors) {
    for (const e of pathsOn(map, level)) {
      const [a, b] = endsOf(map, e)
      const n = Math.round(e.length * 2)
      for (let i = 0; i < n; i++) {
        const t = (i + 0.5) / n
        set.set(`${level}:${(a.x + (b.x - a.x) * t).toFixed(2)},${(a.y + (b.y - a.y) * t).toFixed(2)}`, { floor: level, corridor: e.corridor ?? 'Lối đi' })
      }
    }
  }
  return set
}

export interface Change {
  text: string
  floor: number
}

/** Danh sách thay đổi viết cho người duyệt đọc. */
export function compareMaps(live: MapData, draft: MapData): Change[] {
  const changes: Change[] = []
  const old = new Map(live.rooms.map((r) => [r.id, r]))
  for (const r of draft.rooms) {
    const was = old.get(r.id)
    old.delete(r.id)
    if (!was) {
      changes.push({ text: `Thêm ${label(r)}${r.code ? `, số ${r.code}` : ''}`, floor: r.floor })
      continue
    }
    const parts: string[] = []
    if (was.name !== r.name) parts.push(`đổi tên thành ${label(r)}`)
    if (was.code !== r.code) parts.push(r.code ? `đổi số thành ${r.code}` : 'bỏ số phòng')
    if (was.kind !== r.kind) parts.push('đổi loại')
    if (String(was.rect) !== String(r.rect)) parts.push('đổi vị trí hoặc kích thước')
    if (String(was.door) !== String(r.door)) parts.push('đổi chỗ cửa')
    if (String(was.aliases ?? '') !== String(r.aliases ?? '')) parts.push('sửa từ tìm kiếm')
    if (was.ref !== r.ref && was.name === r.name) parts.push('sửa cách gọi trong chỉ dẫn')
    if (parts.length) changes.push({ text: `${label(was)}: ${parts.join(', ')}`, floor: r.floor })
  }
  for (const r of old.values()) changes.push({ text: `Xóa ${label(r)}`, floor: r.floor })

  const before = cells(live)
  const after = cells(draft)
  const tally = (from: typeof before, against: typeof before, verb: string) => {
    const sums = new Map<string, { floor: number; corridor: string; metres: number }>()
    for (const [key, c] of from) {
      if (against.has(key)) continue
      const id = `${c.floor}${c.corridor}`
      const sum = sums.get(id) ?? { ...c, metres: 0 }
      sum.metres += 0.5
      sums.set(id, sum)
    }
    for (const s of sums.values()) changes.push({ text: `${verb} ${Math.round(s.metres)} m lối đi (${s.corridor})`, floor: s.floor })
  }
  tally(after, before, 'Thêm')
  tally(before, after, 'Bỏ')

  const marks = new Map(live.nodes.map((n) => [n.id, n.landmark]))
  for (const n of draft.nodes) if ((marks.get(n.id) ?? '') !== (n.landmark ?? '')) changes.push({ text: n.landmark ? `Mốc ở ngã rẽ: ${n.landmark}` : `Bỏ mốc ${marks.get(n.id)}`, floor: n.floor })
  return changes
}

/** Các lối đang đóng, tính theo một bản đồ khác. Khách đi dở trên bản cũ vẫn phải tránh lối vừa đóng trên bản mới. */
export function closedOn(from: MapData, to: MapData, closed: ReadonlySet<string>): ReadonlySet<string> {
  return from === to ? closed : new Set([...closed].flatMap((id) => carryClosure(from, to, id)))
}

/**
 * Bản đồ mới có thể tách hoặc gộp đoạn. Lối đang đóng phải vẫn đóng,
 * nên tìm các đoạn mới nằm đè lên đoạn cũ. Rỗng nghĩa là lối đó không còn.
 */
export function carryClosure(from: MapData, to: MapData, id: string): string[] {
  if (to.edges.some((e) => e.id === id)) return [id]
  const old = from.edges.find((e) => e.id === id)
  if (!old || !isPath(old)) return []
  const [a, b] = endsOf(from, old)
  const span = (p: Point, q: Point, axis: 0 | 1) => [Math.min(p[axis], q[axis]), Math.max(p[axis], q[axis])]
  return pathsOn(to, a.floor)
    .filter((e) => {
      const [p, q] = endsOf(to, e)
      const vertical = a.x === b.x
      if ((p.x === q.x) !== vertical || (vertical ? p.x !== a.x : p.y !== a.y)) return false
      const axis = vertical ? 1 : 0
      const [s0, s1] = span([a.x, a.y], [b.x, b.y], axis)
      const [t0, t1] = span([p.x, p.y], [q.x, q.y], axis)
      return Math.min(s1, t1) - Math.max(s0, t0) > 0.01
    })
    .map((e) => e.id)
}
