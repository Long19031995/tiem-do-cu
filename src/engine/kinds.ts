/**
 * size: tỉ lệ so với hình vẽ gốc. Đồ gỗ tính 2 đơn vị một cm; đồ vật theo cỡ thật rồi nới nhẹ cho món bé (chìa khoá, len) còn thấy được.
 * Món bé thì phóng to để tìm, không vẽ to lên cho dễ bấm.
 * rx, ry: nửa bề ngang và bề cao khi đặt trong phòng; foot: từ tâm hình xuống tâm đáy. Đều đã nhân tỉ lệ. flat: món nằm dẹt trên mặt phẳng.
 */
const kind = (name: string, rx: number, ry: number, foot: number, size: number, flat = false) => ({ name, size, flat, rx: Math.round(rx * size), ry: Math.round(ry * size), foot: foot * size })
export const KINDS = {
  teapot: kind('Ấm trà', 46, 44, 30, 0.6),
  clock: kind('Đồng hồ', 39, 55, 41, 0.42),
  radio: kind('Radio', 52, 50, 19, 0.7),
  camera: kind('Máy ảnh', 47, 44, 21, 0.42),
  book: kind('Sách', 56, 43, 17, 0.52, true),
  lamp: kind('Đèn dầu', 31, 65, 48, 0.58),
  vase: kind('Bình hoa', 35, 55, 46, 0.66),
  hat: kind('Mũ', 56, 41, 11, 0.6),
  record: kind('Đĩa nhạc', 47, 29, 0, 0.7, true),
  yarn: kind('Cuộn len', 42, 42, 25, 0.4),
  key: kind('Chìa khoá', 50, 33, 0, 0.32, true),
  bell: kind('Chuông', 39, 49, 26, 0.4),
  cup: kind('Tách trà', 45, 35, 17, 0.44),
  doll: kind('Búp bê gỗ', 27, 51, 39, 0.56),
}

export type Kind = keyof typeof KINDS
export const ALL_KINDS = Object.keys(KINDS) as Kind[]
