export type Point = readonly [x: number, y: number]

export type RoomKind = 'dest' | 'wc' | 'desk' | 'exit' | 'lift' | 'stairs' | 'staff' | 'open' | 'void'

export interface Room {
  id: string
  /** Số phòng in trên biển cửa. Tiện ích không có số. */
  code?: string
  name: string
  /** Cách gọi khi dùng làm mốc trong câu chỉ dẫn. */
  ref: string
  floor: number
  kind: RoomKind
  /** x, y, rộng, cao tính bằng mét. */
  rect: readonly [number, number, number, number]
  door?: Point
  aliases?: string[]
}

export interface MapNode {
  id: string
  floor: number
  x: number
  y: number
  roomId?: string
  /** Mốc nhìn thấy được tại giao lộ. */
  landmark?: string
}

export type EdgeKind = 'walk' | 'lift' | 'stairs'

export interface MapEdge {
  id: string
  a: string
  b: string
  kind: EdgeKind
  length: number
  /** Tên hành lang, dùng ở trang quản trị. */
  corridor?: string
}

export interface MapData {
  floors: { level: number; name: string }[]
  /** Rộng, cao của tòa nhà tính bằng mét. */
  size: Point
  rooms: Room[]
  nodes: MapNode[]
  edges: MapEdge[]
}
