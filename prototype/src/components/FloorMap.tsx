import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import type { MapData, Point, Room } from '../lib/types'
import './FloorMap.css'

/** Phép đổi giữa mét trên bản đồ và điểm trên màn hình, đưa cho lớp phủ. */
export interface View {
  scale: number
  px: (p: Point) => Point
  metres: (clientX: number, clientY: number) => Point
}

interface Props {
  map: MapData
  floor: number
  /** Hướng nằm ở phía trên bản đồ. Mặc định giữ nguyên bản vẽ. */
  heading?: Point
  /** Các điểm phải nhìn thấy. Bỏ trống thì hiện cả tầng. */
  focus?: Point[]
  route?: Point[]
  /** Đoạn đang đi, vẽ đậm hơn phần còn lại. */
  current?: Point[]
  from?: Point
  targetId?: string
  closed?: ReadonlySet<string>
  label: string
  /** Người dùng: `yaw` theo bản vẽ, `sure` là còn định vị được. */
  user?: { position: Point; yaw: number; sure: boolean }
  /** Bản đồ nhỏ: chỉ hình khối và tuyến, không có chữ. */
  compact?: boolean
  /** Ảnh mặt bằng đặt dưới các phòng để vẽ theo. */
  plan?: { src: string; rect: Room['rect'] }
  /** Lớp phủ tương tác. Chỉ dùng khi bản đồ không xoay. */
  children?: (view: View) => ReactNode
}

/** Xoay theo góc vuông để `heading` hướng lên trên. */
function rotate([x, y]: Point, [hx, hy]: Point): Point {
  if (hx > 0) return [y, -x]
  if (hx < 0) return [-y, x]
  return hy > 0 ? [-x, -y] : [x, y]
}

/** Góc của hướng nằm trên cùng, tính theo chiều kim đồng hồ từ hướng Bắc. */
const turned = ([x, y]: Point) => (Math.atan2(x, -y) * 180) / Math.PI

function bounds(points: Point[]) {
  const xs = points.map((p) => p[0])
  const ys = points.map((p) => p[1])
  return { x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) }
}

const corners = ([x, y, w, h]: Room['rect']): Point[] => [[x, y], [x + w, y + h]]

function wrap(text: string, width: number, size: number) {
  const max = Math.floor(width / (size * 0.54))
  const lines: string[] = []
  for (const word of text.split(' ')) {
    const last = lines.at(-1)
    if (last && last.length + 1 + word.length <= max) lines[lines.length - 1] = `${last} ${word}`
    else lines.push(word)
  }
  return lines.every((l) => l.length <= max) ? lines : []
}

