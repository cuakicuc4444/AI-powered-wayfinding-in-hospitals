import { useEffect, useState } from 'react'
import type { MapData } from '../lib/types'

export function FloorTabs({ map, floor, onChange }: { map: MapData; floor: number; onChange: (floor: number) => void }) {
  return (
    <div className="floors" role="group" aria-label="Tầng">
      {map.floors.map((f) => (
        <button key={f.level} type="button" className="btn" aria-pressed={f.level === floor} onClick={() => onChange(f.level)}>
          {f.name}
        </button>
      ))}
    </div>
  )
}

/** Ô nhập chỉ ghi khi rời ô hoặc bấm Enter, để mỗi lần sửa là một bước hoàn tác. */
export function Field({ label, value, hint, onSave, autoFocus, type = 'text' }: { label: string; value: string; hint?: string; onSave: (value: string) => void; autoFocus?: boolean; type?: string }) {
  const [text, setText] = useState(value)
  useEffect(() => setText(value), [value])
  const done = () => {
    const next = text.trim()
    if (next !== value) onSave(next)
    setText(next)
  }
  return (
    <label className="field">
      {label}
      <input type={type} step={0.5} value={text} autoFocus={autoFocus} autoComplete="off" onChange={(e) => setText(e.target.value)} onBlur={done} onKeyDown={(e) => e.key === 'Enter' && done()} />
      {hint && <small>{hint}</small>}
    </label>
  )
}

const day = new Intl.DateTimeFormat('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' })
const hour = new Intl.DateTimeFormat('vi-VN', { hour: '2-digit', minute: '2-digit' })

/** "14:30" nếu là hôm nay, thêm ngày nếu khác. */
export function clock(at: number) {
  return new Date(at).toDateString() === new Date().toDateString() ? hour.format(at) : day.format(at)
}

export const FULL = 'Trình duyệt hết chỗ lưu nên thay đổi chưa được ghi. Hãy bỏ bớt ảnh mặt bằng rồi thử lại.'
