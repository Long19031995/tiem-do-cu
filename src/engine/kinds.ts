/** rx, ry: nửa bề ngang và bề cao của món đồ, dùng để tính che khuất. */
export const KINDS = {
  teapot: { name: 'Ấm trà', rx: 56, ry: 42 },
  clock: { name: 'Đồng hồ', rx: 44, ry: 50 },
  radio: { name: 'Radio', rx: 58, ry: 42 },
  camera: { name: 'Máy ảnh', rx: 52, ry: 38 },
  book: { name: 'Sách', rx: 42, ry: 52 },
  lamp: { name: 'Đèn dầu', rx: 32, ry: 58 },
  vase: { name: 'Bình hoa', rx: 36, ry: 54 },
  hat: { name: 'Mũ', rx: 58, ry: 36 },
  record: { name: 'Đĩa nhạc', rx: 50, ry: 50 },
  yarn: { name: 'Cuộn len', rx: 46, ry: 42 },
  key: { name: 'Chìa khoá', rx: 26, ry: 56 },
  bell: { name: 'Chuông', rx: 42, ry: 48 },
  cup: { name: 'Tách trà', rx: 46, ry: 36 },
  doll: { name: 'Búp bê gỗ', rx: 34, ry: 56 },
} as const

export type Kind = keyof typeof KINDS
export const ALL_KINDS = Object.keys(KINDS) as Kind[]
