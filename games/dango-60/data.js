// 游戏内容都在这里：团子、特殊团子、道具、帮厨、关卡、任务。加东西先改这个文件。
export const C = 7, R = 7, N = C * R
export const KINDS = [
  { name: '青团', col: '#5fb846' }, { name: '寿桃', col: '#ff7fa0' }, { name: '蛋黄酥', col: '#f7b21c' },
  { name: '饭团', col: '#f4efe2' }, { name: '紫薯星', col: '#a77be8' }, { name: '柿子', col: '#f2622a' },
]
/** 特殊团子的编号 */
export const PUFF = 1, HOT = 2, SHIFT = 3
export const SPECIALS = {
  [PUFF]: { name: '胖团子', how: 'T 字或 L 字', text: '把它消掉，周围一圈一起炸开' },
  [HOT]: { name: '辣团子', how: '四个连一线', text: '横着连的清一行，竖着连的清一列' },
  [SHIFT]: { name: '变脸团子', how: '五个连一线', text: '和谁换位就清掉谁家全部；直接点会随机挑一种' },
}
// —— 一局的节奏 ——
export const TIME = 60
export const MAX_EXTRA = 24                        // 一局最多加这么多秒
export const POINT = 100                           // 每个团子的底分
export const COMBO = { hold: 2.4, each: .05, max: 30 }  // 连击断掉的时间；每次加成；最多算多少次
export const GRADE = { perfect: 1, cool: 1.9 }     // 离上一次消除多久以内算“完美”“不错”
export const BOIL = { stars: 5, hold: 2.1, times: 2 }  // 开锅：攒几颗星进入；多久不消就退出；得分倍数
export const WIND = { life: 8, chance: .007, rows: 2 } // 风车：存在几秒；出现概率；清底下几排
export const CLOCK = { add: 2, chance: .035 }

// —— 开局道具 —— 每局开始前买，用一局
export const ITEMS = {
  hint:  { name: '眼尖',   price: 40,  text: '找不到时，提示快一倍' },
  pin:   { name: '擀面杖', price: 120, text: '多带一根，滚过中间三排' },
  gift:  { name: '先手',   price: 160, text: '开局就有一胖一辣两个特殊团子' },
  clock: { name: '小沙漏', price: 180, text: '有的团子带沙漏，消掉加 2 秒' },
  late:  { name: '晚关火', price: 220, text: '这一局多 5 秒' },
  easy:  { name: '不断火', price: 280, text: '连击和开锅更不容易断' },
}

// —— 帮厨 —— 孵蛋得到，重复的拿来升星级之外的等级。need 是攒多少个团子放一次本事
export const PETS = {
  cat:     { name: '阿橘',   star: 1, need: 34, skill: 'row',   score: .04, coin: 0,   text: '扑过去清一整排' },
  rabbit:  { name: '麻薯',   star: 1, need: 48, skill: 'time',  score: .03, coin: 0,   text: '加 1.5 秒' },
  frog:    { name: '呱呱',   star: 1, need: 36, skill: 'dye',   score: .03, coin: .04, text: '舌头一卷，五个团子变成同一种' },
  panda:   { name: '墩墩',   star: 2, need: 40, skill: 'puff',  score: .06, coin: 0,   text: '捏出两个胖团子' },
  fox:     { name: '小算盘', star: 2, need: 44, skill: 'hot',   score: .04, coin: .25, text: '捏两个辣团子，结账多给金币' },
  penguin: { name: '冰块',   star: 2, need: 42, skill: 'ice',   score: .06, coin: 0,   text: '时间停 2.5 秒' },
  tiger:   { name: '大火',   star: 3, need: 46, skill: 'boil',  score: .1,  coin: 0,   text: '直接开锅' },
  dragon:  { name: '灶王龙', star: 3, need: 52, skill: 'storm', score: .1,  coin: .1,  text: '喷三团火，各炸一圈' },
}
export const PET_MAX = 10
/** 等级越高，本事攒得越快，加成越多 */
export const petNeed = (id, lv) => Math.round(PETS[id].need * (1 - .035 * (lv - 1)))
export const petScore = (id, lv) => PETS[id].score * (1 + .15 * (lv - 1))
export const petCoin = (id, lv) => PETS[id].coin * (1 + .1 * (lv - 1))
export const petCost = (id, lv) => Math.round(120 * PETS[id].star * lv ** 1.25 / 10) * 10
export const EGGS = {
  plain: { name: '普通蛋', price: 600,  odds: [.74, .23, .03] },
  fancy: { name: '花纹蛋', price: 2400, odds: [0, .7, .3] },
}

// —— 等级 —— 每级得分多 1%
export const LEVEL_MAX = 60
export const xpNeed = lv => 60 + lv * 45
export const lvBonus = lv => Math.min(LEVEL_MAX, lv - 1) * .01

// —— 每天的任务 —— 每天从这里抽三个
export const DAILY = [
  { id: 'play',  n: 3,   pay: 120, text: n => `玩 ${n} 局` },
  { id: 'score', n: 60000, pay: 160, text: n => `一局拿到 ${n / 10000} 万分` },
  { id: 'combo', n: 20,  pay: 160, text: n => `一局连击 ${n} 次` },
  { id: 'boil',  n: 4,   pay: 150, text: n => `开锅 ${n} 次` },
  { id: 'puff',  n: 5,  pay: 140, text: n => `做出 ${n} 个胖团子` },
  { id: 'hot',   n: 12,   pay: 160, text: n => `做出 ${n} 个辣团子` },
  { id: 'shift', n: 2,   pay: 200, text: n => `做出 ${n} 个变脸团子` },
  { id: 'wind',  n: 2,   pay: 150, text: n => `吹响 ${n} 次风车` },
  { id: 'clear', n: 600, pay: 150, text: n => `一共消掉 ${n} 个团子` },
  { id: 'stage', n: 2,   pay: 180, text: n => `闯过 ${n} 关` },
]
export const LOGIN = [80, 100, 120, 160, 200, 260, 500]   // 连着来几天，每天给的金币

