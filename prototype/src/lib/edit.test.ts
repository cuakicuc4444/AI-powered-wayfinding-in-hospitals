import { beforeEach, describe, expect, it } from 'vitest'
import { hospital } from '../data/hospital'
import { carryClosure, checkMap, closedOn, closureImpact, compareMaps, edgeName } from './check'
import { addPath, addRoom, removePath, removeRoom, reshapeRoom, setDoor, setLandmark, straighten, updateRoom } from './edit'
import { findRoute } from './route'
import { closePaths, getStore, openPath, publishDraft, resetAll, restoreVersion, saveDraft } from './store'

const errors = (map = hospital) => checkMap(map).filter((i) => i.level === 'error').map((i) => i.text)
const room = (map: typeof hospital, id: string) => map.rooms.find((r) => r.id === id)!
const ids = (map: typeof hospital) => map.edges.map((e) => e.id).sort()

describe('kiểm tra bản đồ', () => {
  it('bản đồ mẫu không có lỗi hay cảnh báo', () => expect(checkMap(hospital)).toEqual([]))

  it('báo phòng bị cắt đường, phòng trùng số, phòng chồng nhau', () => {
    const lonely = hospital.edges.filter((e) => e.id.includes('2:50,20')).reduce((m, e) => removePath(m, e.id), hospital)
    expect(errors(lonely)).toContain('Từ cửa chính không đi tới được Nội soi.')
    expect(errors(updateRoom(hospital, 'kham-noi', { code: '102' }))).toContain('Khám nội và Khám ngoại cùng mang số 102.')
    expect(errors(reshapeRoom(hospital, 'kham-noi', [0, 0, 22, 10.5])).join()).toContain('Khám nội và Khám ngoại chồng lên nhau')
  })

  it('báo lối đi xuyên phòng', () => {
    expect(errors(addPath(hospital, 1, [32, 12], [32, 5])).join()).toContain('đi xuyên qua Khám ngoại')
  })
})

describe('sửa bản đồ', () => {
  it('không làm đổi bản gốc', () => {
    const before = JSON.stringify(hospital)
    removeRoom(reshapeRoom(hospital, 'kham-noi', [0, 0, 18, 10.5]), 'kham-mat')
    addPath(hospital, 1, [14, 20], [50, 20])
    expect(JSON.stringify(hospital)).toBe(before)
  })

  it('dời cửa đi rồi dời về thì đồ thị như cũ', () => {
    const away = setDoor(hospital, 'kham-noi', [6, 10.5])
    expect(errors(away)).toContain('Cửa Khám nội không mở ra lối đi nào.')
    const back = setDoor(setDoor(hospital, 'kham-noi', [16, 10.5]), 'kham-noi', room(hospital, 'kham-noi').door!)
    const plain = setDoor(hospital, 'kham-noi', room(hospital, 'kham-noi').door!)
    expect(ids(back)).toEqual(ids(plain))
  })

  it('phòng mới tự có cửa ra hành lang gần nhất và tìm được đường tới', () => {
    const small = reshapeRoom(hospital, 'kham-noi', [0, 0, 12, 10.5])
    const { map, id } = addRoom(small, 1, [14, 4, 5, 6.5])
    expect(room(map, id).door?.[1]).toBe(10.5)
    expect(findRoute(map, 'cua-chinh', id).ok).toBe(true)
    expect(errors(map)).toContain('Có phòng chưa đặt tên.')
    expect(room(updateRoom(map, id, { name: 'Phòng tiêm' }), id).ref).toBe('phòng tiêm')
    expect(room(updateRoom(map, id, { name: 'Tiêm chủng' }), id).ref).toBe('phòng Tiêm chủng')
  })

  it('đổi tên phòng thì mốc ở ngã rẽ đổi theo', () => {
    const map = updateRoom(hospital, 'kham-noi', { name: 'Khám tổng quát' })
    expect(map.nodes.some((n) => n.landmark === 'phòng Khám tổng quát')).toBe(true)
    expect(map.nodes.some((n) => n.landmark === 'phòng Khám nội')).toBe(false)
  })

  it('lối đi vẽ tay bám vào hành lang và nối được hai phía', () => {
    const [a, b] = straighten(hospital, 2, [14.4, 20.2], [31.5, 21])
    expect([a, b]).toEqual([[14, 20], [32, 20]])
    const map = addPath(hospital, 2, a, b)
    const old = findRoute(hospital, 'thang-may-2', 'kham-nhi')
    const now = findRoute(map, 'thang-may-2', 'kham-nhi')
    if (!old.ok || !now.ok) throw new Error()
    expect(now.route.length).toBeLessThan(old.route.length)
    expect(checkMap(map).some((i) => i.level === 'warning')).toBe(true)
  })

  it('kể lại đúng những gì đã đổi', () => {
    let map = updateRoom(hospital, 'kham-noi', { name: 'Khám tổng quát' })
    map = removeRoom(map, 'cang-tin')
    map = setLandmark(map, '1:32,28', 'cây cột lớn')
    const text = compareMaps(hospital, map).map((c) => c.text)
    expect(text).toContain('Khám nội: đổi tên thành Khám tổng quát')
    expect(text).toContain('Xóa Căng tin')
    expect(text).toContain('Mốc ở ngã rẽ: cây cột lớn')
    expect(compareMaps(hospital, hospital)).toEqual([])
    // Tách đoạn khi dời cửa không phải là thêm hay bỏ lối đi.
    expect(compareMaps(hospital, setDoor(hospital, 'kham-noi', [16, 10.5])).map((c) => c.text)).toEqual(['Khám nội: đổi chỗ cửa'])
  })
})

