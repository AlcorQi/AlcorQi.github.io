// 游戏内容都在这里。以后加新海域、新生物、新任务，主要改这个文件。

export const zones = [
  { id: 'reef',  name: '珊瑚浅海', from: 0,   to: 150 },
  { id: 'wreck', name: '沉船墓地', from: 150, to: 350 },
]
export const FLOOR = 350   // 目前能到的最深处（米）

/* —— 生物 ——
 * depth 出没深度（米）  count 每次下潜的数量  value 卖价  space 占几格船舱  size 大小
 * speed 游速  net 需要几级渔网  school 成群数量  flee 受惊逃跑的速度  shape 画法（见 art.js）
 */
export const fish = {
  clown:    { name: '小丑鱼',   depth: [8, 90],    count: 16, value: 8,   space: 1, size: 17, speed: 26, net: 1, shape: 'fish', a: '#ff8a3c', b: '#e9541f', band: '#fff', text: '喜欢躲在海葵里，胆子其实不小。' },
  tang:     { name: '蓝吊',     depth: [15, 120],  count: 14, value: 11,  space: 1, size: 19, speed: 42, net: 1, shape: 'fish', a: '#3f7df0', b: '#ffd23f', band: '#1d3fa8', text: '游得挺快，尾巴像一面小黄旗。' },
  butterfly:{ name: '蝴蝶鱼',   depth: [35, 140],  count: 12, value: 14,  space: 1, size: 19, speed: 30, net: 1, shape: 'tall', a: '#ffe25a', b: '#fff6c9', band: '#40413f', text: '总是成双成对地出现。' },
  puffer:   { name: '河豚',     depth: [50, 150],  count: 7,  value: 22,  space: 1, size: 21, speed: 16, net: 1, shape: 'puffer', a: '#f2c879', b: '#fff3d6', text: '一紧张就鼓成一个球。' },
  seahorse: { name: '海马',     depth: [60, 150],  count: 6,  value: 28,  space: 1, size: 20, speed: 9,  net: 1, shape: 'seahorse', a: '#f7a1b5', b: '#e0708e', text: '用尾巴勾住海草睡觉。' },
  turtle:   { name: '海龟',     depth: [40, 150],  count: 3,  value: 55,  space: 2, size: 34, speed: 24, net: 2, shape: 'turtle', a: '#6fbf73', b: '#8a6a3d', text: '慢悠悠的老住客，见多识广。' },
  sardine:  { name: '沙丁鱼',   depth: [150, 300], count: 5,  value: 12,  space: 1, size: 13, speed: 48, net: 1, school: 7, shape: 'fish', a: '#b9d3e6', b: '#7fa3bf', text: '一来就是一大群，适合装满船舱。' },
  snapper:  { name: '红鲷',     depth: [150, 300], count: 14, value: 32,  space: 1, size: 23, speed: 36, net: 1, shape: 'fish', a: '#f0566a', b: '#c22f4a', text: '沉船附近最常见的居民。' },
  octopus:  { name: '章鱼',     depth: [170, 350], count: 7,  value: 55,  space: 2, size: 27, speed: 14, net: 1, flee: 150, shape: 'octopus', a: '#c65bd6', b: '#8d36a8', text: '发现你就会溜走，要追一小段。' },
  ray:      { name: '鳐鱼',     depth: [180, 340], count: 6,  value: 78,  space: 2, size: 36, speed: 34, net: 2, shape: 'ray', a: '#5c86a8', b: '#d9e8f0', text: '像一张会飞的毯子。' },
  lantern:  { name: '灯笼鱼',   depth: [220, 350], count: 8,  value: 72,  space: 1, size: 20, speed: 24, net: 2, glow: '#fff08a', shape: 'lantern', a: '#6a92d6', b: '#ffe36b', text: '自带小夜灯，在黑暗里很好找。' },
  sword:    { name: '剑鱼',     depth: [200, 330], count: 4,  value: 110, space: 2, size: 36, speed: 105, net: 2, shape: 'sword', a: '#4a72c4', b: '#dfe9fb', text: '海里的短跑冠军，迎面拦住它。' },
  nautilus: { name: '鹦鹉螺',   depth: [260, 350], count: 5,  value: 120, space: 1, size: 21, speed: 8,  net: 3, shape: 'nautilus', a: '#fff0dc', b: '#d9713f', text: '几亿年来几乎没变过样子。' },
  sunfish:  { name: '翻车鱼',   depth: [230, 345], count: 2,  value: 210, space: 4, size: 52, speed: 13, net: 3, shape: 'sunfish', a: '#a9bccb', b: '#7d93a6', text: '又大又圆，喜欢晒太阳。' },
}
export const GOLD = { chance: .035, times: 5 }   // 金色变种

