import { MousePointer2, Redo2, Route as RouteIcon, Square, Undo2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { FloorMap, type View } from '../components/FloorMap'
import { checkMap, compareMaps, edgeName } from '../lib/check'
import {
  addPath,
  addRoom,
  doorSide,
  endsOf,
  isFixed,
  isJunction,
  isPath,
  nearestWall,
  needsDoor,
  pathsOn,
  removePath,
  removeRoom,
  renamePath,
  reshapeRoom,
  setDoor,
  setLandmark,
  snap,
  snapToPath,
  straighten,
  updateRoom,
  wallPoint,
  type Side,
} from '../lib/edit'
import { saveDraft, useStore } from '../lib/store'
import type { MapData, Point, Room, RoomKind } from '../lib/types'
import { Field, FloorTabs, FULL } from './parts'

type Tool = 'select' | 'room' | 'path'
type Rect = Room['rect']
/** Đang kéo: `rect` hoặc `line` là hình xem trước. */
interface Drag {
  kind: 'move' | 'corner' | 'door' | 'room' | 'path'
  id?: string
  start: Point
  rect?: Rect
  anchor?: Point
  line?: [Point, Point]
  door?: Point
}

const KINDS: Partial<Record<RoomKind, string>> = { dest: 'Phòng, khoa', wc: 'Nhà vệ sinh', desk: 'Quầy', staff: 'Khu nhân viên, khách không vào' }
const SIDES: Record<Side, string> = { bac: 'Phía trên', nam: 'Phía dưới', tay: 'Bên trái', dong: 'Bên phải' }
const TOOLS: [Tool, string, typeof Square, string][] = [
  ['select', 'Chọn', MousePointer2, 'Bấm vào phòng, lối đi hoặc ngã rẽ để sửa. Kéo phòng để dời.'],
  ['room', 'Vẽ phòng', Square, 'Kéo trên bản đồ để vẽ một phòng chữ nhật.'],
  ['path', 'Vẽ lối đi', RouteIcon, 'Kéo từ lối đi có sẵn. Lối đi chỉ nằm ngang hoặc dọc.'],
]
const MIN = 2

const boxOf = ([ax, ay]: Point, [bx, by]: Point): Rect => [Math.min(ax, bx), Math.min(ay, by), Math.abs(ax - bx), Math.abs(ay - by)]
const corners = ([x, y, w, h]: Rect): Point[] => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]

