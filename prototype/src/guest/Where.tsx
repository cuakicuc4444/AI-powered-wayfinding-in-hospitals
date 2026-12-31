import { ArrowLeft, ChevronRight, Search } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { confirm, conflicts, nowhere, observe, recall, reject, remember, type Source } from '../lib/location'
import { findRoom, nearest, whereIs } from '../lib/place'
import { searchRooms } from '../lib/search'
import { useStore } from '../lib/store'
import type { Room } from '../lib/types'

/** Hỏi người dùng đang đứng đâu khi không có mã QR: số phòng, biển khoa, hoặc chọn tầng. */
export function Where() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const { map } = useStore()
  const [query, setQuery] = useState('')
  const [floor, setFloor] = useState<number | null>(null)
  const [state, setState] = useState(() => ({ ...nowhere, known: recall() }))

  const to = findRoom(map, params.get('den'))
  const places = map.rooms.filter((r) => r.door && r.name)
  const results = query ? searchRooms(map.rooms, query) : floor === null ? [] : places.filter((r) => r.floor === floor)

  const pick = (room: Room, source: Source) => setState((s) => observe(s, { roomId: room.id, floor: room.floor, source, at: Date.now() }))
  const yes = () => {
    const { known } = confirm(state, Date.now())
    remember(known)
    navigate(to ? `/di?tai=${known!.roomId}&den=${to.id}` : `/?tai=${known!.roomId}`, { replace: true })
  }

  const asking = state.asking && findRoom(map, state.asking.roomId)

  if (asking) {
    const near = asking.code ? undefined : nearest(map, asking.floor, asking.door!, asking.id)
    return (
      <main className="page ask">
        <button type="button" className="back" onClick={() => setState(reject)}>
          <ArrowLeft size={20} aria-hidden />
          Chọn lại
        </button>
        <div className="ask-body">
          <h1>Bạn đang ở tầng {asking.floor}?</h1>
          <p>
            Gần {asking.name}
            {asking.code ? `, phòng ${asking.code}` : near ? `, cạnh ${near.name}` : ''}.
          </p>
          {conflicts(state) && (
            <p className="notice">
              Trước đó bạn ở tầng {state.known!.floor}. Nhìn biển tầng ở thang máy hoặc cầu thang rồi trả lời.
            </p>
          )}
        </div>
        <button type="button" className="btn btn-main" onClick={yes}>
          Đúng, tôi ở tầng {asking.floor}
        </button>
        <button type="button" className="btn" onClick={() => setState(reject)}>
          Không phải
        </button>
      </main>
    )
  }

  return (
    <main className="page">
      <Link className="back" to={to ? `/noi/${to.id}` : '/'}>
        <ArrowLeft size={20} aria-hidden />
        {to ? to.name : 'Tìm nơi đến'}
      </Link>
      <h1>Bạn đang ở đâu?</h1>
      <p>Gõ số phòng hoặc biển khoa bạn nhìn thấy gần nhất.</p>
      <div className="search">
        <Search size={22} aria-hidden />
        <input type="text" inputMode="search" autoComplete="off" aria-label="Số phòng hoặc biển khoa gần bạn" placeholder="Số phòng, tên khoa" value={query} onChange={(e) => setQuery(e.target.value)} />
      </div>
      {!query && (
        <section>
          <h2>Không thấy biển nào? Chọn tầng</h2>
          <ul className="amenities">
            {map.floors.map((f) => (
              <li key={f.level}>
                <button type="button" className={floor === f.level ? 'btn btn-main' : 'btn'} aria-pressed={floor === f.level} onClick={() => setFloor(f.level)}>
                  {f.name}
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
      <p className="visually-hidden" role="status">
        {query && `${results.length} kết quả`}
      </p>
      {query && !results.length && <p>Không có nơi nào tên “{query}”. Thử chọn tầng, hoặc hỏi nhân viên.</p>}
      <ul className="places">
        {results.map((room) => (
          <li key={room.id}>
            <button type="button" onClick={() => pick(room, query ? 'room' : 'manual')}>
              <span>
                <strong>{room.name}</strong>
                {whereIs(map, room)}
              </span>
              <ChevronRight size={20} aria-hidden />
            </button>
          </li>
        ))}
      </ul>
    </main>
  )
}
