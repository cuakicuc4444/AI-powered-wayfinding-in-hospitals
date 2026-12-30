import { useState } from 'react'
import { FloorMap } from '../components/FloorMap'
import { closureImpact, edgeName } from '../lib/check'
import { endsOf, isPath } from '../lib/edit'
import { closePaths, openPath, useStore } from '../lib/store'
import type { MapEdge } from '../lib/types'
import { clock, FloorTabs, FULL } from './parts'

const REASONS = ['Lau sàn', 'Sửa chữa', 'Di chuyển người bệnh', 'Sự cố']
const DURATIONS: [string, number | 'day' | null][] = [
  ['Đến khi tôi mở lại', null],
  ['30 phút', 30],
  ['2 giờ', 120],
  ['Hết hôm nay', 'day'],
]

function untilTime(length: number | 'day' | null) {
  if (length === null) return undefined
  if (length === 'day') return new Date().setHours(23, 59, 59, 0)
  return Date.now() + length * 60_000
}

export function Closures() {
  const { map, closures, closed } = useStore()
  const [floor, setFloor] = useState(1)
  const [picked, setPicked] = useState<string[]>([])
  const [reason, setReason] = useState(REASONS[0])
  const [duration, setDuration] = useState(0)
  const [message, setMessage] = useState('')

  const edge = (id: string) => map.edges.find((e) => e.id === id)
  const name = (id: string) => (edge(id) ? edgeName(map, edge(id)!) : '')
  const chosen = picked.filter((id) => edge(id) && !closed.has(id))
  const toggle = (id: string) => {
    setMessage('')
    setPicked(chosen.includes(id) ? chosen.filter((x) => x !== id) : [...chosen, id])
  }
  const impact = chosen.length ? closureImpact(map, closed, new Set([...closed, ...chosen])) : null

  const open = (id: string) => setMessage(openPath(id, `Mở lại ${name(id)}`) ? `Đã mở lại ${name(id)}.` : FULL)
  const close = () => {
    const until = untilTime(DURATIONS[duration][1])
    const what = chosen.map(name).join('; ')
    const ok = closePaths(chosen, reason, until, `Đóng ${what}. Lý do: ${reason}. ${until ? `Đến ${clock(until)}` : 'Đến khi mở lại'}`)
    setMessage(ok ? 'Đã đóng. Khách đang đi được đổi đường ngay.' : FULL)
    if (ok) setPicked([])
  }

  const usable = (e: MapEdge) => isPath(e) || e.kind !== 'walk'

  return (
    <main className="work">
      <section className="canvas" aria-label="Bản đồ lối đi">
        <div className="tools">
          <h1>Lối đóng</h1>
          <FloorTabs map={map} floor={floor} onChange={setFloor} />
        </div>
        <FloorMap map={map} floor={floor} closed={closed} label={`Tầng ${floor}. Chọn lối đi cần đóng.`}>
          {({ px }) =>
            map.edges.filter(usable).map((e) => {
              const [a, b] = endsOf(map, e)
              const at = [a, b].find((n) => n.floor === floor)
              if (!at || (isPath(e) && a.floor !== floor)) return null
              const isClosed = closed.has(e.id)
              const state = `${isClosed ? ' is-closed' : ''}${chosen.includes(e.id) ? ' is-picked' : ''}`
              const props = {
                role: 'button',
                tabIndex: 0,
                'aria-pressed': chosen.includes(e.id),
                'aria-label': `${edgeName(map, e)}${isClosed ? ', đang đóng, bấm để mở lại' : ''}`,
                onClick: () => (isClosed ? open(e.id) : toggle(e.id)),
                onKeyDown: (k: React.KeyboardEvent) => {
                  if (k.key !== 'Enter' && k.key !== ' ') return
                  k.preventDefault()
                  if (isClosed) open(e.id)
                  else toggle(e.id)
                },
              }
              if (e.kind !== 'walk') {
                const room = map.rooms.find((r) => r.id === at.roomId)!
                const [x0, y0] = px([room.rect[0], room.rect[1]])
                const [x1, y1] = px([room.rect[0] + room.rect[2], room.rect[1] + room.rect[3]])
                return <rect key={e.id} {...props} x={x0} y={y0} width={x1 - x0} height={y1 - y0} className={`pick-room${state}`} />
              }
              const [x1, y1] = px([a.x, a.y])
              const [x2, y2] = px([b.x, b.y])
              return (
                <g key={e.id} {...props} className={`pick-path${state}`}>
                  <line x1={x1} y1={y1} x2={x2} y2={y2} className="pick-hit" />
                  <line x1={x1} y1={y1} x2={x2} y2={y2} className="pick-line" />
                </g>
              )
            })
          }
        </FloorMap>
      </section>

      <aside className="panel">
        <p role="status" className={message ? 'said' : undefined}>
          {message}
        </p>
        {chosen.length ? (
          <>
            <h2>Đóng {chosen.length === 1 ? 'đoạn này' : `${chosen.length} đoạn này`}</h2>
            <ul className="plain">
              {chosen.map((id) => (
                <li key={id}>{name(id)}</li>
              ))}
            </ul>
            <div className={impact!.lost.length ? 'impact is-bad' : 'impact'}>
              {impact!.lost.length > 0 && (
                <p>
                  <strong>Khách từ cửa chính sẽ không tới được:</strong> {impact!.lost.map((r) => (r.code ? `${r.name} (${r.code})` : `${r.name} tầng ${r.floor}`)).join(', ')}.
                </p>
              )}
              {impact!.longer.length > 0 && (
                <p>
                  Phải đi xa hơn: {impact!.longer.slice(0, 4).map(({ room, by }) => `${room.name} thêm ${Math.round(by / 5) * 5} m`).join(', ')}
                  {impact!.longer.length > 4 && ` và ${impact!.longer.length - 4} nơi khác`}.
                </p>
              )}
              {!impact!.lost.length && !impact!.longer.length && <p>Không ảnh hưởng đường đi từ cửa chính tới nơi nào.</p>}
            </div>
            <label className="field">
              Lý do
              <select value={reason} onChange={(e) => setReason(e.target.value)}>
                {REASONS.map((r) => (
                  <option key={r}>{r}</option>
                ))}
              </select>
            </label>
            <label className="field">
              Đóng trong
              <select value={duration} onChange={(e) => setDuration(Number(e.target.value))}>
                {DURATIONS.map(([text], i) => (
                  <option key={text} value={i}>
                    {text}
                  </option>
                ))}
              </select>
            </label>
            <button type="button" className="btn btn-main btn-stop" onClick={close}>
              Đóng ngay
            </button>
            <button type="button" className="btn" onClick={() => setPicked([])}>
              Bỏ chọn
            </button>
          </>
        ) : (
          <>
            <h2>{closures.length ? 'Đang đóng' : 'Mọi lối đi đang mở'}</h2>
            {closures.length > 0 && (
              <ul className="rows">
                {closures.map((c) => (
                  <li key={c.edge}>
                    <p>
                      <strong>{name(c.edge)}</strong>
                      {c.reason}. {c.until ? `Tự mở lúc ${clock(c.until)}` : `Đóng từ ${clock(c.at)}, đến khi mở lại`}.
                    </p>
                    <button type="button" className="btn" onClick={() => open(c.edge)}>
                      Mở lại
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <p className="hint">Bấm vào lối đi, thang máy hoặc thang bộ trên bản đồ để đóng. Có hiệu lực ngay, không cần phát hành bản mới.</p>
          </>
        )}
      </aside>
    </main>
  )
}
