import { ROOMS, TOTAL_SLOTS, clock, derive, availableActions, addAction, evidenceFor, DEFENSES, verdict } from './engine.js';

const $ = id => document.getElementById(id);
let steps = [];
let phase = 'planning';
let revealCount = 0;
let chosenDefense = null;

const positions = {
  office: { left: '9%', top: '9%' },
  gallery: { left: '63%', top: '9%' },
  lobby: { left: '9%', top: '42%' },
  security: { left: '9%', top: '75%' },
  storage: { left: '63%', top: '75%' },
};

function reset() {
  steps = [];
  phase = 'planning';
  revealCount = 0;
  chosenDefense = null;
  render();
}

function commit(id) {
  if (phase !== 'planning') return;
  try {
    steps = addAction(steps, id);
    const s = derive(steps);
    if (!s.stolen && steps.length >= 8) phase = 'verdict';
    else if (steps.length >= TOTAL_SLOTS) phase = 'investigation';
    render();
  } catch (error) {
    $('status').textContent = error.message;
  }
}

function startInvestigation() {
  if (!derive(steps).stolen) return;
  while (steps.length < TOTAL_SLOTS) steps = addAction(steps, 'wait');
  phase = 'investigation';
  revealCount = 0;
  render();
}

function renderMap() {
  const s = derive(steps);
  const reachable = phase === 'planning' ? ROOMS[s.room].neighbors : [];
  const route = `<svg class="map-routes" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
    <path d="M 27 19 L 27 52 L 27 85 L 81 85 L 81 19 L 27 52" />
  </svg>`;
  $('map').innerHTML = route + Object.entries(ROOMS).map(([id, room]) => {
    const active = s.room === id;
    const canMove = reachable.includes(id);
    return `<button type="button" class="map-room ${active ? 'active' : ''} ${canMove ? 'reachable' : ''} ${id === 'gallery' ? 'gallery' : ''}" style="left:${positions[id].left};top:${positions[id].top}" data-room="${id}" ${canMove ? '' : 'disabled'} aria-label="${room.name}${active ? '，你在这里' : canMove ? '，点击前往' : ''}">
      <span class="room-icon">${room.icon}</span><span class="room-name">${room.name}</span><span class="room-state">${active ? '你在这里' : canMove ? '可前往 ↗' : id === 'gallery' ? '目标地点' : '·'}</span>
    </button>`;
  }).join('') + `<div class="map-stamp">FLOOR 01 <span>·</span> MUSEUM PLAN</div>`;
  $('map').querySelectorAll('[data-room]').forEach(button => button.addEventListener('click', () => commit(`move:${button.dataset.room}`)));
}

function renderTimeline() {
  $('progressLabel').textContent = `${steps.length} / ${TOTAL_SLOTS} 个时段`;
  $('timeline').innerHTML = Array.from({ length: TOTAL_SLOTS }, (_, i) => {
    const step = steps[i];
    const blackout = i >= 5 && i <= 7;
    return `<div class="time-slot ${step ? 'filled' : ''} ${i === steps.length && phase === 'planning' ? 'next' : ''} ${blackout ? 'blackout' : ''}">
      <span class="slot-time">${clock(i)}</span>
      <span class="slot-line"></span>
      <span class="slot-title">${step ? step.title : i === steps.length && phase === 'planning' ? '下一步行动' : '—'}</span>
      ${step ? `<span class="slot-room">${ROOMS[step.room].short}</span>` : ''}
    </div>`;
  }).join('');
}

function renderStatus() {
  const s = derive(steps);
  const blackoutNow = steps.length >= 5 && steps.length <= 7;
  $('timePill').textContent = phase === 'planning' ? clock(steps.length) : phase === 'verdict' ? '结案' : '调查中';
  $('status').innerHTML = `<div class="status-line"><span>当前位置 <strong>${ROOMS[s.room].name}</strong></span><span>门禁卡 <strong class="${s.badge ? 'good' : ''}">${s.badge ? '已拿到' : '未取得'}</strong></span></div>
    <div class="status-line"><span>展品 <strong class="${s.stolen ? 'good' : ''}">${s.stolen ? '已取走' : '仍在展柜'}</strong></span><span>状态 <strong class="${blackoutNow && phase === 'planning' ? 'warning' : ''}">${blackoutNow && phase === 'planning' ? '停电中' : s.stolen ? '需要脱身' : '等待时机'}</strong></span></div>`;
}

function actionButton(action) {
  return `<button type="button" class="action-card ${action.type}" data-action="${action.id}"><span class="action-symbol">${action.type === 'move' ? '↗' : action.type === 'critical' ? '✦' : action.type === 'wait' ? '◷' : '◇'}</span><span><strong>${action.title}</strong><small>${action.detail}</small></span><span class="action-arrow">→</span></button>`;
}

