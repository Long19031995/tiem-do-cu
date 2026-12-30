import type { Kind } from './kinds'
import type { RoomId } from './rooms'

export interface Stop { name: string; room: RoomId; pool?: Kind[]; dark?: boolean }
export interface World { name: string; pool: Kind[]; levels: Stop[]
  /** Miu và người chủ nơi đó nói gì khi mới tới */
  hello: [who: 'miu' | 'ba', line: string][] }

const KITCHEN: Kind[] = ['pot', 'kettle', 'toaster', 'bread', 'pumpkin', 'banana', 'eggs', 'cheese', 'teapot', 'melon', 'pan', 'pineapple']
const LIVING: Kind[] = ['cactus', 'radio', 'camera', 'lamp', 'guitar', 'yarn', 'gift', 'globe', 'tulip', 'books', 'hat', 'phones', 'sweater', 'umbrella']
const BED: Kind[] = ['bear', 'clock', 'pillow', 'slipper', 'bag', 'dryer', 'duck', 'jewel', 'blanket', 'frog', 'boots', 'hamper', 'sweater', 'books']

export const WORLDS: World[] = [
  { name: 'Nhà của Miu', pool: LIVING, hello: [['miu', 'Cơn gió lốc cuốn tung cả nhà rồi! Mình bắt đầu từ căn bếp nhé.']], levels: [
    { name: 'Bếp sau cơn gió', room: 'bep', pool: KITCHEN }, { name: 'Phòng khách rộn ràng', room: 'khach' }, { name: 'Giường ai mà bừa', room: 'ngu', pool: BED }, { name: 'Bữa tiệc dở dang', room: 'bep', pool: KITCHEN }, { name: 'Đêm nhạc trên sofa', room: 'khach' }] },
  { name: 'Khu vườn', hello: [['miu', 'Gió thổi đồ ra tận vườn này!'], ['ba', 'Nhớ nhặt bình tưới giúp bà, hoa khát rồi đấy.']],
    pool: ['watercan', 'seedling', 'boots', 'hat', 'tulip', 'cactus', 'pumpkin', 'melon', 'banana', 'pineapple', 'eggs', 'frog', 'kite', 'hamper'], levels: [
    { name: 'Dã ngoại bên hàng rào', room: 'vuon-a' }, { name: 'Nhà kho màu xanh', room: 'vuon-b' }, { name: 'Mùa bí ngô', room: 'vuon-a' }, { name: 'Diều mắc bụi cây', room: 'vuon-b' }, { name: 'Hội thi làm vườn', room: 'vuon-a' }] },
  { name: 'Trại trong rừng', hello: [['miu', 'Suỵt, có tiếng cú kêu. Mình cầm đèn đi trước nha.']],
    pool: ['lantern', 'guitar', 'pan', 'pot', 'kettle', 'boots', 'blanket', 'compass', 'camera', 'books', 'radio', 'hat', 'bread', 'umbrella'], levels: [
    { name: 'Lửa trại vừa tàn', room: 'trai-a' }, { name: 'Tủ đồ của kiểm lâm', room: 'trai-b' }, { name: 'Bữa khuya trong rừng', room: 'trai-a' }, { name: 'Đêm không trăng', room: 'trai-b', dark: true }, { name: 'Sáng mai nhổ trại', room: 'trai-a' }] },
  { name: 'Chợ nổi', hello: [['miu', 'Ghe hàng va vào nhau, trái cây lăn khắp bến!'], ['ba', 'Hồi trẻ bà bán nón lá ở đây đó.']],
    pool: ['nonla', 'coconut', 'pineapple', 'banana', 'melon', 'pumpkin', 'eggs', 'hamper', 'teapot', 'umbrella', 'tulip', 'lantern', 'pot'], levels: [
    { name: 'Bến ghe sáng sớm', room: 'cho-a' }, { name: 'Sạp trái cây', room: 'cho-b' }, { name: 'Mưa rào bất chợt', room: 'cho-a' }, { name: 'Trà đá đầu cầu', room: 'cho-b' }, { name: 'Phiên chợ Tết', room: 'cho-a' }] },
  { name: 'Chuyến tàu đêm', hello: [['miu', 'Tàu phanh gấp một cái, hành lý của cả toa rơi hết.']],
    pool: ['suitcase', 'umbrella', 'bag', 'hat', 'books', 'camera', 'phones', 'clock', 'teapot', 'sweater', 'bear', 'gift', 'pillow'], levels: [
    { name: 'Toa số bảy', room: 'tau-a' }, { name: 'Toa ăn', room: 'tau-b' }, { name: 'Qua đường hầm', room: 'tau-a', dark: true }, { name: 'Va li giống hệt nhau', room: 'tau-b' }, { name: 'Ga cuối lúc bình minh', room: 'tau-a' }] },
  { name: 'Tàu cướp biển', hello: [['miu', 'Thuyền trưởng bảo dọn sạch boong thì cho đi nhờ!']],
    pool: ['anchor', 'compass', 'lantern', 'hat', 'jewel', 'boots', 'coconut', 'banana', 'globe', 'shell', 'suitcase', 'guitar', 'potion'], levels: [
    { name: 'Boong tàu lắc lư', room: 'cuop-a' }, { name: 'Khoang thuyền trưởng', room: 'cuop-b' }, { name: 'Dừa rơi trúng đầu', room: 'cuop-a' }, { name: 'La bàn quay tít', room: 'cuop-b' }, { name: 'Chia kho báu', room: 'cuop-a' }] },
  { name: 'Đáy đại dương', hello: [['miu', 'Ục ục… may mà mình có bong bóng thở.']],
    pool: ['shell', 'starfish', 'anchor', 'duck', 'jewel', 'frog', 'teapot', 'camera', 'compass', 'crystal', 'helmet', 'boots', 'lamp'], levels: [
    { name: 'Vườn san hô', room: 'bien-a' }, { name: 'Phố cổ dưới nước', room: 'bien-b' }, { name: 'Vịt cao su lạc trôi', room: 'bien-a' }, { name: 'Vực sâu', room: 'bien-b', dark: true }, { name: 'Tiệc của bạch tuộc', room: 'bien-a' }] },
  { name: 'Nhà phù thuỷ', hello: [['miu', 'Cây chổi của mình… mượn ở đây thì phải?'], ['ba', 'Trả bạn ấy một căn phòng gọn là huề.']],
    pool: ['potion', 'crystal', 'witchhat', 'candle', 'books', 'frog', 'pumpkin', 'pot', 'clock', 'cactus', 'jewel', 'lantern', 'yarn'], levels: [
    { name: 'Lớp học bay', room: 'phuthuy-a' }, { name: 'Nồi thuốc trào', room: 'phuthuy-b' }, { name: 'Mười hai giờ đêm', room: 'phuthuy-a', dark: true }, { name: 'Ếch hay hoàng tử', room: 'phuthuy-b' }, { name: 'Dạ hội bí ngô', room: 'phuthuy-a' }] },
  { name: 'Trạm vũ trụ', hello: [['miu', 'Mất trọng lực mười phút, giờ thì nhìn xem!']],
    pool: ['helmet', 'rocket', 'robot', 'planet', 'phones', 'camera', 'radio', 'clock', 'globe', 'dryer', 'toaster', 'cactus', 'duck'], levels: [
    { name: 'Khoang điều khiển', room: 'vutru-a' }, { name: 'Phòng thí nghiệm', room: 'vutru-b' }, { name: 'Robot tập nấu ăn', room: 'vutru-a' }, { name: 'Tiết kiệm điện', room: 'vutru-b', dark: true }, { name: 'Đón khách sao Hoả', room: 'vutru-a' }] },
  { name: 'Thành phố trên mây', hello: [['ba', 'Miu ơi! Bà đợi con ở đây lâu lắm rồi.'], ['miu', 'Thì ra gió đưa mọi thứ lên chỗ bà… Mình dọn nốt rồi về nhà nhé!']],
    pool: ['balloon', 'kite', 'pillow', 'bear', 'umbrella', 'gift', 'planet', 'candle', 'yarn', 'rocket', 'tulip', 'blanket', 'crystal'], levels: [
    { name: 'Bậc thang mây', room: 'may-a' }, { name: 'Tiệm bóng bay', room: 'may-b' }, { name: 'Cầu vồng sau mưa', room: 'may-a' }, { name: 'Quà gửi nhầm địa chỉ', room: 'may-b' }, { name: 'Về nhà với bà', room: 'may-a' }] },
]
