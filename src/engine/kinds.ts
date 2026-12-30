/**
 * size: tỉ lệ so với hình vẽ gốc. Đồ gỗ tính 2 đơn vị một cm; đồ vật theo cỡ thật rồi nới nhẹ cho món bé (chìa khoá, len) còn thấy được.
 * Món bé thì phóng to để tìm, không vẽ to lên cho dễ bấm.
 * rx, ry: nửa bề ngang và bề cao khi đặt trong phòng, đã nhân tỉ lệ. flat: món nằm dẹt trên mặt phẳng.
 */
const kind = (name: string, rx: number, ry: number, size: number, flat = false) => ({ name, size, flat, rx: Math.round(rx * size), ry: Math.round(ry * size) })
export const KINDS = {
  teapot: kind('Ấm trà', 56, 42, 0.5),
  clock: kind('Đồng hồ', 44, 50, 0.42),
  radio: kind('Radio', 52, 46, 0.7),
  camera: kind('Máy ảnh', 48, 40, 0.42),
  book: kind('Sách', 54, 40, 0.52, true),
  lamp: kind('Đèn dầu', 32, 58, 0.62),
  vase: kind('Bình hoa', 34, 54, 0.68),
  hat: kind('Mũ', 56, 34, 0.6),
  record: kind('Đĩa nhạc', 50, 31, 0.68, true),
  yarn: kind('Cuộn len', 42, 40, 0.38),
  key: kind('Chìa khoá', 49, 36, 0.3, true),
  bell: kind('Chuông', 41, 49, 0.38),
  cup: kind('Tách trà', 46, 34, 0.4),
  doll: kind('Búp bê gỗ', 31, 54, 0.52),
}

export type Kind = keyof typeof KINDS
export const ALL_KINDS = Object.keys(KINDS) as Kind[]
