export const islands = [
  ['🦀', 'Đảo Thủy Triều', 'Cua Càng Đỏ', 'Bút Vẽ Địa Hình'],
  ['🦇', 'Hang Nhạc Ánh Sáng', 'Dơi Tai To', 'Hộp Nhạc Pha Lê'],
  ['🐸', 'Rừng Cây Kỳ Lạ', 'Ếch Cốm', 'Hạt Giống Phép Màu'],
  ['🐥', 'Vương Quốc Gió', 'Hải Âu Non', 'Cánh Buồm Gió'],
]
export const pets = ['🐦 Chim hát', '🐉 Rồng lá', '🦊 Cáo thám hiểm']
export const words = ['Mây', 'Sao', 'Kẹo', 'Cầu Vồng', 'Bí Ngô', 'Phiêu Lưu']
export const colors = ['#ff775c', '#965ad5', '#199585']
export const secrets = [
  'Sóng đôi',
  'Vịnh Sao',
  'Chuông bạc',
  'Dải sáng',
  'Cây cầu vồng',
  'Rừng tí hon',
  'Cánh én',
  'Gió ngược',
]
export const group = (i) => (i < 24 ? Math.floor(i / 6) : Math.floor((i - 24) / 2))
const bins = (values, unit, labels = ['Trái', 'Phải']) => ({ values, unit, labels, kind: 'bins', all: true })
const split = (n, u) => bins(Array(n).fill(1), u)
const cargo = (n) => ({ ...bins([n, 2, n + 1, 1], 'kg'), all: false })
const pay = (n) => ({
  ...bins([500, 500, 1000, 1000, 2000, 2000], 'đ', ['Trả tiền']),
  theme: 'money',
  price: n,
})
const path = (goal, options = [2, 3, 5]) => ({ goal, options, kind: 'path' })
const beats = (goal, options = [1, 2, 5]) => ({ goal, options, kind: 'beats' })
const tree = (goal, options = [2, 5]) => ({ goal, options, kind: 'tree' })
const clock = { kind: 'clock' }
const repair = (k) => ({
  kind: 'repair',
  goal: 10,
  notes: [2, 2, 2, 2, 2].map((v, i) => (i === k ? 1 : v)),
  options: [1, 2, 5],
})
const party = (k) => ({ kind: 'party', counts: [2 + k, 3, 1 + k], food: ['🍎', '🥕', '🍌', '🍓'][k] })
export function catalog(seed = 0) {
  const k = seed % 4,
    tide = 6 + k,
    cost = 2000 + k * 500
  return [
    [
      'Dấu chân biến mất',
      'number',
      'Ghép từng đôi, chạm vào dấu bị sóng xóa rồi đếm cả hai hàng.',
      { kind: 'feet' },
    ],
    [
      'Đồng hồ gọi biển',
      'clock',
      'Xoay kim qua 6, 7 và 8 giờ để thấy đủ ba mức nước. Dừng lúc nước rút (8 giờ).',
      { ...clock, tide: 8 },
    ],
    ['Con đường dưới nước', 'line', 'Từ 0, nối các bước để tới mốc 10.', path(10)],
    [
      'Cua tính nhầm',
      'div2',
      'Cua chia 12 viên ngọc thành 7 và 5. Chuyển ngọc để hai bạn nhận bằng nhau.',
      split(12, 'Ngọc'),
    ],
    [
      'Chiếc hang hai cửa',
      'lengthcalc',
      'Nước rút từ 8 đến 10 giờ. Mỗi giờ đi 2 m. Chọn cửa kịp tới trước khi nước lên.',
      { kind: 'door' },
    ],
    ['Vẽ bờ biển', 'lengthcalc', 'Vẽ bờ biển dài đúng 12 m. Mỗi bước tạo một mũi đất.', path(12)],
    [
      'Tiếng vọng thất lạc',
      'mult2',
      'Đếm tiếng vọng theo đôi. Có tất cả bao nhiêu tiếng?',
      { kind: 'echo', notes: [2, 2, 2, 2] },
    ],
    ['Chuông còn thiếu', 'pairs10', 'Đã có 6 nhịp. Thêm chuông để đủ 10.', { ...beats(10), base: [2, 2, 2] }],
    ['Dàn nhạc tí hon', 'add20', 'Xếp các tinh thể thành 10 nhịp.', beats(10)],
    ['Hai chiếc trống', 'div2', 'Chia đều cả 8 nhịp cho hai trống.', split(8, 'Nhịp')],
    ['Bức tường biết hát', 'missingadd', 'Sửa một viên để đủ 10 nhịp, mỗi viên dài bằng nhau.', repair(2)],
    ['Bản nhạc của riêng bé', 'add20', 'Soạn 10 nhịp bằng ít nhất hai loại tinh thể.', beats(10)],
    ['Cây Song Sinh', 'mult2', 'Mỗi cành có 2 quả. Trồng đủ 8 quả.', tree(8, [2])],
    ['Cây Ngôi Sao', 'mult5', 'Mỗi cành có 5 quả. Trồng đủ 20 quả.', tree(20, [5])],
    [
      'Khu vườn cân bằng',
      'multmeaning',
      'Chia cả 6 cành để hai vườn nhiều quả như nhau.',
      bins([2, 5, 2, 2, 5, 2], 'quả'),
    ],
    ['Túi hạt bí ẩn', 'chance', 'Túi có 🟢 🟢 🟡. Khi lấy một hạt, điều gì sẽ xảy ra?', { kind: 'chance' }],
    ['Bữa tiệc của Ếch', 'pictograph', 'Mỗi khách ăn một phần. Đọc biểu đồ và chuẩn bị vừa đủ.', party(0)],
    ['Khu vườn 20 quả', 'multmeaning', 'Trồng đúng 20 quả theo thứ tự bé thích rồi chọn trứng.', tree(20)],
    [
      'Cánh buồm kỳ quặc',
      'flatshapes',
      'Ghép các miếng vuông hoặc chữ nhật ngang để kín khung 2 × 2.',
      { kind: 'tiles' },
    ],
    ['Thuyền nghiêng rồi', 'kg', 'Đặt hết kiện lên hai bên thuyền để thuyền cân bằng.', cargo(3)],
    ['Chợ trên mây', 'money', 'Bé có 4.000 đ. Trả đúng 3.000 đ mua vải buồm.', pay(3000)],
    [
      'Dòng gió bí mật',
      'chaincalc',
      'Bay từ 0 tới 9 bằng cả gió xuôi và gió ngược. Đừng lùi qua 0.',
      path(9, [5, 3, -1]),
    ],
    ['Cuộc hẹn trên trời', 'clock', 'Bay mất 2 giờ. Đặt giờ xuất phát để đến đúng 10 giờ.', clock],
    [
      'Chuyến bay cuối cùng',
      'chaincalc',
      'Chọn buồm và màu, xếp hết hàng cân hai bên rồi bay từ 0 tới mốc 10.',
      { ...cargo(2), ...path(10, [3, 5, -2]) },
    ],
    [
      'Thủy triều bất ngờ',
      'clock',
      `Đặt đúng ${tide} giờ khi nước rút. Chọn ô cát khô.`,
      { ...clock, tide, tile: k },
    ],
    [
      'Con đường kho báu',
      'lengthcalc',
      `Qua ${['bãi đá', 'đồi cát', 'vịnh san hô', 'cầu gỗ'][k]} tới mốc ${10 + k}.`,
      path(10 + k, [2, 3 + k, 7]),
    ],
    ['Buổi hòa nhạc đêm', 'add20', `Soạn đúng ${8 + k} nhịp.`, beats(8 + k, [1, 3 + k])],
    [
      'Dơi hát sai rồi',
      'missingadd',
      `Sửa một nốt để mỗi viên dài ${k + 1} nhịp.`,
      {
        ...repair(k),
        goal: 5 * (k + 1),
        notes: Array.from({ length: 5 }, (_, i) => (i === k ? k + 2 : k + 1)),
        options: [1, 2, 3, 4],
      },
    ],
    [
      'Vườn cây đột biến',
      'multmeaning',
      `Trồng ${10 + 2 * k} quả trên luống số ${1 + k}.`,
      { ...tree(10 + 2 * k), row: k },
    ],
    ['Bữa tiệc bất ngờ', 'pictograph', 'Mỗi khách ăn một phần. Chuẩn bị vừa đủ theo biểu đồ.', party(k)],
    [
      'Gió đổi chiều',
      'chaincalc',
      `Tới mốc ${8 + k} bằng cả hai hướng gió. Không lùi qua 0.`,
      path(8 + k, [3 + 2 * k, 2, -1 - k]),
    ],
    [
      'Chuyến hàng kỳ quặc',
      'kg',
      `Cân hết hàng rồi trả đúng ${cost} đ phí vận chuyển trong 4.000 đ.`,
      { ...cargo(k + 2), fee: pay(cost) },
    ],
  ].map(([title, skill, prompt, s], id) => ({ id, title, skill, prompt, ...s }))
}
