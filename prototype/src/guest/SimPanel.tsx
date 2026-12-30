import { ArrowUp, ChevronDown, ChevronUp } from 'lucide-react'
import { useState } from 'react'
import type { Simulator } from '../ar/simulator'
import { QR_PLACES } from '../data/hospital'
import { findRoom } from '../lib/place'

interface Props {
  sim: Simulator
  from: string
  onFrom: (id: string) => void
  onDenied: () => void
  onWalk: (walking: boolean) => void
}

/** Thay cho đôi chân và tình huống ngoài đời. Không thuộc sản phẩm. */
export function SimPanel({ sim, from, onFrom, onDenied, onWalk }: Props) {
  const [open, setOpen] = useState(false)
  const [message, setMessage] = useState('')
  const walkable = sim.phase === 'walk'

  const situations: [string, () => string][] = [
    ['Đi sai đường', () => (sim.takeWrongTurn() ? 'Giữ để đi: người đi sẽ bỏ qua chỗ rẽ tới.' : 'Phía trước không có ngã nào để đi sai.')],
    ['Mất vị trí', () => (sim.loseTracking(), 'Kéo hình sang hai bên để quét lại.')],
    ['Quá tối', () => (sim.goDark(), 'Đi thêm khoảng 5 m là ra chỗ sáng.')],
    ['Đóng lối phía trước', () => (sim.closeAhead() ? '' : 'Đóng nữa thì không còn đường khác.')],
    ['Không còn đường', () => (sim.closeEverything(), '')],
  ]

  return (
    <aside className="sim" aria-label="Điều khiển mô phỏng">
      <div className="sim-head">
        <h2>Điều khiển mô phỏng</h2>
        <p>Không thuộc ứng dụng. Phần này thay cho việc cầm máy đi ngoài đời.</p>
      </div>
      <div className="sim-main">
        <button
          type="button"
          className="btn sim-walk"
          disabled={!walkable}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId)
            onWalk(true)
          }}
          onPointerUp={() => onWalk(false)}
          onPointerCancel={() => onWalk(false)}
          onKeyDown={(e) => (e.key === ' ' || e.key === 'Enter') && onWalk(true)}
          onKeyUp={() => onWalk(false)}
          onBlur={() => onWalk(false)}
          onContextMenu={(e) => e.preventDefault()}
        >
          <ArrowUp size={20} aria-hidden />
          Giữ để đi
        </button>
        <button type="button" className="btn sim-toggle" aria-expanded={open} onClick={() => setOpen(!open)}>
          Tình huống
          {open ? <ChevronDown size={20} aria-hidden /> : <ChevronUp size={20} aria-hidden />}
        </button>
      </div>
      <div className={open ? 'sim-more is-open' : 'sim-more'}>
        <p>Kéo trên hình để nhìn quanh. Trên bàn phím: ↑ để đi, ← → để nhìn.</p>
        <div className="sim-list">
          {situations.map(([name, run]) => (
            <button key={name} type="button" className="btn" disabled={!walkable} onClick={() => setMessage(run())}>
              {name}
            </button>
          ))}
          <button type="button" className="btn" onClick={onDenied}>
            Từ chối camera
          </button>
        </div>
        <p role="status">{message}</p>
        <label>
          Đứng ở
          <select value={from} onChange={(e) => onFrom(e.target.value)}>
            {QR_PLACES.filter((id) => id !== sim.toId && findRoom(sim.map, id)).map((id) => {
              const room = findRoom(sim.map, id)!
              return (
                <option key={id} value={id}>
                  {room.name}, tầng {room.floor}
                </option>
              )
            })}
          </select>
        </label>
        <p>Bệnh viện và số liệu là dữ liệu minh họa.</p>
      </div>
    </aside>
  )
}