export function FloorMap({ map, floor, heading = [0, -1], focus, route, current, from, targetId, closed, label, user, compact, plan, children }: Props) {
  const box = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState<Point>([0, 0])

  useLayoutEffect(() => {
    const el = box.current!
    const observer = new ResizeObserver(() => setSize([el.clientWidth, el.clientHeight]))
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  const [width, height] = size
  const whole: Point[] = [[0, 0], map.size]
  const b = bounds((focus?.length ? focus : whole).map((p) => rotate(p, heading)))
  const margin = compact ? 8 : focus?.length ? 7 : 3
  const spanX = Math.max(b.x1 - b.x0 + margin * 2, focus?.length && !compact ? 26 : 0)
  const spanY = Math.max(b.y1 - b.y0 + margin * 2, focus?.length && !compact ? 20 : 0)
  const scale = Math.min(width / spanX, height / spanY)
  const cx = (b.x0 + b.x1) / 2
  const cy = (b.y0 + b.y1) / 2
  const px = (p: Point): Point => {
    const [x, y] = rotate(p, heading)
    return [(x - cx) * scale + width / 2, (y - cy) * scale + height / 2]
  }
  const rectOf = (rect: Room['rect']) => {
    const r = bounds(corners(rect).map(px))
    return { x: r.x0, y: r.y0, width: r.x1 - r.x0, height: r.y1 - r.y0 }
  }
  const metres = (clientX: number, clientY: number): Point => {
    const r = box.current!.getBoundingClientRect()
    return [(clientX - r.left - width / 2) / scale + cx, (clientY - r.top - height / 2) / scale + cy]
  }
  const line = (points: Point[]) => points.map((p) => px(p).map((n) => n.toFixed(1)).join(',')).join(' ')

  const rooms = map.rooms.filter((r) => r.floor === floor)
  const nodes = new Map(map.nodes.map((n) => [n.id, n]))
  const blocked = map.edges.filter((e) => closed?.has(e.id) && nodes.get(e.a)!.floor === floor)
  const fontSize = scale > 9 ? 15 : 13

  return (
    <div className={`floor-map${compact ? ' is-compact' : ''}${plan ? ' has-plan' : ''}`} ref={box}>
      {width > 0 && (
        <svg width={width} height={height} role={children ? 'group' : 'img'} aria-label={label}>
          <defs>
            <pattern id="staff" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <rect width="7" height="7" className="map-staff" />
              <line x1="0" y1="0" x2="0" y2="7" className="map-hatch" />
            </pattern>
          </defs>
          <rect {...rectOf([0, 0, map.size[0], map.size[1]])} className="map-building" />
          {plan && <image href={plan.src} {...rectOf(plan.rect)} preserveAspectRatio="none" />}
          {rooms.filter((r) => r.kind !== 'open' && r.kind !== 'exit').map((r) => (
            <rect
              key={r.id}
              {...rectOf(r.rect)}
              className={`map-room map-room-${r.kind}${r.id === targetId ? ' is-target' : ''}`}
              fill={r.kind === 'staff' ? 'url(#staff)' : undefined}
            />
          ))}
          {rooms.filter((r) => r.door && r.kind !== 'exit').map((r) => {
            const [x, y, w, h] = r.rect
            const [dx, dy] = r.door!
            const vertical = dx === x || dx === x + w
            const inside = vertical ? dy > y && dy < y + h : true
            if (!inside) return null
            const a = px(vertical ? [dx, dy - 0.9] : [dx - 0.9, dy])
            const c = px(vertical ? [dx, dy + 0.9] : [dx + 0.9, dy])
            return <line key={r.id} x1={a[0]} y1={a[1]} x2={c[0]} y2={c[1]} className="map-door" />
          })}

          {route && route.length > 1 && <polyline points={line(route)} className="map-route" />}
          {current && current.length > 1 && (
            <>
              <polyline points={shortened(current.map(px))} className="map-current-edge" />
              <polyline points={shortened(current.map(px))} className="map-current" />
              <Arrow from={px(current.at(-2)!)} to={px(current.at(-1)!)} />
            </>
          )}

          {!compact && rooms.map((r) => {
            // Lối đi chạy giữa sảnh, nên đặt tên sảnh lệch sang một bên.
            const [rx, ry, rw, rh] = r.rect
            const full = rectOf(r.kind === 'open' ? [rx, ry, rw * 0.42, rh] : r.rect)
            const x0 = Math.max(full.x, 0)
            const y0 = Math.max(full.y, 0)
            const w = Math.min(full.x + full.width, width) - x0
            const h = Math.min(full.y + full.height, height) - y0
            if (!r.name || w < 40 || h < 18 || r.kind === 'exit') return null
            const lines = wrap(r.name, w - 8, fontSize)
            const withCode = r.code && (lines.length + 1) * fontSize * 1.25 < h
            const count = lines.length + (withCode ? 1 : 0)
            if (!lines.length || count * fontSize * 1.2 > h) return null
            const top = y0 + h / 2 - ((count - 1) * fontSize * 1.25) / 2
            const all = withCode ? [r.code!, ...lines] : lines
            return (
              <text key={r.id} fontSize={fontSize} className={`map-label map-label-${r.kind}${r.id === targetId ? ' is-target' : ''}`}>
                {all.map((t, i) => (
                  <tspan key={i} x={x0 + w / 2} y={top + i * fontSize * 1.25} className={withCode && i === 0 ? 'map-code' : undefined}>
                    {t}
                  </tspan>
                ))}
              </text>
            )
          })}

          {!compact && rooms.filter((r) => r.kind === 'exit').map((r) => {
            const [x, y, w] = r.rect
            const a = px([x, map.size[1]])
            const c = px([x + w, map.size[1]])
            const edge = px([x + w / 2, y + 1])
            const out = rotate([0, 1], heading)
            const t: Point = [Math.min(Math.max(edge[0] + out[0] * 40, 36), width - 36), edge[1] + out[1] * 16]
            return (
              <g key={r.id}>
                <line x1={a[0]} y1={a[1]} x2={c[0]} y2={c[1]} className="map-exit" />
                <text x={t[0]} y={t[1]} fontSize={fontSize} className="map-label map-code">
                  {r.name}
                </text>
              </g>
            )
          })}

          {blocked.map((e) => {
            const [x, y] = px([(nodes.get(e.a)!.x + nodes.get(e.b)!.x) / 2, (nodes.get(e.a)!.y + nodes.get(e.b)!.y) / 2])
            return (
              <g key={e.id} transform={`translate(${x} ${y})`} className="map-closed">
                <circle r="11" />
                <line x1="-6" x2="6" y1="0" y2="0" />
              </g>
            )
          })}
          {from && (
            <g transform={`translate(${px(from).join(' ')})`} className="map-from">
              <circle r="9" />
            </g>
          )}
          {user && (
            <g transform={`translate(${px(user.position).join(' ')})`} className={`map-user${user.sure ? '' : ' is-unsure'}`}>
              {user.sure ? <path d="M0,-15 L11,11 L0,5 L-11,11 Z" transform={`rotate(${(-user.yaw * 180) / Math.PI - turned(heading)})`} /> : <circle r="16" />}
            </g>
          )}
          {children?.({ scale, px, metres })}
        </svg>
      )}
    </div>
  )
}

/** Dừng nét vẽ trước đầu mũi tên để không lòi ra ngoài. */
function shortened(points: Point[]) {
  const [ax, ay] = points.at(-2)!
  const [bx, by] = points.at(-1)!
  const length = Math.hypot(bx - ax, by - ay)
  const keep = Math.max(length - 12, 0) / (length || 1)
  return [...points.slice(0, -1), [ax + (bx - ax) * keep, ay + (by - ay) * keep]].map((p) => p.map((n) => n.toFixed(1)).join(',')).join(' ')
}

function Arrow({ from, to }: { from: Point; to: Point }) {
  const angle = (Math.atan2(to[1] - from[1], to[0] - from[0]) * 180) / Math.PI
  return <path d="M-15,-12 L1,0 L-15,12 Z" transform={`translate(${to.join(' ')}) rotate(${angle})`} className="map-arrow" />
}