export function Editor() {
  const { map: live, draft, plans, live: liveId } = useStore()
  const [params] = useSearchParams()
  const map = draft ?? live
  const [floor, setFloor] = useState(Number(params.get('tang')) || 1)
  const [pick, setPick] = useState<string | null>(params.get('chon'))
  const [tool, setTool] = useState<Tool>('select')
  const [drag, setDrag] = useState<Drag | null>(null)
  const [showPlan, setShowPlan] = useState(true)
  const [message, setMessage] = useState('')
  const past = useRef<(MapData | null)[]>([])
  const future = useRef<(MapData | null)[]>([])
  const view = useRef<View | null>(null)

  const write = (next: MapData | null) => {
    const ok = saveDraft(next)
    setMessage(ok ? '' : FULL)
    return ok
  }
  const commit = (next: MapData) => {
    if (JSON.stringify(next) === JSON.stringify(map)) return
    const before = draft
    if (!write(next)) return
    past.current.push(before)
    future.current = []
  }
  const step = (from: typeof past, to: typeof past) => {
    if (!from.current.length) return
    to.current.push(draft)
    write(from.current.pop()!)
  }
  const undo = () => step(past, future)
  const redo = () => step(future, past)

  const [type, id] = pick ? [pick.slice(0, pick.indexOf(':')), pick.slice(pick.indexOf(':') + 1)] : []
  const room = type === 'phong' ? map.rooms.find((r) => r.id === id) : undefined
  const edge = type === 'loi' ? map.edges.find((e) => e.id === id) : undefined
  const node = type === 'nga' ? map.nodes.find((n) => n.id === id) : undefined

  const remove = () => {
    if (room && !isFixed(room)) commit(removeRoom(map, room.id))
    else if (edge && isPath(edge)) commit(removePath(map, edge.id))
    else return
    setPick(null)
  }

  const keys = useRef({ undo, redo, remove })
  keys.current = { undo, redo, remove }
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (/^(INPUT|SELECT|TEXTAREA)$/.test((e.target as HTMLElement).tagName)) return
      const key = e.key.toLowerCase()
      if ((e.ctrlKey || e.metaKey) && (key === 'z' || key === 'y')) {
        e.preventDefault()
        if (key === 'y' || e.shiftKey) keys.current.redo()
        else keys.current.undo()
      } else if (e.key === 'Delete') keys.current.remove()
      else if (e.key === 'Escape') {
        setDrag(null)
        setPick(null)
        setTool('select')
      }
    }
    addEventListener('keydown', down)
    return () => removeEventListener('keydown', down)
  }, [])

  const at = (e: { clientX: number; clientY: number }) => view.current!.metres(e.clientX, e.clientY)
  const inside = ([x, y, w, h]: Rect): Rect => [Math.min(Math.max(x, 0), map.size[0] - w), Math.min(Math.max(y, 0), map.size[1] - h), w, h]

  const begin = (e: React.PointerEvent, next: Drag) => {
    if (e.button !== 0) return
    e.stopPropagation()
    setDrag(next)
  }
  const onMove = (e: PointerEvent) => {
    if (!drag) return
    const [x, y] = at(e)
    if (drag.kind === 'path') return setDrag({ ...drag, line: straighten(map, floor, drag.start, [x, y]) })
    if (drag.kind === 'room' || drag.kind === 'corner') {
      const to: Point = [Math.min(Math.max(snap(x), 0), map.size[0]), Math.min(Math.max(snap(y), 0), map.size[1])]
      return setDrag({ ...drag, rect: boxOf(drag.anchor!, to) })
    }
    const target = map.rooms.find((r) => r.id === drag.id)!
    if (drag.kind === 'door') return setDrag({ ...drag, door: nearestWall(target.rect, [x, y]) })
    // Tay run vài điểm ảnh khi bấm chọn thì chưa tính là kéo.
    if (!drag.rect && Math.hypot(x - drag.start[0], y - drag.start[1]) * view.current!.scale < 5) return
    const [rx, ry, w, h] = target.rect
    setDrag({ ...drag, rect: inside([snap(rx + x - drag.start[0]), snap(ry + y - drag.start[1]), w, h]) })
  }
  const onUp = () => {
    if (!drag) return
    setDrag(null)
    if (drag.kind === 'door') return drag.door && commit(setDoor(map, drag.id!, drag.door))
    if (drag.kind === 'move') return drag.rect && commit(reshapeRoom(map, drag.id!, drag.rect))
    if (drag.kind === 'path') {
      if (!drag.line) return
      const [a, b] = drag.line
      if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 1) return setMessage('Lối đi quá ngắn. Hãy kéo dài hơn 1 m.')
      return commit(addPath(map, floor, a, b))
    }
    if (!drag.rect) return
    if (drag.rect[2] < MIN || drag.rect[3] < MIN) return setMessage(`Phòng phải rộng ít nhất ${MIN} m mỗi chiều.`)
    if (drag.kind === 'corner') return commit(reshapeRoom(map, drag.id!, drag.rect))
    const made = addRoom(map, floor, drag.rect)
    commit(made.map)
    setPick(`phong:${made.id}`)
    setTool('select')
  }

  // Nghe trên cả cửa sổ để kéo ra ngoài bản đồ vẫn không bị đứt.
  const pointer = useRef({ onMove, onUp })
  pointer.current = { onMove, onUp }
  const dragging = drag !== null
  useEffect(() => {
    if (!dragging) return
    const move = (e: PointerEvent) => pointer.current.onMove(e)
    const up = () => pointer.current.onUp()
    const cancel = () => setDrag(null)
    addEventListener('pointermove', move)
    addEventListener('pointerup', up)
    addEventListener('pointercancel', cancel)
    return () => {
      removeEventListener('pointermove', move)
      removeEventListener('pointerup', up)
      removeEventListener('pointercancel', cancel)
    }
  }, [dragging])

  const changes = draft ? compareMaps(live, draft).length : 0
  const issues = pick ? checkMap(map).filter((i) => i.pick === pick) : []
  const plan = plans[floor]
  const roomsHere = map.rooms.filter((r) => r.floor === floor && r.kind !== 'open' && r.kind !== 'void')

  return (
    <main className="work">
      <section className="canvas" aria-label="Bản đồ đang sửa">
        <div className="tools">
          <h1>Sửa bản đồ</h1>
          <FloorTabs
            map={map}
            floor={floor}
            onChange={(f) => {
              setFloor(f)
              setPick(null)
            }}
          />
          <div className="tool-set" role="group" aria-label="Công cụ">
            {TOOLS.map(([key, text, Icon]) => (
              <button
                key={key}
                type="button"
                className="btn"
                aria-pressed={tool === key}
                onClick={() => {
                  setTool(key)
                  setPick(null)
                  setMessage('')
                }}
              >
                <Icon size={18} aria-hidden />
                {text}
              </button>
            ))}
          </div>
          <div className="tool-set">
            <button type="button" className="btn" disabled={!past.current.length} onClick={undo}>
              <Undo2 size={18} aria-hidden />
              Hoàn tác
            </button>
            <button type="button" className="btn" disabled={!future.current.length} onClick={redo} aria-label="Làm lại">
              <Redo2 size={18} aria-hidden />
            </button>
          </div>
        </div>

        <FloorMap map={map} floor={floor} plan={showPlan ? plan : undefined} label={`Bản đồ tầng ${floor} đang sửa`}>
          {(v) => {
            view.current = v
            const { px, scale } = v
            const box = (r: Rect) => {
              const [x, y] = px([r[0], r[1]])
              return { x, y, width: r[2] * scale, height: r[3] * scale }
            }
            const line = (a: Point, b: Point) => ({ x1: px(a)[0], y1: px(a)[1], x2: px(b)[0], y2: px(b)[1] })
            const door = drag?.door ?? room?.door
            const shown = drag?.rect ?? room?.rect
            return (
              <g
                className={`edit tool-${tool}`}
                // Ghi chữ đang gõ dở trước khi chuyển sang thứ khác.
                onPointerDownCapture={() => (document.activeElement as HTMLElement | null)?.blur()}
              >
                <rect
                  {...box([-20, -20, map.size[0] + 40, map.size[1] + 40])}
                  fill="transparent"
                  onPointerDown={(e) => {
                    const p = at(e)
                    if (tool === 'select') return setPick(null)
                    if (tool === 'path') return begin(e, { kind: 'path', start: snapToPath(map, floor, p) })
                    begin(e, { kind: 'room', start: p, anchor: [snap(p[0]), snap(p[1])] })
                  }}
                />
                {tool === 'select' &&
                  roomsHere.map((r) => (
                    <rect
                      key={r.id}
                      {...box(r.rect)}
                      fill="transparent"
                      className={isFixed(r) ? 'edit-room is-fixed' : 'edit-room'}
                      onPointerDown={(e) => {
                        setPick(`phong:${r.id}`)
                        setMessage('')
                        if (isFixed(r)) e.stopPropagation()
                        else begin(e, { kind: 'move', id: r.id, start: at(e) })
                      }}
                    />
                  ))}
                {pathsOn(map, floor).map((e) => {
                  const [a, b] = endsOf(map, e)
                  const l = line([a.x, a.y], [b.x, b.y])
                  return (
                    <g key={e.id} className={`pick-path${pick === `loi:${e.id}` ? ' is-picked' : ''}`} pointerEvents={tool === 'select' ? undefined : 'none'} onPointerDown={() => setPick(`loi:${e.id}`)}>
                      <line {...l} className="pick-hit" />
                      <line {...l} className="pick-line" />
                    </g>
                  )
                })}
                {map.nodes
                  .filter((n) => n.floor === floor && isJunction(map, n))
                  .map((n) => {
                    const [x, y] = px([n.x, n.y])
                    return (
                      <g key={n.id} className={`edit-node${pick === `nga:${n.id}` ? ' is-picked' : ''}${n.landmark ? '' : ' is-blank'}`} pointerEvents={tool === 'select' ? undefined : 'none'} onPointerDown={() => setPick(`nga:${n.id}`)}>
                        <circle cx={x} cy={y} r="14" fill="transparent" />
                        <circle cx={x} cy={y} r="7" />
                      </g>
                    )
                  })}
                {shown && <rect {...box(shown)} className="edit-box" />}
                {drag?.line && <line {...line(...drag.line)} className="edit-new" />}
                {drag?.rect && drag.kind !== 'move' && (
                  <text x={box(drag.rect).x + box(drag.rect).width / 2} y={box(drag.rect).y + box(drag.rect).height / 2} className="map-label map-code" fontSize={16}>
                    {drag.rect[2]} × {drag.rect[3]} m
                  </text>
                )}
                {room &&
                  !isFixed(room) &&
                  !drag &&
                  corners(room.rect).map((c, i) => {
                    const [x, y] = px(c)
                    return (
                      <g key={i} className={`edit-corner corner-${i % 2}`} onPointerDown={(e) => begin(e, { kind: 'corner', id: room.id, start: c, anchor: corners(room.rect)[(i + 2) % 4] })}>
                        <rect x={x - 14} y={y - 14} width="28" height="28" fill="transparent" />
                        <rect x={x - 6} y={y - 6} width="12" height="12" />
                      </g>
                    )
                  })}
                {room && door && !isFixed(room) && (!drag || drag.kind === 'door') && (
                  <g className="edit-door" onPointerDown={(e) => begin(e, { kind: 'door', id: room.id, start: door })}>
                    <circle cx={px(door)[0]} cy={px(door)[1]} r="16" fill="transparent" />
                    <circle cx={px(door)[0]} cy={px(door)[1]} r="9" />
                  </g>
                )}
              </g>
            )
          }}
        </FloorMap>
        <p className="canvas-foot">{TOOLS.find(([key]) => key === tool)![3]}</p>
      </section>

      <aside className="panel">
        <p role="status" className={message ? 'said is-bad' : undefined}>
          {message}
        </p>
        {issues.map((i, n) => (
          <p key={n} className={i.level === 'error' ? 'blocked' : 'advice'}>
            {i.text}
          </p>
        ))}

        {room ? (
          <RoomForm key={room.id} map={map} room={room} commit={commit} remove={remove} />
        ) : edge ? (
          <>
            <h2>{edgeName(map, edge)}</h2>
            <p>Dài {edge.length} m.</p>
            {isPath(edge) && (
              <>
                <Field label="Tên lối đi" value={edge.corridor ?? ''} hint="Hiện ở trang Lối đóng, khách không thấy." onSave={(v) => commit(renamePath(map, edge.id, v || 'Lối đi'))} />
                <button type="button" className="btn btn-danger" onClick={remove}>
                  Xóa đoạn này
                </button>
              </>
            )}
          </>
        ) : node ? (
          <>
            <h2>Ngã rẽ</h2>
            <Field
              key={node.id}
              label="Mốc khách nhìn thấy ở đây"
              value={node.landmark ?? ''}
              hint={`Khách sẽ đọc: "Rẽ phải, ở ${node.landmark || 'quầy Tiếp nhận'}". Chọn thứ to, đứng yên và dễ thấy.`}
              onSave={(v) => commit(setLandmark(map, node.id, v))}
            />
          </>
        ) : (
          <>
            <h2>{draft ? `Bản nháp, ${changes} thay đổi` : `Đang xem bản ${liveId}`}</h2>
            <p>{draft ? 'Khách chưa thấy các thay đổi này.' : 'Sửa bất cứ thứ gì sẽ tạo một bản nháp. Khách không thấy cho đến khi bạn phát hành.'}</p>
            {draft && (
              <Link className="btn btn-main" to="/quan-tri/phat-hanh">
                Kiểm tra và phát hành
              </Link>
            )}
            {plan && (
              <label className="check">
                <input type="checkbox" checked={showPlan} onChange={(e) => setShowPlan(e.target.checked)} />
                Hiện ảnh mặt bằng bên dưới
              </label>
            )}
            <h2>Phòng ở tầng {floor}</h2>
            <ul className="rooms">
              {roomsHere.map((r) => (
                <li key={r.id}>
                  <button type="button" onClick={() => setPick(`phong:${r.id}`)}>
                    <span>{r.code}</span>
                    {r.name || (r.kind === 'staff' ? 'Khu nhân viên' : 'Chưa đặt tên')}
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
        {pick && (
          <button type="button" className="btn" onClick={() => setPick(null)}>
            Xong
          </button>
        )}
      </aside>
    </main>
  )
}

function RoomForm({ map, room, commit, remove }: { map: MapData; room: Room; commit: (map: MapData) => void; remove: () => void }) {
  const [x, y, w, h] = room.rect
  const side = doorSide(room)
  const along = !room.door || !side ? 0 : side === 'bac' || side === 'nam' ? room.door[0] - x : room.door[1] - y
  const change = (c: Parameters<typeof updateRoom>[2]) => commit(updateRoom(map, room.id, c))
  const shape = (i: number) => (v: string) => {
    const n = snap(Number(v.replace(',', '.')))
    if (!Number.isFinite(n) || (i > 1 && n < MIN)) return
    commit(reshapeRoom(map, room.id, room.rect.map((old, k) => (k === i ? n : old)) as unknown as Rect))
  }

  return (
    <>
      <h2>{room.name || (room.kind === 'staff' ? 'Khu nhân viên' : 'Phòng mới')}</h2>
      <Field label="Tên" value={room.name} autoFocus={!room.name && room.kind === 'dest'} onSave={(name) => change({ name })} />
      {needsDoor(room) && <Field label="Số phòng" value={room.code ?? ''} onSave={(code) => change({ code })} />}
      {!isFixed(room) && KINDS[room.kind] && (
        <label className="field">
          Loại
          <select value={room.kind} onChange={(e) => change({ kind: e.target.value as RoomKind })}>
            {Object.entries(KINDS).map(([kind, text]) => (
              <option key={kind} value={kind}>
                {text}
              </option>
            ))}
          </select>
        </label>
      )}
      {room.kind !== 'staff' && (
        <>
          <Field label="Từ khách hay gõ khi tìm" value={(room.aliases ?? []).join(', ')} hint="Cách nhau bằng dấu phẩy, ví dụ: lấy máu, thử máu." onSave={(v) => change({ aliases: v.split(',').map((s) => s.trim()).filter(Boolean) })} />
          <Field label="Cách gọi trong chỉ dẫn" value={room.ref} hint={`Khách sẽ đọc: "Rẽ phải, ở ${room.ref}".`} onSave={(ref) => change({ ref })} />
        </>
      )}
      {isFixed(room) ? (
        <p className="hint">Thang và cửa chính nối các tầng với nhau nên bản này chưa cho dời hoặc xóa.</p>
      ) : (
        <>
          {needsDoor(room) && (
            <div className="pair">
              <label className="field">
                Cửa ở
                <select value={side ?? ''} onChange={(e) => commit(setDoor(map, room.id, wallPoint(room.rect, e.target.value as Side, (e.target.value === 'bac' || e.target.value === 'nam' ? w : h) / 2)))}>
                  {!side && <option value="">Chưa có cửa</option>}
                  {Object.entries(SIDES).map(([key, text]) => (
                    <option key={key} value={key}>
                      {text}
                    </option>
                  ))}
                </select>
              </label>
              {side && <Field type="number" label="Cách góc (m)" value={String(along)} onSave={(v) => commit(setDoor(map, room.id, wallPoint(room.rect, side, Number(v) || 0)))} />}
            </div>
          )}
          <div className="pair">
            <Field type="number" label="Từ trái (m)" value={String(x)} onSave={shape(0)} />
            <Field type="number" label="Từ trên (m)" value={String(y)} onSave={shape(1)} />
            <Field type="number" label="Ngang (m)" value={String(w)} onSave={shape(2)} />
            <Field type="number" label="Dọc (m)" value={String(h)} onSave={shape(3)} />
          </div>
          <button type="button" className="btn btn-danger" onClick={remove}>
            Xóa phòng này
          </button>
        </>
      )}
    </>
  )
}
