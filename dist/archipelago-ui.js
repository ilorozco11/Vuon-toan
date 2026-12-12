import { catalog, islands, group, pets, words, secrets } from './archipelago-catalog.js'
import { task, begin, confirmRun, suggested, open } from './archipelago-state.js'
import { coverage, draft, positions, rhythm, sum, totals } from './archipelago-math.js'
import { chart, garden, whale, play, route } from './archipelago-scene.js'
import { harborManipulator } from './harbor-manipulatives.js'
import { moveHarborPiece } from './harbor-math.js'

const all = catalog()
const btn = (key, label, on = false, main = false) =>
  `<button type="button" data-arch="${key}" class="${main ? 'btn' : 'harbor-control'}" aria-pressed="${on}">${label}</button>`
const choices = (key, labels, current) =>
  `<div class="arch-row">${labels.map((s, i) => btn(key + '-' + i, s, i === current)).join('')}</div>`
const primary = (key, label) => btn(key, label, false, true)
const list = (n, render) => Array.from({ length: n }, (_, i) => render(i)).join('')
export function archLabel(a) {
  return a.active
    ? 'Tiếp tục · ' + task(a.active).title
    : a.solutions.length === 24
      ? 'Đến Đảo Cá Voi'
      : a.solutions.length
        ? 'Khám phá · ' + all[a.solutions.length].title
        : 'Mở hải đồ kỳ diệu'
}
function map(a, learning, day) {
  const n = a.solutions.length,
    s = suggested(a, learning, day)
  return `<h1 tabindex="-1">Quần đảo Kỳ Diệu</h1>
 ${!n ? '<p>Rùa Con tìm thấy tấm hải đồ. “Hòn đảo cuối cùng chỉ xuất hiện khi có một nhà thám hiểm đủ trí tưởng tượng để tạo ra nó.”</p>' : ''}
 ${chart(n)}<p>${n}/24 nhiệm vụ · 🧩 ${Math.floor(n / 6)}/4 mảnh hải đồ · ✨ ${a.secrets.length}/8 bí mật</p>
 ${primary('next', archLabel(a) + ' →')}
 ${n === 24 && a.active ? btn('whale', 'Ghé Đảo Cá Voi') : ''}
 ${s && !a.active ? `<p>${btn('start-' + s.id, 'Chuyến gợi ý · ' + s.title)}</p>` : ''}
 <div class="arch-grid">${islands
   .map(
     (
       [icon, name, friend, gift],
       i,
     ) => `<section><h3>${icon} ${name}</h3><p>${friend} · ${Math.max(0, Math.min(6, n - i * 6))}/6</p>
 ${n >= i * 6 + 6 ? `<b>🎁 ${gift}</b><p>${[2 * i, 2 * i + 1].map((j) => (a.secrets.includes(j) ? '✦ ' + secrets[j] : '☆')).join(' ')}</p>` : ''}
 ${
   n < i * 6
     ? '🔒'
     : a.active
       ? ''
       : `<details><summary>Nhiệm vụ và chuyến đi</summary>${all
           .filter((t) => group(t.id) === i && open(a, t.id))
           .map((t) => btn('start-' + t.id, (t.id >= 24 ? '⛵ ' : t.id < n ? '✓ ' : '') + t.title))
           .join('')}</details>`
 }
 </section>`,
   )
   .join('')}</div>`
}
function bar(seq) {
  return `<div class="arch-bar" aria-label="Thanh nhịp">${seq.map((v, i) => `<b data-light="${i}" style="flex:${v}" aria-label="${v} nhịp">${'●'.repeat(v)}</b>`).join('')}</div>${btn('play', '▷ Xem và nghe')}`
}
function work(r, selected, hand, help) {
  const t = task(r),
    d = r.d,
    [icon, place, friend] = islands[group(t.id)]
  let html = ''
  if (t.values) {
    for (const key of t.fee ? ['bins', 'fee'] : ['bins']) {
      const spec = key === 'fee' ? t.fee : t,
        [x, y] = totals(spec, d[key])
      html += `<div data-box="${key}"><p>Chọn món rồi chọn chỗ đặt, hoặc kéo món vào ô.</p>
   ${harborManipulator({ ...spec, kind: 'bins' }, { answer: d[key], selected: selected?.key === key ? selected.id : null })}
   <b>${spec.price ? x + ' đ / ' + spec.price + ' đ' : x + ' ' + spec.unit + ' · ' + y + ' ' + spec.unit}</b>
   ${spec.unit === 'kg' ? `<div class="arch-load" style="transform:rotate(${Math.sign(y - x) * 13}deg)">⛵</div>` : ''}</div>`
    }
  }
  if (t.id === 23)
    html +=
      choices('pick', ['◢ Tam giác', '◗ Buồm cong'], d.pick) +
      choices('color', ['Đỏ', 'Tím', 'Xanh'], d.color)
  if (t.id === 17) html += choices('pick', ['🥚 Trứng tròn', '🪺 Trứng đốm', '🥚 Trứng dài'], d.pick)
  if (t.row !== undefined) html += choices('row', ['Luống 1', 'Luống 2', 'Luống 3', 'Luống 4'], d.row)
  if (group(t.id) === 1) html += bar(rhythm(t, d))
  if (t.kind === 'feet')
    html += `<p>Chạm từng cột để ghép đôi.</p>${list(4, (i) => btn('pair-' + i, '🐾<br>' + (i === 2 ? '🌊' : '🐾'), d.seq.includes(i)))}<p>Dấu nào bị xóa?</p>${choices('pick', ['Cột 1', 'Cột 2', 'Cột 3', 'Cột 4'], d.pick)}`
  if (t.kind === 'party')
    html +=
      '<p>Mỗi ' +
      t.food +
      ' là một phần.</p>' +
      t.counts
        .map(
          (n, i) => '<div class="arch-count">' + ['🐰', '🐸', '🦊'][i] + ' │ ' + t.food.repeat(n) + '</div>',
        )
        .join('')
  if (['feet', 'party', 'echo'].includes(t.kind))
    html +=
      '<p>Tổng cộng</p>' +
      harborManipulator({ kind: 'ruler', count: 13, start: 0, step: 1 }, { answer: d.number })
  if (t.kind === 'door') html += choices('pick', ['🐚 Cửa 3 m', '🪸 Cửa 5 m'], d.pick)
  if (t.kind === 'chance')
    html += ['Lấy được hạt xanh hoặc vàng', 'Lấy được hạt xanh', 'Lấy được hạt đỏ']
      .map(
        (s, i) =>
          '<p>' + s + '</p>' + choices('chance' + i, ['Chắc chắn', 'Có thể', 'Không thể'], d.answers[i]),
      )
      .join('')
  if (t.kind === 'clock') {
    const low = d.hour === t.tide && !d.minute
    html +=
      harborManipulator(t, { answer: [d.hour, d.minute], target: hand }) +
      `<b>${d.hour} giờ ${d.minute} phút</b>`
    if (t.tide)
      html += `<div class="arch-tide" style="--level:${low ? 14 : d.hour === t.tide - 1 ? 48 : 86}%">${low ? 'Nước rút' : d.hour === t.tide - 1 ? 'Nước ngang bờ' : 'Nước cao'}</div>`
    if (t.id === 24)
      html += choices(
        'pick',
        Array.from({ length: 4 }, (_, i) => (low && i === t.tile ? '🏖️ Cát' : '🌊')),
        d.pick,
      )
  }
  if (t.kind === 'tiles') {
    const c = coverage(d.tiles)
    html +=
      choices('pick', ['■ Vuông', '▬ Chữ nhật', 'Tẩy'], d.pick) +
      `<div class="arch-tiles">${list(4, (i) => btn('cell-' + i, c ? (c[i] > 1 ? '⚠' : d.tiles[i] === 2 ? '▬' : c[i] ? '■' : '·') : '↗', !!d.tiles[i]))}</div>${!c ? 'Miếng nhô ra ngoài khung.' : c.some((n) => n > 1) ? 'Hai miếng chồng lên nhau.' : ''}`
  }
  if (t.kind === 'repair')
    html +=
      '<p>Chọn viên cần sửa rồi chọn nhịp mới.</p>' +
      choices(
        'pick',
        rhythm(t, d).map((v) => '💎 ' + v),
        d.pick,
      )
  if (t.options) {
    if (t.kind === 'tree') html += garden(d.seq) + '<p>' + d.seq.length + ' cành · ' + sum(d.seq) + ' quả</p>'
    if (t.kind === 'path')
      html +=
        route(t, d) +
        '<p class="arch-track">' +
        positions(d.seq).join(' → ') +
        ' ' +
        (group(t.id) === 3 ? '⛵' : '🐢') +
        '</p>'
    html +=
      '<div class="arch-row">' +
      t.options
        .map((v) => btn('add-' + v, v + (t.kind === 'tree' ? ' quả' : t.kind === 'path' ? ' m' : ' nhịp')))
        .join('') +
      btn('undo', '↶ Lùi') +
      '</div>'
  }
  return `<small>${icon} ${place} · ${t.id >= 24 ? 'Chơi lại' : (t.id % 6) + 1 + '/6'}</small><h1 tabindex="-1">${t.title}</h1><p><b>${friend}</b> · ${t.prompt}</p>
 ${html}<hr>${primary('check', 'Xác nhận')}${btn('hint', help ? 'Ẩn gợi ý' : 'Gợi ý')}${btn('reset', 'Làm lại')}
 ${help ? `<p>${hints[t.kind]}</p>` : ''}`
}
const hints = {
  feet: 'Mỗi cột có hai dấu, kể cả cột có sóng.',
  clock: 'Dùng + giờ hoặc − giờ. Kim phút chỉ số 12 khi tròn giờ.',
  door: 'Tính xem trong hai giờ bé đi được bao nhiêu mét.',
  bins: 'Chuyển từng món. So sánh tổng với yêu cầu sau mỗi lần đặt.',
  path: 'Cộng bước đi, trừ bước lùi. Dùng ↶ nếu muốn đổi bước.',
  echo: 'Đếm thêm 2 cho mỗi cặp đèn.',
  beats: 'Đếm số chấm còn thiếu trước khi thêm viên.',
  repair: 'Tìm nhóm chấm khác các nhóm còn lại.',
  tree: 'Lấy số quả cần trồng trừ số quả đang có.',
  party: 'Cộng cả ba hàng từ trên xuống.',
  chance: 'Hạt không có trong túi thì không thể lấy ra.',
  tiles: 'Chọn miếng rồi chạm ô bắt đầu. Chữ nhật chiếm cả ô bên phải.',
}
function finale(a) {
  const n = a.stage
  return `<h1 tabindex="-1">Đảo ${a.name.map((i) => words[i]).join(' ') || 'Cá Voi'}</h1>
 ${n === 0 ? '<p>🧩 Bốn mảnh hải đồ vừa khớp! Cá Voi Mây nhô lên từ mặt biển. “Bé giúp mình tạo một hòn đảo trên lưng nhé!”</p>' : ''}
 ${whale(a)}
 ${
   n < 5
     ? primary('stage', n === 4 ? 'Cho trứng nở' : islands[n][3] + ' →')
     : `
 <p>${pets[a.pet]} · ${['Líu lo cùng nhạc!', 'Vẫy lá chào bé!', 'Đi tìm kho báu nào!'][a.pet]}</p>
 ${primary('show', '▷ Trình diễn')}
 <p>Ghép 2 hoặc 3 từ để đặt tên đảo.</p>${choices('word', words)}${btn('erase', '↶ Bớt từ')}
 <h3>Bạn đồng hành</h3>${a.pets.map((i) => btn('pet-' + i, pets[i], a.pet === i)).join('')}
 <p>Bầu trời ký ức · ${a.secrets.map((i) => secrets[i]).join(' · ') || 'Thử cách khác ở cuối mỗi đảo để tìm sao.'}</p>
 ${islands.map((v, i) => `<details><summary>${v[3]}</summary>${a.solutions[6 * i + 5].map((d, j) => btn('fav' + i + '-' + j, 'Bản ' + (j + 1) + ' · ' + d.seq.join(' + '), j === a.favorites[i])).join('')}${a.active ? '' : btn('start-' + (6 * i + 5), 'Tạo bản khác')}</details>`).join('')}`
 }`
}

