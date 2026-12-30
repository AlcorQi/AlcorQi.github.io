// 界面上的图。能用模型拍的都用模型拍，剩下的（按钮、网、激光球）画成 SVG。
const shots = {}
/** 拍好的照片，要用才拍，拍过就留着 */
export function pic(G, k) {
  if (shots[k]) return shots[k]
  const n = k.startsWith('gun') ? +k[3] : -1
  const c = n >= 0 ? G.portrait(k, { size: 270, a: -.72, x: -62, y: 56, roll: 0, lean: -.12, layer: 17 + n }) : k === 'gold' ? G.portrait('clown', { gold: 1 }) : k === 'hurt' ? G.portrait('angler', { hurt: .85 }) : k === 'glare' ? G.portrait('kraken', { size: 560, a: Math.PI / 2, y: -62 }) : k === 'kraken' ? G.portrait(k, { a: Math.PI / 2, size: 225, y: -8 }) : G.portrait(k)
  return shots[k] = c.toDataURL()
}
export const img = (G, k, cls = '') => `<img class="${cls}" src="${pic(G, k)}" alt="" draggable="false">`
const svg = (box, body, cls = '') => `<svg class="${cls}" viewBox="${box}" aria-hidden="true">${body}</svg>`
const line = body => svg('0 0 24 24', `<g fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">${body}</g>`)

export const COIN = svg('0 0 48 48', '<circle cx="24" cy="25.5" r="21.5" fill="#8f5204"/><circle cx="24" cy="23.5" r="21.5" fill="#f3a51f"/><circle cx="24" cy="23.5" r="17.2" fill="#ffcf47"/><path d="M24 6.3a17.2 17.2 0 0 0-14.4 26.6L33.4 9.1A17 17 0 0 0 24 6.3z" fill="#ffe48d"/><g fill="#b36a07"><ellipse cx="22" cy="25" rx="9" ry="5.8"/><path d="M28.5 25l8-5.4-2 5.4 2 5.4z"/></g><g fill="#fff6cf"><ellipse cx="21.4" cy="24" rx="9" ry="5.8"/><path d="M28 24l8-5.4-2 5.4 2 5.4z"/></g><circle cx="17" cy="22.8" r="1.3" fill="#b36a07"/>', 'coin')
export const ICON = {
  book: line('<path d="M12 6.5C9.5 4.7 6.5 4.3 3 4.5v13.8c3.5-.2 6.5.2 9 2 2.5-1.8 5.5-2.2 9-2V4.5c-3.5-.2-6.5.2-9 2zM12 6.5v13.8"/><path d="M5.8 10.8c1.6-1.5 3.4-1 4 .4-.6 1.4-2.4 1.9-4 .4zm0 0L5 9.8m.8 1L5 12.2"/>'),
  full: line('<path d="M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6"/>'),
  menu: line('<path d="M8.5 5v14M15.5 5v14" stroke-width="3.6"/>'),
  sfx: on => line(`<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor"/>${on ? '<path d="M15.5 9a4.5 4.5 0 0 1 0 6M18 6.3a8 8 0 0 1 0 11.4"/>' : '<path d="M16 9.5l5 5m0-5l-5 5"/>'}`),
  music: on => line(`<path d="M9 17.5V6l10-2v11.5"/><circle cx="6.5" cy="17.5" r="2.5" fill="currentColor"/><circle cx="16.5" cy="15.5" r="2.5" fill="currentColor"/>${on ? '' : '<path d="M3 3l18 18"/>'}`),
  home: line('<path d="M3.5 11.5L12 4l8.5 7.5M6 10v10h12V10"/>'),
  prev: line('<path d="M15 5l-7 7 7 7" stroke-width="4"/>'), next: line('<path d="M9 5l7 7-7 7" stroke-width="4"/>'),
  lock: svg('0 0 24 24', '<path d="M7.5 11V8a4.5 4.5 0 0 1 9 0v3" fill="none" stroke="#fff" stroke-width="2.6"/><rect x="5" y="10.5" width="14" height="10" rx="2.5" fill="#ffd34d"/><path d="M12 14v3" stroke="#6b3c00" stroke-width="2.4" stroke-linecap="round"/>', 'lock'),
  aim: svg('0 0 48 48', '<g fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"><circle cx="24" cy="24" r="13"/><path d="M24 5v10M24 33v10M5 24h10M33 24h10"/></g><circle cx="24" cy="24" r="3" fill="#ff6b4a"/>'),
}
const N = 14, TAU = Math.PI * 2, at = (r, a) => `${(50 + Math.cos(a) * r).toFixed(1)} ${(50 + Math.sin(a) * r).toFixed(1)}`
/** 一张网 */
export const NET = svg('0 0 100 100', `<g fill="none" stroke="#e9fbff" stroke-width=".8">${Array.from({ length: N }, (_, i) => `<path d="M50 50L${at(47, i / N * TAU)}"/>`).join('')}${[9, 18, 27, 36, 46].map((r, k) => `<path stroke-width="${k === 4 ? 1.8 : .8}" d="M${at(r, 0)}${Array.from({ length: N }, (_, i) => `Q${at(r * .86, (i + .5) / N * TAU)} ${at(r, (i + 1) / N * TAU)}`).join('')}"/>`).join('')}</g>${Array.from({ length: N }, (_, i) => { const [x, y] = at(47, i / N * TAU).split(' '); return `<circle cx="${x}" cy="${y}" r="2.3" fill="#ffcf4d" stroke="#8f5204" stroke-width=".7"/>` }).join('')}`, 'net')

