import { colors, pets, secrets } from './archipelago-catalog.js'
import { positions, sum } from './archipelago-math.js'

const repeat = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('')
const dot = (x, y, r, c, attrs = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" ${attrs}/>`
const layer = (x, y, body) => `<g transform="translate(${x} ${y})">${body}</g>`
const svg = (body, label, h = 300) =>
  `<svg class="arch-art" role="img" aria-label="${label}" viewBox="0 0 600 ${h}">${body}</svg>`
const sea = `<defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="#202c68"/><stop offset=".72" stop-color="#9774b3"/><stop offset="1" stop-color="#ffbe97"/></linearGradient></defs>
<rect width="600" height="300" fill="url(#sky)"/>${dot(528, 62, 28, '#fff2bc')}${dot(518, 54, 25, '#42467f')}
<path d="M0 226Q140 210 290 225T600 220V300H0" fill="#236697"/>
${repeat(23, (i) => `<path d="M${(i * 157) % 600} ${235 + ((i * 27) % 62)}q13 4 25 0" stroke="#6dd1dd" stroke-width="3" fill="none"/>`)}`
export function chart(n) {
  return svg(
    sea +
      `<path d="M95 89Q210 0 300 59T508 98Q500 160 295 194L292 124" stroke="#ffe1aa" stroke-width="3" stroke-dasharray="6 8" fill="none"/>` +
      [
        [95, 89, '🦀'],
        [300, 59, '🦇'],
        [508, 98, '🐸'],
        [295, 194, '⛵'],
      ]
        .map(([x, y, c], i) =>
          layer(
            x,
            y,
            `
 <ellipse rx="69" ry="24" fill="#67ddd9"/><ellipse cy="-6" rx="60" ry="22" fill="#ffcf92"/><ellipse cy="-12" rx="54" ry="19" fill="${n >= i * 6 ? '#81ce98' : '#8b98ae'}"/>
 <text text-anchor="middle" font-size="36" y="-9">${n >= (i + 1) * 6 ? '🚩' : c}</text>`,
          ),
        )
        .join('') +
      '<text x="290" y="135" text-anchor="middle" fill="#fff" font-size="38">?</text>',
    'Hải đồ bốn đảo',
    255,
  )
}
function grove(seq) {
  return seq
    .map((v, i) =>
      layer(
        115 + (370 * (i + 0.5)) / seq.length,
        153 + (i % 2) * 10,
        `
 <path d="M0 16V-24" stroke="#794937" stroke-width="6" stroke-linecap="round"/>
 <ellipse cy="-20" rx="18" ry="26" fill="${v === 2 ? '#279972' : '#3ab578'}"/>
 ${repeat(v, (j) => dot(j % 2 ? 7 : -7, -34 + 7 * j, 4.7, v === 5 ? '#ffdb58' : '#ff7768', 'data-fruit'))}`,
      ),
    )
    .join('')
}
export const garden = (seq) =>
  svg(
    '<rect width="600" height="210" fill="#d2f2ed"/><ellipse cx="300" cy="165" rx="245" ry="28" fill="#92d981"/>' +
      `<g transform="translate(-120 -64) scale(1.4)">${grove(seq)}</g>`,
    'Vườn có ' + sum(seq) + ' quả',
    170,
  )
export function lamps(seq) {
  return seq
    .map((v, i) =>
      layer(
        115 + (370 * (i + 0.5)) / seq.length,
        205,
        `<path d="M0 -13V0" stroke="#594363" stroke-width="3"/>` +
          dot(0, 0, 7, colors[v % 3], `data-light="${i}"`),
      ),
    )
    .join('')
}
function ship(d) {
  const p = positions(d.seq),
    scale = 38.5 * Math.min(1, 12 / Math.max(...p))
  const route = p.map((x, i) => [85 + scale * x, 76 - (i % 2) * 28].join(',')).join(' ')
  return `<polyline points="${route}" fill="none" stroke="#fdefb4" stroke-dasharray="4 5"/>
 <g class="arch-ship" style="offset-path:path('M${route.replaceAll(' ', ' L')}');offset-rotate:0deg">
 <path d="M-24 0H24L14 11H-14Z" fill="#ffe2a5"/><path d="M0 0V-34" stroke="white" stroke-width="3"/>
 <path d="${d.pick ? 'M2 -32Q36 -20 21 -4H2Z' : 'M2 -32L24 -4H2Z'}" fill="${colors[d.color]}"/></g>`
}
export function whale(a) {
  const [coast, music, trees, sail] = a.favorites.map((v, i) => a.solutions[6 * i + 5][v])
  const line = positions(coast.seq)
    .map((x, i) => `${104 + x * 32},${177 + (i % 2 ? 1 : -1) * (coast.seq[i - 1] || 2) * 3}`)
    .join(' ')
  const sky = a.secrets
    .map((i) =>
      layer(
        22 + i * 76,
        22 + (i % 2) * 50,
        `<title>${secrets[i]}</title><path d="M0 0l16 10 17 -16" stroke="#fcdb93" fill="none"/>${dot(0, 0, 3, 'white')}${dot(16, 10, 4, '#ffde75')}${dot(33, -6, 3, 'white')}`,
      ),
    )
    .join('')
  return svg(
    sea +
      sky +
      `<g class="arch-whale">
 <path d="M500 180Q530 175 530 126Q559 126 561 152Q575 130 598 143Q593 188 522 195C470 290 135 313 60 241Q19 174 127 154Z" fill="#59b4db"/>
 <path d="M58 233Q153 274 408 254Q152 314 58 233" fill="#c2f2f4"/>
 ${dot(88, 211, 7, '#232954')}${dot(90, 208, 2, 'white')}${dot(106, 221, 6, '#ffb8a7')}
 <path d="M55 226q16 12 30 0M215 246q10 34 73 26" stroke="#245582" stroke-width="4" fill="none" stroke-linecap="round"/>
 ${a.stage >= 1 ? `<polygon points="104,150 488,150 ${line.split(' ').reverse().join(' ')}" fill="#90d889" stroke="#ffce84" stroke-width="12" stroke-linejoin="round"/><polyline points="${line}" stroke="#fff1bd" stroke-width="6" fill="none"/>` : ''}
 ${a.stage >= 2 ? lamps(music.seq) : ''}${a.stage >= 3 ? grove(trees.seq) : ''}
 ${a.stage >= 5 ? `<text class="arch-pet pet${a.pet}" x="290" y="184" font-size="36">${pets[a.pet].split(' ')[0]}</text>` : ''}</g>
 ${a.stage >= 4 ? ship(sail) : ''}`,
    'Cá Voi Mây · ' + a.secrets.length + ' chòm sao',
  )
}
export function play(root, seq, sound, loop = false) {
  if (!seq.length) return () => {}
  let context,
    timer,
    index = 0
  try {
    if (sound) context = new (window.AudioContext || window.webkitAudioContext)()
  } catch {}
  function next() {
    const v = seq[index],
      duration = v * 0.32
    root
      .querySelectorAll('[data-light]')
      .forEach((el) => el.classList.toggle('lit', Number(el.dataset.light) === index))
    if (context) {
      const o = context.createOscillator(),
        g = context.createGain()
      o.frequency.value = 262 * 2 ** ((v - 1) / 6)
      o.connect(g)
      g.connect(context.destination)
      g.gain.value = 0.09
      g.gain.exponentialRampToValueAtTime(0.001, context.currentTime + duration)
      o.start()
      o.stop(context.currentTime + duration)
    }
    index++
    if (loop) index %= seq.length
    timer = setTimeout(index === seq.length ? stop : next, duration * 1000)
  }
  function stop() {
    clearTimeout(timer)
    root.querySelectorAll('.lit[data-light]').forEach((el) => el.classList.remove('lit'))
    if (context) {
      context.close()
      context = null
    }
  }
  next()
  return stop
}

export function route(t, d) {
  const wind = t.id === 21 || t.id === 23 || t.id === 30
  const points = positions(d.seq)
  const min = Math.min(...points),
    max = Math.max(t.goal, ...points)
  const x = (n) => 40 + (520 * (n - min)) / (max - min)
  const y = (i) => (i === 0 ? 95 : 95 + (i % 2 ? 1 : -1) * 6 * Math.abs(d.seq[i - 1]))
  const path = points.map((n, i) => x(n) + ',' + y(i)).join(' ')
  const here = x(points.at(-1)),
    top = y(points.length - 1)
  const track = wind
    ? '<path d="M20 46h152q20 0 7-13M290 112h95q24 0 15 15" fill="none" stroke="white" stroke-width="7" stroke-linecap="round"/>'
    : `<polygon points="40,176 ${path} ${here},176" fill="#88cc91" stroke="#ffce84" stroke-width="10" stroke-linejoin="round"/>`
  return svg(
    `<rect width="600" height="182" fill="${wind ? '#c7e9ff' : '#72ced9'}"/>${track}
 <path d="M${x(t.goal)} 158V36h-34v19h34" fill="#e3554b" stroke="#8d4851" stroke-width="4"/>
 <polyline points="${path}" fill="none" stroke="#31536d" stroke-width="5" stroke-dasharray="7 6"/>
 ${points.map((n, i) => dot(x(n), y(i), 7, '#fff')).join('')}
 <text x="${here}" y="${top - 10}" font-size="40" text-anchor="middle">${wind ? '⛵' : '🐢'}</text>
 <g fill="#213f52" text-anchor="middle" font-size="22" font-weight="bold">
 ${repeat(Math.min(21, max - min + 1), (i) => `<text x="${x(i + min)}" y="173">${i + min}</text>`)}
 </g>`,
    'Đang ở mốc ' + points.at(-1) + ' · Đích ' + t.goal,
    182,
  )
}