function renderPlanning() {
  const s = derive(steps);
  $('actionHeading').textContent = '安排下一步';
  const available = availableActions(steps);
  const special = available.filter(a => a.type === 'critical' || a.type === 'special');
  const moves = available.filter(a => a.type === 'move');
  const wait = available.find(a => a.type === 'wait');
  $('actions').innerHTML = `${special.length ? `<div class="action-label">当前房间</div>${special.map(actionButton).join('')}` : ''}
    <div class="action-label">移动到相邻房间</div>${moves.map(actionButton).join('')}
    <div class="action-label">其他</div>${actionButton(wait)}`;
  $('actions').querySelectorAll('[data-action]').forEach(button => button.addEventListener('click', () => commit(button.dataset.action)));
  $('phaseControls').innerHTML = `<button class="secondary-button" id="undoButton" ${steps.length ? '' : 'disabled'}>← 撤销上一步</button>
    ${s.stolen ? '<button class="primary-button" id="investigateButton">结束行动 · 开始调查 →</button>' : `<span class="control-hint">${steps.length < 5 ? '停电将在 21:25 开始' : '在 21:40 前进入展厅取走展品'}</span>`}`;
  $('undoButton').addEventListener('click', () => { steps.pop(); render(); });
  $('investigateButton')?.addEventListener('click', startInvestigation);
}

function renderInvestigation() {
  const all = evidenceFor(steps);
  $('actionHeading').textContent = '侦探正在调查';
  $('actions').innerHTML = `<div class="investigation-copy"><div class="investigation-count">${String(revealCount).padStart(2, '0')} <span>/ ${String(all.length).padStart(2, '0')}</span></div>
    <h3>${revealCount === 0 ? '调查开始了。' : revealCount < all.length ? '又有一条线索浮出水面。' : '所有证据已经摆在桌上。'}</h3>
    <p>${revealCount === 0 ? '侦探会逐一公开找到的线索。你能在最后对其中一条证据作出解释。' : revealCount < all.length ? '看看右侧的证据板，再决定如何应对。' : '现在选一条最值得解释的证据。你只有一次机会。'}</p></div>`;
  $('phaseControls').innerHTML = revealCount < all.length
    ? '<button class="primary-button wide" id="nextEvidence">公开下一条证据 →</button>'
    : '<button class="primary-button wide" id="toDefense">准备陈述 →</button>';
  $('nextEvidence')?.addEventListener('click', () => { revealCount++; render(); $('evidencePanel').scrollIntoView({ behavior: 'smooth', block: 'nearest' }); });
  $('toDefense')?.addEventListener('click', () => { phase = 'defense'; render(); });
}

function renderDefense() {
  $('actionHeading').textContent = '最后一次陈述';
  const keys = new Set(evidenceFor(steps).map(e => e.key));
  $('actions').innerHTML = `<div class="defense-intro">选择一条证据作出解释。解释只能削弱疑点，无法抹掉实际留下的物证。</div>
    ${DEFENSES.filter(d => keys.has(d.key)).map(d => `<button type="button" class="action-card special" data-defense="${d.id}"><span class="action-symbol">❝</span><span><strong>${d.title}</strong><small>${d.detail}</small></span><span class="action-arrow">→</span></button>`).join('')}`;
  $('actions').querySelectorAll('[data-defense]').forEach(button => button.addEventListener('click', () => { chosenDefense = button.dataset.defense; phase = 'verdict'; render(); }));
  $('phaseControls').innerHTML = '<button class="secondary-button" id="noDefense">保持沉默，等待结论</button>';
  $('noDefense').addEventListener('click', () => { phase = 'verdict'; render(); });
}

function renderVerdict() {
  const result = verdict(steps, chosenDefense);
  $('actionHeading').textContent = '案件结论';
  $('actions').innerHTML = `<div class="verdict-card ${result.won ? 'won' : 'lost'}"><div class="verdict-icon">${result.won ? '◇' : '✕'}</div><div class="verdict-kicker">${result.won ? 'CASE UNRESOLVED' : 'CASE CLOSED'}</div><h3>${result.title}</h3><p>${result.detail}</p>
    ${derive(steps).stolen ? `<div class="score-line"><span>侦探的怀疑值</span><strong>${result.score}</strong><span>≤ 3 即无法指认</span></div>` : ''}</div>`;
  $('phaseControls').innerHTML = '<button class="primary-button wide" id="replayButton">重新安排时间线 ↗</button>';
  $('replayButton').addEventListener('click', reset);
}

function renderEvidence() {
  const all = evidenceFor(steps);
  const visible = phase === 'planning' ? [] : phase === 'investigation' ? all.slice(0, revealCount) : all;
  $('evidence').innerHTML = visible.length ? visible.map((e, i) => `<div class="evidence-card ${e.weight < 0 ? 'helpful' : ''}"><div class="evidence-top"><span class="evidence-icon">${e.icon}</span><span class="evidence-index">E${String(i + 1).padStart(2, '0')}</span></div><h3>${e.title}</h3><p>${e.detail}</p><div class="evidence-bottom"><span>${e.source}</span><strong>${e.weight > 0 ? `疑点 +${e.weight}` : `疑点 ${e.weight}`}</strong></div></div>`).join('')
    : '<div class="empty-evidence"><span>◌</span><strong>证据尚未公开</strong><p>完成行动后，侦探会逐条还原你留下的痕迹。</p></div>';
}

function render() {
  renderMap();
  renderTimeline();
  renderStatus();
  renderEvidence();
  if (phase === 'planning') renderPlanning();
  if (phase === 'investigation') renderInvestigation();
  if (phase === 'defense') renderDefense();
  if (phase === 'verdict') renderVerdict();
}

$('resetTop').addEventListener('click', reset);
render();