const FLAKE = [['#062a44', 13], ['#ffffff', 6.5]].map(([c, w]) => `<g fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${[0, 60, 120].map(a => `<path transform="rotate(${a} 60 60)" d="M60 27V93M49 32L60 43L71 32M49 88L60 77L71 88"/>`).join('')}</g>`).join('') + '<circle cx="60" cy="60" r="6.5" fill="#8fdcff"/>'
/** 切换技能的小钮：里面是换过去之后的那个技能 */
const arrows = '<g fill="none" stroke-linecap="round" stroke-linejoin="round"><g stroke="#062a44" stroke-width="13"><path d="M14 44A49 49 0 0 1 98 29M98 29V12M98 29H81"/><path d="M106 76A49 49 0 0 1 22 91M22 91V108M22 91H39"/></g><g stroke="#ffe48a" stroke-width="6.5"><path d="M14 44A49 49 0 0 1 98 29M98 29V12M98 29H81"/><path d="M106 76A49 49 0 0 1 22 91M22 91V108M22 91H39"/></g></g>'
const RAY = '<g stroke-linecap="round"><path d="M38 82L82 38" stroke="#062a44" stroke-width="24"/><path d="M38 82L82 38" stroke="#ff9a2b" stroke-width="16"/><path d="M38 82L82 38" stroke="#fff" stroke-width="7"/></g>'
export const SWAP = i => svg('0 0 120 120', `<circle cx="60" cy="60" r="56" fill="#063b58"/><circle cx="60" cy="60" r="56" fill="none" stroke="#b9f0ff" stroke-opacity=".5" stroke-width="3"/><g transform="translate(60 60) scale(${i ? .62 : .78}) translate(-60 -60)">${i ? FLAKE : RAY}</g>${arrows}`)

