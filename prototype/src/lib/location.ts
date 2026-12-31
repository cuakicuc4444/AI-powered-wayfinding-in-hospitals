/**
 * Người dùng đang ở đâu, tầng mấy, và có đủ tin để chỉ đường chưa.
 * Luật theo FR-07, FR-34, FR-36, FR-38. Không phụ thuộc giao diện và không gửi gì ra ngoài.
 */

/** Nguồn cho biết vị trí. QR được tin ngay, các nguồn khác phải để người dùng xác nhận. */
export type Source = 'qr' | 'room' | 'manual' | 'vision'

export interface Fix {
  roomId: string
  floor: number
  source: Source
  at: number
}

export interface Location {
  /** Vị trí đã chắc, dùng để tính tuyến. */
  known: Fix | null
  /** Vị trí đang chờ người dùng trả lời. Còn câu hỏi thì chưa chỉ đường. */
  asking: Fix | null
}

/** Sau chừng này thì không còn tin người dùng vẫn đứng ở tầng cũ. */
export const STALE_MS = 30 * 60 * 1000

export const nowhere: Location = { known: null, asking: null }

export const fresh = (fix: Fix | null, now: number) => (fix && now - fix.at < STALE_MS ? fix : null)

export function observe(state: Location, fix: Fix): Location {
  const known = fresh(state.known, fix.at)
  if (fix.source === 'qr') return { known: fix, asking: null }
  // Camera thấy đúng tầng đã biết thì không cần hỏi lại.
  if (fix.source === 'vision' && known?.floor === fix.floor) return { known, asking: null }
  return { known, asking: fix }
}

/** Câu trả lời đang chờ có chỉ sang tầng khác với tầng đã biết không. */
export const conflicts = ({ known, asking }: Location) => !!known && !!asking && known.floor !== asking.floor

export const confirm = (state: Location, now: number): Location => (state.asking ? { known: { ...state.asking, at: now }, asking: null } : state)

export const reject = (state: Location): Location => ({ known: state.known, asking: null })

const KEY = 'medinav-location-1'

/** Đọc vị trí lần trước còn hiệu lực. Trình duyệt chặn lưu trữ thì coi như chưa biết. */
export function recall(now = Date.now()): Fix | null {
  try {
    return fresh(JSON.parse(localStorage.getItem(KEY) ?? 'null') as Fix | null, now)
  } catch {
    return null
  }
}

/** `null` khi người dùng rời tầng, ví dụ vào thang máy. */
export function remember(fix: Fix | null) {
  try {
    if (fix) localStorage.setItem(KEY, JSON.stringify(fix))
    else localStorage.removeItem(KEY)
  } catch {
    // Không lưu được thì lần sau hỏi lại.
  }
}
