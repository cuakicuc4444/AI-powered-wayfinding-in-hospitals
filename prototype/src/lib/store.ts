/**
 * Dữ liệu dùng chung giữa trang khách và trang quản trị, lưu trong trình duyệt.
 * Các tab cùng máy thấy thay đổi ngay. Sản phẩm thật thay file này bằng API.
 */
import { useSyncExternalStore } from 'react'
import { hospital } from '../data/hospital'
import { carryClosure } from './check'
import type { MapData } from './types'

export interface Version {
  id: number
  map: MapData
  at: number
  note: string
}

export interface Closure {
  edge: string
  reason: string
  at: number
  /** Không có nghĩa là đóng đến khi có người mở lại. */
  until?: number
}

/** Ảnh mặt bằng đã căn, đặt dưới bản nháp để vẽ theo. */
export interface Plan {
  src: string
  /** Góc trên trái và kích thước, tính bằng mét trên bản đồ. */
  rect: readonly [number, number, number, number]
}

export interface State {
  versions: Version[]
  live: number
  draft: MapData | null
  closures: Closure[]
  plans: Record<number, Plan>
  log: { at: number; text: string }[]
}

export interface Snapshot extends State {
  /** Bản đồ khách đang dùng. */
  map: MapData
  closed: ReadonlySet<string>
}

const KEY = 'medinav-prototype-1'

const initial = (): State => ({ versions: [{ id: 1, map: hospital, at: Date.UTC(2026, 11, 1, 2), note: 'Bản đầu tiên' }], live: 1, draft: null, closures: [], plans: {}, log: [] })

function read(): State {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null') as State | null
    if (saved?.versions.some((v) => v.id === saved.live)) return saved
  } catch {
    // Dữ liệu hỏng hoặc trình duyệt chặn lưu trữ: dùng dữ liệu mẫu.
  }
  return initial()
}

const listeners = new Set<() => void>()
let timer = 0
let snapshot = build(read())

function build(state: State): Snapshot {
  const now = Date.now()
  const closures = state.closures.filter((c) => !c.until || c.until > now)
  clearTimeout(timer)
  const next = Math.min(...closures.map((c) => c.until ?? Infinity))
  if (next < Infinity) timer = setTimeout(() => publish(snapshot), Math.min(next - now + 50, 2 ** 31 - 1)) as unknown as number
  return { ...state, closures, map: state.versions.find((v) => v.id === state.live)!.map, closed: new Set(closures.map((c) => c.edge)) }
}

function publish(state: State) {
  snapshot = build(state)
  for (const l of listeners) l()
}

globalThis.addEventListener?.('storage', (e) => {
  if (e.key === KEY || e.key === null) publish(read())
})

/** Trả về false khi trình duyệt không còn chỗ lưu; thay đổi khi đó không được áp dụng. */
function save(change: Partial<State>, log?: string): boolean {
  const { versions, live, draft, closures, plans } = { ...snapshot, ...change }
  const entries = log ? [{ at: Date.now(), text: log }, ...snapshot.log].slice(0, 200) : snapshot.log
  const state: State = { versions, live, draft, closures, plans, log: entries }
  try {
    globalThis.localStorage?.setItem(KEY, JSON.stringify(state))
  } catch (error) {
    // Hết chỗ thì báo; còn trình duyệt chặn lưu trữ thì vẫn chạy, chỉ mất khi tải lại trang.
    if (error instanceof DOMException && error.name === 'QuotaExceededError') return false
  }
  publish(state)
  return true
}

export const getStore = () => snapshot
export const useStore = () =>
  useSyncExternalStore((l) => {
    listeners.add(l)
    return () => listeners.delete(l)
  }, getStore)

export function closePaths(edges: string[], reason: string, until: number | undefined, log: string) {
  const at = Date.now()
  return save({ closures: [...snapshot.closures.filter((c) => !edges.includes(c.edge)), ...edges.map((edge) => ({ edge, reason, at, until }))] }, log)
}

export const openPath = (edge: string, log: string) => save({ closures: snapshot.closures.filter((c) => c.edge !== edge) }, log)
export const saveDraft = (draft: MapData | null, log?: string) => save({ draft }, log)
export const savePlan = (floor: number, plan: Plan, log: string) => save({ plans: { ...snapshot.plans, [floor]: plan } }, log)

function dropPlan(floor: number) {
  const plans = { ...snapshot.plans }
  delete plans[floor]
  return plans
}
export const removePlan = (floor: number) => save({ plans: dropPlan(floor) }, `Bỏ ảnh mặt bằng tầng ${floor}`)

/** Đổi bản đang dùng; lối đang đóng được giữ lại trên bản mới. */
function switchTo(map: MapData) {
  const closures: Closure[] = []
  for (const c of snapshot.closures) {
    for (const edge of carryClosure(snapshot.map, map, c.edge)) if (!closures.some((x) => x.edge === edge)) closures.push({ ...c, edge })
  }
  return closures
}

export function publishDraft(note: string): number | false {
  const { draft, versions } = snapshot
  if (!draft) return false
  const id = Math.max(...versions.map((v) => v.id)) + 1
  const ok = save({ versions: [...versions, { id, map: draft, at: Date.now(), note }], live: id, draft: null, closures: switchTo(draft) }, `Phát hành bản ${id}`)
  return ok && id
}

export function restoreVersion(id: number) {
  const version = snapshot.versions.find((v) => v.id === id)!
  return save({ live: id, closures: switchTo(version.map) }, `Quay lại dùng bản ${id}`)
}

export function resetAll() {
  try {
    globalThis.localStorage?.removeItem(KEY)
  } catch {
    // Không lưu được thì cũng không có gì để xóa.
  }
  publish(initial())
}