function feedback(t, d) {
  if (t.values) {
    const [x, y] = totals(t, d.bins)
    if (t.price) return x < t.price ? 'Còn thiếu tiền rồi.' : 'Bé trả nhiều quá rồi.'
    if (d.bins.flat().length < t.values.length) return 'Còn đồ trong khay. Bé xếp hết nhé!'
    if (x !== y) return (x > y ? 'Bên trái' : 'Bên phải') + ' nhiều hơn rồi.'
    if (t.fee) return 'Thuyền đã cân. Kiểm tra lại tiền nhé!'
  }
  if (t.kind === 'path') {
    if (positions(d.seq).some((n) => n < 0)) return 'Có bước lùi qua mốc 0.'
    if (sum(d.seq) !== t.goal)
      return sum(d.seq) > t.goal ? 'Bé đã vượt qua cờ.' : 'Còn một đoạn nữa mới tới cờ.'
    return t.id === 23 ? 'Chọn đủ buồm và màu nhé!' : 'Thử thêm gió ngược nhé!'
  }
  if (t.kind === 'tree' && sum(d.seq) === t.goal)
    return t.id === 17 ? 'Chọn một quả trứng nhé!' : 'Kiểm tra lại số luống nhé!'
  if (t.kind === 'beats' && sum(rhythm(t, d)) === t.goal) return 'Thử dùng thêm một loại tinh thể nhé!'
  if (t.id === 1 && d.hour === 8 && !d.minute) return 'Bé đã xem đủ cả ba mức nước chưa?'
  return 'Chưa khớp rồi. Bé kiểm tra lại nhé!'
}

