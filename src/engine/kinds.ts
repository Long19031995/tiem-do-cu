/**
 * w, h: cỡ hình của món trong phòng; vẽ to rõ như đồ chơi, khoảng 1/6 bề ngang căn phòng, vì hình là để tìm chứ không phải để đo.
 * rx, ry: nửa bề ngang và bề cao; foot: từ tâm hình xuống tâm đáy; flat: món nằm dẹt, không cao.
 * color: màu dải sáng khi bay. mask: 16 hàng × 16 cột, chỗ nào thật sự có hình, để chạm vào khoảng trống quanh món thì không tính.
 */
const kind = (name: string, w: number, h: number, color: string, mask: string, flat = false) => {
  const rx = w / 2, ry = h / 2
  return { name, w, h, rx, ry, color, flat, foot: flat ? ry * 0.3 : Math.max(0, ry - rx * 0.3), rows: Array.from({ length: 16 }, (_, i) => parseInt(mask.slice(i * 4, i * 4 + 4), 16)) }
}
export const KINDS = {
  pot: kind('Nồi đỏ', 128, 93, '#dd5743', '018003c01ff83ffc7ffeffffbffdffff7ffe3ffc3ffc3ffc3ffc1ff80ff007e0'),
  kettle: kind('Ấm nước', 112, 118, '#7da3bd', '03f807fc0c02084208e209fa47fee7fe7ffe7fff3fff3fff1fff1fff0ffe03fc'),
  toaster: kind('Máy nướng', 112, 113, '#bab188', '03e00ff81ff83ff87ffefffeffffffffffffffffffffffffffff7fff07f80060'),
  bread: kind('Bánh mì', 112, 83, '#d58f4e', '03c00ff01ff83ffc7ffe7ffeffffffffffffffffffffffff7ffe7ffc1ff807e0'),
  pumpkin: kind('Bí ngô', 112, 108, '#ed8e3a', '004000c003c01ff83ffc7ffe7fffffffffffffffffffffff7ffe7ffe1ff807f0'),
  banana: kind('Chuối', 106, 96, '#e7b748', '0018001c003c003c00fe01ff03ff7fffffffffff7fff3ffe3ffe1ffc03f801e0'),
  eggs: kind('Rổ trứng', 118, 95, '#d39a67', '04028ff7fffdffffffffffffffff7ffe7ffe7ffe7ffe3ffc3ffc3ffc1ff807e0'),
  pan: kind('Chảo', 136, 98, '#756151', '00030007000f001c1ff87ff07ff0fff8fff8fff8fff8fff07ff07ff03fe00f80', true),
  cheese: kind('Phô mai', 92, 83, '#ebb657', '01e003fc07fe0fff3fff7ffffffffffffffffffffffffffffffefff0fd00f000'),
  cactus: kind('Xương rồng', 84, 139, '#d4885b', '03e007f01ff83ffc7ffe7ffe7ffe7ffeffffffff7fff7ffe3ffe3ffc3ffc1ff8'),
  radio: kind('Radio', 122, 117, '#abb8a1', '03f83fcc70fc7ffe7ffffffffffffffffffffffffffffffffffffffe7fc00c00'),
  camera: kind('Máy ảnh', 102, 76, '#825841', '3fec7ffe7fffffffffff7fff7fff7fff7fff7fff7fff7fff7fff7fff07ff003e'),
  lamp: kind('Đèn bàn', 102, 151, '#e7c384', '1ff81ff83ffc3ffc7ffe7ffeffffffff0ff003c00ff01ff81ff81ff80ff807e0'),
  guitar: kind('Đàn ghi-ta', 160, 180, '#e9b166', 'e000f000700018000c00060007e003f007fc07fe07ff03ff01ff01fe00fc0078', true),
  yarn: kind('Cuộn len', 98, 114, '#c56e6d', '00180010003303e31ffc3ff87ff87ffc7ffc7ffc7ffc7ff87ffcdff1139e0040'),
  gift: kind('Hộp quà', 112, 120, '#e1af68', '0c301e783ff87ffeffffffffffffffffffffffffffffffffffff3ffc0ff003c0'),
  globe: kind('Địa cầu', 104, 143, '#a09584', '00600ff83ffc7ffeffffffffffffffffffff7ffe3ffc1ff81fc007c01ff01fe0'),
  tulip: kind('Hoa tulip', 104, 142, '#c66c69', '0e380ff87ffefbef7ffe2fff7ffc3ffe0ff007e00ff01ff81ff80ff807f007e0'),
  bear: kind('Gấu bông', 118, 143, '#cc9261', '37f07ff87ff07ff03ff03ff03ff03ff03ff87ffcfffcffffffff3fff1f9e0700'),
  clock: kind('Đồng hồ', 90, 127, '#c76253', '0ff018187c3e7dbeffffffff7ffeffffffffffffffffffff7ffe3ffc1ff8318c'),
  pillow: kind('Gối', 134, 118, '#b59cc1', '18001ff01fff3fff3fff3ffe3ffe3ffe7ffe7ffe7ffcfffcfffc5ffc01fc001c', true),
  slipper: kind('Dép thỏ', 112, 88, '#da9896', '003000b001f807f837f83ffc3ffe7fffffffffffffffffff7ffc3ff00fe007c0', true),
  bag: kind('Túi xách', 108, 121, '#eab559', '03c006600e300c300c383ffe7ffe7ffe7ffe7ffffffffffffffffffffffc3f00'),
  dryer: kind('Máy sấy', 110, 125, '#8dc0b8', '6020fffeffffffffffff01fe007c007000f000fc0ff2fffe7fde00c4008800f0'),
  duck: kind('Vịt cao su', 98, 107, '#efba51', '00f803fc03fc07fe07fe07ff63fefffcfffcfffeffffffff7fff7ffe3ffc0ff0'),
  jewel: kind('Hộp nữ trang', 112, 115, '#be8353', '00f83ff87ff87ff0fff0fff0ffe0fff8fffe7fff7fff7fff7fff1ff80f800600'),
  blanket: kind('Chồng chăn', 124, 109, '#e1a25d', '01c00ffc3ffe7ffe7ffe7ffe7fffffffffffffffffffffffffff3ffc0ff003c0'),
  pineapple: kind('Dứa', 74, 146, '#e39d41', '01001db06ffc3ff87ffc7ffe1ff83ff83ffc7ffe7ffe7ffe7ffe7ffe3ffc1ff0'),
  sweater: kind('Áo len', 124, 115, '#ebb159', '03c01fe03ff87ffcfffefffeffffffffffffffffffffffff7ffe3ff81fe007c0', true),
  melon: kind('Dưa hấu', 102, 90, '#f57066', '03f80ffe1ffe3fff7fffffffffffffffffffffff7ffe7ffe3ffc1ffc0ff807e0', true),
  frog: kind('Ếch bông', 102, 122, '#a0c86e', '00c03fe03fe03ff07ff07fe03fe03ff03ffc7ffcffffffff7fff07c407c001c0'),
  boots: kind('Ủng', 100, 123, '#f7c24e', '006007e00fe30fff0fff0fff0fff0ffe0ffe1ffe7ffefffefffe7ffe07f807e0'),
  hamper: kind('Giỏ mây', 118, 158, '#d69f62', '1ff87ffeffffffffffffffffffffffff7ffe7ffe7ffe7ffe7ffe7ffe3ffc0ff0'),
  hat: kind('Mũ cói', 120, 76, '#e4b06f', '03c007e00ff00ff01ffc7ffe7ffeffffffffffffffffffff7ffe3ffc07f801e0', true),
  teapot: kind('Ấm trà', 108, 82, '#e3bc8f', '018003c007e007fecfffeff97ff97ffb7ffb7ffe3ffc3ff80ff80ff007e003e0'),
  books: kind('Sách', 112, 98, '#e68565', '038007e01ff83ffc3ffc3ffc7ffe7ffeffffffffffff7fff3ffc0ff807e00180'),
  phones: kind('Tai nghe', 94, 90, '#cfa578', '01f007fc0ffe1e071c0338037c03fc07fc7ffcfefcfe7dfc79fc01fc01f800f0', true),
}

export type Kind = keyof typeof KINDS
export const ALL_KINDS = Object.keys(KINDS) as Kind[]

/** Điểm (dx, dy) tính từ tâm có rơi đúng vào hình không. */
export function touches(kind: Kind, dx: number, dy: number, flip = false): boolean {
  const k = KINDS[kind], i = Math.floor((((flip ? -dx : dx) + k.rx) / k.w) * 16), j = Math.floor(((dy + k.ry) / k.h) * 16)
  return i >= 0 && i < 16 && j >= 0 && j < 16 && ((k.rows[j] >> (15 - i)) & 1) === 1
}