describe('lối đóng', () => {
  it('nói trước nơi nào mất đường và nơi nào phải đi xa hơn', () => {
    const lift = closureImpact(hospital, new Set(), new Set(['thang-may', 'thang-bo']))
    expect(lift.lost.filter((r) => r.floor === 2).length).toBeGreaterThan(5)
    const one = hospital.edges.find((e) => e.id === '1:32,24~1:32,28')!
    const impact = closureImpact(hospital, new Set(), new Set([one.id]))
    expect(impact.lost).toEqual([])
    expect(impact.longer.length).toBeGreaterThan(0)
    expect(edgeName(hospital, one)).toBe('Hành lang giữa, từ quầy Thu viện phí đến cuối sảnh chính')
  })

  it('vẫn đóng khi bản mới tách hoặc gộp đoạn đó', () => {
    const id = '1:17,28~1:32,28'
    expect(hospital.edges.some((e) => e.id === id)).toBe(true)
    const split = addPath(hospital, 1, [22, 28], [22, 29])
    expect(carryClosure(hospital, split, id).sort()).toEqual(['1:17,28~1:22,28', '1:22,28~1:32,28'])
    expect(carryClosure(split, hospital, '1:22,28~1:32,28')).toEqual([id])
    // Khách còn đi trên bản cũ vẫn tránh được lối vừa đóng trên bản mới.
    expect([...closedOn(split, hospital, new Set(['1:22,28~1:32,28']))]).toEqual([id])
  })
})

describe('phát hành', () => {
  beforeEach(resetAll)

  it('khách chỉ thấy bản nháp sau khi phát hành, và quay lại được', () => {
    saveDraft(updateRoom(hospital, 'kham-noi', { name: 'Khám tổng quát' }))
    expect(room(getStore().map, 'kham-noi').name).toBe('Khám nội')
    expect(publishDraft('Đổi tên')).toBe(2)
    expect(room(getStore().map, 'kham-noi').name).toBe('Khám tổng quát')
    restoreVersion(1)
    expect(room(getStore().map, 'kham-noi').name).toBe('Khám nội')
    expect(getStore().versions).toHaveLength(2)
  })

  it('lối đóng có hiệu lực ngay và còn nguyên sau khi phát hành', () => {
    closePaths(['1:17,28~1:32,28'], 'Lau sàn', undefined, 'Đóng')
    expect(getStore().closed.size).toBe(1)
    saveDraft(addPath(hospital, 1, [22, 28], [22, 29]))
    publishDraft('')
    expect([...getStore().closed].sort()).toEqual(['1:17,28~1:22,28', '1:22,28~1:32,28'])
    openPath('1:17,28~1:22,28', 'Mở')
    expect(getStore().closed.size).toBe(1)
  })

  it('lối hết giờ đóng thì tự mở', () => {
    closePaths(['thang-may'], 'Sửa chữa', Date.now() - 1, 'Đóng')
    expect(getStore().closed.size).toBe(0)
  })
})