/** 激光球：玻璃球里的能量随着命中往上涨，满了翻滚发光 */
const wave = (y, a) => `M-120 ${y}${Array.from({ length: 6 }, (_, i) => `q15 ${-a} 30 0t30 0`).join('')}V140H-120z`
export const ORB = svg('0 0 120 120', `<defs>
<radialGradient id="o-in" cx=".5" cy=".42" r=".62"><stop offset="0" stop-color="#0f4a66"/><stop offset="1" stop-color="#031a28"/></radialGradient>
<linearGradient id="o-ring" x1="0" y1="0" x2=".4" y2="1"><stop offset="0" stop-color="#fff0b0"/><stop offset=".35" stop-color="#f0a72a"/><stop offset=".6" stop-color="#9c5a0a"/><stop offset="1" stop-color="#ffd25e"/></linearGradient>
<linearGradient id="o-cold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8ff7ff"/><stop offset=".5" stop-color="#1fb4ea"/><stop offset="1" stop-color="#0a55b8"/></linearGradient>
<linearGradient id="o-hot" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3a0"/><stop offset=".45" stop-color="#ff9a2b"/><stop offset="1" stop-color="#e02d3c"/></linearGradient>
<linearGradient id="o-ice" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".4" stop-color="#a6ecff"/><stop offset="1" stop-color="#3f9bff"/></linearGradient>
<linearGradient id="o-beam" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity=".25"/></linearGradient>
<clipPath id="o-clip"><circle cx="60" cy="60" r="45"/></clipPath></defs>
<g class="rays">${Array.from({ length: 12 }, (_, i) => `<path d="M60 60L54 -6h12z" transform="rotate(${i * 30} 60 60)" fill="#ffe27a"/>`).join('')}</g>
<circle cx="60" cy="62" r="56" fill="#0005"/><circle cx="60" cy="60" r="55" fill="url(#o-ring)"/><circle cx="60" cy="60" r="47.5" fill="#4a2903"/><circle cx="60" cy="60" r="45" fill="url(#o-in)"/>
<g clip-path="url(#o-clip)"><g class="fill"><path class="w1" d="${wave(18, 7)}" fill="#7fe9ff66"/><path class="w2" d="${wave(20, 6)}" fill="url(#o-cold)"/><path class="w2 hot" d="${wave(20, 6)}" fill="url(#o-hot)"/><path class="w2 frost" d="${wave(20, 6)}" fill="url(#o-ice)"/>${[[38, 60, 3], [74, 84, 4], [58, 44, 2.2], [84, 52, 2.6], [46, 96, 3]].map(([x, y, r], i) => `<circle class="b" style="animation-delay:${-i * .7}s" cx="${x}" cy="${y}" r="${r}" fill="#ffffff66"/>`).join('')}</g></g>
<g class="mark cold">${FLAKE}</g><g class="mark beam"><g stroke="#062a44" stroke-width="7" stroke-linejoin="round" stroke-linecap="round"><path d="M44 70L74 40l6 6-30 30z"/><path d="M95.3 24.7 L87.3 37.6 L102.0 41.0 L87.3 44.4 L95.3 57.3 L82.4 49.3 L79.0 64.0 L75.6 49.3 L62.7 57.3 L70.7 44.4 L56.0 41.0 L70.7 37.6 L62.7 24.7 L75.6 32.7 L79.0 18.0 L82.4 32.7z"/><path d="M25 84l12-21q3-4 7-1l14 14q3 4-1 7L36 95q-4 2-7-1l-4-4q-2-3 0-6z"/></g><path d="M44 70L74 40l6 6-30 30z" fill="#fff"/><path d="M95.3 24.7 L87.3 37.6 L102.0 41.0 L87.3 44.4 L95.3 57.3 L82.4 49.3 L79.0 64.0 L75.6 49.3 L62.7 57.3 L70.7 44.4 L56.0 41.0 L70.7 37.6 L62.7 24.7 L75.6 32.7 L79.0 18.0 L82.4 32.7z" fill="#fff"/><circle cx="79" cy="41" r="7" fill="#ffd34d"/><path d="M25 84l12-21q3-4 7-1l14 14q3 4-1 7L36 95q-4 2-7-1l-4-4q-2-3 0-6z" fill="#ffd34d"/><path d="M33 72l15 15M38 63l19 19" stroke="#b36a07" stroke-width="3.5"/></g>
<path d="M27 47C31 31 45 21 61 21c-14 5-25 14-30 30-1 3-5 0-4-4z" fill="#fff" opacity=".5"/>${Array.from({ length: 8 }, (_, i) => { const a = (i + .5) / 8 * TAU; return `<circle cx="${(60 + Math.cos(a) * 51.2).toFixed(1)}" cy="${(60 + Math.sin(a) * 51.2).toFixed(1)}" r="2.3" fill="#fff3c2" stroke="#8f5204"/>` }).join('')}`, 'orb')
/** 自动射击：准星里连着飞出三发，外面两支箭头转圈 */
export const AUTO = svg('0 0 120 120', `<defs><radialGradient id="a-on" cx=".5" cy=".4" r=".65"><stop offset="0" stop-color="#c9ff8f"/><stop offset=".6" stop-color="#36b14a"/><stop offset="1" stop-color="#0d6b26"/></radialGradient></defs>
<circle cx="60" cy="62" r="56" fill="#0005"/><circle cx="60" cy="60" r="55" fill="url(#o-ring)"/><circle cx="60" cy="60" r="47.5" fill="#4a2903"/><circle cx="60" cy="60" r="45" fill="url(#o-in)"/><circle class="lit" cx="60" cy="60" r="45" fill="url(#a-on)"/>
<g class="turn" fill="none" stroke-linecap="round"><g stroke="#062a44" stroke-width="11"><path d="M27 66A34 34 0 0 1 78 31"/><path d="M93 54A34 34 0 0 1 42 89"/></g><g stroke="#fff" stroke-width="6"><path d="M27 66A34 34 0 0 1 78 31"/><path d="M93 54A34 34 0 0 1 42 89"/></g><g fill="#fff" stroke="#062a44" stroke-width="2.5" stroke-linejoin="round"><path d="M74 19l19 17-23 7z"/><path d="M46 101L27 84l23-7z"/></g></g>
<g class="shells">${[0, 1, 2].map(i => `<g class="sh" style="animation-delay:${-i * .2}s" transform="translate(${43 + i * 16} ${75 - i * 16}) rotate(45) scale(.86)"><path d="M-6.5 7V-2Q-6.5 -8 0 -12Q6.5 -8 6.5 -2V7z" fill="#ffd34d" stroke="#6b3c00" stroke-width="2.6" stroke-linejoin="round"/><path d="M-6 2.5H6" stroke="#6b3c00" stroke-width="2.6"/></g>`).join('')}</g>
<path d="M27 47C31 31 45 21 61 21c-14 5-25 14-30 30-1 3-5 0-4-4z" fill="#fff" opacity=".35"/>
<g><path d="M24 91h72l-7 11 7 11H24l7-11z" fill="#8f3a04"/><path d="M27 89h66l-6 11 6 11H27l6-11z" class="tag"/><text x="60" y="106.5" text-anchor="middle" font-size="19" font-weight="900" letter-spacing="2" fill="#fff" stroke="#00000066" stroke-width="3" paint-order="stroke">自动</text></g>`, 'auto')
/** 任务前面的小图 */
export const face = (G, m) => m.type === 'fish' ? img(G, m.k) : m.type === 'gun' ? img(G, 'gun' + (m.n - 1)) : m.type === 'multi' ? NET : m.type === 'laser' ? ICON.aim : img(G, { boss: 'kraken', special: 'bomb', golden: 'gold' }[m.type] ?? 'clown')
