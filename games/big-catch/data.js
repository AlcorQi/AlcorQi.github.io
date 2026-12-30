// 游戏内容都在这里。加新鱼、新炮、新任务，主要改这个文件。

/* —— 鱼 ——
 * hp 打多少金币的炮弹能捕到   value 捕到给多少金币
 * len 身长   fat 身体宽占身长的比例（碰撞用）   v 游速   rank 大概几档炮时常见
 * group 一群几条   bend 摆尾幅度   roll 侧身给镜头看的程度   mesh 模型（见 fish.js）
 */
export const FISH = {
  sardine: { name: '沙丁鱼', hp: 2,   value: 2,   len: 74,  fat: .32, v: 105, rank: -.6, base: 1.0, group: [9, 14], bend: .13, roll: .8, text: '单条不值钱，但从来不单独出门。' },
  clown:   { name: '小丑鱼', hp: 4,   value: 5,   len: 92,  fat: .44, v: 78,  rank: 0,   base: .9, group: [4, 7],  bend: .11, roll: .9, text: '胆子不小，见了炮口也不躲。' },
  tang:    { name: '蓝吊',   hp: 7,   value: 8,   len: 106,  fat: .5,  v: 92,  rank: .6,  base: .8, group: [4, 7],  bend: .09, roll: 1., text: '尾巴像一面小黄旗，成队地晃过去。' },
  angel:   { name: '神仙鱼', hp: 11,  value: 13,  len: 118, fat: .62, v: 66,  rank: 1,   base: .75, group: [2, 4],  bend: .07, roll: 1.05, text: '游得慢，因为知道自己好看。' },
  puffer:  { name: '河豚',   hp: 18,  value: 22,  len: 116, fat: .7,  v: 48,  rank: 1.6, base: .8, group: [1, 2],  bend: .06, roll: .5, text: '挨一下就鼓起来，反而更好打。' },
  lion:    { name: '狮子鱼', hp: 28,  value: 34,  len: 156, fat: .6,  v: 52,  rank: 2.2, base: .75, group: [1, 2],  bend: .06, roll: .55, text: '一身的刺都有毒，网要够结实。' },
  jelly:   { name: '月亮水母', hp: 38, value: 46, len: 170, fat: .5,  v: 34,  rank: 2.8, base: .6, group: [1, 3],  bend: 0,   roll: 0,  text: '没有脑子，也没有烦恼。' },
  turtle:  { name: '海龟',   hp: 62,  value: 75,  len: 190, fat: .66, v: 46,  rank: 3.3, base: .75, group: [1, 1],  bend: 0,   roll: .12, text: '壳很硬，慢慢打。它不着急。' },
  angler:  { name: '灯笼鱼', hp: 92,  value: 110, len: 200, fat: .56, v: 56,  rank: 4,   base: .7, group: [1, 1],  bend: .09, roll: .95, text: '头上那盏灯，是用来骗你走神的。' },
  sword:   { name: '剑鱼',   hp: 125, value: 160, len: 330, fat: .2,  v: 200, rank: 4.6, base: .55, group: [1, 1],  bend: .08, roll: .5, text: '一晃就过去了，看准了再开炮。' },
  manta:   { name: '魔鬼鱼', hp: 200, value: 242, len: 300, fat: .92, v: 62,  rank: 5.4, base: .6, group: [1, 1],  bend: 0,   roll: .1, text: '像一床会飞的毯子，影子比它还大。' },
  shark:   { name: '锤头鲨', hp: 330, value: 400, len: 440, fat: .27, v: 84,  rank: 6.2, base: .7, group: [1, 1],  bend: .1,  roll: .16, text: '这片海里，只有它不给你让路。' },
  // —— 特殊的鱼 ——
  bomb:    { name: '炸弹鱼', hp: 20,  value: 20,  len: 122, fat: .72, v: 50,  special: 'bomb', bend: .06, roll: .5, text: '捕到就炸，旁边的鱼一起遭殃。' },
  eel:     { name: '闪电鳗', hp: 26,  value: 26,  len: 260, fat: .14, v: 88,  special: 'bolt', bend: .17, roll: .3, text: '捕到会放电，一条接一条地传过去。' },
  frost:   { name: '冰晶鱼', hp: 16,  value: 16,  len: 122, fat: .56, v: 70,  special: 'freeze', bend: .08, roll: 1, text: '捕到之后，整片海停住几秒。' },
  // —— Boss ——
  kraken:  { name: '深海巨章', boss: true, len: 640, fat: .62, v: 60, bend: 0, roll: 0, text: '触手张开的时候打，伤害最高。' },
}
export const COMMON = Object.keys(FISH).filter(k => !FISH[k].special && !FISH[k].boss)
export const SPECIAL = Object.keys(FISH).filter(k => FISH[k].special)
export const GOLDEN = { chance: .022, times: 5 }  // 金色变种：同样的血，五倍的钱

