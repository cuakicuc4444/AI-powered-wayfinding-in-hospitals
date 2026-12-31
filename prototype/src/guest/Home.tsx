import { ChevronRight, MapPin, Search, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { APP_NAME } from '../data/hospital'
import { recall, remember } from '../lib/location'
import { findRoom, whereIs } from '../lib/place'
import { findRoute, roundMetres } from '../lib/route'
import { searchRooms } from '../lib/search'
import { useStore } from '../lib/store'
import type { Room } from '../lib/types'

const AMENITIES = ['Nhà vệ sinh', 'Nhà thuốc', 'Thu viện phí', 'Căng tin', 'Quầy hướng dẫn', 'Cửa chính']

export function Home() {
  const [params, setParams] = useSearchParams()
  const { map, closed } = useStore()
  const input = useRef<HTMLInputElement>(null)
  const query = params.get('tim') ?? ''
  const here = findRoom(map, params.get('tai'))
  const badCode = params.has('tai') && !here
  const [last] = useState(() => findRoom(map, recall()?.roomId))

  // Mã QR mở trang kèm `tai`. Nơi vừa xác nhận tay đã được lưu sẵn nên giữ nguyên nguồn của nó.
  useEffect(() => {
    if (here && recall()?.roomId !== here.id) remember({ roomId: here.id, floor: here.floor, source: 'qr', at: Date.now() })
  }, [here?.id])
  const results = searchRooms(map.rooms, query).filter((r) => r.id !== here?.id)
  const places = map.rooms.filter((r) => r.kind === 'dest' && r.id !== here?.id)

  const metres = (room: Room) => {
    const result = here && findRoute(map, here.id, room.id, closed)
    return result?.ok ? result.route.length : undefined
  }
  const search = (text: string) => {
    const next = new URLSearchParams(params)
    if (text) next.set('tim', text)
    else next.delete('tim')
    setParams(next, { replace: true })
  }
  const link = (id: string) => `/noi/${id}${here ? `?tai=${here.id}` : ''}`

  const item = (room: Room) => {
    const far = metres(room)
    return (
      <li key={room.id}>
        <Link to={link(room.id)}>
          <span>
            <strong>{room.name}</strong>
            {whereIs(map, room)}
            {far !== undefined && `, cách ${roundMetres(far)} m`}
          </span>
          <ChevronRight size={20} aria-hidden />
        </Link>
      </li>
    )
  }

  return (
    <main className="page">
      <p className="app-name">{APP_NAME}</p>
      {here && (
        <p className="here">
          <MapPin size={20} aria-hidden />
          <span>
            Bạn đang ở <strong>{here.name}</strong>, tầng {here.floor}
          </span>
        </p>
      )}
      {!here && (
        <p className="here">
          <MapPin size={20} aria-hidden />
          <span>
            {last ? (
              <>
                Lần trước bạn ở gần <strong>{last.name}</strong>, tầng {last.floor}. <Link to={`/?tai=${last.id}`}>Tôi vẫn ở đó</Link> hoặc{' '}
                <Link to="/vi-tri">chọn chỗ khác</Link>.
              </>
            ) : (
              <Link to="/vi-tri">Cho biết bạn đang ở đâu</Link>
            )}
          </span>
        </p>
      )}
      {badCode && <p className="here">Mã QR này không có trong bản đồ. Bạn vẫn tìm được nơi đến, camera sẽ xác định vị trí sau.</p>}
      <h1>Bạn cần đến đâu?</h1>
      <div className="search">
        <Search size={22} aria-hidden />
        <input
          ref={input}
          type="text"
          inputMode="search"
          enterKeyHint="search"
          autoComplete="off"
          aria-label="Tên khoa, phòng hoặc số phòng"
          placeholder="Tên hoặc số phòng"
          value={query}
          onChange={(e) => search(e.target.value)}
        />
        {query && (
          <button
            type="button"
            aria-label="Xóa chữ đã gõ"
            onClick={() => {
              search('')
              input.current?.focus()
            }}
          >
            <X size={22} aria-hidden />
          </button>
        )}
      </div>

      <p className="visually-hidden" role="status">
        {query && `${results.length} kết quả`}
      </p>

      {query ? (
        results.length ? (
          <ul className="places">{(here ? [...results].sort((a, b) => Number(a.name !== results[0].name) - Number(b.name !== results[0].name) || (metres(a) ?? 0) - (metres(b) ?? 0)) : results).map(item)}</ul>
        ) : (
          <div className="none">
            <p>
              Không có nơi nào tên “{query}”. Thử số phòng in trên giấy khám, hoặc hỏi quầy hướng dẫn.
            </p>
            <Link className="btn" to={link('huong-dan')}>
              Đến quầy hướng dẫn
            </Link>
          </div>
        )
      ) : (
        <>
          <ul className="amenities" aria-label="Hay tìm">
            {AMENITIES.filter((name) => name !== here?.name).map((name) => {
              const found = map.rooms.filter((r) => r.name === name)
              return (
                <li key={name}>
                  {found.length === 1 ? (
                    <Link className="btn" to={link(found[0].id)}>
                      {name}
                    </Link>
                  ) : (
                    <button type="button" className="btn" onClick={() => search(name)}>
                      {name}
                    </button>
                  )}
                </li>
              )
            })}
          </ul>
          {map.floors.map(({ level, name }) => (
            <section key={level}>
              <h2>{name}</h2>
              <ul className="places">{places.filter((r) => r.floor === level).map(item)}</ul>
            </section>
          ))}
        </>
      )}
      <p className="note">
        Bản thử. Bệnh viện và số liệu là dữ liệu minh họa. <Link to="/quan-tri">Mở trang quản trị</Link>
      </p>
    </main>
  )
}
