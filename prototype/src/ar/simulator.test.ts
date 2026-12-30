import { describe, expect, it } from 'vitest'
import { hospital } from '../data/hospital'
import { progressAt, legEnd } from '../lib/progress'
import { findRoute } from '../lib/route'
import { searchRooms } from '../lib/search'
import { Simulator } from './simulator'

const places = hospital.rooms.filter((r) => r.door).map((r) => r.id)

/** Giữ nút đi cho tới khi tới nơi hoặc hết giờ. */
function walk(sim: Simulator, until: (s: Simulator) => boolean = (s) => s.phase === 'arrived', limit = 240) {
  for (let t = 0; t < limit; t += 0.05) {
    if (until(sim)) return true
    if (sim.phase === 'transfer') sim.ride()
    sim.walking = true
    sim.tick(0.05)
  }
  return false
}
const started = (from: string, to: string) => {
  const sim = new Simulator(hospital, from, to)
  walk(sim, (s) => s.phase === 'walk')
  return sim
}

describe('tiến độ', () => {
  it('số mét còn lại giảm dần tới 0 và chỉ dẫn luôn có chữ', () => {
    for (const a of places) for (const b of places) {
      const r = findRoute(hospital, a, b)
      if (!r.ok) continue
      let last = Infinity
      r.route.legs.forEach((_, leg) => {
        for (let d = 0; d <= legEnd(r.route, leg) + 0.01; d += 0.5) {
          const p = progressAt(r.route, leg, d)
          expect(p.remaining).toBeLessThanOrEqual(last + 1e-6)
          expect(`${p.guide.title} ${p.guide.sub}`).not.toMatch(/undefined|null/)
          last = p.remaining
        }
      })
      expect(progressAt(r.route, r.route.legs.length - 1, 999).remaining).toBeCloseTo(0)
    }
  })

  it('báo rẽ khi còn 9 m và đổi sang bước sau khi qua chỗ rẽ', () => {
    const r = findRoute(hospital, 'cua-chinh', 'xet-nghiem')
    if (!r.ok) throw new Error()
    const turn = r.route.steps[1]
    expect(progressAt(r.route, 0, turn.at - 10).guide.title).toBe('Đi thẳng')
    expect(progressAt(r.route, 0, turn.at - 5).guide).toMatchObject({ title: 'Rẽ phải', metres: 5 })
    expect(progressAt(r.route, 0, turn.at + 0.5).guide.title).toBe('Đi thẳng')
  })
})