// —— 炮 —— cost 每炮花的金币（也是伤害），net 网的半径，unlock 解锁价
export const GUNS = [
  { name: '小水炮',   cost: 1,  net: 62,  unlock: 0 },
  { name: '贝壳炮',   cost: 2,  net: 70,  unlock: 120 },
  { name: '珊瑚炮',   cost: 3,  net: 78,  unlock: 400 },
  { name: '双管炮',   cost: 5,  net: 87,  unlock: 1200 },
  { name: '翡翠重炮', cost: 8,  net: 96,  unlock: 3600 },
  { name: '三叉炮',   cost: 12, net: 106, unlock: 10000 },
  { name: '海神炮',   cost: 18, net: 118, unlock: 26000 },
]
export const FIRE = .21          // 两炮之间隔多久（秒）
export const SHOT = 1250         // 炮弹速度
export const BOUNCE = 1          // 炮弹碰到边上弹几次
export const SPLASH = .3         // 网里除了正中那条，其余的吃多少伤害
export const LASER = { shots: 90, time: 1.1, hit: 5, wide: 62 }   // 命中多少炮充满；持续；总伤害是几炮；半宽

// —— 一片海的节奏（秒） ——
export const BEAT = { calm: 70, warn: 3.4, tide: 27, boss: 48 }
export const START = 150
export const REFILL = { below: 40, every: .7 }   // 金币见底时自动慢慢补

// 每次鱼潮换一片海
export const SEAS = ['珊瑚湾', '暮色礁', '翡翠海沟']

// —— 图鉴：每种累计捕到这么多条，给一次奖励（倍数 × 单价） ——
export const STARS = [[1, 2], [15, 5], [60, 12]]

// —— 任务：按顺序一个个来 ——
export const TASKS = [
  { type: 'any',    n: 10, pay: 20,  text: '捕到 10 条鱼' },
  { type: 'multi',  n: 3,  pay: 30,  text: '一网捕到 3 条' },
  { type: 'gun',    n: 2,  pay: 30,  text: '解锁贝壳炮' },
  { type: 'fish',   k: 'clown', n: 12, pay: 40, text: '捕到 12 条小丑鱼' },
  { type: 'laser',  n: 1,  pay: 50,  text: '放一次激光' },
  { type: 'special', n: 2, pay: 60,  text: '捕到 2 条特殊的鱼' },
  { type: 'gun',    n: 3,  pay: 80,  text: '解锁珊瑚炮' },
  { type: 'boss',   n: 1,  pay: 150, text: '捕到深海巨章' },
  { type: 'fish',   k: 'puffer', n: 8, pay: 140, text: '捕到 8 条河豚' },
  { type: 'multi',  n: 6,  pay: 160, text: '一网捕到 6 条' },
  { type: 'gun',    n: 4,  pay: 200, text: '解锁双管炮' },
  { type: 'fish',   k: 'turtle', n: 4, pay: 260, text: '捕到 4 只海龟' },
  { type: 'golden', n: 1,  pay: 300, text: '捕到一条金色的鱼' },
  { type: 'gun',    n: 5,  pay: 400, text: '解锁翡翠重炮' },
  { type: 'fish',   k: 'sword', n: 5, pay: 600, text: '捕到 5 条剑鱼' },
  { type: 'gun',    n: 6,  pay: 900, text: '解锁三叉炮' },
  { type: 'fish',   k: 'shark', n: 5, pay: 1500, text: '捕到 5 条锤头鲨' },
  { type: 'gun',    n: 7,  pay: 2500, text: '解锁海神炮' },
]
