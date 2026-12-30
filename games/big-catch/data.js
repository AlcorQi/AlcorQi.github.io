// 游戏内容都在这里。加新鱼、新炮、新任务，主要改这个文件。

/* —— 鱼 ——
 * hp 打多少金币的炮弹能捕到   value 捕到给多少金币
 * len 身长   fat 身体宽占身长的比例（碰撞用）   v 游速   rank 大概几档炮时常见
 * group 一群几条   bend 摆尾幅度   roll 侧身给镜头看的程度   mesh 模型（见 fish.js）
 */
export const FISH = {
  sardine: { name: '沙丁鱼', hp: 2,   value: 2,   len: 74,  fat: .32, v: 105, rank: -.6, base: 1.0, group: [9, 14], bend: .13, roll: .8, text: '单条不值钱，但从来不单独出门。' },
  shrimp:  { name: '樱花虾', hp: 2.5, value: 3,   len: 70,  fat: .5,  v: 70,  rank: -.45, base: .7, group: [9, 14], bend: .02, roll: 1.1, text: '一小群粉红色的逗号。' },
  neon:    { name: '霓虹灯鱼', hp: 3,  value: 4,   len: 66,  fat: .34, v: 96,  rank: -.3, base: .8, group: [8, 13], bend: .12, roll: .85, text: '身上那道蓝光，是夜里找朋友用的。' },
  clown:   { name: '小丑鱼', hp: 4,   value: 5,   len: 92,  fat: .44, v: 78,  rank: 0,   base: .9, group: [4, 7],  bend: .11, roll: .9, text: '胆子不小，见了炮口也不躲。' },
  butter:  { name: '蝴蝶鱼', hp: 6,   value: 7,   len: 100, fat: .62, v: 72,  rank: .35, base: .65, group: [3, 5],  bend: .08, roll: 1.05, text: '屁股上画了只假眼睛，专门骗人打错头。' },
  tang:    { name: '蓝吊',   hp: 7,   value: 8,   len: 106,  fat: .5,  v: 92,  rank: .6,  base: .8, group: [4, 7],  bend: .09, roll: 1., text: '尾巴像一面小黄旗，成队地晃过去。' },
  flying:  { name: '飞鱼',   hp: 9,   value: 11,  len: 128, fat: .5,  v: 170, rank: .85, base: .65, group: [4, 7], bend: .08, roll: .3, text: '两片大翅膀，在水里也要用滑的。' },
  angel:   { name: '神仙鱼', hp: 11,  value: 13,  len: 118, fat: .62, v: 66,  rank: 1,   base: .75, group: [2, 4],  bend: .07, roll: 1.05, text: '游得慢，因为知道自己好看。' },
  seahorse: { name: '海马',  hp: 14,  value: 17,  len: 128, fat: .9,  v: 36,  rank: 1.3, base: .65, group: [2, 4],  bend: .03, roll: 1.25, text: '站着游泳，谁也不催它。' },
  crab:    { name: '梭子蟹', hp: 16,  value: 20,  len: 150, fat: .72, v: 58,  rank: 1.5, base: .65, group: [1, 3],  bend: 0,   roll: .1, text: '横着游，也算游。' },
  puffer:  { name: '河豚',   hp: 18,  value: 22,  len: 116, fat: .7,  v: 48,  rank: 1.6, base: .8, group: [1, 2],  bend: .06, roll: .5, text: '挨一下就鼓起来，反而更好打。' },
  parrot:  { name: '鹦嘴鱼', hp: 23,  value: 28,  len: 150, fat: .46, v: 72,  rank: 1.9, base: .7, group: [2, 3],  bend: .09, roll: .95, text: '啃珊瑚的，沙滩有一半是它拉出来的。' },
  lion:    { name: '狮子鱼', hp: 28,  value: 34,  len: 156, fat: .6,  v: 52,  rank: 2.2, base: .75, group: [1, 2],  bend: .06, roll: .55, text: '一身的刺都有毒，网要够结实。' },
  nautilus: { name: '鹦鹉螺', hp: 33, value: 40,  len: 150, fat: .8,  v: 38,  rank: 2.5, base: .65, group: [1, 2],  bend: .02, roll: 1.05, text: '背着房子走了四亿年，一直没搬家。' },
  jelly:   { name: '月亮水母', hp: 38, value: 46, len: 170, fat: .5,  v: 34,  rank: 2.8, base: .6, group: [1, 3],  bend: 0,   roll: 0,  text: '没有脑子，也没有烦恼。' },
  lobster: { name: '大龙虾', hp: 43,  value: 52,  len: 210, fat: .42, v: 54,  rank: 2.9, base: .65, group: [1, 2],  bend: .03, roll: .12, text: '还没下锅就这么红，脾气可想而知。' },
  squid:   { name: '鱿鱼',   hp: 50,  value: 60,  len: 220, fat: .36, v: 118, rank: 3,   base: .65, group: [1, 3],  bend: .1,  roll: .2, text: '倒着游，比很多鱼正着游还快。' },
  tuna:    { name: '金枪鱼', hp: 56,  value: 68,  len: 220, fat: .3,  v: 165, rank: 3.2, base: .6, group: [2, 4],  bend: .08, roll: .8, text: '一辈子不刹车，睡觉也在赶路。' },
  turtle:  { name: '海龟',   hp: 62,  value: 75,  len: 190, fat: .66, v: 46,  rank: 3.3, base: .75, group: [1, 1],  bend: 0,   roll: .12, text: '壳很硬，慢慢打。它不着急。' },
  moray:   { name: '花斑海鳗', hp: 70, value: 84,  len: 278, fat: .2,  v: 66,  rank: 3.5, base: .6, group: [1, 1],  bend: .17, roll: .75, text: '嘴一直张着，不是凶，是在喘气。' },
  mola:    { name: '翻车鱼', hp: 76,  value: 92,  len: 196, fat: .95, v: 40,  rank: 3.65, base: .65, group: [1, 1],  bend: .04, roll: 1.05, text: '像只剩了一个头，其实一点也没少。' },
  angler:  { name: '灯笼鱼', hp: 92,  value: 110, len: 200, fat: .56, v: 56,  rank: 4,   base: .7, group: [1, 1],  bend: .09, roll: .95, text: '头上那盏灯，是用来骗你走神的。' },
  arowana: { name: '红龙鱼', hp: 108, value: 132, len: 262, fat: .32, v: 88,  rank: 4.3, base: .65, group: [1, 2],  bend: .1,  roll: .95, text: '鳞片一片有巴掌大，走到哪都像过年。' },
  dragon:  { name: '叶海龙', hp: 122, value: 148, len: 236, fat: .66, v: 34,  rank: 4.45, base: .6, group: [1, 1],  bend: .04, roll: 1.2, text: '以为自己是一棵海草，别拆穿它。' },
  sword:   { name: '剑鱼',   hp: 125, value: 160, len: 330, fat: .2,  v: 200, rank: 4.6, base: .55, group: [1, 1],  bend: .08, roll: .5, text: '一晃就过去了，看准了再开炮。' },
  sawfish: { name: '锯鳐',   hp: 146, value: 178, len: 380, fat: .32, v: 70,  rank: 4.8, base: .55, group: [1, 1],  bend: .08, roll: .1, text: '自带一把锯子，从来没人敢借。' },
  oarfish: { name: '皇带鱼', hp: 160, value: 196, len: 540, fat: .13, v: 76,  rank: 5,   base: .5, group: [1, 1],  bend: .16, roll: .95, text: '海里最长的带子，老水手管它叫海蛇。' },
  manta:   { name: '魔鬼鱼', hp: 200, value: 242, len: 300, fat: .92, v: 62,  rank: 5.4, base: .6, group: [1, 1],  bend: 0,   roll: .1, text: '像一床会飞的毯子，影子比它还大。' },
  coel:    { name: '矛尾鱼', hp: 238, value: 290, len: 330, fat: .38, v: 50,  rank: 5.6, base: .6, group: [1, 1],  bend: .06, roll: .95, text: '大家都以为它灭绝了，它也懒得解释。' },
  jaws:    { name: '大白鲨', hp: 280, value: 340, len: 420, fat: .32, v: 108, rank: 5.9, base: .6, group: [1, 1],  bend: .1,  roll: .62, text: '牙掉了马上长新的，从不看牙医。' },
  shark:   { name: '锤头鲨', hp: 330, value: 400, len: 440, fat: .27, v: 84,  rank: 6.2, base: .7, group: [1, 1],  bend: .1,  roll: .16, text: '这片海里，只有它不给你让路。' },
  whale:   { name: '鲸鲨',   hp: 480, value: 590, len: 580, fat: .3,  v: 58,  rank: 6.9, base: .75, group: [1, 1],  bend: .07, roll: .14, text: '最大的鱼，只吃最小的东西。' },
  plesio:  { name: '蛇颈龙', hp: 660, value: 820, len: 640, fat: .3,  v: 64,  rank: 7.4, base: .75, group: [1, 1],  bend: .05, roll: .16, text: '湖里那张模糊的照片，拍的就是它。' },
  // —— 特殊的鱼 ——
  bomb:    { name: '炸弹鱼', hp: 20,  value: 20,  len: 122, fat: .72, v: 50,  special: 'bomb', bend: .06, roll: .5, text: '捕到就炸，旁边的鱼一起遭殃。' },
  eel:     { name: '闪电鳗', hp: 26,  value: 26,  len: 260, fat: .14, v: 88,  special: 'bolt', bend: .17, roll: .3, text: '捕到会放电，一条接一条地传过去。' },
  frost:   { name: '冰晶鱼', hp: 16,  value: 16,  len: 122, fat: .56, v: 70,  special: 'freeze', bend: .08, roll: 1, text: '捕到之后，整片海停住几秒。' },
  chest:   { name: '宝箱鱼', hp: 24,  value: 24,  len: 132, fat: .62, v: 56,  special: 'bounty', bend: .05, roll: .8, text: '捕到会洒一地金币，炮越大洒得越多。' },
  spark:   { name: '能量海星', hp: 18, value: 18,  len: 120, fat: .9,  v: 46,  special: 'charge', bend: 0, roll: .1, text: '捕到会给技能充上一半能量。' },
  // —— Boss ——
  kraken:  { name: '深海巨章', boss: true, len: 640, fat: .62, v: 60, bend: 0, roll: 0, text: '触手张开的时候打，伤害最高。' },
}
export const COMMON = Object.keys(FISH).filter(k => !FISH[k].special && !FISH[k].boss)
export const SPECIAL = Object.keys(FISH).filter(k => FISH[k].special)
export const GOLDEN = { chance: .022, times: 5 }  // 金色变种：同样的血，五倍的钱

export const SHED = { hp: 60, part: .1 }           // 血这么多以上的大鱼：每掉四分之一血，先掉出总价的这么多，跑了也不全亏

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

export const ICE = { time: 6, more: 2 }   // 全场冰冻：停几秒；冻住的鱼吃几倍伤害（Boss 只变慢）
export const SKILLS = ['激光', '冰冻']     // 共用一格能量，随时切换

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
  { type: 'laser',  n: 1,  pay: 50,  text: '放一次激光或冰冻' },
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
