import type { Room } from './types'

export const plain = (text: string) =>
  text
    .toLowerCase()
    .replaceAll('đ', 'd')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim()

/** Tìm theo tên, số phòng, từ gần nghĩa. Gõ không dấu vẫn ra. */
export function searchRooms(rooms: Room[], query: string): Room[] {
  const q = plain(query)
  if (!q) return []
  const score = (r: Room) => {
    const name = plain(r.name)
    if (r.code === q || name === q) return 0
    if (name.startsWith(q)) return 1
    if (` ${name}`.includes(` ${q}`)) return 2
    if (r.code?.startsWith(q)) return 3
    if (r.aliases?.some((a) => ` ${plain(a)}`.includes(` ${q}`))) return 4
    return Infinity
  }
  return rooms
    .filter((r) => r.door && r.name)
    .map((r) => ({ r, s: score(r) }))
    .filter((x) => x.s < Infinity)
    .sort((a, b) => a.s - b.s || a.r.floor - b.r.floor)
    .map((x) => x.r)
}
