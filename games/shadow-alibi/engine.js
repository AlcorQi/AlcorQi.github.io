export const ROOMS = {
  lobby: { name: '中央大厅', short: '大厅', icon: '◈', neighbors: ['office', 'gallery', 'security'] },
  office: { name: '馆员办公室', short: '办公室', icon: '▤', neighbors: ['lobby'] },
  gallery: { name: '特别展厅', short: '展厅', icon: '◇', neighbors: ['lobby', 'storage'] },
  storage: { name: '藏品库房', short: '库房', icon: '▦', neighbors: ['gallery', 'security'] },
  security: { name: '监控室', short: '监控室', icon: '▥', neighbors: ['lobby', 'storage'] },
};

export const TOTAL_SLOTS = 12;

export function clock(slot) {
  const minutes = 21 * 60 + slot * 5;
  return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
}

export function derive(steps) {
  const result = { room: 'lobby', badge: false, stolen: false, wiped: false, stashed: false, erased: false, alibi: false, theftSlot: -1, galleryEntryOutsideBlackout: false };
  steps.forEach((step, slot) => {
    if (step.id.startsWith('move:')) {
      result.room = step.id.slice(5);
      if (result.room === 'gallery' && (slot < 5 || slot > 7)) result.galleryEntryOutsideBlackout = true;
    }
    if (step.id === 'badge') result.badge = true;
    if (step.id === 'steal') { result.stolen = true; result.theftSlot = slot; }
    if (step.id === 'wipe') result.wiped = true;
    if (step.id === 'stash') result.stashed = true;
    if (step.id === 'erase') result.erased = true;
    if (step.id === 'alibi' && result.stolen) result.alibi = true;
  });
  return result;
}

export function availableActions(steps) {
  const s = derive(steps);
  const slot = steps.length;
  if (slot >= TOTAL_SLOTS) return [];
  const a = ROOMS[s.room].neighbors.map(id => ({ id: `move:${id}`, title: `前往${ROOMS[id].short}`, detail: `移动至${ROOMS[id].name}`, type: 'move' }));
  if (s.room === 'office' && !s.badge) a.push({ id: 'badge', title: '借用员工门禁卡', detail: '记录会显示卡片由你借出', type: 'special' });
  if (s.room === 'gallery' && s.badge && !s.stolen && slot >= 5 && slot <= 7) a.push({ id: 'steal', title: '取走展品', detail: '停电掩护了取画过程', type: 'critical' });
  if (s.room === 'gallery' && s.stolen && !s.wiped) a.push({ id: 'wipe', title: '擦拭展柜', detail: '去除展柜上的指纹', type: 'special' });
  if (s.room === 'storage' && s.stolen && !s.stashed) a.push({ id: 'stash', title: '藏起展品', detail: '把画藏入未登记的运输箱', type: 'special' });
  if (s.room === 'security' && s.stolen && !s.erased) a.push({ id: 'erase', title: '删除门禁记录', detail: '销毁展厅侧门的刷卡记录', type: 'special' });
  if (s.room === 'lobby' && s.stolen && !s.alibi) a.push({ id: 'alibi', title: '与馆长交谈', detail: '馆长会记得你回到大厅', type: 'special' });
  a.push({ id: 'wait', title: '留在原地', detail: '等待 5 分钟', type: 'wait' });
  return a;
}

export function addAction(steps, id) {
  const action = availableActions(steps).find(a => a.id === id);
  if (!action) throw new Error('当前行动不可用');
  return [...steps, { id, title: action.title, room: id.startsWith('move:') ? id.slice(5) : derive(steps).room }];
}

export function evidenceFor(steps) {
  const s = derive(steps);
  if (!s.stolen) return [];
  const e = [];
  e.push({ icon: '▤', title: '门禁卡借用登记', detail: '21 点后，你从办公室借出了一张可进入展厅的员工卡。', weight: 1, source: '办公室登记簿', key: 'badge' });
  if (!s.erased) e.push({ icon: '⌁', title: '展厅侧门记录', detail: `门禁卡在 ${clock(s.theftSlot)} 附近刷开了展厅侧门。`, weight: 3, source: '门禁系统', key: 'log' });
  if (s.galleryEntryOutsideBlackout) e.push({ icon: '◉', title: '停电前后的影像', detail: '监控拍到你在停电窗口之外进入展厅。', weight: 2, source: '大厅监控', key: 'camera' });
  if (!s.wiped) e.push({ icon: '✦', title: '展柜上的指纹', detail: '鉴证人员在展柜内侧发现了你的指纹。', weight: 4, source: '现场勘查', key: 'print' });
  if (!s.stashed) e.push({ icon: '◇', title: '未转移的展品', detail: '侦探沿着你的路线找到了你携带的展品。', weight: 4, source: '路线搜查', key: 'painting' });
  if (s.alibi) e.push({ icon: '❝', title: '馆长的证词', detail: '馆长证实你在失窃后回到了大厅。', weight: -1, source: '馆长访谈', key: 'alibi' });
  return e;
}

export const DEFENSES = [
  { id: 'log', title: '质疑门禁记录', detail: '指出一张借出的卡不代表刷卡人一定是你。', key: 'log', reduction: 2 },
  { id: 'camera', title: '解释监控影像', detail: '说明你提前进入展厅是为了例行巡查。', key: 'camera', reduction: 2 },
  { id: 'badge', title: '解释借卡原因', detail: '展示借卡的正常工作理由。', key: 'badge', reduction: 1 },
];

export function verdict(steps, defenseId) {
  const s = derive(steps);
  if (!s.stolen) return { won: false, score: 0, title: '行动失败', detail: '停电结束前，你没有取走展品。' };
  const evidence = evidenceFor(steps);
  const defense = DEFENSES.find(d => d.id === defenseId && evidence.some(e => e.key === d.key));
  const score = evidence.reduce((n, e) => n + e.weight, 0) - (defense?.reduction ?? 0);
  return score <= 3
    ? { won: true, score, title: '侦探无法指认你', detail: '证据链存在合理缺口。你守住了自己的故事。' }
    : { won: false, score, title: '侦探识破了你', detail: '留下的证据足以把展品失窃与你联系起来。' };
}
