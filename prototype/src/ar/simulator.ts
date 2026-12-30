/**
 * Người đi bộ giả lập, đóng vai cả người dùng lẫn bộ định vị.
 * Sản phẩm thật thay file này bằng vị trí lấy từ camera.
 */
import { legEnd, pointAt, progressAt, project, type Progress } from '../lib/progress'
import { findRoute, findRouteFromPoint, type Route } from '../lib/route'
import type { MapData, MapNode, Point } from '../lib/types'

const SPEED = 2.2
const OFF_ROUTE_METRES = 2.5
const RELOCATE_RADIANS = 1.2

export type Phase = 'scan' | 'confirmed' | 'walk' | 'transfer' | 'refloor' | 'arrived' | 'no-path'
export type Notice = 'off-route' | 'closed' | 'reopened' | null

export interface Pose {
  position: Point
  floor: number
  /** Radian. 0 là hướng Bắc của bản vẽ, dương là quay trái. */
  yaw: number
}

const yawOf = ([x, y]: Point) => Math.atan2(-x, -y)
const shortest = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))

export class Simulator {
  route: Route | null = null
  leg = 0
  pose: Pose
  phase: Phase = 'scan'
  scanned = 0
  lost = false
  dark = false
  notice: Notice = null
  closed = new Set<string>()
  walking = false
  /** Vị trí cuối cùng còn chắc chắn, dùng khi mất định vị. */
  sure: Pose
  progress: Progress | null = null

  /** Lối do bảng mô phỏng đóng. */
  private own = new Set<string>()
  private track: MapNode[] = []
  private along = 0
  private onRoute = true
  private timer = 0
  private noticeTimer = 0
  private looked = 0
  private darkLeft = 0

  constructor(
    readonly map: MapData,
    fromId: string,
    public toId: string,
    closed: ReadonlySet<string> = new Set(),
  ) {
    this.closed = new Set(closed)
    const result = findRoute(map, fromId, toId, closed)
    const from = map.rooms.find((r) => r.id === fromId && r.door)
    if (!from) throw new Error(`Không có nơi ${fromId}`)
    const edge = map.edges.find((e) => e.id === `vao:${from.id}`)!
    const foot = map.nodes.find((n) => n.id === edge.a)!
    const door = map.nodes.find((n) => n.id === edge.b)!
    const away = from.kind === 'exit' ? -1 : 1
    this.pose = { position: [foot.x, foot.y], floor: from.floor, yaw: yawOf([(door.x - foot.x) * away, (door.y - foot.y) * away]) }
    this.sure = this.pose
    if (result.ok) this.follow(result.route)
    else this.phase = 'no-path'
  }

  private follow(route: Route) {
    this.route = route
    this.startLeg(0)
  }

  private startLeg(leg: number) {
    this.leg = leg
    this.track = this.route!.legs[leg]
    this.along = 0
    this.onRoute = true
    this.progress = progressAt(this.route!, leg, 0)
  }

  /** Hướng cần đi, nhìn trước vài mét để rẽ mượt. */
  get wantedYaw() {
    if (!this.route || !this.progress) return this.pose.yaw
    if (this.phase === 'transfer' || this.phase === 'arrived') {
      const [a, b] = this.route.legs[this.leg].slice(-2)
      return b ? yawOf([b.x - a.x, b.y - a.y]) : this.pose.yaw
    }
    const nodes = this.onRoute || this.offBy() < OFF_ROUTE_METRES ? this.route.legs[this.leg] : this.track
    const d = project(nodes, this.pose.position).d
    const ahead = pointAt(nodes, Math.min(d + 1.8, legEnd(this.route, this.leg))).point
    const dx = ahead[0] - this.pose.position[0]
    const dy = ahead[1] - this.pose.position[1]
    return Math.hypot(dx, dy) > 0.2 ? yawOf([dx, dy]) : yawOf(this.progress.heading)
  }

  private offBy() {
    return project(this.route!.legs[this.leg], this.pose.position).off
  }

  /** Người dùng cần quay sang phía nào thì mới thấy mũi tên. */
  get turnHint(): 'left' | 'right' | null {
    if (this.phase !== 'walk' || this.lost || this.dark) return null
    const diff = shortest(this.wantedYaw - this.pose.yaw)
    return Math.abs(diff) < 0.75 ? null : diff > 0 ? 'left' : 'right'
  }

  /** Lia quá nhanh thì hình nhòe, không tính là đã quét. */
  look(radians: number, blurred = false) {
    this.pose = { ...this.pose, yaw: shortest(this.pose.yaw + radians) }
    if (blurred) return
    if (this.phase === 'scan') this.scanned = Math.min(this.scanned + Math.abs(radians) * 0.35, 1)
    if (!this.lost) return
    this.looked += Math.abs(radians)
    if (this.looked >= RELOCATE_RADIANS) {
      this.lost = false
      this.checkRoute()
    }
  }

  loseTracking() {
    this.lost = true
    this.looked = 0
    this.sure = this.pose
  }

