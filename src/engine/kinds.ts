/**
 * w, h: cỡ hình của món trong phòng, cạnh dài = 18·√(cm ngoài đời): đàn to hơn gối, gối to hơn ấm, ấm to hơn vịt cao su, mà món bé vẫn đủ to để chạm.
 * rx, ry: nửa bề ngang và bề cao; foot: từ tâm hình xuống tâm đáy; flat: món nằm dẹt, không cao.
 * color: màu dải sáng khi bay. mask: 16 hàng × 16 cột, chỗ nào thật sự có hình, để chạm vào khoảng trống quanh món thì không tính.
 */
const kind = (name: string, w: number, h: number, color: string, mask: string, flat = false) => {
  const rx = w / 2, ry = h / 2
  return { name, w, h, rx, ry, color, flat, foot: flat ? ry * 0.3 : Math.max(0, ry - rx * 0.3), rows: Array.from({ length: 16 }, (_, i) => parseInt(mask.slice(i * 4, i * 4 + 4), 16)) }
}
export const KINDS = {
  pot: kind('Nồi đỏ', 108, 78, '#dd5743', '018003c01ff83ffc7ffeffffbffdffff7ffe3ffc3ffc3ffc3ffc1ff80ff007e0'),
  kettle: kind('Ấm nước', 87, 92, '#7da3bd', '03f807fc0c02084208e209fa47fee7fe7ffe7fff3fff3fff1fff1fff0ffe03fc'),
  toaster: kind('Máy nướng', 97, 99, '#bab289', '03e00ff01ff83ff87ffefffeffffffffffffffffffffffffffff7fff03f80060'),
  bread: kind('Bánh mì', 92, 68, '#d58e4e', '03c00ff81ff83ffc7ffe7ffeffffffffffffffffffffffff7ffe7ffc1ff807e0'),
  pumpkin: kind('Bí ngô', 99, 95, '#ed8e3a', '004000c003c01ff83ffc7ffe7fffffffffffffffffffffff7ffe7ffe1ff807f0'),
  banana: kind('Chuối', 80, 73, '#e7b748', '0018003c003c003c00fe01ff03ff7fffffffffff7fff3ffe3ffe1ffc03f801e0'),
  eggs: kind('Rổ trứng', 99, 79, '#d49a67', '04028ff5fffdffffffffffffffff7ffe7ffe7ffe7ffe3ffc3ffc3ffc1ff807e0'),
  pan: kind('Chảo', 122, 88, '#756151', '00030007000f001c1ff87ff07ff0fff8fff8fff8fff8fff07ff07ff03fe00f80', true),
  cheese: kind('Phô mai', 65, 59, '#ebb657', '01e003fc07fe0fff3fff7ffffffffffffffffffffffffffffffefff0fd00e000'),
  cactus: kind('Xương rồng', 51, 84, '#d4885b', '03e00ff01ff83ffc7ffe7ffe7ffe7ffeffffffff7ffe7ffe3ffe3ffc3ffc1ff8'),
  radio: kind('Radio', 102, 97, '#abb7a0', '03f83fcc70fc7ffe7ffffffffffffffffffffffffffffffffffffffe7fc00c00'),
  camera: kind('Máy ảnh', 67, 50, '#825841', '3eec7ffe7fffffffffff7fff7fff7fff7fff7fff7fff7fff7fff7fff07ff003e'),
  lamp: kind('Đèn bàn', 82, 122, '#e7c384', '1ff81ff83ffc3ffc7ffe7ffeffffffff0ff003c00ff01ff81ff81ff80ff807e0'),
  guitar: kind('Đàn ghi-ta', 160, 180, '#e9b166', 'e000f000700018000c00060007e003f007fc07fe07ff03ff01ff01fe00fc0078', true),
  yarn: kind('Cuộn len', 62, 72, '#c56e6d', '00180010003303e71ffc3ff87ff87ffc7ffc7ffc7ffc7ff87ffcdff1139e0040'),
  gift: kind('Hộp quà', 89, 95, '#e2af68', '0c301e783ff87ffeffffffffffffffffffffffffffffffffffff3ffc0ff003c0'),
  globe: kind('Địa cầu', 79, 108, '#a09584', '00600ff83ffc7ffeffffffffffffffffffff7ffe3ffc1ff81fe007c01ff01ff0'),
  tulip: kind('Hoa tulip', 81, 111, '#c66c69', '0c381ff87ffefbef7ffe3fff7ffc3ffe0ff007e00ff01ff81ff80ff807f007e0'),
  bear: kind('Gấu bông', 96, 116, '#cc9261', '37f07ff87ff07ff03ff03ff03ff03ff03ff87ffcfffcffffffff3fff1f9e0700'),
  clock: kind('Đồng hồ', 53, 74, '#c86254', '0ff018187c3e7dbeffffffff7ffeffffffffffffffffffff7ffe3ffc1ff8318c'),
  pillow: kind('Gối', 127, 112, '#b59cc1', '18001ff01fff3fff3fff3ffe3ffe3ffe7ffe7ffe7ffcfffcfffc5ffc01fc001c', true),
  slipper: kind('Dép thỏ', 92, 72, '#da9896', '003000b001f807f837f83ffc3ffe7fffffffffffffffffff7ffc3ff00fe007c0', true),
  bag: kind('Túi xách', 94, 105, '#eab559', '03c006600e300c300c383ffe7ffe7ffe7ffe7ffffffffffffffffffffffc3f00'),
  dryer: kind('Máy sấy', 78, 88, '#8cbfb8', '6020fffeffffffffffff41fe007c007000f000f40ff2fffe7fde00c0008800f0'),
  duck: kind('Vịt cao su', 55, 60, '#efbb51', '00f803fc03fe07fe07fe07ff63fefffcfffcfffeffffffff7fff7ffe3ffc0ff8'),
  jewel: kind('Hộp nữ trang', 82, 84, '#be8353', '00f83ff87ff87ff0fff0fff0ffe0fff8fffe7fff7fff7fff7fff1ff80fc00600'),
  blanket: kind('Chồng chăn', 122, 107, '#e1a25d', '01c00ffc3ffe7ffe7ffe7ffe7fffffffffffffffffffffffffff3ffc0ff003c0'),
  pineapple: kind('Dứa', 50, 99, '#e39d41', '01001db06ffc1ffa7ffc7ffe1ff83ff83ffc7ffe7ffe7ffe7ffe7ffe3ffc1ff8'),
  sweater: kind('Áo len', 137, 127, '#ebb159', '03c01fe03ff87ffcfffefffeffffffffffffffffffffffff7ffe3ff81fe007c0', true),
  melon: kind('Dưa hấu', 99, 87, '#f57066', '03f80ffe1ffe3fff7fffffffffffffffffffffff7ffe7ffe3ffc1ffc0ff807e0', true),
  frog: kind('Ếch bông', 82, 99, '#a0c86e', '00c03fe03fe03ff07ff07fe03fe03ff03ffc7ffcffffffff7fff07c407c001c0'),
  boots: kind('Ủng', 85, 105, '#f7c24e', '006007e00fe30fff0fff0fff0fff0ffe0ffe1ffe7ffefffefffe7ffe07f807e0'),
  hamper: kind('Giỏ mây', 106, 142, '#d69f62', '1ff87ffeffffffffffffffffffffffff7ffe7ffe7ffe7ffe7ffe7ffe3ffc0ff0'),
  hat: kind('Mũ cói', 114, 72, '#e4b06f', '03c007e00ff00ff01ffc7ffe7ffeffffffffffffffffffff7ffe3ffc07f801e0', true),
  teapot: kind('Ấm trà', 86, 66, '#e3bc8f', '018003c007e007fecfffeff97ff97ffb7ffb7ffe3ffc3ff80ff807f007e003c0'),
  books: kind('Sách', 92, 81, '#e68565', '038007e01ff83ffc3ffc3ffc7ffe7ffeffffffffffff7fff3ffc0ff807e00180'),
  phones: kind('Tai nghe', 80, 77, '#cfa578', '01f007fc0ffe1e071c0338037c03fc07fc7ffcfefcfe7dfc79fc01fc01f800f0', true),
  anchor: kind('Mỏ neo', 132, 139, '#593223', '03c003c0066003c003c00ff00ff001804183e187e187e187718e3ffe1ff807f0'),
  balloon: kind('Bóng bay', 73, 127, '#ee647c', '0ff03ffc7ffeffffffffffffffff7ffe3ffc0ff003c001800100018000400080'),
  candle: kind('Nến', 47, 76, '#e4a438', '018003c003c003c0018007e00ff00ff00ff00ff00ff00ff01ff8ffffffff3ffc'),
  coconut: kind('Trái dừa', 68, 76, '#925b3d', '000c001c0ff01ff83ffc7ffeffffffffffffffffffffffff7ffe3ffc1ff807e0'),
  compass: kind('La bàn', 52, 60, '#e6b254', '0180000007e01ff83ffc7ffefffeffffffffffffffffffff7ffe3ffc1ff807e0', true),
  crystal: kind('Quả cầu pha lê', 77, 92, '#906c91', '07e01ff83ffc7ffeffffffffffffffffffff7ffe7ffe3ffc1ff81ff83ffc7ffe'),
  helmet: kind('Mũ phi hành', 105, 93, '#6b5c6e', '07e00ff01ff83ffc3ffc7ffeffffffffffffffff7ffc3ffc1ff83ffc3ffc3ffc'),
  kite: kind('Cánh diều', 119, 151, '#fec657', '018003c00ff01ff87ffeffff7ffe3ffc0ff007e003c001800100018000400080', true),
  lantern: kind('Đèn bão', 47, 99, '#e58646', '07e008103ffc7ffc7ffe7ffe7ffe7ffe7ffe7ffe7ffe7ffe7ffeffffffff7ffe'),
  nonla: kind('Nón lá', 117, 64, '#ddaf69', '0000018003c003c007e00ff00ff01ff83ffc3ffc7ffeffffffff7ffe1ff80d80', true),
  planet: kind('Đèn hành tinh', 105, 63, '#f09b58', '03c007e00ff70fff0ffd1ffb1fff1ffe1ffc1ff83ff87ff0eff0fff0ffe023c0'),
  potion: kind('Lọ thuốc phép', 58, 81, '#a266d1', '07e007e003c003c003c003c00ff03ffc7ffeffffffffffffffff7ffe7ffe1ff8'),
  robot: kind('Người máy', 92, 117, '#9bae90', '018001801ff03ffc3ffc3ffc3ffc3ffc3ffc5ffaffffffffffff5ffa0ff00ff0'),
  rocket: kind('Tên lửa', 93, 125, '#c67268', '018003c007e00ff00ff00ff01ff81ff81ff81ff81ff81ff83ffc7ffe83c10180'),
  seedling: kind('Chậu mầm', 61, 84, '#db794b', '001f007ffcff7efe7ff81f8001800180fffefffe7ffc3ffc3ffc3ff81ff81ff8'),
  shell: kind('Vỏ sò', 67, 60, '#e48a87', '0ff01ff83ffc7ffe7ffeffffffffffffffffffff7ffe7ffe3ffc1ff807e003c0', true),
  starfish: kind('Sao biển', 72, 66, '#f48342', '00000180018003c007e07ffeffff7ffe3ffc1ff81ff81ff81ff83ffc3c3c1008', true),
  suitcase: kind('Va li', 139, 105, '#c0865c', '07e000007ffeffffffffffffffffffffffffffffffffffffffffffffffffffff'),
  umbrella: kind('Cái ô', 153, 161, '#e76870', '000007e01ff83ffc7ffe7ffeffffffff899100000000000000000000000000a0'),
  watercan: kind('Bình tưới', 108, 69, '#5fb7a0', '20006000e7eceffe2fff1ff31ff31ff30ff30ff307f307fe07fe07fc07f007f0'),
  witchhat: kind('Mũ phù thuỷ', 114, 94, '#785693', '01f001e003c003c003c003e007e007e007e00ff01ff87ffeffffffff7ffe1ff8', true),
}

export type Kind = keyof typeof KINDS
export const ALL_KINDS = Object.keys(KINDS) as Kind[]

/** Điểm (dx, dy) tính từ tâm có rơi đúng vào hình không. */
export function touches(kind: Kind, dx: number, dy: number, flip = false): boolean {
  const k = KINDS[kind], i = Math.floor((((flip ? -dx : dx) + k.rx) / k.w) * 16), j = Math.floor(((dy + k.ry) / k.h) * 16)
  return i >= 0 && i < 16 && j >= 0 && j < 16 && ((k.rows[j] >> (15 - i)) & 1) === 1
}