export const loot = {
  shell: { name: '珍珠贝', depth: [20, 150],  count: 7, value: 20,  space: 1, size: 18 },
  chest: { name: '宝箱',   depth: [160, 345], count: 6, value: 130, space: 2, size: 24 },
}
// bubble 补充氧气；jelly、shark 碰到会损失氧气（秒）
export const extras = {
  bubble: { count: 16, depth: [30, 345],  size: 20, air: 8 },
  jelly:  { count: 13, depth: [45, 340],  size: 24, air: -6 },
  shark:  { count: 4,  depth: [185, 340], size: 52, air: -9, speed: 150, sight: 250 },
}

// —— 升级：第 0 级是初始值，cost[i] 是升到 i+1 级的价格 ——
export const upgrades = {
  air:   { name: '氧气瓶', text: '在水下待得更久', unit: '秒',    values: [42, 54, 68, 84, 102, 122],       cost: [60, 220, 650, 1700, 4200] },
  hold:  { name: '船舱',   text: '一次带回更多',   unit: '格',    values: [8, 12, 17, 23, 30, 38],          cost: [70, 240, 700, 1800, 4500] },
  hull:  { name: '船壳',   text: '能潜得更深',     unit: '米',    values: [90, 150, 210, 280, 350],         cost: [120, 500, 1600, 4000] },
  motor: { name: '推进器', text: '游得更快',       unit: '',      values: [160, 188, 216, 246, 276, 306],   cost: [60, 220, 700, 1800, 4200] },
  net:   { name: '渔网',   text: '够得更远，能抓更大的鱼', unit: '级', values: [1, 2, 3], reach: [34, 48, 64], cost: [350, 2600] },
  light: { name: '探照灯', text: '照亮更深的海',   unit: '',      values: [170, 230, 300, 380],             cost: [130, 700, 2600] },
}

// —— 水族馆：每种累计抓到这么多条，升到对应星级 ——
export const STARS = [1, 5, 15]
export const ticket = (id, stars) => Math.ceil(fish[id].value * .2) * stars

// —— 委托：按顺序一个个来，一直有事可做 ——
export const tasks = [
  { type: 'fish',    n: 3,   reward: 30,   text: '抓 3 条鱼带回来' },
  { type: 'upgrade', n: 1,   reward: 30,   text: '给潜艇升一次级' },
  { type: 'depth',   n: 80,  reward: 50,   text: '潜到 80 米' },
  { type: 'kinds',   n: 4,   reward: 80,   text: '让 4 种鱼住进水族馆' },
  { type: 'shell',   n: 3,   reward: 100,  text: '捡 3 个珍珠贝' },
  { type: 'fish',    n: 25,  reward: 150,  text: '再抓 25 条鱼' },
  { type: 'depth',   n: 150, reward: 200,  text: '潜到 150 米，看看沉船墓地' },
  { type: 'turtle',  n: 1,   reward: 220,  text: '请一只海龟来水族馆做客' },
  { type: 'chest',   n: 3,   reward: 350,  text: '找到 3 个宝箱' },
  { type: 'kinds',   n: 9,   reward: 450,  text: '让 9 种鱼住进水族馆' },
  { type: 'octopus', n: 3,   reward: 500,  text: '追上 3 只章鱼' },
  { type: 'depth',   n: 280, reward: 700,  text: '潜到 280 米' },
  { type: 'sword',   n: 2,   reward: 800,  text: '拦住 2 条剑鱼' },
  { type: 'sunfish', n: 1,   reward: 1000, text: '带回一条翻车鱼' },
  { type: 'kinds',   n: 14,  reward: 2000, text: '集齐 14 种鱼' },
  { type: 'depth',   n: 350, reward: 2000, text: '到达海沟边缘，350 米' },
]
// 委托做完后循环出现
export const daily = { type: 'fish', n: 40, reward: 600, text: '抓 40 条鱼' }

// —— 海况：第 4 次下潜起随机出现 ——
export const seas = [
  { id: 'calm',   name: '风平浪静', text: '适合出海的好天气。', weight: 4 },
  { id: 'crowd',  name: '鱼群洄游', text: '今天鱼特别多。', weight: 2, fish: 1.5 },
  { id: 'golden', name: '金色潮汐', text: '更容易遇到金色的鱼。', weight: 1, gold: 4 },
  { id: 'bubbly', name: '气泡泉',   text: '到处都是氧气泡。', weight: 2, bubble: 2 },
  { id: 'jelly',  name: '水母季',   text: '水母变多了，不过珍珠贝和宝箱也多。', weight: 1.5, jelly: 1.8, loot: 1.7 },
]
