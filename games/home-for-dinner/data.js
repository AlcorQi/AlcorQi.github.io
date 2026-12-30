// 一楼。地面 y = 0，向上为负；孩子高 46，大人高三百多。
const TOP = -470
const steps = Array.from({ length: 8 }, (_, i) => ({ look: 'step', x: 6700 + i * 62, y: -44 * (i + 1), w: 62, h: 44 * (i + 1) + 200 }))

export const level = {
  top: TOP,
  solids: [
    { look: 'ground', x: -300, y: 0, w: 6150, h: 200 },
    { look: 'ground', x: 5965, y: 0, w: 735, h: 200 },
    { look: 'wall', x: -100, y: TOP, w: 60, h: 470 },
    { look: 'coal', x: 430, y: -50, w: 72, h: 50 },
    { look: 'door', x: 700, y: TOP, w: 34, h: 470 - 32 },
    { look: 'cabinet', x: 1400, y: -170, w: 84, h: 170 },
    { look: 'trough', x: 3190, y: -66, w: 240, h: 66 },
    { look: 'table', x: 4400, y: -78, w: 170, h: 12 },
    { look: 'shelf', x: 4610, y: -160, w: 110, h: 10 },
    { look: 'crate', x: 5220, y: -50, w: 62, h: 50 },
    { look: 'duct', x: 5460, y: TOP, w: 130, h: 470 - 32 },
    { look: 'crate', x: 5700, y: -84, w: 60, h: 84 },
    { look: 'crate', x: 6140, y: -56, w: 62, h: 56 },
    { look: 'crate', x: 6202, y: -112, w: 88, h: 112 },
    { look: 'duct', x: 6420, y: TOP, w: 140, h: 470 - 32 },
    ...steps,
    { look: 'landing', x: 7196, y: -352, w: 900, h: 552 },
    { look: 'wall', x: 7940, y: -900, w: 60, h: 548 },
  ],
  stool: { look: 'stool', x: 1130, y: -56, w: 64, h: 56 },
  gate: { look: 'gate', x: 5000, y: TOP, w: 18, h: 470 },
  glass: [[1830, 1980], [2120, 2260], [2850, 3080]],
  rattle: [3190, 3430], // 水池上摆满搪瓷盆，踩上去就响
  quiet: 2420, // 过了这里，广播就盖不住声音了
  ears: [2620, 2965, 3310],
  taps: [2790, 3130],
  flow: 9,
  hush: 350, // 水声能盖住多远
  frog: 3640,
  hatch: { x: 3880, y: -190 },
  sweep: [3770, 3985],
  cover: [4390, 4580],
  key: { x: 4668, y: -196 },
  cord: 4260,
  basin: 4180,
  seat: 2050,
  near: 3760,
  post: 4880,
  darkFrom: 4000,
  darkStop: 7130,
  end: 7530,
}

// 存档点：走到 x 就记下。key 和 chase 由剧情触发。
export const checkpoints = [
  { x: 120, y: 0 },
  { x: 800, y: 0 },
  { x: 1560, y: 0 },
  { x: 2340, y: 0 },
  { x: 3110, y: 0 },
  { x: 3560, y: 0 },
  { x: 4110, y: 0 },
  { x: 4660, y: -160, key: true },
  { x: 5045, y: 0, key: true, chase: true },
  { x: 6030, y: 0, key: true, chase: true },
]
export const STAGE = { booth: 2, ears: 3, trough: 4, hand: 5, key: 7, gate: 8 }

export const radio = { on: 5.5, off: 4 }

// 广播每响一次播一句
export const broadcast = [
  '……现在播送一则寻人启事。',
  '男孩，六岁，穿蓝毛衣，脖子上挂着一把钥匙。',
  '家里人说，他没有走丢，只是还没回来吃饭。',
  '见到他的人请转告一声，饭在锅里热着。',
]

// 墙上的字条：她写给自己的
export const notes = [
  { x: 1010, y: -150, text: '下楼要锁门', tilt: -.05 },
  { x: 1660, y: -128, text: '六点 接孩子', tilt: .04 },
  { x: 2520, y: -120, text: '小声点', tilt: -.06 },
  { x: 2880, y: -262, text: '关水！', tilt: .05 },
  { x: 3190, y: -268, text: '关水！！', tilt: -.07 },
  { x: 3640, y: -112, text: '他的，别扔', tilt: .04 },
  { x: 4130, y: -168, text: '煤气 关了', tilt: -.03 },
  { x: 4162, y: -112, text: '煤气 关了', tilt: .06 },
  { x: 4668, y: -262, text: '钥匙 在这', tilt: .03 },
  { x: 5140, y: -140, text: '家在 顶楼', tilt: -.04 },
  { x: 7340, y: -500, text: '他爱吃的：', tilt: .05 },
]
