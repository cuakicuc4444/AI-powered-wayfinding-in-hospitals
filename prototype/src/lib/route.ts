import type { MapData, MapEdge, MapNode, Point, Room } from './types'

/** Giả định cho người đi chậm; phải đo lại ngoài thực địa. */
const WALK_SPEED = 0.9
const LIFT_SECONDS = 45
const STAIRS_SECONDS = 60

export type Turn = 'straight' | 'left' | 'right' | 'back'
export type StepKind = 'start' | 'turn' | 'lift' | 'stairs' | 'arrive'

export interface Step {
  kind: StepKind
  turn: Turn
  /** Câu lớn trên biển. */
  title: string
  /** Câu bổ sung: đi bao xa, đến mốc nào. */
  detail: string
  /** Nút xác nhận, gọi tên thứ người dùng nhìn thấy khi xong bước. */
  confirm: string
  floor: number
  toFloor?: number
  /** Hướng đi, dùng để xoay bản đồ. */
  heading: Point
  points: Point[]
  length: number
  /** Chặng (mỗi tầng một chặng) và quãng từ đầu chặng tới chỗ làm bước này. */
  leg: number
  at: number
  /** Mốc tại chỗ làm bước này. */
  place?: string
}

export interface Route {
  /** Không có khi tính lại từ giữa hành lang. */
  from?: Room
  to: Room
  steps: Step[]
  legs: MapNode[][]
  path: MapNode[]
  length: number
  seconds: number
  usesStairs: boolean
  floorChanges: number
}

export type RouteResult = { ok: true; route: Route } | { ok: false; reason: 'no-path' | 'same-place' | 'unknown-place' }

const seconds = (e: MapEdge) => (e.kind === 'lift' ? LIFT_SECONDS : e.kind === 'stairs' ? STAIRS_SECONDS : e.length / WALK_SPEED)

function direction(a: MapNode, b: MapNode): Point {
  return [Math.sign(Math.round(b.x - a.x)) || Math.sign(b.x - a.x), Math.sign(Math.round(b.y - a.y)) || Math.sign(b.y - a.y)]
}

const same = (a: Point, b: Point) => a[0] === b[0] && a[1] === b[1]

/** Trục y hướng xuống, nên tích có hướng dương là rẽ phải. */
export function turnBetween(from: Point, to: Point): Turn {
  const cross = from[0] * to[1] - from[1] * to[0]
  if (cross > 0) return 'right'
  if (cross < 0) return 'left'
  return from[0] * to[0] + from[1] * to[1] > 0 ? 'straight' : 'back'
}

export function shortestPath(map: MapData, start: string, goal: string, closed: ReadonlySet<string>) {
  const links = new Map<string, { to: string; edge: MapEdge }[]>()
  for (const edge of map.edges) {
    if (closed.has(edge.id)) continue
    for (const [a, b] of [[edge.a, edge.b], [edge.b, edge.a]]) {
      if (!links.has(a)) links.set(a, [])
      links.get(a)!.push({ to: b, edge })
    }
  }
  const cost = new Map([[start, 0]])
  const previous = new Map<string, { from: string; edge: MapEdge }>()
  const open = new Set([start])
  while (open.size) {
    let current = ''
    for (const id of open) if (!current || cost.get(id)! < cost.get(current)!) current = id
    if (current === goal) break
    open.delete(current)
    for (const { to, edge } of links.get(current) ?? []) {
      const next = cost.get(current)! + seconds(edge)
      if (next < (cost.get(to) ?? Infinity)) {
        cost.set(to, next)
        previous.set(to, { from: current, edge })
        open.add(to)
      }
    }
  }
  if (!cost.has(goal)) return null
  const nodes = [goal]
  const edges: MapEdge[] = []
  while (nodes[0] !== start) {
    const { from, edge } = previous.get(nodes[0])!
    nodes.unshift(from)
    edges.unshift(edge)
  }
  return { nodes, edges, seconds: cost.get(goal)! }
}

/** Người đi bộ không ước lượng được từng mét, nên làm tròn. */
export function roundMetres(m: number) {
  return m < 10 ? Math.max(1, Math.round(m)) : Math.round(m / 5) * 5
}

interface Run {
  dir: Point
  nodes: MapNode[]
}

function toRuns(nodes: MapNode[]): Run[] {
  const runs: Run[] = []
  for (let i = 1; i < nodes.length; i++) {
    const dir = direction(nodes[i - 1], nodes[i])
    const last = runs.at(-1)
    if (last && same(last.dir, dir)) last.nodes.push(nodes[i])
    else runs.push({ dir, nodes: [nodes[i - 1], nodes[i]] })
  }
  return runs
}

