import { ArrowLeft, ArrowRight, ArrowUp, ChevronLeft, CornerUpLeft, CornerUpRight, ListOrdered, Map as MapIcon, MapPinCheck, MapPinOff, Undo2, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { FloorMap } from '../components/FloorMap'
import { hospital } from '../data/hospital'
import { findRoute, roundMetres, type Step } from '../lib/route'
import type { Point } from '../lib/types'
import './Navigate.css'

function StepIcon({ step }: { step: Step }) {
  const props = { size: '100%', strokeWidth: 2.75, 'aria-hidden': true } as const
  if (step.kind === 'arrive') return <MapPinCheck {...props} />
  if (step.kind === 'lift' || step.kind === 'stairs') return <span className="floor-button">{step.toFloor}</span>
  if (step.turn === 'straight') return <ArrowUp {...props} />
  if (step.turn === 'back') return <Undo2 {...props} />
  // Bước đầu là đi ngang trước mặt tường, không phải rẽ ở góc.
  if (step.kind === 'start') return step.turn === 'left' ? <ArrowLeft {...props} /> : <ArrowRight {...props} />
  return step.turn === 'left' ? <CornerUpLeft {...props} /> : <CornerUpRight {...props} />
}

export function Navigate() {
  const [params, setParams] = useSearchParams()
  const [showAll, setShowAll] = useState(false)
  const title = useRef<HTMLHeadingElement>(null)
  const from = params.get('tai') ?? ''
  const to = params.get('den') ?? ''
  const result = findRoute(hospital, from, to)
  const index = result.ok ? Math.min(Math.max(Number(params.get('buoc')) || 1, 1), result.route.steps.length) - 1 : 0

  const previous = useRef(index)
  useEffect(() => {
    if (previous.current !== index) title.current?.focus()
    previous.current = index
  }, [index])

  if (!result.ok) return <p>Không có đường.</p>

  const { route } = result
  const step = route.steps[index]
  const left = route.steps.slice(index).reduce((sum, s) => sum + s.length, 0)
  const go = (next: number) => {
    const query = new URLSearchParams(params)
    query.set('buoc', String(next + 1))
    setParams(query)
    setShowAll(false)
  }
  const onFloor = route.path.filter((n) => n.floor === step.floor).map((n): Point => [n.x, n.y])
  const arrived = step.kind === 'arrive'

  return (
    <main className="nav">
      <header className="nav-top">
        <p>
          Đến <strong>{route.to.name}</strong>
          <span>
            {route.to.code ? `Phòng ${route.to.code}, ` : ''}tầng {route.to.floor}
          </span>
        </p>
        <Link className="icon-btn" to="/" aria-label="Dừng chỉ đường">
          <X aria-hidden />
        </Link>
      </header>

      <section className="sign" aria-live="polite">
        <div className="sign-face">
          <div className="sign-arrow">
            <StepIcon step={step} />
          </div>
          <div>
            <h1 ref={title} tabIndex={-1}>
              {step.title}
            </h1>
            <p>{step.detail}</p>
          </div>
        </div>
      </section>

      <div className="nav-map">
        {showAll ? (
          <ol className="steps">
            {route.steps.map((s, i) => (
              <li key={i}>
                <button type="button" onClick={() => go(i)} aria-current={i === index ? 'step' : undefined}>
                  <span className="steps-icon">
                    <StepIcon step={s} />
                  </span>
                  <span>
                    <strong>{s.title}</strong>
                    {s.detail}
                  </span>
                </button>
              </li>
            ))}
          </ol>
        ) : (
            <FloorMap
              map={hospital}
              floor={step.floor}
              heading={step.heading}
              focus={step.points}
              route={onFloor}
              current={step.points}
              from={step.points[0]}
              targetId={step.kind === 'lift' || step.kind === 'stairs' ? route.path.find((n) => n.floor === step.floor && n.roomId?.startsWith('thang'))?.roomId : route.to.id}
              label={`Bản đồ tầng ${step.floor}. ${step.title}. ${step.detail}`}
            />
        )}
      </div>

      <footer className="nav-actions">
        <div className="nav-progress">
          <strong>Tầng {step.floor}</strong>
          <span>
            Bước {index + 1} trên {route.steps.length}
          </span>
          {!arrived && <span>Còn khoảng {roundMetres(left)} m</span>}
        </div>
        {arrived ? (
          <Link className="btn btn-main" to="/">
            Kết thúc
          </Link>
        ) : (
          <button type="button" className="btn btn-main" onClick={() => go(index + 1)}>
            {step.confirm}
          </button>
        )}
        <div className="nav-more">
          <button type="button" className="btn" disabled={index === 0} onClick={() => go(index - 1)}>
            <ChevronLeft size={20} aria-hidden />
            Lùi lại
          </button>
          <button type="button" className="btn" onClick={() => setShowAll(!showAll)}>
            {showAll ? <MapIcon size={20} aria-hidden /> : <ListOrdered size={20} aria-hidden />}
            {showAll ? 'Bản đồ' : 'Các bước'}
          </button>
          <Link className="btn" to={`/vi-tri?den=${route.to.id}`}>
            <MapPinOff size={20} aria-hidden />
            Bị lạc
          </Link>
        </div>
      </footer>
    </main>
  )
}
