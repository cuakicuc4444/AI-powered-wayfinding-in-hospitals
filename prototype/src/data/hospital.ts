/**
 * Bệnh viện giả định, chỉ để minh họa. Không mô phỏng cơ sở có thật.
 * Đơn vị là mét, gốc tọa độ ở góc trên bên trái, y tăng xuống dưới.
 */
import type { MapData, MapEdge, MapNode, Point, Room } from '../lib/types'

export const APP_NAME = 'MediNav AI'

const SIZE: Point = [64, 40]

interface Corridor {
  id: string
  name: string
  axis: 'x' | 'y'
  /** Vị trí trục giữa hành lang. */
  at: number
  from: number
  to: number
}

const ring: Corridor[] = [
  { id: 'bac', name: 'Hành lang Bắc', axis: 'x', at: 12, from: 14, to: 50 },
  { id: 'nam', name: 'Hành lang Nam', axis: 'x', at: 28, from: 14, to: 50 },
  { id: 'tay', name: 'Hành lang Tây', axis: 'y', at: 14, from: 12, to: 28 },
  { id: 'giua', name: 'Hành lang giữa', axis: 'y', at: 32, from: 12, to: 28 },
  { id: 'dong', name: 'Hành lang Đông', axis: 'y', at: 50, from: 12, to: 28 },
]

const corridors: Record<number, Corridor[]> = {
  1: [...ring, { id: 'sanh', name: 'Sảnh chính', axis: 'y', at: 32, from: 28, to: 38 }],
  2: ring,
}

const junctionLandmarks: Record<string, string> = {
  '1:14,12': 'phòng Khám nội',
  '1:32,12': 'phòng Khám ngoại',
  '1:50,12': 'phòng Khám mắt',
  '1:14,28': 'quầy Tiếp nhận',
  '1:32,28': 'cuối sảnh chính',
  '1:50,28': 'Nhà thuốc',
  '2:14,12': 'phòng Khám tim mạch',
  '2:32,12': 'phòng Khám sản',
  '2:50,12': 'nhà vệ sinh',
  '2:14,28': 'cửa Hội trường',
  '2:32,28': 'lan can nhìn xuống sảnh',
  '2:50,28': 'phòng Phục hồi chức năng',
}

type RoomSpec = Room & { corridor?: string }