const runLength = (r: Run) => Math.hypot(r.nodes.at(-1)!.x - r.nodes[0].x, r.nodes.at(-1)!.y - r.nodes[0].y)
const turnTitle: Record<Turn, string> = { straight: 'Đi thẳng', left: 'Rẽ trái', right: 'Rẽ phải', back: 'Quay lại' }

const flip = ([x, y]: Point): Point => [-x || 0, -y || 0]

export function findRoute(map: MapData, fromId: string, toId: string, closed: ReadonlySet<string> = new Set()): RouteResult {
  const from = map.rooms.find((r) => r.id === fromId && r.door)
  const to = map.rooms.find((r) => r.id === toId && r.door)
  if (!from || !to) return { ok: false, reason: 'unknown-place' }
  if (from.id === to.id) return { ok: false, reason: 'same-place' }
  const doorEdge = map.edges.find((e) => e.id === `vao:${from.id}`)
  if (!doorEdge) return { ok: false, reason: 'no-path' }
  // Người dùng đứng ở hành lang trước cửa, không đứng trong phòng.
  const start = map.nodes.find((n) => n.id === doorEdge.a)!
  const towards = direction(start, map.nodes.find((n) => n.id === doorEdge.b)!)
  // Ở cửa chính, người dùng đang đi vào nên quay lưng về phía cửa.
  return plan(map, start, from.kind === 'exit' ? flip(towards) : towards, to, closed, from)
}

/** Tính tuyến từ một điểm bất kỳ trên hành lang, dùng khi đi lệch hoặc có lối vừa đóng. */
export function findRouteFromPoint(map: MapData, floor: number, [x, y]: Point, facing: Point, toId: string, closed: ReadonlySet<string> = new Set()): RouteResult {
  const to = map.rooms.find((r) => r.id === toId && r.door)
  if (!to) return { ok: false, reason: 'unknown-place' }
  const byId = new Map(map.nodes.map((n) => [n.id, n]))
  const near = (n: MapNode) => Math.hypot(n.x - x, n.y - y)
  const onNode = map.nodes.find((n) => n.floor === floor && near(n) < 0.05)
  if (onNode) return plan(map, onNode, facing, to, closed)

  let best: { edge: MapEdge; gap: number } | undefined
  for (const edge of map.edges) {
    const a = byId.get(edge.a)!
    const b = byId.get(edge.b)!
    if (edge.kind !== 'walk' || a.floor !== floor) continue
    const gap = near(a) + near(b) - edge.length
    if (!best || gap < best.gap) best = { edge, gap }
  }
  if (!best) return { ok: false, reason: 'no-path' }
  const { edge } = best
  const me: MapNode = { id: 'me', floor, x, y }
  const half = (end: string, side: string): MapEdge => ({ ...edge, id: `${edge.id}#${side}`, a: 'me', b: end, length: near(byId.get(end)!) })
  const split = { ...map, nodes: [...map.nodes, me], edges: [...map.edges, half(edge.a, 'a'), half(edge.b, 'b')] }
  return plan(split, me, facing, to, new Set([...closed, edge.id]))
}