export function mountArchipelago(root, api) {
  let help = false
  let page = api.get().archipelago.active ? 'work' : 'map',
    pending,
    selected,
    hand = 0,
    drag,
    stop = () => {},
    notice = ''
  function render(focus) {
    stop()
    root.classList.remove('perform')
    const state = api.get(),
      a = state.archipelago
    root.innerHTML = `<div class="harbor arch"><nav>${btn('exit', '← La bàn')}${page !== 'map' ? btn('map', 'Hải đồ') : ''}${btn('sound', state.sound ? 'Tắt âm' : 'Bật âm')}</nav>
  <section class="panel"><div role="status">${notice}</div>${page === 'work' ? work(a.active, selected, hand, help) : page === 'whale' ? finale(a) : map(a, state.learning, api.day())}</section></div>`
    const target = [...root.querySelectorAll('button')].find((b) => key(b) === focus)
    if (target) {
      for (let p = target.parentElement; p && p !== root; p = p.parentElement)
        if (p.tagName === 'DETAILS') p.open = true
      target.focus({ preventScroll: true })
    } else root.querySelector('h1').focus()
  }
  function commit(change, after, focus) {
    const next = structuredClone(api.get())
    next.archipelago.recent = true
    change(next.archipelago, next)
    function attempt() {
      if (!api.commit(next)) {
        stop()
        pending = attempt
        root.innerHTML =
          '<div class="panel" role="alert">Chưa lưu được. Bé thử lại nhé. ' +
          btn('retry', 'Thử lưu lại') +
          '</div>'
        root.querySelector('button').focus()
        return
      }
      pending = null
      after?.()
      render(focus)
    }
    attempt()
  }
  const box = (b) => b.closest('[data-box]')?.dataset.box
  const key = (b) => b.dataset.arch || [box(b), b.dataset.harbor, b.dataset.value].join(':')
  function place(field, id, target) {
    selected = null
    commit(
      (a) => {
        const d = a.active.d
        d[field] = moveHarborPiece(d[field], id, target)
      },
      null,
      field + ':target:' + target,
    )
  }
  function clock(d, h, m) {
    d.hour = ((h + 11) % 12) + 1
    d.minute = (m + 60) % 60
    if (!d.minute && !d.seen.includes(d.hour)) d.seen.push(d.hour)
  }
  root.onclick = (e) => {
    const b = e.target.closest('button')
    if (!b) return
    if (pending) return b.dataset.arch === 'retry' && pending()
    const state = api.get(),
      a = state.archipelago,
      r = a.active,
      focus = key(b)
    let [op, ...rest] = (b.dataset.arch || '').split('-'),
      v = Number(rest.join('-'))
    if (b.dataset.harbor) {
      op = b.dataset.harbor
      v = Number(b.dataset.value)
    }
    notice = ''
    if (op === 'exit') return api.exit()
    if (op === 'sound') return commit((_, s) => (s.sound = !s.sound), null, focus)
    if (op === 'map' || op === 'whale') {
      page = op
      selected = null
      return render()
    }
    if (op === 'next') {
      if (r || a.solutions.length === 24) {
        page = r ? 'work' : 'whale'
        return render()
      }
      op = 'start'
      v = a.solutions.length
    }
    if (op === 'start')
      return commit(
        (a) => begin(a, v),
        () => {
          page = 'work'
          selected = null
          hand = 0
          help = false
        },
      )
    if (op === 'play' || op === 'show') {
      stop()
      if (op === 'show') {
        root.classList.toggle('perform')
        if (!root.classList.contains('perform')) {
          b.textContent = '▷ Trình diễn'
          return
        }
        b.textContent = 'Dừng trình diễn'
      }
      stop = play(
        root,
        op === 'play' ? rhythm(task(r), r.d) : a.solutions[11][a.favorites[1]].seq,
        state.sound,
        op === 'show',
      )
      return
    }
    if (page === 'whale')
      return commit(
        (a) => {
          if (op === 'stage') a.stage++
          if (op === 'word' && a.name.length < 3) a.name.push(v)
          if (op === 'erase') a.name.pop()
          if (op === 'pet') a.pet = v
          if (op.startsWith('fav')) {
            const g = Number(op.at(-1))
            a.favorites[g] = v
            if (g === 2) a.pet = a.solutions[17][v].pick
          }
        },
        null,
        focus,
      )
    if (!r) return
    if (op === 'check') {
      let ok
      return commit(
        (_, s) => {
          ok = confirmRun(s, api.day())
        },
        () => {
          const saved = api.get().archipelago
          selected = null
          if (ok) {
            const gift = r.id < 24 && r.id % 6 === 5 ? ' · 🧩 ' + islands[group(r.id)][3] : ''
            notice =
              '✓ Đã lưu ' +
              task(r).title +
              gift +
              (saved.secrets.length > a.secrets.length ? ' · ✨ Bí mật mới!' : '') +
              (saved.pets.length > a.pets.length ? ' · Bạn mới!' : '')
            page = r.id === 23 ? 'whale' : 'map'
          } else notice = feedback(task(r), r.d)
        },
      )
    }
    if (op === 'hand') {
      hand = v
      return render(focus)
    }
    if (op === 'piece') {
      selected = { key: box(b), id: v }
      return render(focus)
    }
    if (op === 'target') {
      if (selected?.key === box(b)) place(box(b), selected.id, v)
      return
    }
    commit(
      (a) => {
        const run = a.active,
          d = run.d,
          t = task(run)
        if (op === 'hint') {
          run.helped = true
          help = !help
        }
        if (op === 'reset') {
          run.d = draft(t)
          selected = null
        }
        if (op === 'answer') d.number = v
        if (op === 'pair') d.seq = d.seq.includes(v) ? d.seq.filter((x) => x !== v) : [...d.seq, v]
        if (['pick', 'color', 'row'].includes(op)) {
          d[op] = v
          if (t.kind === 'repair') d.seq = []
        }
        if (op === 'cell' && d.pick >= 0) d.tiles[v] = [1, 2, 0][d.pick]
        if (op.startsWith('chance')) d.answers[Number(op.at(-1))] = v
        if (op === 'hour') clock(d, d.hour + v, d.minute)
        if (op === 'minute') clock(d, d.hour, d.minute + v * 5)
        if (op === 'undo') d.seq.pop()
        if (op === 'add') {
          if (t.kind === 'repair') d.seq = [v]
          else if (d.seq.length < 32) d.seq.push(v)
        }
      },
      null,
      focus,
    )
  }
  root.onpointerdown = (e) => {
    const b = e.target.closest('[data-harbor="piece"],[data-clock]')
    if (b) drag = { b, x: e.clientX, y: e.clientY }
  }
  root.onpointercancel = () => (drag = null)
  root.onpointerup = (e) => {
    if (!drag) return
    const { b, x, y } = drag
    drag = null
    if (Math.hypot(e.clientX - x, e.clientY - y) < 5) return
    if (b.hasAttribute('data-clock')) {
      const rect = b.getBoundingClientRect()
      const n =
        (12 +
          Math.round(
            (Math.atan2(e.clientX - rect.left - rect.width / 2, rect.top + rect.height / 2 - e.clientY) * 6) /
              Math.PI,
          )) %
        12
      commit((a) => {
        const d = a.active.d
        clock(d, hand ? d.hour : n || 12, hand ? n * 5 : d.minute)
      })
    } else {
      const target = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-drop]')
      if (target && box(b) === box(target))
        place(box(b), Number(b.dataset.value), Number(target.dataset.drop))
    }
  }
  render()
  return () => {
    stop()
    root.onclick = root.onpointerdown = root.onpointerup = root.onpointercancel = null
  }
}