const roomSpecs: RoomSpec[] = [
  // Tầng 1
  { id: 'kham-noi', code: '101', name: 'Khám nội', ref: 'phòng Khám nội', floor: 1, kind: 'dest', rect: [0, 0, 20, 10.5], door: [11, 10.5], corridor: 'bac', aliases: ['nội tổng quát', 'huyết áp', 'tiểu đường'] },
  { id: 'kham-ngoai', code: '102', name: 'Khám ngoại', ref: 'phòng Khám ngoại', floor: 1, kind: 'dest', rect: [20, 0, 18, 10.5], door: [30, 10.5], corridor: 'bac', aliases: ['chấn thương', 'xương khớp'] },
  { id: 'kham-mat', code: '103', name: 'Khám mắt', ref: 'phòng Khám mắt', floor: 1, kind: 'dest', rect: [38, 0, 14, 10.5], door: [48, 10.5], corridor: 'bac', aliases: ['nhãn khoa', 'đo mắt'] },
  { id: 'wc-1b', name: 'Nhà vệ sinh', ref: 'nhà vệ sinh', floor: 1, kind: 'wc', rect: [52, 0, 12, 10.5], door: [54, 10.5], corridor: 'bac', aliases: ['toilet', 'wc'] },
  { id: 'sieu-am', code: '104', name: 'Siêu âm', ref: 'phòng Siêu âm', floor: 1, kind: 'dest', rect: [0, 13.5, 12.5, 13], door: [12.5, 20], corridor: 'tay', aliases: ['chẩn đoán hình ảnh'] },
  { id: 'x-quang', code: '105', name: 'X-quang', ref: 'phòng X-quang', floor: 1, kind: 'dest', rect: [15.5, 13.5, 15, 6.5], door: [30.5, 16.5], corridor: 'giua', aliases: ['chụp phim', 'chẩn đoán hình ảnh', 'xq'] },
  { id: 'vien-phi', code: '106', name: 'Thu viện phí', ref: 'quầy Thu viện phí', floor: 1, kind: 'dest', rect: [15.5, 20, 15, 6.5], door: [30.5, 24], corridor: 'giua', aliases: ['thanh toán', 'đóng tiền', 'thu ngân'] },
  { id: 'thang-bo-1', name: 'Thang bộ', ref: 'thang bộ', floor: 1, kind: 'stairs', rect: [33.5, 13.5, 6.5, 4], door: [33.5, 15], corridor: 'giua', aliases: ['cầu thang'] },
  { id: 'thang-may-1', name: 'Thang máy', ref: 'thang máy', floor: 1, kind: 'lift', rect: [33.5, 17.5, 6.5, 5], door: [33.5, 20], corridor: 'giua' },
  { id: 'nv-1', name: 'Khu nhân viên', ref: 'khu nhân viên', floor: 1, kind: 'staff', rect: [40, 13.5, 8.5, 13] },
  { id: 'nv-1b', name: '', ref: 'khu nhân viên', floor: 1, kind: 'staff', rect: [33.5, 22.5, 6.5, 4] },
  { id: 'xet-nghiem', code: '107', name: 'Xét nghiệm', ref: 'phòng Xét nghiệm', floor: 1, kind: 'dest', rect: [51.5, 13.5, 12.5, 13], door: [51.5, 20], corridor: 'dong', aliases: ['lấy máu', 'thử máu', 'nước tiểu'] },
  { id: 'wc-1n', name: 'Nhà vệ sinh', ref: 'nhà vệ sinh', floor: 1, kind: 'wc', rect: [0, 29.5, 12, 10.5], door: [10, 29.5], corridor: 'nam', aliases: ['toilet', 'wc'] },
  { id: 'tiep-nhan', code: '108', name: 'Tiếp nhận', ref: 'quầy Tiếp nhận', floor: 1, kind: 'dest', rect: [12, 29.5, 12, 10.5], door: [17, 29.5], corridor: 'nam', aliases: ['đăng ký khám', 'lấy số', 'bảo hiểm'] },
  { id: 'sanh', name: 'Sảnh chính', ref: 'sảnh chính', floor: 1, kind: 'open', rect: [24, 29.5, 16, 10.5] },
  { id: 'huong-dan', name: 'Quầy hướng dẫn', ref: 'quầy Hướng dẫn', floor: 1, kind: 'desk', rect: [35.5, 32, 4.5, 4.5], door: [35.5, 34], corridor: 'sanh', aliases: ['hỏi đường', 'thông tin'] },
  { id: 'cua-chinh', name: 'Cửa chính', ref: 'cửa chính', floor: 1, kind: 'exit', rect: [29.5, 39, 5, 1], door: [32, 39.5], corridor: 'sanh', aliases: ['lối ra', 'cổng'] },
  { id: 'nha-thuoc', code: '109', name: 'Nhà thuốc', ref: 'Nhà thuốc', floor: 1, kind: 'dest', rect: [40, 29.5, 12, 10.5], door: [47, 29.5], corridor: 'nam', aliases: ['mua thuốc', 'lĩnh thuốc', 'quầy thuốc'] },
  { id: 'cang-tin', code: '110', name: 'Căng tin', ref: 'Căng tin', floor: 1, kind: 'dest', rect: [52, 29.5, 12, 10.5], door: [54, 29.5], corridor: 'nam', aliases: ['ăn uống', 'nước', 'cà phê'] },
  // Tầng 2
  { id: 'tim-mach', code: '201', name: 'Khám tim mạch', ref: 'phòng Khám tim mạch', floor: 2, kind: 'dest', rect: [0, 0, 20, 10.5], door: [11, 10.5], corridor: 'bac', aliases: ['tim', 'điện tim'] },
  { id: 'kham-san', code: '202', name: 'Khám sản', ref: 'phòng Khám sản', floor: 2, kind: 'dest', rect: [20, 0, 24, 10.5], door: [30, 10.5], corridor: 'bac', aliases: ['thai', 'phụ khoa'] },
  { id: 'wc-2', name: 'Nhà vệ sinh', ref: 'nhà vệ sinh', floor: 2, kind: 'wc', rect: [44, 0, 20, 10.5], door: [52, 10.5], corridor: 'bac', aliases: ['toilet', 'wc'] },
  { id: 'kham-nhi', code: '203', name: 'Khám nhi', ref: 'phòng Khám nhi', floor: 2, kind: 'dest', rect: [0, 13.5, 12.5, 13], door: [12.5, 20], corridor: 'tay', aliases: ['trẻ em', 'em bé'] },
  { id: 'nv-2', name: 'Khu nhân viên', ref: 'khu nhân viên', floor: 2, kind: 'staff', rect: [15.5, 13.5, 15, 13] },
  { id: 'thang-bo-2', name: 'Thang bộ', ref: 'thang bộ', floor: 2, kind: 'stairs', rect: [33.5, 13.5, 6.5, 4], door: [33.5, 15], corridor: 'giua', aliases: ['cầu thang'] },
  { id: 'thang-may-2', name: 'Thang máy', ref: 'thang máy', floor: 2, kind: 'lift', rect: [33.5, 17.5, 6.5, 5], door: [33.5, 20], corridor: 'giua' },
  { id: 'nv-2b', name: 'Khu nhân viên', ref: 'khu nhân viên', floor: 2, kind: 'staff', rect: [40, 13.5, 8.5, 13] },
  { id: 'nv-2c', name: '', ref: 'khu nhân viên', floor: 2, kind: 'staff', rect: [33.5, 22.5, 6.5, 4] },
  { id: 'noi-soi', code: '204', name: 'Nội soi', ref: 'phòng Nội soi', floor: 2, kind: 'dest', rect: [51.5, 13.5, 12.5, 13], door: [51.5, 20], corridor: 'dong', aliases: ['dạ dày', 'tiêu hóa'] },
  { id: 'hoi-truong', name: 'Hội trường', ref: 'cửa Hội trường', floor: 2, kind: 'staff', rect: [0, 29.5, 24, 10.5] },
  { id: 'thong-tang', name: 'Khoảng thông tầng', ref: 'lan can', floor: 2, kind: 'void', rect: [24, 29.5, 16, 10.5] },
  { id: 'phuc-hoi', code: '205', name: 'Phục hồi chức năng', ref: 'phòng Phục hồi chức năng', floor: 2, kind: 'dest', rect: [40, 29.5, 24, 10.5], door: [47, 29.5], corridor: 'nam', aliases: ['vật lý trị liệu', 'tập'] },
]

