import { describe, expect, it } from 'vitest'
import { confirm, conflicts, fresh, nowhere, observe, reject, STALE_MS, type Fix, type Source } from './location'

const fix = (floor: number, source: Source, at = 0): Fix => ({ roomId: `noi-${floor}`, floor, source, at })

describe('xác định tầng', () => {
  it('tin mã QR ngay, kể cả khi khác tầng đã biết', () => {
    const state = observe(observe(nowhere, fix(1, 'qr')), fix(2, 'qr', 10))
    expect(state.known?.floor).toBe(2)
    expect(state.asking).toBeNull()
  })

  it.each<Source>(['room', 'manual', 'vision'])('nguồn %s phải được xác nhận', (source) => {
    const asked = observe(nowhere, fix(2, source))
    expect(asked.known).toBeNull()
    expect(confirm(asked, 5).known).toEqual({ ...fix(2, source), at: 5 })
  })

  it('hai nguồn lệch tầng thì hỏi, không tự đổi', () => {
    const state = observe(observe(nowhere, fix(1, 'qr')), fix(2, 'room', 10))
    expect(conflicts(state)).toBe(true)
    expect(state.known?.floor).toBe(1)
  })

  it('trả lời "không phải" thì giữ tầng cũ', () => {
    const state = reject(observe(observe(nowhere, fix(1, 'qr')), fix(2, 'manual', 10)))
    expect(state).toEqual({ known: fix(1, 'qr'), asking: null })
  })

  it('camera thấy đúng tầng đã biết thì không hỏi', () => {
    expect(observe(observe(nowhere, fix(1, 'qr')), fix(1, 'vision', 10)).asking).toBeNull()
  })

  it('quá 30 phút thì tầng cũ hết hiệu lực', () => {
    expect(fresh(fix(1, 'qr'), STALE_MS - 1)).not.toBeNull()
    expect(fresh(fix(1, 'qr'), STALE_MS)).toBeNull()
    const state = observe(observe(nowhere, fix(1, 'qr')), fix(2, 'room', STALE_MS))
    expect(conflicts(state)).toBe(false)
  })

  it('xác nhận khi không có câu hỏi thì không đổi gì', () => {
    expect(confirm(nowhere, 1)).toBe(nowhere)
  })
})
