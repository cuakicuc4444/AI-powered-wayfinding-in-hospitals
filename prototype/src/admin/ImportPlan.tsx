import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { FloorMap } from '../components/FloorMap'
import { hospital } from '../data/hospital'
import { removePlan, savePlan, useStore, type Plan } from '../lib/store'
import type { Point } from '../lib/types'
import { FloorTabs, FULL } from './parts'

interface Picture {
  src: string
  name: string
  width: number
  height: number
}

const MAX_SIDE = 1600

/** Bản vẽ mẫu: dựng từ dữ liệu minh họa, có lề và tỷ lệ riêng như một bản quét. */
function sample(floor: number): Picture {
  const s = 17
  const [mx, my] = [90, 70]
  const [w, h] = [hospital.size[0] * s + mx * 2, hospital.size[1] * s + my * 2]
  const rooms = hospital.rooms
    .filter((r) => r.floor === floor && r.kind !== 'open' && r.kind !== 'exit')
    .map(({ rect: [x, y, rw, rh], code, name }) => {
      const at = `x="${mx + (x + rw / 2) * s}" y="${my + (y + rh / 2) * s}"`
      return `<rect x="${mx + x * s}" y="${my + y * s}" width="${rw * s}" height="${rh * s}" fill="none" stroke="#333" stroke-width="3"/><text ${at} font-size="17" text-anchor="middle" fill="#333">${code ?? name}</text>`
    })
    .join('')
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="100%" height="100%" fill="#fdfcf7"/><rect x="${mx}" y="${my}" width="${hospital.size[0] * s}" height="${hospital.size[1] * s}" fill="none" stroke="#111" stroke-width="7"/>${rooms}<text x="${mx}" y="42" font-size="22" fill="#333">Mặt bằng tầng ${floor}</text></svg>`
  return { src: `data:image/svg+xml,${encodeURIComponent(svg)}`, name: `Bản vẽ mẫu tầng ${floor}`, width: w, height: h }
}

/** Thu nhỏ ảnh để vừa chỗ lưu của trình duyệt. Ảnh không rời khỏi máy. */
async function load(file: File): Promise<Picture> {
  const bitmap = await createImageBitmap(file)
  const k = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * k)
  canvas.height = Math.round(bitmap.height * k)
  const c = canvas.getContext('2d')!
  c.fillStyle = '#fff'
  c.fillRect(0, 0, canvas.width, canvas.height)
  c.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  return { src: canvas.toDataURL('image/jpeg', 0.8), name: file.name, width: canvas.width, height: canvas.height }
}

export function ImportPlan() {
  const { map, draft, plans } = useStore()
  const current = draft ?? map
  const [floor, setFloor] = useState(1)
  const [picture, setPicture] = useState<Picture | null>(null)
  const [ruler, setRuler] = useState<Point[]>([])
  const [metres, setMetres] = useState('')
  const [lift, setLift] = useState<Point | null>(null)
  const [step, setStep] = useState<'scale' | 'align'>('scale')
  const [message, setMessage] = useState('')
  const svg = useRef<SVGSVGElement>(null)

  const start = (p: Picture) => {
    setPicture(p)
    setRuler([])
    setMetres('')
    setLift(null)
    setStep('scale')
    setMessage('')
  }
  const known = Number(metres.replace(',', '.'))
  const pixels = ruler.length === 2 ? Math.hypot(ruler[1][0] - ruler[0][0], ruler[1][1] - ruler[0][1]) : 0
  const scaled = pixels > 0 && known > 0
  const perPixel = scaled ? known / pixels : 0
  const door = current.rooms.find((r) => r.floor === floor && r.kind === 'lift')?.door
  const plan: Plan | null =
    picture && scaled && lift && door ? { src: picture.src, rect: [door[0] - lift[0] * perPixel, door[1] - lift[1] * perPixel, picture.width * perPixel, picture.height * perPixel] } : null

  const click = (e: React.MouseEvent) => {
    const m = svg.current!.getScreenCTM()!.inverse()
    const p: Point = [e.clientX * m.a + m.e, e.clientY * m.d + m.f]
    if (step === 'scale') setRuler(ruler.length === 2 ? [p] : [...ruler, p])
    else setLift(p)
  }
  const mark = picture ? picture.width / 110 : 0

  return (
    <main className="work">
      <section className="canvas" aria-label="Ảnh mặt bằng">
        <div className="tools">
          <h1>Nhập mặt bằng</h1>
          <FloorTabs
            map={current}
            floor={floor}
            onChange={(f) => {
              setFloor(f)
              setPicture(null)
              setMessage('')
            }}
          />
        </div>
        {plan ? (
          <FloorMap map={current} floor={floor} plan={plan} label={`Ảnh mặt bằng chồng lên bản đồ tầng ${floor}`} />
        ) : picture ? (
          <svg ref={svg} className="picture" viewBox={`0 0 ${picture.width} ${picture.height}`} onClick={click} role="img" aria-label={picture.name}>
            <image href={picture.src} width={picture.width} height={picture.height} />
            {ruler.length === 2 && <line x1={ruler[0][0]} y1={ruler[0][1]} x2={ruler[1][0]} y2={ruler[1][1]} strokeWidth={mark / 2} />}
            {ruler.map(([x, y], i) => (
              <circle key={i} cx={x} cy={y} r={mark} strokeWidth={mark / 3} />
            ))}
          </svg>
        ) : plans[floor] ? (
          <FloorMap map={current} floor={floor} plan={plans[floor]} label={`Ảnh mặt bằng tầng ${floor} đang dùng`} />
        ) : (
          <div className="empty">
            <p>Tầng {floor} chưa có ảnh mặt bằng.</p>
          </div>
        )}
      </section>

      <aside className="panel">
        <p role="status" className={message ? 'said' : undefined}>
          {message}
        </p>
        {!picture ? (
          <>
            <h2>{plans[floor] ? 'Đang có ảnh nền' : 'Chọn ảnh mặt bằng'}</h2>
            {plans[floor] && (
              <>
                <Link className="btn btn-main" to={`/quan-tri/ban-do?tang=${floor}`}>
                  Vẽ theo ảnh này
                </Link>
                <button type="button" className="btn" onClick={() => removePlan(floor)}>
                  Bỏ ảnh
                </button>
              </>
            )}
            <label className="btn file">
              Chọn ảnh từ máy
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={async (e) => {
                  const file = e.target.files?.[0]
                  e.target.value = ''
                  if (!file) return
                  try {
                    start(await load(file))
                  } catch {
                    setMessage('Không đọc được file này. Hãy dùng ảnh PNG hoặc JPG.')
                  }
                }}
              />
            </label>
            <button type="button" className="btn" onClick={() => start(sample(floor))}>
              Dùng bản vẽ mẫu
            </button>
            <p className="hint">Ảnh PNG hoặc JPG, chụp thẳng, không bị xoay. File PDF hãy xuất thành ảnh trước. Ảnh chỉ lưu trong trình duyệt này.</p>
          </>
        ) : step === 'scale' ? (
          <>
            <h2>Đặt tỷ lệ</h2>
            <p>Bấm hai điểm trên ảnh mà bạn biết khoảng cách thật, càng xa nhau càng đúng. Ví dụ hai đầu một bức tường.</p>
            <p>{ruler.length === 0 ? 'Chưa chọn điểm nào.' : ruler.length === 1 ? 'Còn một điểm nữa.' : 'Đã chọn đủ hai điểm. Bấm lại trên ảnh để chọn từ đầu.'}</p>
            <label className="field">
              Khoảng cách thật, tính bằng mét
              <input type="text" inputMode="decimal" value={metres} autoComplete="off" onChange={(e) => setMetres(e.target.value)} />
              {picture.name.startsWith('Bản vẽ mẫu') && <small>Bản vẽ mẫu: tường ngoài phía trên dài 64 m.</small>}
            </label>
            {metres && !(known > 0) && <p className="blocked">Hãy nhập một số lớn hơn 0, ví dụ 24,5.</p>}
            <button type="button" className="btn btn-main" disabled={!scaled} onClick={() => setStep('align')}>
              Tiếp tục
            </button>
            <button type="button" className="btn" onClick={() => setPicture(null)}>
              Chọn ảnh khác
            </button>
          </>
        ) : !plan ? (
          <>
            <h2>Căn với bản đồ</h2>
            <p>Bấm vào giữa cửa thang máy trên ảnh. Thang máy có ở mọi tầng, nên các tầng sẽ khớp nhau.</p>
            <button type="button" className="btn" onClick={() => setStep('scale')}>
              Quay lại đặt tỷ lệ
            </button>
          </>
        ) : (
          <>
            <h2>Ảnh có khớp không?</h2>
            <p>Tường trên ảnh phải trùng với tường trên bản đồ. Lệch thì đặt lại tỷ lệ hoặc cửa thang máy.</p>
            <button
              type="button"
              className="btn btn-main"
              onClick={() => {
                if (!savePlan(floor, plan, `Nhập ảnh mặt bằng tầng ${floor}: ${picture.name}`)) return setMessage(FULL)
                setPicture(null)
                setMessage('Đã lưu ảnh nền. Khách không thấy ảnh này.')
              }}
            >
              Dùng ảnh này để vẽ
            </button>
            <button type="button" className="btn" onClick={() => setLift(null)}>
              Chọn lại cửa thang máy
            </button>
            <button
              type="button"
              className="btn"
              onClick={() => {
                setLift(null)
                setStep('scale')
              }}
            >
              Đặt lại tỷ lệ
            </button>
          </>
        )}
      </aside>
    </main>
  )
}
