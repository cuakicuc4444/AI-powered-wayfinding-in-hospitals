import { ArrowLeft } from 'lucide-react'
import { Link, Navigate, useParams, useSearchParams } from 'react-router-dom'
import { FloorMap } from '../components/FloorMap'
import { findRoom, minutes, whereIs } from '../lib/place'
import { findRoute, roundMetres } from '../lib/route'
import { useStore } from '../lib/store'

export function Place() {
  const { id } = useParams()
  const [params] = useSearchParams()
  const { map, closed } = useStore()
  const room = findRoom(map, id)
  const here = findRoom(map, params.get('tai'))
  if (!room) return <Navigate to="/" replace />

  const result = here && findRoute(map, here.id, room.id, closed)
  const route = result?.ok ? result.route : undefined
  const same = here?.id === room.id
  const query = `${here ? `tai=${here.id}&` : ''}den=${room.id}`
  const leg = route?.legs.at(-1)?.map((n) => [n.x, n.y] as const)

  return (
    <main className="page place">
      <Link className="back" to={here ? `/?tai=${here.id}` : '/'}>
        <ArrowLeft size={20} aria-hidden />
        Tìm nơi khác
      </Link>
      <div>
        <h1>{room.name}</h1>
        <p>{whereIs(map, room)}</p>
      </div>
      <div className="place-map">
        <FloorMap map={map} closed={closed} floor={room.floor} targetId={room.id} route={leg} from={leg?.[0]} label={`${room.name} trên bản đồ tầng ${room.floor}`} />
      </div>
      {route && (
        <p>
          Từ {here!.name}: đi bộ {roundMetres(route.length)} m, khoảng {minutes(route.seconds)}
          {route.floorChanges > 0 && (route.usesStairs ? ', có đi thang bộ' : ', có đi thang máy')}.
        </p>
      )}
      {result && !result.ok && !same && <p>Hiện chưa có đường từ {here!.name} tới đây vì có lối đang đóng. Hãy hỏi quầy hướng dẫn ở sảnh chính.</p>}
      {!here && (
        <p>
          <Link to="/vi-tri">Cho biết bạn đang ở đâu</Link> để thấy quãng đường từ chỗ bạn.
        </p>
      )}
      {same ? (
        <p>Bạn đang ở đúng nơi này rồi.</p>
      ) : (
        <div className="place-actions">
          <Link className="btn btn-main" to={`/di?${query}`}>
            Bắt đầu
          </Link>
          <Link className="btn" to={`/cac-buoc?${query}`}>
            Xem các bước
          </Link>
        </div>
      )}
    </main>
  )
}
