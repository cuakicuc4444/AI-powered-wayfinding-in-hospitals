/**
 * Biến vị trí trên tuyến thành chỉ dẫn. Không biết vị trí đến từ đâu:
 * hôm nay là mô phỏng, sau này là bộ định vị bằng camera.
 */
import type { Route, Step } from './route'
import type { MapNode, Point } from './types'

/** Bắt đầu báo chỗ rẽ khi còn cách chừng này mét. */
export const NOTICE_METRES = 9

export interface Guide {
  icon: 'straight' | 'left' | 'right' | 'back' | 'lift' | 'stairs' | 'arrive'
  title: string
  sub: string
  /** Số mét tới việc tiếp theo. */
  metres: number
}

export interface Progress {
  position: Point
  /** Hướng của tuyến tại vị trí này. */
  heading: Point
  floor: number
  next: Step
  toNext: number
  remaining: number
  /** Đã đứng trước thang hoặc trước cửa phòng đích. */
  atEnd: boolean
  guide: Guide
}

const gap = (a: MapNode, b: MapNode) => Math.hypot(b.x - a.x, b.y - a.y)

/** Quãng đi bộ của chặng, dừng ở hành lang trước cửa chứ không bước qua cửa. */
export function legEnd(route: Route, leg: number) {
  return route.steps.filter((s) => s.leg === leg).at(-1)!.at
}

export function pointAt(nodes: MapNode[], d: number): { point: Point; heading: Point } {
  let left = Math.max(d, 0)
  for (let i = 1; i < nodes.length; i++) {
    const length = gap(nodes[i - 1], nodes[i])
    if (left < length || i === nodes.length - 1) {
      const t = Math.min(left / (length || 1), 1)
      const dx = nodes[i].x - nodes[i - 1].x
      const dy = nodes[i].y - nodes[i - 1].y
      return { point: [nodes[i - 1].x + dx * t, nodes[i - 1].y + dy * t], heading: [dx / (length || 1), dy / (length || 1)] }
    }
    left -= length
  }
  return { point: [nodes[0].x, nodes[0].y], heading: [0, -1] }
}

/** Chiếu một vị trí lên chặng: đang ở mét thứ mấy và lệch bao xa. */
export function project(nodes: MapNode[], [x, y]: Point) {
  let best = { d: 0, off: Math.hypot(nodes[0].x - x, nodes[0].y - y) }
  let start = 0
  for (let i = 1; i < nodes.length; i++) {
    const a = nodes[i - 1]
    const length = gap(a, nodes[i])
    const t = Math.min(Math.max(((x - a.x) * (nodes[i].x - a.x) + (y - a.y) * (nodes[i].y - a.y)) / (length * length || 1), 0), 1)
    const off = Math.hypot(a.x + (nodes[i].x - a.x) * t - x, a.y + (nodes[i].y - a.y) * t - y)
    if (off < best.off - 1e-6) best = { d: start + length * t, off }
    start += length
  }
  return best
}

const sideText = { left: 'bên trái', right: 'bên phải', straight: 'ngay phía trước', back: 'ngay phía sau' } as const
const turnText = { left: 'Rẽ trái', right: 'Rẽ phải', straight: 'Đi thẳng', back: 'Quay lại' } as const

function guideFor(step: Step, metres: number, to: Route['to']): Guide {
  if (metres > NOTICE_METRES) return { icon: 'straight', title: 'Đi thẳng', sub: step.place ? `đến ${step.place}` : '', metres }
  if (step.kind === 'lift') return { icon: 'lift', title: 'Vào thang máy', sub: `${sideText[step.turn]}, bấm số ${step.toFloor}`, metres }
  if (step.kind === 'stairs') return { icon: 'stairs', title: 'Đi thang bộ', sub: `${sideText[step.turn]}, ${step.toFloor! > step.floor ? 'lên' : 'xuống'} tầng ${step.toFloor}`, metres }
  if (step.kind === 'arrive') return { icon: 'arrive', title: to.name, sub: to.kind === 'exit' ? sideText[step.turn] : `cửa ${sideText[step.turn]}`, metres }
  return { icon: step.turn, title: turnText[step.turn], sub: step.place ? `ở ${step.place}` : '', metres }
}

export function progressAt(route: Route, leg: number, d: number): Progress {
  const nodes = route.legs[leg]
  const steps = route.steps.filter((s) => s.leg === leg)
  const end = legEnd(route, leg)
  const at = Math.min(Math.max(d, 0), end)
  const { point, heading } = pointAt(nodes, at)
  // Bước ngay dưới chân coi như đã làm, trừ bước cuối của chặng.
  const next = steps.find((s) => s.at > at + 0.3) ?? steps.at(-1)!
  const toNext = Math.max(next.at - at, 0)
  let remaining = end - at
  for (let i = leg + 1; i < route.legs.length; i++) remaining += legEnd(route, i)
  return {
    position: point,
    heading,
    floor: nodes[0].floor,
    next,
    toNext,
    remaining,
    atEnd: end - at < 0.05,
    guide: guideFor(next, toNext, route.to),
  }
}