  goDark() {
    this.dark = true
    this.darkLeft = 5
    this.sure = this.pose
  }

  /** Lần tới sẽ đi thẳng qua chỗ phải rẽ. Trả về false nếu phía trước không có ngã nào để đi sai. */
  takeWrongTurn(): boolean {
    if (this.phase !== 'walk' || !this.route) return false
    const nodes = this.route.legs[this.leg]
    const now = project(nodes, this.pose.position).d
    const turns = this.route.steps.filter((s) => s.leg === this.leg && s.at > now + 0.5)
    let d = 0
    const at = nodes.map((n, i) => (d += i ? Math.hypot(n.x - nodes[i - 1].x, n.y - nodes[i - 1].y) : 0))
    for (const step of turns) {
      const i = at.findIndex((x) => Math.abs(x - step.at) < 0.01)
      if (i < 1) continue
      const incoming: Point = [Math.sign(nodes[i].x - nodes[i - 1].x), Math.sign(nodes[i].y - nodes[i - 1].y)]
      const options = this.corridorNeighbours(nodes[i]).filter((n) => n.id !== nodes[i - 1].id && n.id !== nodes[i + 1]?.id)
      const ahead = (n: MapNode, from: MapNode, dir: Point) => Math.sign(Math.round((n.x - from.x) * 10)) === dir[0] && Math.sign(Math.round((n.y - from.y) * 10)) === dir[1]
      const first = options.find((n) => ahead(n, nodes[i], incoming)) ?? options.find((n) => Math.sign(n.x - nodes[i].x) !== -incoming[0] || Math.sign(n.y - nodes[i].y) !== -incoming[1])
      if (!first) continue
      const dir: Point = [Math.sign(first.x - nodes[i].x), Math.sign(first.y - nodes[i].y)]
      const extra = [first]
      while (Math.hypot(extra.at(-1)!.x - nodes[i].x, extra.at(-1)!.y - nodes[i].y) < 6) {
        const more = this.corridorNeighbours(extra.at(-1)!).find((n) => ahead(n, extra.at(-1)!, dir))
        if (!more) break
        extra.push(more)
      }
      if (Math.hypot(extra.at(-1)!.x - nodes[i].x, extra.at(-1)!.y - nodes[i].y) < 3) continue
      const here: MapNode = { id: 'here', floor: this.pose.floor, x: this.pose.position[0], y: this.pose.position[1] }
      this.track = [here, ...nodes.slice(at.findIndex((x) => x > now + 0.01), i + 1), ...extra]
      this.along = 0
      this.onRoute = false
      return true
    }
    return false
  }

  private corridorNeighbours(node: MapNode) {
    return this.map.edges
      .filter((e) => e.kind === 'walk' && !e.id.startsWith('vao:') && !this.closed.has(e.id) && (e.a === node.id || e.b === node.id))
      .map((e) => this.map.nodes.find((n) => n.id === (e.a === node.id ? e.b : e.a))!)
  }

  /** Đóng một đoạn phía trước mà vẫn còn đường khác. */
  closeAhead(): boolean {
    if (this.phase !== 'walk' || !this.route) return false
    const nodes = this.route.legs[this.leg]
    const now = project(nodes, this.pose.position).d
    let d = 0
    for (let i = 1; i < nodes.length; i++) {
      const from = d
      d += Math.hypot(nodes[i].x - nodes[i - 1].x, nodes[i].y - nodes[i - 1].y)
      if (from <= now + 0.5) continue
      const edge = this.map.edges.find((e) => !e.id.startsWith('vao:') && ((e.a === nodes[i - 1].id && e.b === nodes[i].id) || (e.b === nodes[i - 1].id && e.a === nodes[i].id)))
      if (edge && this.tryClosing([edge.id])) return true
    }
    return this.route.legs.length > this.leg + 1 && this.tryClosing([this.route.steps.some((s) => s.kind === 'lift') ? 'thang-may' : 'thang-bo'])
  }

  /** Trang quản trị vừa đóng hoặc mở lối. Chỉ đổi đường khi tuyến phía trước bị chặn. */
  setClosures(official: ReadonlySet<string>) {
    this.closed = new Set([...official, ...this.own])
    if (this.phase === 'arrived') return
    if (this.phase !== 'no-path' && !this.blockedAhead()) return
    const result = this.routeFromHere(this.closed)
    if (!result.ok) {
      this.phase = 'no-path'
      this.walking = false
      return
    }
    this.follow(result.route)
    this.say(this.phase === 'no-path' ? 'reopened' : 'closed')
    if (this.phase === 'transfer' || this.phase === 'no-path') this.phase = 'walk'
  }

