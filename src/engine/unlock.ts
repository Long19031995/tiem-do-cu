import { current, type Meta } from './meta'

/** Mở dần từng tính năng để người mới không bị ngợp: mỗi màn đầu chỉ thêm đúng một thứ. */
export type Feature = 'hint' | 'gifts' | 'room' | 'shop' | 'map' | 'magnet' | 'tasks' | 'pass' | 'pig'
export interface Unlock { id: Feature; /** mở khi đi tới màn này, đếm từ 1 */ at: number; name: string; line: string; /** dùng ngay trong ván chứ không phải ở màn chính */ play?: boolean }
export const UNLOCKS: Unlock[] = [
  { id: 'hint', at: 2, name: 'Gợi ý', line: 'Bí quá thì bấm bóng đèn, Miu chỉ ngay món cần lấy.', play: true },
  { id: 'gifts', at: 3, name: 'Quà mỗi ngày', line: 'Mỗi ngày ghé nhà Miu là có một món quà.' },
  { id: 'room', at: 4, name: 'Phòng của Miu', line: 'Dùng xu kiếm được để bày biện căn phòng.' },
  { id: 'shop', at: 5, name: 'Tiệm nhỏ', line: 'Đổi xu lấy đồ giúp sức cho những màn khó.' },
  { id: 'map', at: 6, name: 'Bản đồ', line: 'Mười vùng đất đang chờ. Quay lại chơi màn cũ để gom đủ sao.' },
  { id: 'magnet', at: 7, name: 'Nam châm', line: 'Hút một lúc ba món cho chiếc thùng đang cần.', play: true },
  { id: 'tasks', at: 8, name: 'Việc hằng ngày', line: 'Làm xong việc nhận quà và điểm mùa.' },
  { id: 'pass', at: 10, name: 'Mùa Gió Lốc', line: 'Gom sao để lên bậc, bậc nào cũng có quà.' },
  { id: 'pig', at: 12, name: 'Heo đất', line: 'Mỗi màn thắng, heo lại dành dụm thêm xu.' },
]
const of = (id: Feature) => UNLOCKS.find((u) => u.id === id)!
export const opensAt = (id: Feature) => of(id).at
export const opened = (m: Meta, id: Feature) => current(m) + 1 >= of(id).at
const mark = (id: Feature) => `mo-${id}`
/** tính năng vừa mở mà chưa giới thiệu */
export const news = (m: Meta, play: boolean): Unlock | undefined => UNLOCKS.find((u) => !!u.play === play && opened(m, u.id) && !m.seen.includes(mark(u.id)))
export const met = (m: Meta, id: Feature): Meta => ({ ...m, seen: [...m.seen, mark(id)] })
/** người đã chơi từ bản cũ: thứ gì đang dùng rồi thì không giới thiệu lại */
export const veteran = (m: Meta): Meta => (m.stars.length && !m.seen.some((x) => x.startsWith('mo-')) ? { ...m, seen: [...m.seen, ...UNLOCKS.filter((u) => opened(m, u.id)).map((u) => mark(u.id))] } : m)
