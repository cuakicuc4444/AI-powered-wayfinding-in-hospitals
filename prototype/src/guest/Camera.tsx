import { ArrowLeft, ArrowRight, Camera as CameraIcon, Maximize2, Minimize2, MoonStar, Route as RouteIcon, ScanLine, X } from 'lucide-react'
import { useEffect, useMemo, useReducer, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import type { CorridorScene } from '../ar/scene'
import { Simulator } from '../ar/simulator'
import { FloorMap } from '../components/FloorMap'
import { GuideIcon } from '../components/GuideIcon'
import { closedOn } from '../lib/check'
import { remember } from '../lib/location'
import { findRoom, nearest, whereIs } from '../lib/place'
import { roundMetres } from '../lib/route'
import { getStore, useStore } from '../lib/store'
import type { MapData, Point } from '../lib/types'
import { SimPanel } from './SimPanel'
import './Camera.css'

const FAST = 3.5

export function CameraPage() {
  const [params, setParams] = useSearchParams()
  const [allowed, setAllowed] = useState(false)
  // Giữ bản đồ lúc bắt đầu, dù trang quản trị vừa phát hành hay đổi về bản khác.
  const [map] = useState(() => getStore().map)
  const to = findRoom(map, params.get('den'))
  const asked = findRoom(map, params.get('tai'))?.id
  // Không quét mã QR thì mô phỏng cho đứng ở cửa chính.
  const from = asked && asked !== to?.id ? asked : to?.id === 'cua-chinh' ? 'tiep-nhan' : 'cua-chinh'

  if (!to) {
    return (
      <main className="page">
        <h1>Không tìm thấy nơi này</h1>
        <p>Đường dẫn có thể đã cũ. Bạn tìm lại theo tên hoặc số phòng nhé.</p>
        <Link className="btn btn-main" to="/">
          Tìm nơi đến
        </Link>
      </main>
    )
  }

  if (!allowed) {
    return (
      <main className="page ask">
        <Link className="back" to={`/noi/${to.id}${asked ? `?tai=${asked}` : ''}`}>
          <ArrowLeft size={20} aria-hidden />
          {to.name}
        </Link>
        <div className="ask-body">
          <CameraIcon size={48} strokeWidth={1.75} aria-hidden />
          <h1>Bật camera để thấy đường đi</h1>
          <p>Ứng dụng nhìn hành lang quanh bạn để biết bạn đang ở đâu, rồi đặt mũi tên lên hình.</p>
          <p>Hình camera chỉ dùng để xác định vị trí, không lưu lại.</p>
        </div>
        <button type="button" className="btn btn-main" onClick={() => setAllowed(true)}>
          Bật camera
        </button>
        <Link className="btn" to={`/cac-buoc?tai=${from}&den=${to.id}`}>
          Đi không dùng camera
        </Link>
      </main>
    )
  }

  return <Live key={`${from}-${to.id}`} map={map} from={from} to={to.id} onFrom={(id) => setParams({ tai: id, den: to.id }, { replace: true })} />
}

function Live({ map, from, to, onFrom }: { map: MapData; from: string; to: string; onFrom: (id: string) => void }) {
  const navigate = useNavigate()
  const store = useStore()
  const closed = useMemo(() => closedOn(store.map, map, store.closed), [store.map, store.closed, map])
  const [sim] = useState(() => new Simulator(map, from, to, closed))
  const [, refresh] = useReducer((n: number) => n + 1, 0)
  const [ready, setReady] = useState(false)
  const [big, setBig] = useState(false)
  const [stopping, setStopping] = useState(false)
  const [safety, setSafety] = useState(false)
  const [fast, setFast] = useState(false)
  const canvas = useRef<HTMLCanvasElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const drag = useRef<{ x: number; time: number } | null>(null)
  const keys = useRef(new Set<string>())
  const fastTimer = useRef(0)
  const facingAway = useRef(0)
  const withoutCamera = (why: string) => navigate(`/cac-buoc?tai=${from}&den=${sim.toId}&vi=${why}`, { replace: true })

  const look = (radians: number, seconds: number) => {
    const tooFast = Math.abs(radians) / Math.max(seconds, 0.008) > FAST
    sim.look(radians, tooFast)
    if (!tooFast) return
    setFast(true)
    clearTimeout(fastTimer.current)
    fastTimer.current = window.setTimeout(() => setFast(false), 1200)
  }

  useEffect(() => {
    let scene: CorridorScene | undefined
    let frame = 0
    let gone = false
    let observer: ResizeObserver | undefined
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
    Promise.all([import('../ar/scene'), document.fonts.load('700 40px "Overpass Variable"', 'Khám nội')])
      .then(([{ CorridorScene }]) => {
        if (gone) return
        scene = new CorridorScene(canvas.current!, map, calm)
        const fit = () => stage.current && scene!.resize(stage.current.clientWidth, stage.current.clientHeight)
        observer = new ResizeObserver(fit)
        observer.observe(stage.current!)
        fit()
        setReady(true)
        let last = performance.now()
        let shown = 0
        const loop = (now: number) => {
          frame = requestAnimationFrame(loop)
          const dt = Math.min((now - last) / 1000, 0.25)
          last = now
          if (keys.current.has('ArrowLeft')) sim.look(dt * 1.4)
          if (keys.current.has('ArrowRight')) sim.look(-dt * 1.4)
          sim.tick(dt)
          facingAway.current = sim.turnHint ? facingAway.current + dt : 0
          scene!.update(sim, now / 1000)
          if (now - shown < 100) return
          shown = now
          refresh()
        }
        frame = requestAnimationFrame(loop)
      })
      .catch((error) => {
        console.warn('Không dựng được hình 3D', error)
        if (!gone) withoutCamera('khong-ho-tro')
      })
    return () => {
      gone = true
      cancelAnimationFrame(frame)
      clearTimeout(fastTimer.current)
      observer?.disconnect()
      scene?.dispose()
    }
  }, [sim])

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (!['ArrowUp', 'ArrowLeft', 'ArrowRight'].includes(e.key) || (e.target as HTMLElement).tagName === 'SELECT') return
      e.preventDefault()
      keys.current.add(e.key)
      if (e.key === 'ArrowUp') sim.walking = true
    }
    const up = (e: KeyboardEvent) => {
      keys.current.delete(e.key)
      if (e.key === 'ArrowUp') sim.walking = false
    }
    const release = () => {
      keys.current.clear()
      sim.walking = false
    }
    addEventListener('keydown', down)
    addEventListener('keyup', up)
    addEventListener('blur', release)
    return () => {
      removeEventListener('keydown', down)
      removeEventListener('keyup', up)
      removeEventListener('blur', release)
    }
  }, [sim])

  useEffect(() => sim.setClosures(closed), [sim, closed])

  const { phase, progress, pose } = sim
  const walking = phase === 'walk'
  // Vào thang thì tầng cũ không còn đúng.
  useEffect(() => {
    if (phase === 'transfer') remember(null)
  }, [phase])
  const arrivedOnFloor = () => {
    const kind = progress!.next.kind === 'lift' ? 'lift' : 'stairs'
    sim.ride()
    const stop = map.rooms.find((r) => r.floor === sim.pose.floor && r.kind === kind)
    if (stop) remember({ roomId: stop.id, floor: stop.floor, source: 'manual', at: Date.now() })
  }
  useEffect(() => {
    if (!walking) return
    setSafety(true)
    const timer = setTimeout(() => setSafety(false), 6000)
    return () => clearTimeout(timer)
  }, [walking])

  const target = findRoom(map, sim.toId)!
  const unsure = sim.lost || sim.dark
  // Đang rẽ bình thường cũng lệch hướng chốc lát, nên chỉ nhắc khi lệch đủ lâu.
  const turn = facingAway.current > 0.6 ? sim.turnHint : null
  const guide = turn ? { icon: turn, title: turn === 'left' ? 'Quay sang trái' : 'Quay sang phải', sub: 'để thấy mũi tên', metres: 0 } : progress?.guide
  const near = nearest(map, pose.floor, pose.position)
  const user = { position: sim.sure.position, yaw: pose.yaw, sure: !unsure }
  const facing: Point =
    Math.abs(Math.sin(pose.yaw)) > Math.abs(Math.cos(pose.yaw)) ? [-Math.sign(Math.sin(pose.yaw)), 0] : [0, -Math.sign(Math.cos(pose.yaw))]
  const leg = sim.route?.legs[sim.leg] ?? []
  const mapProps = {
    map,
    floor: pose.floor,
    heading: facing,
    route: leg.map((n): Point => [n.x, n.y]),
    targetId: leg.at(-1)?.roomId,
    closed: sim.closed,
    user,
  }

  return (
    <div className="live">
      <main className="app">
        <div
          className="stage"
          ref={stage}
          onPointerDown={(e) => {
            if (e.target !== canvas.current) return
            stage.current!.setPointerCapture(e.pointerId)
            drag.current = { x: e.clientX, time: e.timeStamp }
          }}
          onPointerMove={(e) => {
            if (!drag.current) return
            look(((e.clientX - drag.current.x) / stage.current!.clientWidth) * 1.6, (e.timeStamp - drag.current.time) / 1000)
            drag.current = { x: e.clientX, time: e.timeStamp }
          }}
          onPointerUp={() => (drag.current = null)}
          onPointerCancel={() => (drag.current = null)}
        >
          <canvas ref={canvas} aria-hidden />
          {!ready && <p className="loading">Đang mở camera</p>}

          <div className="hud">
            {walking && guide && !unsure && (
              <section className="sign">
                <div className="sign-face">
                  <div className="sign-icon">
                    {turn ? turn === 'left' ? <ArrowLeft size="100%" aria-hidden /> : <ArrowRight size="100%" aria-hidden /> : <GuideIcon icon={guide.icon} floor={progress?.next.toFloor} />}
                  </div>
                  <div>
                    <h1>{guide.title}</h1>
                    {guide.sub && <p>{guide.sub}</p>}
                  </div>
                  {!turn && (
                    <p className="sign-metres">
                      <strong>{roundMetres(guide.metres)}</strong> m
                    </p>
                  )}
                </div>
              </section>
            )}

            {walking && unsure && (
              <section className="card">
                {sim.dark ? <MoonStar size={28} aria-hidden /> : <ScanLine size={28} aria-hidden />}
                <div>
                  <h1>{sim.dark ? 'Hình quá tối' : fast ? 'Lia chậm lại' : 'Chưa rõ bạn ở đâu'}</h1>
                  <p>{sim.dark ? 'Hướng máy về phía có đèn, đừng che ống kính.' : 'Đứng lại, lia máy chậm sang hai bên.'}</p>
                  {guide && (
                    <p className="card-last">
                      Chỉ dẫn gần nhất: {guide.title.toLowerCase()} {guide.sub}
                    </p>
                  )}
                </div>
              </section>
            )}

            {walking && !unsure && sim.notice && (
              <section className="card">
                <RouteIcon size={28} aria-hidden />
                <p>
                  {sim.notice === 'reopened' ? (
                    <strong>Đã có đường đi trở lại.</strong>
                  ) : (
                    <>
                      <strong>{sim.notice === 'closed' ? 'Lối phía trước vừa đóng.' : 'Bạn đã đi lệch.'}</strong> Mũi tên đã đổi sang đường mới.
                    </>
                  )}
                </p>
              </section>
            )}

            {turn && (
              <p className={`edge edge-${turn}`} aria-hidden>
                {turn === 'left' ? <ArrowLeft size={36} /> : <ArrowRight size={36} />}
              </p>
            )}

            {phase === 'scan' && ready && (
              <section className="card card-low">
                <ScanLine size={28} aria-hidden />
                <div>
                  <h1>{fast ? 'Lia chậm lại' : 'Lia máy chậm sang hai bên'}</h1>
                  <p>{fast ? 'Hình bị nhòe nên chưa nhận ra được.' : 'Giữ máy ngang ngực, hướng vào hành lang.'}</p>
                  <progress max={1} value={sim.scanned} aria-label="Đang xác định vị trí" />
                </div>
              </section>
            )}

            {(phase === 'confirmed' || phase === 'refloor') && (
              <section className="card card-low">
                <div>
                  <h1>Bạn đang ở tầng {pose.floor}</h1>
                  <p>{phase === 'refloor' ? 'Đã ra khỏi thang' : `Gần ${near?.ref}`}. Bắt đầu chỉ đường.</p>
                </div>
              </section>
            )}

            {walking && !big && (
              <div className="low">
                <button type="button" className="mini" onClick={() => setBig(true)} aria-label="Mở bản đồ lớn">
                  <FloorMap {...mapProps} compact focus={[user.position]} label={`Bản đồ quanh bạn, tầng ${pose.floor}`} />
                  <Maximize2 size={18} aria-hidden />
                </button>
                {unsure ? <p className="chip">Vị trí gần đúng</p> : safety && <p className="chip">Nhìn đường khi đi</p>}
              </div>
            )}
          </div>
        </div>

        {walking && big && (
          <section className="map-sheet" aria-label="Bản đồ">
            <div className="map-head">
              <h2>Tầng {pose.floor}</h2>
              {unsure && <p>Vị trí gần đúng</p>}
              <button type="button" className="btn" onClick={() => setBig(false)}>
                <Minimize2 size={20} aria-hidden />
                Thu nhỏ
              </button>
            </div>
            <FloorMap {...mapProps} focus={[user.position, ...mapProps.route]} label={`Bản đồ tầng ${pose.floor}, có vị trí của bạn và đường đến ${target.name}`} />
          </section>
        )}

        {phase === 'transfer' && progress && (
          <section className="sheet">
            <div className="lift">
              <span className="floor-button">{progress.next.toFloor}</span>
              <div>
                <h1>{progress.next.kind === 'lift' ? `Vào thang\u00a0máy, bấm\u00a0số\u00a0${progress.next.toFloor}` : `Đi thang bộ đến tầng ${progress.next.toFloor}`}</h1>
                <p>{progress.next.kind === 'lift' ? 'Cất máy khi vào thang. Ra khỏi thang thì giơ máy lên lại.' : 'Cất máy khi đi thang. Đến nơi thì giơ máy lên lại.'}</p>
              </div>
            </div>
            <button type="button" className="btn btn-main" onClick={arrivedOnFloor}>
              Tôi đã đến tầng {progress.next.toFloor}
            </button>
            <Link className="btn" to={`/vi-tri?den=${target.id}`}>
              Tôi đang ở tầng khác
            </Link>
          </section>
        )}

        {phase === 'arrived' && (
          <section className="sheet">
            <h1>Đã đến {target.name}</h1>
            <p>{whereIs(map, target)}. {target.kind === 'exit' ? 'Lối ra' : target.kind === 'desk' ? 'Quầy' : 'Cửa'} ngay trước mặt bạn.</p>
            <Link className="btn btn-main" to="/">
              Xong
            </Link>
            <Link className="btn" to={`/?tai=${target.id}`}>
              Đi tiếp nơi khác
            </Link>
          </section>
        )}

        {phase === 'no-path' && (
          <section className="sheet">
            <h1>Chưa có đường đến {target.name}</h1>
            <p>Có lối đang đóng nên chưa đi tới được. Nhân viên ở quầy hướng dẫn sẽ chỉ bạn cách khác.</p>
            {target.id !== 'huong-dan' && (
              <button type="button" className="btn btn-main" onClick={() => sim.goTo('huong-dan')}>
                Đến quầy hướng dẫn
              </button>
            )}
            <Link className="btn" to="/">
              Chọn nơi khác
            </Link>
          </section>
        )}

        {(walking || phase === 'scan' || phase === 'confirmed' || phase === 'refloor') &&
          (stopping ? (
            <footer className="bar bar-ask">
              <strong>Dừng chỉ đường?</strong>
              <button type="button" className="btn" autoFocus onClick={() => setStopping(false)}>
                Đi tiếp
              </button>
              <Link className="btn btn-stop" to={`/noi/${target.id}`}>
                Dừng
              </Link>
            </footer>
          ) : (
            <footer className="bar">
              <p>
                <strong>{target.name}</strong>
                <span>
                  {phase === 'scan' || !progress ? whereIs(map, target) : `Còn ${roundMetres(progress.remaining)} m${target.floor !== pose.floor ? `, ${target.floor > pose.floor ? 'lên' : 'xuống'} tầng ${target.floor}` : ''}`}
                </span>
              </p>
              <button type="button" className="btn" onClick={() => setStopping(true)}>
                <X size={20} aria-hidden />
                Dừng
              </button>
            </footer>
          ))}

        <p className="visually-hidden" role="status">
          {phase === 'scan' && 'Đang xác định vị trí'}
          {phase === 'arrived' && `Đã đến ${target.name}`}
          {walking && (unsure ? 'Chưa rõ vị trí' : `${guide?.title} ${guide?.sub}`)}
        </p>
      </main>
      <SimPanel sim={sim} from={from} onFrom={onFrom} onDenied={() => withoutCamera('tu-choi')} onWalk={(on) => (sim.walking = on)} />
    </div>
  )
}
