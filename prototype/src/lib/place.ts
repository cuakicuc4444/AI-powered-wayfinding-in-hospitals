import type { MapData, Point, Room } from './types'

/** Nơi có tên gần một điểm nhất, dùng để nói "gần Nhà thuốc". */
export function nearest(map: MapData, floor: number, [x, y]: Point, except?: string): Room | undefined {
  const far = (r: Room) => Math.hypot(r.door![0] - x, r.door![1] - y)
  return map.rooms
    .filter((r) => r.floor === floor && r.door && r.id !== except && (r.kind === 'dest' || r.kind === 'exit' || r.kind === 'desk'))
    .sort((a, b) => far(a) - far(b))[0]
}

export const findRoom = (map: MapData, id: string | null | undefined) => map.rooms.find((r) => r.id === id && r.door)

/** "Phòng 204, tầng 2" hoặc "Tầng 1, gần Khám mắt" với nơi không có số. */
export function whereIs(map: MapData, room: Room) {
  if (room.code) return `Phòng ${room.code}, tầng ${room.floor}`
  const near = nearest(map, room.floor, room.door!, room.id)
  return `Tầng ${room.floor}${near ? `, gần ${near.name}` : ''}`
}

export const minutes = (seconds: number) => `${Math.max(1, Math.round(seconds / 60))} phút`