// —— 闯关 —— 按步数，不限时。
// 盘面 7×7：. 普通  1/2 糖霜几层（在这格消一次少一层）  o 栗子壳（旁边消一次就碎）  O 硬栗子壳（两次）  x 糖丝捆住（不能换位，消到它或在旁边炸才松）
const map = s => s.trim().split(/\s+/).join('')
const all = c => c.repeat(N)
export const STAGES = [
  { steps: 12, kinds: 5, goal: { score: 8000 }, tip: '交换相邻的两个，三个连成一线就消掉' },
  { steps: 14, kinds: 5, goal: { k: { 0: 15 } }, tip: '收够上面写的团子就过关' },
  { steps: 14, kinds: 5, goal: { make: { 2: 2 } }, tip: '四个连一线，做出辣团子，再消掉它就清一排' },
  { steps: 16, kinds: 5, goal: { frost: 1 }, map: map('....... ....... ..111.. ..111.. ..111.. ....... .......'), tip: '在糖霜格子上消除，把糖霜擦掉' },
  { steps: 18, kinds: 5, goal: { k: { 1: 18, 2: 18 } } },
  { steps: 12, kinds: 5, goal: { shell: 1 }, map: map('....... ....... ....... ..o.o.. ....... .o...o. .......'), tip: '在栗子壳旁边消除，把它敲开' },
  { steps: 18, kinds: 5, goal: { make: { 1: 2 } }, tip: '横三个竖三个拼成 T 字或 L 字，做出胖团子' },
  { steps: 23, kinds: 5, goal: { frost: 1 }, map: map('1.....1 .1...1. ..1.1.. ...1... ..1.1.. .1...1. 1.....1') },
  { steps: 20, kinds: 6, goal: { score: 26000 } },
  { steps: 20, kinds: 5, goal: { frost: 1, k: { 1: 16 } }, map: map('....... ....... ....... ....... 1111111 1111111 1111111') },
  { steps: 18, kinds: 5, goal: { k: { 3: 24 } }, map: map('....... .x...x. ....... ...x... ....... .x...x. .......'), tip: '糖丝捆住的不能换位，先把它消掉' },
  { steps: 14, kinds: 5, goal: { shell: 1 }, map: map('....... ....... o.....o .o...o. ..o.o.. ....... .......') },
  { steps: 22, kinds: 5, goal: { frost: 1 }, map: map('....... .22222. .2...2. .2...2. .2...2. .22222. .......'), tip: '厚糖霜要擦两次' },
  { steps: 30, kinds: 5, goal: { make: { 3: 1 } }, tip: '五个连一线，做出变脸团子' },
  { steps: 22, kinds: 6, goal: { k: { 0: 16, 4: 16 } } },
  { steps: 24, kinds: 5, goal: { shell: 1, frost: 1 }, map: map('....... 1.....1 1..o..1 1.o.o.1 1..o..1 1.....1 .......') },
  { steps: 22, kinds: 5, goal: { score: 40000 } , map: map('x.....x ....... ....... ...x... ....... ....... x.....x') },
  { steps: 30, kinds: 5, goal: { frost: 1 }, map: all('1') },
  { steps: 14, kinds: 5, goal: { shell: 1 }, map: map('....... ....... ....... .O...O. ....... ..O.O.. .......'), tip: '硬栗子壳要敲两次' },
  { steps: 27, kinds: 6, goal: { make: { 2: 3, 1: 1 } } },
  { steps: 30, kinds: 6, goal: { k: { 1: 20, 2: 20, 3: 20 } } },
  { steps: 20, kinds: 5, goal: { frost: 1, shell: 1 }, map: map('....... .1ooo1. .1...1. .1...1. .1...1. .11111. .......') },
  { steps: 31, kinds: 5, goal: { frost: 1 }, map: map('2.1.1.2 ....... 1.2.2.1 ....... 1.2.2.1 ....... 2.1.1.2') },
  { steps: 24, kinds: 5, goal: { k: { 4: 30 } }, map: map('....... ..xxx.. ....... ....... ....... ..xxx.. .......') },
  { steps: 26, kinds: 6, goal: { score: 52000 } },
  { steps: 18, kinds: 5, goal: { shell: 1 }, map: map('....... o.o.o.o ....... .O.O.O. ....... o.o.o.o .......') },
  { steps: 32, kinds: 5, goal: { make: { 2: 3, 1: 2 }, k: { 4: 20 } } },
  { steps: 26, kinds: 5, goal: { frost: 1 }, map: map('....... .22222. .22222. .22222. .22222. .22222. .......') },
  { steps: 28, kinds: 5, goal: { shell: 1, frost: 1 }, map: map('1..O..1 .1...1. ..1.1.. O..x..O ..1.1.. .1...1. 1..O..1') },
  { steps: 37, kinds: 5, goal: { frost: 1, shell: 1, k: { 0: 25 } }, map: map('2.....2 .1o.o1. .1...1. ..x.x.. .1...1. .1o.o1. 2.....2') },
]

// —— 结账 ——
export const pay = (b, coin = 0) => Math.round((b.score / 700 + b.count.clear / 8) * (1 + coin))
export const xpOf = b => Math.round(b.count.clear / 3 + b.score / 2000)
/** 第一次过关给的金币；再玩只给一点 */
export const stagePay = (n, first) => first ? 80 + n * 10 : 15