  private blockedAhead() {
    if (!this.route) return true
    const closedBetween = (a: MapNode, b: MapNode) => this.map.edges.some((e) => this.closed.has(e.id) && ((e.a === a.id && e.b === b.id) || (e.a === b.id && e.b === a.id)))
    const { legs } = this.route
    let d = 0
    const here = project(legs[this.leg], this.pose.position).d
    for (let l = this.leg; l < legs.length; l++) {
      if (l > this.leg && closedBetween(legs[l - 1].at(-1)!, legs[l][0])) return true
      for (let i = 1; i < legs[l].length; i++) {
        d += Math.hypot(legs[l][i].x - legs[l][i - 1].x, legs[l][i].y - legs[l][i - 1].y)
        if ((l > this.leg || d > here + 0.1) && closedBetween(legs[l][i - 1], legs[l][i])) return true
      }
    }
    return false
  }

  private tryClosing(ids: string[]) {
    const closed = new Set([...this.closed, ...ids])
    const result = this.routeFromHere(closed)
    if (!result.ok) return false
    for (const id of ids) this.own.add(id)
    this.closed = closed
    this.follow(result.route)
    this.say('closed')
    return true
  }

  closeEverything() {
    this.own.add(`vao:${this.toId}`)
    this.closed = new Set([...this.closed, `vao:${this.toId}`])
    this.phase = 'no-path'
    this.walking = false
  }

  /** Đổi nơi đến khi đang đi, ví dụ về quầy hướng dẫn. */
  goTo(toId: string): boolean {
    this.toId = toId
    const result = this.routeFromHere(this.closed)
    if (!result.ok) return false
    this.follow(result.route)
    this.phase = 'walk'
    return true
  }

  private routeFromHere(closed: ReadonlySet<string>) {
    const { yaw, position, floor } = this.pose
    // Quy hướng nhìn về trục hành lang gần nhất.
    const x = -Math.sin(yaw)
    const y = -Math.cos(yaw)
    const facing: Point = Math.abs(x) > Math.abs(y) ? [Math.sign(x), 0] : [0, Math.sign(y)]
    return findRouteFromPoint(this.map, floor, position, facing, this.toId, closed)
  }

  private say(notice: Notice) {
    this.notice = notice
    this.noticeTimer = 4.5
  }

  /** Đã đi thang xong. */
  ride() {
    if (this.phase !== 'transfer') return
    this.startLeg(this.leg + 1)
    const { point, heading } = pointAt(this.track, 0)
    this.pose = { position: point, floor: this.track[0].floor, yaw: yawOf(heading) }
    this.sure = this.pose
    this.phase = 'refloor'
    this.timer = 1.8
  }

  private checkRoute() {
    if (!this.route || this.phase !== 'walk') return
    const { d, off } = project(this.route.legs[this.leg], this.pose.position)
    if (off > OFF_ROUTE_METRES) {
      const result = this.routeFromHere(this.closed)
      if (result.ok) {
        this.follow(result.route)
        this.say('off-route')
      } else this.phase = 'no-path'
      return
    }
    this.progress = progressAt(this.route, this.leg, d)
  }

  tick(dt: number) {
    if (this.noticeTimer > 0 && (this.noticeTimer -= dt) <= 0) this.notice = null
    if (this.phase === 'scan') {
      this.scanned = Math.min(this.scanned + dt / 5, 1)
      if (this.scanned === 1) {
        this.phase = 'confirmed'
        this.timer = 1.8
      }
      return
    }
    if (this.phase === 'confirmed' || this.phase === 'refloor') {
      if ((this.timer -= dt) <= 0) this.phase = 'walk'
      return
    }
    if (this.phase === 'transfer' || this.phase === 'arrived') {
      this.turnTowards(this.wantedYaw, dt)
      return
    }
    if (this.phase !== 'walk' || !this.walking) return

    const target = this.onRoute ? this.wantedYaw : this.trackYaw()
    this.turnTowards(target, dt)
    // Quay người gần đúng hướng rồi mới bước.
    if (Math.abs(shortest(target - this.pose.yaw)) > 0.9) return
    const end = this.onRoute ? legEnd(this.route!, this.leg) : Infinity
    const step = Math.min(SPEED * dt, end - this.along)
    this.along += step
    this.pose = { ...this.pose, position: pointAt(this.track, this.along).point }
    if (this.dark && (this.darkLeft -= step) <= 0) this.dark = false
    if (this.lost || this.dark) return
    this.sure = this.pose
    this.checkRoute()
    if (this.onRoute && this.phase === 'walk' && this.progress!.atEnd) {
      this.phase = this.progress!.next.kind === 'arrive' ? 'arrived' : 'transfer'
      this.walking = false
    }
  }

  private trackYaw() {
    const ahead = pointAt(this.track, this.along + 1.8).point
    const dx = ahead[0] - this.pose.position[0]
    const dy = ahead[1] - this.pose.position[1]
    return Math.hypot(dx, dy) > 0.2 ? yawOf([dx, dy]) : this.pose.yaw
  }

  private turnTowards(yaw: number, dt: number) {
    const diff = shortest(yaw - this.pose.yaw)
    this.pose = { ...this.pose, yaw: shortest(this.pose.yaw + diff * Math.min(1, dt * 4)) }
  }
}
