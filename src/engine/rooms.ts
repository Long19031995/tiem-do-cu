import type { Box, Room } from './room'

const box = (u: number, v: number, w: number, d: number, h: number, more: Partial<Box> = {}): Box => ({ u, v, w, d, h, ...more })
const table = (u: number, v: number, w: number, d: number, h: number) => box(u, v, w, d, h, { legs: true })

/** Khối đồ gỗ của từng cảnh, khớp với hình phong-<tên>.webp. Ba phòng đầu do Gemini vẽ; các cảnh còn lại vẽ tạm từ chính những khối này. */
export const ROOMS = {
  bep: { x0: 250, y0: 600, art: 'bep', wall: '#ffe7c0', boxes: [
      box(0, 140, 105, 120, 235), box(20, 0, 140, 105, 130), box(160, 0, 120, 105, 130), box(280, 0, 160, 105, 130), box(300, 0, 220, 42, 262, { z: 248 }),
      table(215, 265, 280, 150, 112), table(395, 480, 88, 88, 72), box(585, 215, 112, 112, 72)] },
  khach: { x0: 378, y0: 632, art: 'khach', wall: '#c8e8d8', boxes: [
      box(8, 165, 52, 180, 170, { bare: true }), box(8, 125, 142, 40, 105, { bare: true }), box(8, 345, 142, 52, 105, { bare: true }), box(60, 165, 90, 180, 66),
      box(170, 8, 232, 74, 90), table(259, 234, 156, 156, 80)] },
  ngu: { x0: 520, y0: 600, art: 'ngu', wall: '#e3d6ee', boxes: [
      box(0, 56, 92, 92, 108), box(0, 168, 26, 236, 185, { bare: true }), box(26, 172, 320, 228, 96), box(110, 0, 150, 84, 165),
      table(110, 475, 250, 104, 74), box(405, 360, 112, 112, 62)] },
  'vuon-a': { x0: 378, y0: 640, art: 'vuon-a', wall: '#8fd6ff', boxes: [box(150, 16, 230, 70, 62), box(16, 150, 70, 210, 62), box(230, 220, 180, 160, 112, { stem: true }), box(140, 440, 110, 110, 56, { round: true }), box(450, 270, 120, 110, 66, { round: true })] },
  'vuon-b': { x0: 250, y0: 620, art: 'vuon-b', wall: '#ffb27d', boxes: [box(20, 60, 110, 200, 120), box(160, 20, 200, 96, 74), box(480, 30, 130, 130, 92, { round: true }), box(200, 250, 200, 110, 60), box(440, 430, 130, 130, 54, { round: true }), box(180, 500, 100, 100, 74, { round: true })] },
  'trai-a': { x0: 378, y0: 640, art: 'trai-a', wall: '#5a4f9f', boxes: [box(150, 14, 190, 170, 200, { tent: true, bare: true }), box(20, 190, 80, 220, 56), box(220, 300, 220, 76, 52), box(480, 160, 120, 110, 78, { round: true }), box(130, 480, 110, 110, 60, { round: true })] },
  'trai-b': { x0: 520, y0: 610, art: 'trai-b', wall: '#1f2a5c', boxes: [box(20, 70, 150, 170, 130, { round: true }), box(210, 20, 120, 120, 72, { round: true }), box(200, 220, 170, 200, 190, { tent: true, bare: true }), box(420, 260, 76, 230, 54), box(180, 520, 130, 120, 64, { round: true }), box(40, 330, 110, 110, 60, { round: true })] },
  'cho-a': { x0: 250, y0: 610, art: 'cho-a', wall: '#9be0ff', boxes: [box(20, 14, 640, 170, 2, { bare: true }), box(60, 40, 330, 130, 52, { z: 2, round: true }), box(450, 36, 200, 130, 46, { z: 2, round: true }), box(120, 240, 130, 130, 60, { round: true }), box(300, 250, 150, 140, 84, { round: true }), box(500, 250, 110, 100, 64), box(260, 470, 140, 130, 54, { round: true })] },
  'cho-b': { x0: 520, y0: 610, art: 'cho-b', wall: '#f58f7c', boxes: [box(14, 20, 190, 640, 2, { bare: true }), box(44, 60, 130, 340, 52, { z: 2, round: true }), box(50, 450, 120, 190, 46, { z: 2, round: true }), box(250, 30, 120, 120, 104, { round: true }), box(240, 220, 120, 130, 74), box(410, 180, 130, 130, 60, { round: true }), box(270, 440, 150, 150, 56, { round: true })] },
  'tau-a': { x0: 378, y0: 630, art: 'tau-a', wall: '#3f6f9e', boxes: [box(14, 60, 30, 260, 120, { bare: true }), box(44, 60, 80, 260, 58), box(170, 14, 280, 30, 120, { bare: true }), box(170, 44, 280, 80, 58), table(230, 210, 170, 130, 86), box(130, 440, 140, 96, 66), box(480, 260, 100, 100, 58)] },
  'tau-b': { x0: 250, y0: 610, art: 'tau-b', wall: '#35608c', boxes: [box(14, 14, 110, 110, 190), box(170, 14, 330, 30, 120, { bare: true }), box(170, 44, 330, 80, 58), table(200, 240, 270, 110, 84), box(130, 440, 120, 90, 62), box(520, 240, 110, 110, 110), box(360, 470, 110, 90, 52)] },
  'cuop-a': { x0: 378, y0: 650, art: 'cuop-a', wall: '#7fd0f5', boxes: [box(170, 20, 110, 110, 120, { round: true }), box(300, 24, 110, 110, 86, { round: true }), box(20, 150, 110, 120, 96), box(20, 280, 120, 120, 58), box(220, 220, 200, 170, 40), box(490, 180, 110, 110, 110, { round: true }), box(170, 480, 140, 130, 46, { round: true })] },
  'cuop-b': { x0: 520, y0: 620, art: 'cuop-b', wall: '#b9814e', boxes: [box(14, 60, 100, 190, 150), box(150, 14, 170, 80, 112), table(200, 210, 260, 170, 96), box(30, 320, 110, 110, 100, { round: true }), box(160, 520, 160, 96, 66), box(470, 400, 110, 110, 88, { round: true })] },
  'bien-a': { x0: 378, y0: 650, art: 'bien-a', wall: '#1f6fa8', boxes: [box(150, 20, 140, 120, 150, { round: true }), box(330, 24, 150, 130, 74, { round: true }), box(20, 170, 130, 190, 86, { round: true }), box(220, 220, 190, 170, 118, { stem: true }), box(160, 480, 160, 96, 62), box(480, 250, 120, 120, 56, { round: true })] },
  'bien-b': { x0: 250, y0: 630, art: 'bien-b', wall: '#132a5c', boxes: [box(20, 50, 130, 160, 130, { round: true }), box(180, 20, 120, 120, 112, { round: true }), box(330, 20, 120, 120, 66, { round: true }), box(190, 230, 220, 190, 122, { stem: true }), box(480, 60, 130, 130, 64, { round: true }), box(440, 350, 150, 130, 74, { round: true })] },
  'phuthuy-a': { x0: 378, y0: 630, art: 'phuthuy-a', wall: '#7a68ad', boxes: [box(120, 8, 260, 76, 190), box(8, 130, 80, 240, 112), table(230, 220, 190, 170, 92), box(480, 170, 96, 96, 70), box(140, 470, 150, 96, 62)] },
  'phuthuy-b': { x0: 520, y0: 610, art: 'phuthuy-b', wall: '#7a68ad', boxes: [box(8, 40, 90, 150, 200), box(8, 210, 120, 260, 72), box(160, 8, 170, 90, 120), table(220, 240, 170, 210, 88), box(150, 540, 190, 80, 56), box(430, 330, 100, 100, 64)] },
  'vutru-a': { x0: 378, y0: 630, art: 'vutru-a', wall: '#dfe8f2', boxes: [box(130, 8, 270, 96, 110), box(8, 130, 96, 220, 110), table(230, 220, 190, 160, 88), box(480, 180, 104, 104, 80), box(140, 470, 160, 96, 58)] },
  'vutru-b': { x0: 250, y0: 610, art: 'vutru-b', wall: '#c6d3e2', boxes: [box(8, 20, 100, 120, 210), box(150, 8, 330, 96, 96), box(530, 20, 104, 104, 130), table(190, 240, 280, 140, 86), box(400, 460, 120, 110, 60), box(130, 470, 110, 100, 60)] },
  'may-a': { x0: 378, y0: 650, art: 'may-a', wall: '#8f9dff', boxes: [box(150, 20, 230, 120, 120, { round: true }), box(20, 150, 120, 210, 78, { round: true }), box(230, 220, 190, 170, 120, { stem: true }), box(480, 190, 130, 130, 62, { round: true }), box(150, 470, 190, 120, 54, { round: true })] },
  'may-b': { x0: 520, y0: 620, art: 'may-b', wall: '#4a3f8f', boxes: [box(20, 50, 140, 180, 150, { round: true }), box(190, 20, 150, 120, 72, { round: true }), box(20, 260, 130, 190, 84, { round: true }), box(230, 220, 150, 150, 82), box(170, 500, 200, 130, 56, { round: true }), box(440, 330, 130, 130, 96, { round: true })] },
} satisfies Record<string, Room>
export type RoomId = keyof typeof ROOMS
