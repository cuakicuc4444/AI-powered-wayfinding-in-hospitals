import { describe, expect, it } from 'vitest'
import { hospital } from '../data/hospital'
import { findRoute, turnBetween } from './route'

const must = (from: string, to: string, closed: string[] = []) => {
  const r = findRoute(hospital, from, to, new Set(closed))
  if (!r.ok) throw new Error(r.reason)
  return r.route
}
const places = hospital.rooms.filter((r) => r.door).map((r) => r.id)

describe('hướng rẽ', () => {
  it('phân biệt trái và phải khi trục y hướng xuống', () => {
    expect(turnBetween([0, -1], [1, 0])).toBe('right')
    expect(turnBetween([0, -1], [-1, 0])).toBe('left')
    expect(turnBetween([1, 0], [0, 1])).toBe('right')
    expect(turnBetween([1, 0], [-1, 0])).toBe('back')
  })
})

describe('tìm đường', () => {
  it('có 15 điểm đến và mọi cặp nơi đều có đường', () => {
    expect(hospital.rooms.filter((r) => r.kind === 'dest')).toHaveLength(15)
    for (const a of places) for (const b of places) if (a !== b) expect(findRoute(hospital, a, b).ok, `${a} → ${b}`).toBe(true)
  })

  it('kết thúc ở cửa phòng', () => {
    for (const id of places) if (id !== 'cua-chinh') expect(must('cua-chinh', id).path.at(-1)!.id).toBe(`cua:${id}`)
  })

  it('chỉ đổi tầng bằng thang', () => {
    const { path, steps, floorChanges } = must('cua-chinh', 'noi-soi')
    expect(floorChanges).toBe(1)
    const at = path.findIndex((n) => n.floor === 2)
    expect([path[at - 1].id, path[at].id]).toEqual(['cua:thang-may-1', 'cua:thang-may-2'])
    expect(steps.filter((s) => s.kind === 'lift')).toHaveLength(1)
  })

  it('không đi qua lối đóng, và chọn đường khác', () => {
    const before = must('cua-chinh', 'xet-nghiem')
    const id = '1:47,28~1:50,28'
    const uses = (r: typeof before) => r.path.some((n, i) => i > 0 && [`${r.path[i - 1].id}~${n.id}`, `${n.id}~${r.path[i - 1].id}`].includes(id))
    expect(uses(before)).toBe(true)
    const after = must('cua-chinh', 'xet-nghiem', [id])
    expect(uses(after)).toBe(false)
    expect(after.length).toBeGreaterThan(before.length)
  })

  it('dùng thang bộ khi thang máy đóng, báo không có đường khi cả hai đóng', () => {
    expect(must('cua-chinh', 'noi-soi', ['thang-may']).usesStairs).toBe(true)
    expect(findRoute(hospital, 'cua-chinh', 'noi-soi', new Set(['thang-may', 'thang-bo']))).toEqual({ ok: false, reason: 'no-path' })
  })

  it('từ chối nơi không tồn tại và nơi trùng nhau', () => {
    expect(findRoute(hospital, 'abc', 'noi-soi')).toEqual({ ok: false, reason: 'unknown-place' })
    expect(findRoute(hospital, 'noi-soi', 'noi-soi')).toEqual({ ok: false, reason: 'same-place' })
  })

  it('câu chỉ dẫn từ cửa chính đến Xét nghiệm đúng hướng', () => {
    const steps = must('cua-chinh', 'xet-nghiem').steps
    expect(steps.map((s) => s.title)).toEqual(['Đi thẳng vào sảnh', 'Rẽ phải', 'Rẽ trái', 'Đã đến nơi'])
    expect(steps.at(-1)!.detail).toContain('bên phải')
  })

  it('không tuyến nào có câu trống mốc', () => {
    for (const a of places) for (const b of places) {
      if (a === b) continue
      for (const s of must(a, b).steps) expect(`${s.title} ${s.detail} ${s.confirm}`, `${a} → ${b}`).not.toMatch(/undefined|chỗ rẽ tiếp theo|khoảng 0/)
    }
  })
})