/** Mã QR dán tại từng nơi. Nội dung mã là `/?tai=<id>`. */
export const QR_PLACES = ['cua-chinh', 'thang-may-1', 'thang-may-2', 'tiep-nhan', 'xet-nghiem', 'kham-noi', 'kham-nhi', 'phuc-hoi']

function build(): MapData {
  const nodes: MapNode[] = []
  const edges: MapEdge[] = []
  const key = (floor: number, x: number, y: number) => `${floor}:${x},${y}`

  for (const [floorKey, list] of Object.entries(corridors)) {
    const floor = Number(floorKey)
    // Cửa nằm ngoài hai đầu trục thì kéo dài hành lang tới đó.
    const points = new Map<string, Map<string, Point>>(list.map((c) => [c.id, new Map()]))
    const add = (c: Corridor, along: number) => {
      const p: Point = c.axis === 'x' ? [along, c.at] : [c.at, along]
      points.get(c.id)!.set(key(floor, ...p), p)
    }
    for (const c of list) {
      add(c, c.from)
      add(c, c.to)
      for (const other of list) {
        if (other.axis !== c.axis && other.at >= c.from && other.at <= c.to && c.at >= other.from && c.at <= other.to) add(c, other.at)
      }
    }
    for (const r of roomSpecs) {
      if (r.floor !== floor || !r.door || !r.corridor) continue
      const c = list.find((item) => item.id === r.corridor)!
      const along = c.axis === 'x' ? r.door[0] : r.door[1]
      add(c, r.id === 'cua-chinh' ? c.to : along)
    }
    for (const c of list) {
      const ordered = [...points.get(c.id)!.entries()].sort((p, q) => (c.axis === 'x' ? p[1][0] - q[1][0] : p[1][1] - q[1][1]))
      ordered.forEach(([id, [x, y]], i) => {
        if (!nodes.some((n) => n.id === id)) nodes.push({ id, floor, x, y, landmark: junctionLandmarks[id] })
        if (i === 0) return
        const [prevId, [px, py]] = ordered[i - 1]
        edges.push({ id: `${prevId}~${id}`, a: prevId, b: id, kind: 'walk', length: Math.hypot(x - px, y - py), corridor: c.name })
      })
    }
    for (const r of roomSpecs) {
      if (r.floor !== floor || !r.door || !r.corridor) continue
      const c = list.find((item) => item.id === r.corridor)!
      const [dx, dy] = r.door
      const foot: Point = r.id === 'cua-chinh' ? [c.at, c.to] : c.axis === 'x' ? [dx, c.at] : [c.at, dy]
      const doorId = `cua:${r.id}`
      nodes.push({ id: doorId, floor, x: dx, y: dy, roomId: r.id })
      edges.push({ id: `vao:${r.id}`, a: key(floor, ...foot), b: doorId, kind: 'walk', length: Math.hypot(dx - foot[0], dy - foot[1]), corridor: `Lối vào ${r.ref}` })
    }
  }
  edges.push(
    { id: 'thang-may', a: 'cua:thang-may-1', b: 'cua:thang-may-2', kind: 'lift', length: 0, corridor: 'Thang máy' },
    { id: 'thang-bo', a: 'cua:thang-bo-1', b: 'cua:thang-bo-2', kind: 'stairs', length: 0, corridor: 'Thang bộ' },
  )

  return {
    floors: [
      { level: 1, name: 'Tầng 1' },
      { level: 2, name: 'Tầng 2' },
    ],
    size: SIZE,
    rooms: roomSpecs.map(({ corridor: _corridor, ...room }) => room),
    nodes,
    edges,
  }
}

export const hospital: MapData = build()
