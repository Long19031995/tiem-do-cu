/**
 * size: tỉ lệ so với hình vẽ gốc, để món to món nhỏ đúng như ngoài đời (chìa khoá nhỏ hơn radio).
 * rx, ry: nửa bề ngang và bề cao khi đặt trong phòng, đã nhân tỉ lệ. flat: món nằm dẹt trên mặt phẳng.
 */
const kind = (name: string, rx: number, ry: number, size: number, flat = false) => ({ name, size, flat, rx: Math.round(rx * size), ry: Math.round(ry * size) })
export const KINDS = {
  teapot: kind('Ấm trà', 56, 42, 1.0),
  clock: kind('Đồng hồ', 44, 50, 0.86),
  radio: kind('Radio', 52, 46, 1.08),
  camera: kind('Máy ảnh', 48, 40, 0.82),
  book: kind('Sách', 54, 40, 0.95, true),
  lamp: kind('Đèn dầu', 32, 58, 1.04),
  vase: kind('Bình hoa', 34, 54, 1.12),
  hat: kind('Mũ', 56, 34, 1.08),
  record: kind('Đĩa nhạc', 50, 31, 1.06, true),
  yarn: kind('Cuộn len', 42, 40, 0.76),
  key: kind('Chìa khoá', 49, 36, 0.68, true),
  bell: kind('Chuông', 41, 49, 0.78),
  cup: kind('Tách trà', 46, 34, 0.76),
  doll: kind('Búp bê gỗ', 31, 54, 0.96),
}

export type Kind = keyof typeof KINDS
export const ALL_KINDS = Object.keys(KINDS) as Kind[]