function plan(map: MapData, start: MapNode, startFacing: Point, to: Room, closed: ReadonlySet<string>, from?: Room): RouteResult {
  const byId = new Map(map.nodes.map((n) => [n.id, n]))
  const roomById = new Map(map.rooms.map((r) => [r.id, r]))
  const found = shortestPath(map, start.id, `cua:${to.id}`, closed)
  if (!found) return { ok: false, reason: 'no-path' }

  const path = found.nodes.map((id) => byId.get(id)!)
  const passedAt = (n: MapNode) => map.edges.find((e) => e.id.startsWith('vao:') && e.a === n.id)?.id.slice(4)
  const steps: Step[] = []
  const legs: MapNode[][] = [[path[0]]]
  for (let i = 1; i < path.length; i++) {
    if (path[i].floor === path[i - 1].floor) legs.at(-1)!.push(path[i])
    else legs.push([path[i]])
  }

  legs.forEach((leg, legIndex) => {
    const along = new Map([[leg[0].id, 0]])
    for (let i = 1; i < leg.length; i++) along.set(leg[i].id, along.get(leg[i - 1].id)! + Math.hypot(leg[i].x - leg[i - 1].x, leg[i].y - leg[i - 1].y))
    const runs = toRuns(leg)
    const isLast = legIndex === legs.length - 1
    const target = roomById.get(leg.at(-1)!.roomId!)!
    // Đích chính là thang ở tầng vừa tới: ra khỏi thang là đến nơi.
    if (!runs.length) {
      const [node] = leg
      const foot = byId.get(map.edges.find((e) => e.id === `vao:${to.id}`)!.a)!
      steps.push({
        kind: 'arrive',
        turn: 'straight',
        title: 'Đã đến nơi',
        detail: `Bạn đang ở ${to.ref}, tầng ${to.floor}.`,
        confirm: 'Kết thúc',
        floor: to.floor,
        heading: direction(node, foot),
        points: [[node.x, node.y]],
        length: 0,
        leg: legIndex,
        at: 0,
        place: to.ref,
      })
      return
    }
    const last = runs.at(-1)!
    // Đoạn cuối là bước qua cửa: tách khỏi đoạn đi dọc hành lang nếu trùng hướng.
    if (last.nodes.length > 2) {
      const [a, b] = last.nodes.slice(-2)
      last.nodes.pop()
      runs.push({ dir: last.dir, nodes: [a, b] })
    }
    const doorRun = runs.pop()!

    let facing: Point
    let exiting: Room | undefined
    if (legIndex === 0) {
      facing = startFacing
    } else {
      exiting = roomById.get(leg[0].roomId!)!
      facing = runs.length ? runs.shift()!.dir : doorRun.dir
    }

    let place: string | undefined
    runs.forEach((run, i) => {
      const turn = turnBetween(facing, run.dir)
      const end = run.nodes.at(-1)!
      const nextIsDoor = i === runs.length - 1
      const endName = nextIsDoor ? target.ref : (end.landmark ?? 'chỗ rẽ tiếp theo')
      const between = run.nodes.slice(1, -1).map(passedAt).filter(Boolean).map((id) => roomById.get(id!)!)
      const passed = between.filter((r) => r.ref !== endName && r.id !== from?.id).at(-1)
      const metres = roundMetres(runLength(run))
      let title = turnTitle[turn]
      let detail = `Đi khoảng ${metres}\u00a0m${passed ? `, qua ${passed.ref},` : ''} đến ${endName}.`
      if (i === 0 && legIndex === 0) {
        if (!from) title = turn === 'back' ? 'Quay lại' : title
        else if (from.kind === 'exit') title = turn === 'straight' ? 'Đi thẳng vào sảnh' : title
        else {
          title = turn === 'left' ? 'Đi về bên trái' : turn === 'right' ? 'Đi về bên phải' : 'Quay lưng lại, đi thẳng'
          detail = `Đứng quay mặt vào ${from.ref}. ${detail}`
        }
      } else if (i === 0 && exiting) {
        title = turn === 'straight' ? `Ra khỏi ${exiting.ref.replace(' ', '\u00a0')}, đi thẳng` : `Ra khỏi ${exiting.ref.replace(' ', '\u00a0')}, ${turnTitle[turn].toLowerCase()}`
      }
      steps.push({
        kind: i === 0 && legIndex === 0 ? 'start' : 'turn',
        turn,
        title,
        detail,
        confirm: `Đã tới ${endName}`,
        floor: end.floor,
        heading: run.dir,
        points: run.nodes.map((n) => [n.x, n.y]),
        length: runLength(run),
        leg: legIndex,
        at: along.get(run.nodes[0].id)!,
        place,
      })
      place = endName
      facing = run.dir
    })

    const side = turnBetween(facing, doorRun.dir)
    const where = side === 'left' ? 'ở bên trái bạn' : side === 'right' ? 'ở bên phải bạn' : side === 'back' ? 'ở ngay sau lưng bạn' : 'ở ngay trước mặt bạn'
    const common = { turn: side, floor: target.floor, heading: facing, points: doorRun.nodes.map((n): Point => [n.x, n.y]), length: runLength(doorRun), leg: legIndex, at: along.get(doorRun.nodes[0].id)!, place: target.ref }
    if (isLast) {
      steps.push({
        ...common,
        kind: 'arrive',
        title: 'Đã đến nơi',
        detail: `${to.ref[0].toUpperCase()}${to.ref.slice(1)}${to.code ? `, số ${to.code},` : ''} ${where}.`,
        confirm: 'Kết thúc',
      })
    } else {
      const next = legs[legIndex + 1][0].floor
      const verb = next > target.floor ? 'lên' : 'xuống'
      const byLift = target.kind === 'lift'
      steps.push({
        ...common,
        kind: byLift ? 'lift' : 'stairs',
        title: byLift ? `Vào thang\u00a0máy, bấm\u00a0số\u00a0${next}` : `Đi thang bộ ${verb} tầng ${next}`,
        detail: `${byLift ? 'Thang máy' : 'Thang bộ'} ${where}.`,
        confirm: `Đã ${verb} tới tầng ${next}`,
        toFloor: next,
      })
    }
  })

  return {
    ok: true,
    route: {
      from,
      to,
      steps,
      legs,
      path,
      length: found.edges.reduce((sum, e) => sum + e.length, 0),
      seconds: found.seconds,
      usesStairs: found.edges.some((e) => e.kind === 'stairs'),
      floorChanges: legs.length - 1,
    },
  }
}