describe('đi dọc tuyến', () => {
  it('đi được từ mọi nơi tới mọi nơi mà không cần bấm chuyển bước', () => {
    for (const a of places) for (const b of places) if (a !== b) expect(walk(started(a, b)), `${a} → ${b}`).toBe(true)
  })

  it('người đi quay đúng phía mà câu chỉ dẫn nói', () => {
    for (const a of places) for (const b of places) {
      const r = findRoute(hospital, a, b)
      if (!r.ok) continue
      r.route.legs.forEach((_, leg) => {
        for (const s of r.route.steps.filter((x) => x.leg === leg && x.kind === 'turn' && x.at > 0.5)) {
          const [ax, ay] = progressAt(r.route, leg, s.at - 0.4).heading
          const [bx, by] = progressAt(r.route, leg, s.at + 0.4).heading
          expect(ax * by - ay * bx, `${a} → ${b}: ${s.title}`).toBeCloseTo(s.turn === 'right' ? 1 : s.turn === 'left' ? -1 : 0)
        }
      })
    }
  })

  it('đi sai đường thì có tuyến mới và vẫn tới nơi', () => {
    let tried = 0
    for (const b of places) {
      const sim = started('cua-chinh', b === 'cua-chinh' ? 'noi-soi' : b)
      if (!sim.takeWrongTurn()) continue
      tried++
      expect(walk(sim, (s) => s.notice === 'off-route', 60), b).toBe(true)
      expect(walk(sim), b).toBe(true)
    }
    expect(tried).toBeGreaterThan(8)
  })

  it('đóng lối phía trước thì đổi tuyến, tuyến mới không qua lối đóng', () => {
    const sim = started('cua-chinh', 'xet-nghiem')
    expect(sim.closeAhead()).toBe(true)
    expect(sim.notice).toBe('closed')
    const ids = sim.route!.path.map((n) => n.id)
    for (const e of hospital.edges.filter((x) => sim.closed.has(x.id))) expect(ids.some((id, i) => i && ((ids[i - 1] === e.a && id === e.b) || (ids[i - 1] === e.b && id === e.a)))).toBe(false)
    expect(walk(sim)).toBe(true)
  })

  it('mất vị trí thì giữ vị trí cũ, lia máy thì định vị lại', () => {
    const sim = started('cua-chinh', 'noi-soi')
    sim.loseTracking()
    const sure = sim.sure.position
    walk(sim, () => false, 2)
    expect(sim.lost).toBe(true)
    expect(sim.sure.position).toEqual(sure)
    for (let i = 0; i < 10; i++) sim.look(0.15)
    expect(sim.lost).toBe(false)
    expect(walk(sim)).toBe(true)
  })

  it('quá tối tự hết sau khi đi tiếp', () => {
    const sim = started('cua-chinh', 'noi-soi')
    sim.goDark()
    expect(walk(sim, (s) => !s.dark, 10)).toBe(true)
    expect(walk(sim)).toBe(true)
  })

  it('không còn đường thì vẫn dẫn được tới quầy hướng dẫn', () => {
    const sim = started('kham-noi', 'noi-soi')
    sim.closeEverything()
    expect(sim.phase).toBe('no-path')
    expect(sim.goTo('huong-dan')).toBe(true)
    expect(walk(sim)).toBe(true)
  })
})

describe('tìm kiếm', () => {
  it('không cần dấu, nhận số phòng và từ gần nghĩa', () => {
    expect(searchRooms(hospital.rooms, 'xet nghiem')[0].id).toBe('xet-nghiem')
    expect(searchRooms(hospital.rooms, '204')[0].id).toBe('noi-soi')
    expect(searchRooms(hospital.rooms, 'lấy máu')[0].id).toBe('xet-nghiem')
    expect(searchRooms(hospital.rooms, 'dong tien')[0].id).toBe('vien-phi')
    expect(searchRooms(hospital.rooms, 'zzz')).toEqual([])
  })
})

describe('trang quản trị đóng lối', () => {
  const seg = (sim: Simulator) => {
    const [a, b] = sim.route!.legs[0].slice(-3)
    return hospital.edges.find((e) => (e.a === a.id && e.b === b.id) || (e.a === b.id && e.b === a.id))!.id
  }

  it('đang đi mà lối phía trước bị đóng thì đổi đường và vẫn tới nơi', () => {
    const sim = started('cua-chinh', 'noi-soi')
    const before = sim.progress!.remaining
    sim.setClosures(new Set([seg(sim)]))
    expect(sim.notice).toBe('closed')
    expect(sim.progress!.remaining).toBeGreaterThan(before)
    expect(walk(sim)).toBe(true)
  })

  it('lối không nằm trên tuyến thì không làm phiền', () => {
    const sim = started('cua-chinh', 'noi-soi')
    sim.setClosures(new Set(['1:14,20~1:14,28']))
    expect(sim.notice).toBe(null)
  })

  it('hết đường thì báo, mở lại thì đi tiếp', () => {
    const sim = started('cua-chinh', 'noi-soi')
    sim.setClosures(new Set(['thang-may', 'thang-bo']))
    expect(sim.phase).toBe('no-path')
    sim.setClosures(new Set())
    expect(sim.phase).toBe('walk')
    expect(walk(sim)).toBe(true)
  })
})
