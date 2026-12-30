import { ArrowLeft } from 'lucide-react'
import { Link, Navigate, useSearchParams } from 'react-router-dom'
import { FloorMap } from '../components/FloorMap'
import { GuideIcon } from '../components/GuideIcon'
import { findRoom } from '../lib/place'
import { findRoute } from '../lib/route'
import { useStore } from '../lib/store'

const reasons: Record<string, { title: string; text: string }> = {
  'tu-choi': { title: 'Camera đang tắt', text: 'Bạn vẫn đi được bằng bản đồ và các bước dưới đây. Muốn thấy mũi tên trên hình, hãy cho phép camera trong cài đặt trình duyệt rồi bật lại.' },
  'khong-ho-tro': { title: 'Máy này chưa hiện được mũi tên trên hình', text: 'Bạn đi theo bản đồ và các bước dưới đây nhé.' },
}

/** Đường lui khi không dùng camera: đọc được trọn đường đi mà không cần định vị. */
export function Steps() {
  const [params, setParams] = useSearchParams()
  const { map, closed } = useStore()
  const to = findRoom(map, params.get('den'))
  if (!to) return <Navigate to="/" replace />
  const from = findRoom(map, params.get('tai'))
  const reason = reasons[params.get('vi') ?? '']
  const result = from && findRoute(map, from.id, to.id, closed)

  return (
    <main className="page steps-page">
      <Link className="back" to={`/noi/${to.id}${from ? `?tai=${from.id}` : ''}`}>
        <ArrowLeft size={20} aria-hidden />
        {to.name}
      </Link>
      <h1>Các bước đến {to.name}</h1>
      {reason && (
        <section className="notice">
          <h2>{reason.title}</h2>
          <p>{reason.text}</p>
          {params.get('vi') === 'tu-choi' && (
            <Link className="btn" to={`/di?${from ? `tai=${from.id}&` : ''}den=${to.id}`}>
              Bật camera
            </Link>
          )}
        </section>
      )}
      <label className="field">
        Bạn đang ở gần
        <select value={from?.id ?? ''} onChange={(e) => setParams({ tai: e.target.value, den: to.id }, { replace: true })}>
          <option value="" disabled>
            Chọn nơi bạn nhìn thấy
          </option>
          {map.floors.map((f) => (
            <optgroup key={f.level} label={f.name}>
              {map.rooms
                .filter((r) => r.floor === f.level && r.door && r.id !== to.id)
                .map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.code ? `${r.code} ${r.name}` : r.name}
                  </option>
                ))}
            </optgroup>
          ))}
        </select>
      </label>
      {result?.ok &&
        result.route.legs.map((leg, i) => {
          const points = leg.map((n) => [n.x, n.y] as const)
          return (
            <section key={i}>
              <h2>Tầng {leg[0].floor}</h2>
              <div className="steps-map">
                <FloorMap map={map} closed={closed} floor={leg[0].floor} route={points} from={points[0]} targetId={leg.at(-1)!.roomId} label={`Đường đi trên tầng ${leg[0].floor}`} />
              </div>
              <ol className="steps">
                {result.route.steps
                  .filter((s) => s.leg === i)
                  .map((s, n) => (
                    <li key={n}>
                      <span className="steps-icon">
                        <GuideIcon icon={s.kind === 'lift' || s.kind === 'stairs' || s.kind === 'arrive' ? s.kind : s.turn} floor={s.toFloor} />
                      </span>
                      <p>
                        <strong>{s.title}</strong>
                        {s.detail}
                      </p>
                    </li>
                  ))}
              </ol>
            </section>
          )
        })}
      {result && !result.ok && <p>{result.reason === 'same-place' ? 'Bạn đang ở đúng nơi này rồi.' : 'Chưa có đường đi tới đây. Hãy hỏi quầy hướng dẫn ở sảnh chính.'}</p>}
    </main>
  )
}
