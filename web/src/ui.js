// UI：只負責顯示與點擊，所有規則都在 engine.js。
// 所有文字都用 textContent，不用 innerHTML。
//
// 版面：頂部是人物（印章、姓名、官銜、年歲）與數值；中間「舞台」只顯示
// 上次抉擇之後發生的事，加上目前的抉擇卡；完整紀錄收在「生平」抽屜。
//
// 播放：引擎一次算完到下一個抉擇，畫面再把這段期間的紀錄一條一條捲出來
// （速度可選，點一下舞台可以跳過），播完才出現抉擇卡。
import { createEngine, rankName, BOND_FAR, kingTitle, LOYAL_TRUST, nameError, randomName, bonusOf } from './engine.js';
import { STAT_NAMES, FAMILIES, TALENTS, CORE_STATS, BIRTH_YEARS, fameTier } from './data/world.js';
import { ROUTES, MERIT_THRESHOLDS } from './data/adult.js';
import { KING_COLORS, MAP_LAYOUT, CITIES } from './data/king.js';
import { genStats, genOf } from './data/people.js';

const SAVE_KEY = 'sgrpg.save.v6';
const SPEED_KEY = 'sgrpg.speed';
const MAP_KEY = 'sgrpg.map';
// 每一條紀錄間隔幾毫秒；跨年時多停一下
const SPEEDS = [
  { k: '1', label: '×1', ms: 700 },
  { k: '2', label: '×2', ms: 340 },
  { k: '4', label: '×4', ms: 150 },
  { k: '0', label: '即時', ms: 0 },
];
const HIST_KEY = 'sgrpg.history.v1';
const VERSION = '原型 v0.11';

const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { /* 無痕模式等 */ } },
  del(k) { try { localStorage.removeItem(k); } catch { /* 忽略 */ } },
};
const history = () => { try { return JSON.parse(store.get(HIST_KEY)) || []; } catch { return []; } };

const $ = id => document.getElementById(id);
function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}

let baseStats = null;     // 上次抉擇時的數值：數值卡標出這之後的增減
let recent = [];          // 上次抉擇之後、已經播出的紀錄
let queue = [];           // 還沒播出的紀錄
let timer = null;
let speed = store.get(SPEED_KEY) || '1';
const speedMs = () => (SPEEDS.find(s => s.k === speed) || SPEEDS[0]).ms;

const eng = createEngine({
  log: e => { queue.push(e); },
  change: () => render(),
  save: () => { if (eng.S && eng.S.phase !== 'end') store.set(SAVE_KEY, eng.snapshot()); },
  end: rec => {
    store.del(SAVE_KEY);
    const h = history();
    h.unshift(rec);
    store.set(HIST_KEY, JSON.stringify(h.slice(0, 20)));
  },
});

const stampOf = e => `${e.year} 年・${e.age} 歲`;

// ── 一則紀錄 ──
function entryNode(e) {
  if (e.cls.startsWith('roll')) {
    const [verdict, rest] = e.text.split('｜');
    const p = el('div', `item ${e.cls}`);
    p.append(el('span', 'badge', verdict), el('span', 'detail', rest || ''));
    return p;
  }
  if (e.cls === 'pick') return el('div', 'item pick', e.text);
  return el('div', `item ${e.cls}`, e.text);
}
function deltaChips(text) {
  const wrap = el('div', 'chips');
  for (const part of text.replace(/^配點：/, '').split(' · ')) {
    if (part) wrap.append(el('span', `dchip ${/−/.test(part) ? 'neg' : 'pos'}`, part));
  }
  return wrap;
}
// 把紀錄排進容器：依年份分段，數值變化接在上一則之後
// 年份刻度（tick）只負責畫出年份；整年沒有任何事就補一句「平靜度過」
function fillEntries(box, entries, { skipEcho }) {
  let stamp = null;
  let count = 0;
  const quiet = () => { if (stamp && count === 0) box.append(el('div', 'item quiet', '這一年平靜度過。')); };
  for (const e of entries) {
    if (skipEcho && e.cls === 'echo') continue;
    const s = stampOf(e);
    if (s !== stamp) { quiet(); box.append(el('div', 'yr', s)); stamp = s; count = 0; }
    if (e.cls === 'tick') continue;
    count++;
    if (e.cls === 'delta') {
      const last = box.lastElementChild;
      if (last && last.classList.contains('item')) { last.append(deltaChips(e.text)); continue; }
    }
    box.append(entryNode(e));
  }
}

// ── 播放 ──
const playing = () => queue.length > 0 && speedMs() > 0;
function flush() {
  clearTimeout(timer);
  timer = null;
  recent.push(...queue);
  queue = [];
}
function pump() {
  if (timer || !queue.length) return;
  const next = queue.find(e => e.cls !== 'echo') || queue[0];
  const last = recent.filter(e => e.cls !== 'echo').pop();
  const newYear = last && stampOf(last) !== stampOf(next);
  timer = setTimeout(() => {
    timer = null;
    // 一次播一條，緊接著的數值變化一起出現
    // 重述用的紀錄（echo）不在舞台上顯示，直接帶過不佔時間
    while (queue.length && queue[0].cls === 'echo') recent.push(queue.shift());
    if (queue.length) { const e = queue.shift(); recent.push(e); if (e.cls !== 'tick') announce(e.text.replace(/｜/, '：')); }
    while (queue.length && queue[0].cls === 'delta') recent.push(queue.shift());
    if (queue.length) { renderPlaying(); pump(); } else render();
  }, last ? speedMs() * (newYear ? 1.6 : 1) : 120);
}
// 播放中：只更新舞台與年歲，抉擇卡等播完再出現
function renderPlaying() {
  const S = eng.S;
  const last = recent[recent.length - 1];
  if (last) {
    $('year').textContent = last.year >= 183 ? `${last.year}` : `${last.age}`;
    $('age').textContent = last.year >= 183 ? `${last.age} 歲` : '歲';
  }
  renderFeed();
  const panel = $('panel');
  const skip = el('button', 'skip', '⏩ 點一下跳過');
  skip.type = 'button';
  skip.append(el('kbd', null, '空白鍵'));
  skip.addEventListener('click', () => { flush(); render(); });
  panel.replaceChildren(skip);
  panel.className = '';
  if (S && S.phase === 'end') panel.className = '';
  requestAnimationFrame(() => { $('stage').scrollTop = $('stage').scrollHeight; });
}
$('stage').addEventListener('click', e => {
  if (!playing() || e.target.closest('button')) return;
  flush();
  render();
});
function setSpeed(k) {
  speed = SPEEDS.some(s => s.k === k) ? k : SPEEDS[0].k;
  store.set(SPEED_KEY, speed);
  for (const b of $('speed').children) b.setAttribute('aria-pressed', String(b.dataset.k === speed));
  if (!speedMs() && queue.length) { flush(); render(); }
}
for (const s of SPEEDS) {
  const b = el('button', null, s.label);
  b.type = 'button';
  b.dataset.k = s.k;
  b.setAttribute('aria-label', s.k === '0' ? '即時顯示' : `速度 ${s.label}`);
  b.addEventListener('click', () => setSpeed(s.k));
  $('speed').append(b);
}
// 螢幕報讀：播放中的每一條紀錄、新的抉擇
function announce(text) { $('announce').textContent = text; }

// ── 畫面 ──
function render() {
  const S = eng.S;
  if (!S) return renderTitle();
  $('app').classList.remove('bare');
  if (playing()) {
    $('top').hidden = false;
    $('hud').hidden = false;
    $('dock').hidden = false;
    renderTop(S);
    renderStats(S);
    renderCareer(S);
    renderFriends(S);
    renderPlaying();
    pump();
    return;
  }
  flush();
  $('top').hidden = false;
  $('hud').hidden = false;
  $('dock').hidden = false;
  renderTop(S);
  renderStats(S);
  renderCareer(S);
  renderFriends(S);
  renderFeed();
  renderPanel();
  if ($('drawer').open) renderLog();
  if (S.pending && S.phase !== 'end') announce(`${S.pending.title}：${S.pending.options?.length ? `${S.pending.options.length} 個選項` : '請配點'}`);
  requestAnimationFrame(() => {
    // 捲到底；但抉擇卡比畫面還高時，讓卡片標題留在畫面上
    const stage = $('stage');
    const cardTop = $('panel').getBoundingClientRect().top - stage.getBoundingClientRect().top + stage.scrollTop;
    stage.scrollTop = Math.min(stage.scrollHeight, Math.max(0, cardTop - 48));
    if (stage.scrollTop + stage.clientHeight < stage.scrollHeight && $('panel').offsetHeight < stage.clientHeight - 48) stage.scrollTop = stage.scrollHeight;
  });
}

function renderTop(S) {
  const fam = FAMILIES.find(f => f.id === S.family);
  const tal = TALENTS.find(t => t.id === S.talent);
  $('seal').textContent = S.name.slice(0, 1);
  $('name').textContent = S.name;
  $('rank').textContent = S.king ? kingTitle(eng.king.nStates()) : S.route ? rankName(S) : S.phase === 'end' ? '' : '少年';
  $('meta').textContent = `${S.state}${S.county}・${fam.name}${tal ? '・' + tal.name : ''}`;
  $('year').textContent = S.year >= 183 ? `${S.year}` : `${S.age}`;
  $('age').textContent = S.year >= 183 ? `${S.age} 歲` : '歲';
}

const FAME_TIERS = ['聲名狼藉', '籍籍無名', '小有名氣', '聞名一方', '名動天下', '天下景仰'];
function renderStats(S) {
  const stats = $('stats');
  stats.replaceChildren();
  // 君主期：部將的加成另外標出來
  const g = S.king ? genStats(S.king.gens) : null;
  // 數值卡標出「上次抉擇之後」的增減
  const mark = (box, d, text) => {
    const top = el('div', 'top');
    top.append(el('span', 'k', box.dataset.k));
    if (d) { box.classList.add(d > 0 ? 'up' : 'down'); top.append(el('span', 'dl', text)); }
    box.append(top);
  };
  for (const k of CORE_STATS) {
    const box = el('div', 'stat');
    box.dataset.k = STAT_NAMES[k];
    const v = S.st[k];
    const d = baseStats ? v - baseStats[k] : 0;
    mark(box, d, d > 0 ? `+${d}` : `−${-d}`);
    const val = el('b', 'v', String(v));
    if (g?.[k]) { val.append(el('small', 'gb', `+${g[k]}`)); box.title = `自己 ${v}・部將 +${g[k]}`; }
    const bar = el('div', 'bar');
    const fill = el('i');
    fill.style.width = `${Math.max(2, Math.min(100, v))}%`;
    bar.append(fill);
    box.append(val, bar);
    stats.append(box);
  }
  // 名望是隱藏數值：只顯示等級（五格）與升降方向
  const fame = el('div', 'stat fame');
  fame.dataset.k = '名望';
  const tier = fameTier(S.st.fame);
  const t0 = baseStats ? FAME_TIERS.indexOf(fameTier(baseStats.fame)) : -1;
  const t1 = FAME_TIERS.indexOf(tier);
  const fd = t0 < 0 ? 0 : t1 - t0;
  mark(fame, fd, fd > 0 ? '▲' : '▼');
  const pips = el('div', 'pips');
  pips.setAttribute('aria-hidden', 'true');
  for (let i = 1; i <= 5; i++) pips.append(el('i', i <= t1 ? 'on' : null));
  fame.append(el('b', 'tier', tier), pips);
  stats.append(fame);
}

function renderCareer(S) {
  const car = $('career');
  car.replaceChildren();
  car.hidden = !S.route;
  if (!S.route) return;
  if (S.king) return renderKingRow(S, car);
  const r = ROUTES[S.route];
  const lo = MERIT_THRESHOLDS[S.rank];
  const hi = MERIT_THRESHOLDS[S.rank + 1];
  const row = el('div', 'row');
  row.append(el('span', `route r-${S.route}`, r.name));
  const merit = el('span', 'merit');
  merit.append('功業 ', el('b', null, hi ? `${S.st.merit}／${hi}` : String(S.st.merit)));
  row.append(merit);
  if (S.lord) {
    const lord = el('span', 'lord');
    lord.append('主公 ', el('b', null, S.lordName), `・信任 ${S.st.trust}`);
    // 信任夠高就不會有自立的機會，標出來讓玩家知道
    if (S.lord !== 'han' && S.st.trust >= LOYAL_TRUST) { lord.append(el('span', 'loyal', '君臣相得')); lord.title = `信任 ${LOYAL_TRUST} 以上：不會起自立之心`; }
    row.append(lord);
  }
  const bar = el('div', 'bar');
  const fill = el('i');
  fill.style.width = hi ? `${Math.max(0, Math.min(100, ((S.st.merit - lo) / (hi - lo)) * 100))}%` : '100%';
  bar.append(fill);
  car.append(row, bar);
}

// 君主期：頂部只留一行摘要，地圖放在舞台上
function renderKingRow(S, box) {
  const K = S.king;
  const KG = eng.king;
  const row = el('div', 'row');
  row.append(el('span', 'route r-king', '君主'));
  const info = el('span', 'merit');
  info.append(el('b', null, `${KG.nStates()}／${KG.total} 城`), '・兵力 ', el('b', null, `${K.troops.player} 萬`), `・部下 ${K.gens.length} 人`);
  row.append(info);
  box.append(row);
  // 部將：專長與等級；加成算進上方的武力、智力、魅力
  if (K.gens.length) {
    const gl = el('div', 'gens');
    for (const n of K.gens) {
      const [k, lv] = genOf(n);
      const c = el('span', `gen g-${k}`);
      c.append(el('span', 'nm', n), el('small', null, `${STAT_NAMES[k].slice(0, 1)}${'★'.repeat(lv)}`));
      gl.append(c);
    }
    box.append(gl);
  }
}

// 天下地圖：一州一格，格子裡是州名與各城；顏色代表主人。可以收合（記住選擇）
function mapCard(S) {
  const K = S.king;
  const KG = eng.king;
  const open = store.get(MAP_KEY) !== '0';
  const wrap = el('div', 'mapcard');
  const head = el('div', 'maphead');
  head.append(el('b', null, '天下形勢'));
  const tog = el('button', 'maptog', open ? '收合 ▴' : '展開 ▾');
  tog.type = 'button';
  tog.addEventListener('click', () => { store.set(MAP_KEY, open ? '0' : '1'); renderPanel(); });
  head.append(tog);
  wrap.append(head);
  if (!open) return wrap;
  const map = el('div', 'map');
  const seen = new Map();
  for (const [st, [r, c]] of Object.entries(MAP_LAYOUT)) {
    const cell = el('div', 'cell');
    cell.style.gridRow = String(r);
    cell.style.gridColumn = st === '揚州' ? '3 / span 2' : String(c);
    cell.append(el('div', 'sname', st));
    const row2 = el('div', 'cities');
    for (const { name } of CITIES[st]) {
      const o = K.owners[name];
      const chip = el('span', `city${o === 'player' ? ' mine' : ''}${name === S.county ? ' seat' : ''}`, name);
      chip.style.setProperty('--c', KING_COLORS[o] || '#8a8377');
      chip.title = o === 'player' ? '你' : KG.factionName(o);
      row2.append(chip);
      if (o !== 'player') seen.set(o, (seen.get(o) || 0) + 1);
    }
    cell.append(row2);
    map.append(cell);
  }
  // 圖例：自己在前，其他勢力依城數
  const legend = el('div', 'legend');
  const me = el('span', 'me', `你 ${KG.nStates()}`);
  me.style.setProperty('--c', 'var(--seal)');
  legend.append(me);
  for (const [o, n] of [...seen].sort((a, b) => b[1] - a[1])) {
    const it = el('span', null, `${KG.factionName(o)} ${n}`);
    it.style.setProperty('--c', KING_COLORS[o] || '#8a8377');
    legend.append(it);
  }
  wrap.append(map, legend);
  return wrap;
}

// 人脈：換行排列，最多先顯示幾位，其餘收在「＋N」裡
const FRIEND_SHOW = 6;
let friendsOpen = false;
function renderFriends(S) {
  const fr = $('friends');
  fr.replaceChildren();
  fr.hidden = !S.friends.length;
  if (!S.friends.length) return;
  // 親近的在前、疏遠的在後
  const bond = n => S.bond?.[n] ?? 60;
  const list = [...S.friends].sort((a, b) => bond(b) - bond(a));
  const near = list.filter(n => bond(n) >= BOND_FAR).length;
  fr.append(el('span', 'lbl', `人脈 ${near}${near < list.length ? `／${list.length}` : ''}`));
  const shown = friendsOpen ? list : list.slice(0, FRIEND_SHOW);
  for (const n of shown) {
    const b = bond(n);
    const far = b < BOND_FAR;
    const chip = el('span', `chip${far ? ' far' : b >= 70 ? ' warm' : ''}`);
    chip.title = `${n}・親疏 ${Math.round(b)}`;
    chip.append(el('span', 'nm', n), el('small', null, far ? '疏遠' : S.rel[n] || '知交'));
    fr.append(chip);
  }
  if (list.length > FRIEND_SHOW) {
    const more = el('button', 'chip more', friendsOpen ? '收合' : `＋${list.length - FRIEND_SHOW}`);
    more.type = 'button';
    more.addEventListener('click', () => { friendsOpen = !friendsOpen; renderFriends(eng.S); });
    fr.append(more);
  }
}

function renderFeed() {
  const feed = $('feed');
  feed.replaceChildren();
  if (eng.S.phase === 'end' && !playing()) return;
  fillEntries(feed, recent, { skipEcho: true });
}

function renderLog() {
  const log = $('log');
  log.replaceChildren();
  fillEntries(log, eng.S.log, { skipEcho: false });
  log.scrollTop = log.scrollHeight;
}

// ── 抉擇卡 ──
const TYPE_TAG = {
  youth: ['少年', 'youth'], route: ['成年禮', 'rite'], king: ['君主', 'war'], action: ['方針', 'action'], lord: ['擇主', 'lord'],
  travel: ['遠行', 'travel'], rise: ['自立', 'rise'], talent: ['天賦', 'youth'], alloc: ['配點', 'youth'],
};
function renderPanel() {
  const S = eng.S;
  const panel = $('panel');
  panel.replaceChildren();
  panel.className = '';
  if (S.phase === 'end') return renderEnd();
  const p = S.pending;
  if (!p) return;
  if (S.king) panel.append(mapCard(S));
  const [tag, kind] = p.tag ? [p.tag, p.kind || 'generic'] : TYPE_TAG[p.type] || ['', 'generic'];
  const card = el('div', `card k-${kind}`);
  const head = el('div', 'card-h');
  if (tag && tag !== p.title) head.append(el('span', 'ktag', tag));
  head.append(el('h2', null, p.title));
  card.append(head);
  if (p.body) card.append(el('p', 'body', p.body));
  if (p.type === 'alloc') {
    card.append(allocBox(p));
  } else {
    const opts = el('div', 'opts');
    for (const o of p.options) opts.append(optButton(o, () => choose(o.key)));
    card.append(opts);
  }
  panel.append(card);
}

function choose(key) {
  flush();
  recent = [];
  baseStats = { ...eng.S.st };
  eng.choose(key);
}

function optButton(o, onClick) {
  const b = el('button', 'opt' + (o.qiyu ? ' qiyu' : '') + (o.era ? ' era' : ''));
  b.type = 'button';
  b.disabled = !!o.disabled;
  const main = el('div', 'main');
  main.append(el('div', 't', o.t));
  const d = o.disabled ? o.reason : o.desc;
  if (d) main.append(el('div', 'd', d));
  b.append(main);
  if (o.pct != null) {
    const cls = o.pct >= 75 ? 'hi' : o.pct >= 45 ? 'mid' : 'lo';
    const pct = el('div', `pct ${cls}`);
    pct.append(el('b', null, `${o.pct}%`), el('small', null, o.checkLabel));
    b.append(pct);
  }
  b.addEventListener('click', onClick);
  return b;
}

function allocBox(p) {
  const pts = Object.fromEntries(CORE_STATS.map(k => [k, 0]));
  const box = el('div', 'alloc');
  const used = () => Object.values(pts).reduce((a, b) => a + b, 0);
  // 標頭：剩餘點數、隨機分配、重設
  const head = el('div', 'alloc-head');
  const left = el('div', 'left');
  left.setAttribute('aria-live', 'polite');
  const tools = el('div', 'alloc-tools');
  const dice = el('button', 'secondary', '🎲 隨機分配');
  const reset = el('button', 'secondary', '重設');
  dice.type = reset.type = 'button';
  tools.append(dice, reset);
  head.append(left, tools);
  box.append(head);
  const go = el('button', 'primary', '確定');
  const rows = {};
  const update = () => {
    const rest = p.points - used();
    left.replaceChildren();
    if (rest) left.append('剩餘 ', el('b', null, String(rest)), ' 點');
    else left.append('點數分配完畢');
    left.classList.toggle('done', !rest);
    for (const k in pts) {
      const base = eng.S.st[k];
      const now = base + pts[k];
      const r = rows[k];
      r.v.textContent = String(now);
      r.add.textContent = pts[k] ? `+${pts[k]}` : '';
      r.mod.textContent = `加成 +${bonusOf(now)}`;
      r.mod.classList.toggle('up', bonusOf(now) > bonusOf(base));
      r.base.style.inlineSize = `${Math.min(100, base)}%`;
      r.plus.style.inlineSize = `${Math.max(0, Math.min(100, now) - Math.min(100, base))}%`;
      r.minus.disabled = !pts[k];
      r.inc.disabled = !rest || now >= 100;
    }
    reset.disabled = !used();
    go.disabled = !!rest;
  };
  for (const k of CORE_STATS) {
    const row = el('div', 'row');
    const info = el('div', 'info');
    const line = el('div', 'line');
    const r = rows[k] = {
      v: el('span', 'v'), add: el('span', 'add'), mod: el('span', 'mod'),
      base: el('i', 'base'), plus: el('i', 'plus'),
    };
    line.append(el('span', 'k', STAT_NAMES[k]), r.v, r.add, r.mod);
    const meter = el('div', 'meter');
    meter.setAttribute('aria-hidden', 'true');
    meter.append(r.base, r.plus);
    info.append(line, meter);
    const stepper = el('div', 'stepper');
    r.minus = el('button', 'step', '−');
    r.inc = el('button', 'step', '+');
    r.minus.type = r.inc.type = 'button';
    r.minus.setAttribute('aria-label', `${STAT_NAMES[k]} 減一`);
    r.inc.setAttribute('aria-label', `${STAT_NAMES[k]} 加一`);
    r.minus.addEventListener('click', () => { if (pts[k] > 0) { pts[k]--; update(); } });
    r.inc.addEventListener('click', () => { if (used() < p.points) { pts[k]++; update(); } });
    stepper.append(r.minus, r.inc);
    row.append(info, stepper);
    box.append(row);
  }
  // 隨機分配：每一點隨機落在武力、智力、魅力之一；分完還可以再手動調整
  dice.addEventListener('click', () => {
    for (const k in pts) pts[k] = 0;
    for (let i = 0; i < p.points; i++) pts[CORE_STATS[Math.floor(Math.random() * CORE_STATS.length)]]++;
    update();
  });
  reset.addEventListener('click', () => { for (const k in pts) pts[k] = 0; update(); });
  box.append(go);
  go.addEventListener('click', () => { flush(); recent = []; baseStats = { ...eng.S.st }; eng.allocate(pts); });
  update();
  return box;
}

// ── 結局 ──
function renderEnd() {
  const r = eng.S.record;
  const box = el('div', 'end');
  box.append(el('div', 'seal big', r.name.slice(0, 1)));
  box.append(el('h1', null, r.title));
  box.append(el('div', 'sub', `${r.name}（${r.born}－${r.year}）・享年 ${r.age} 歲`));
  if (r.cause !== r.title) box.append(el('div', 'cause', r.cause));
  // 最後的時光：上次抉擇之後發生的事，讓人知道是怎麼走到結局的
  const last = recent.filter(e => e.cls !== 'echo' && e.cls !== 'tick');
  if (last.length) {
    const lb = el('div', 'last');
    lb.append(el('div', 'h', '最後的時光'));
    fillEntries(lb, last.slice(-14), { skipEcho: true });
    box.append(lb);
  }
  const score = el('div', 'score');
  score.append(el('b', null, String(r.score)), el('small', null, '分'));
  box.append(score);
  const dl = el('dl');
  const row = (k, v) => dl.append(el('dt', null, k), el('dd', null, v));
  row('出身', `${r.state}・${r.family}`);
  row('身分', r.states != null ? `${r.title}（${r.route || '布衣'}出身，自立為君）` : r.route ? `${r.route}・${r.rank}` : '—');
  if (r.states != null) row('版圖', `${r.states}／37 城`);
  row('人脈', r.friends.length ? r.friends.join('、') : '無');
  row('數值', CORE_STATS.map(k => `${STAT_NAMES[k]} ${r.st[k]}`).join('　') + `　名望：${fameTier(r.st.fame)}`);
  box.append(dl);
  const again = el('button', 'primary', '再活一世');
  again.addEventListener('click', () => renderNaming());
  box.append(again, renderHistory());
  $('panel').append(box);
}

function renderHistory() {
  const h = history();
  const wrap = el('div', 'hist');
  if (!h.length) return wrap;
  wrap.append(el('div', 'h', '往世'));
  for (const r of h.slice(0, 6)) {
    const d = el('div', 'r');
    d.append(el('span', null, `${r.name}・${r.state}${r.family}`), el('span', null, `${r.title}・${r.score} 分`));
    wrap.append(d);
  }
  return wrap;
}

// ── 標題 ──
function renderTitle() {
  $('app').classList.add('bare');
  $('top').hidden = true;
  $('hud').hidden = true;
  $('dock').hidden = true;
  $('feed').replaceChildren();
  const panel = $('panel');
  panel.replaceChildren();
  panel.className = 'title-wrap';
  const box = el('div', 'title-screen');
  box.append(el('div', 'seal big', '亂'));
  box.append(el('h1', null, '三國人生'));
  box.append(el('p', 'tagline', '光和、中平、初平……生於亂世，\n你會成為名將、名士，還是一方霸主？'));
  const go = el('button', 'primary', '開始新的一生');
  go.addEventListener('click', () => renderNaming());
  box.append(go);
  const saved = store.get(SAVE_KEY);
  if (saved) {
    const cont = el('button', 'secondary', '繼續上一世');
    cont.addEventListener('click', () => {
      try {
        eng.load(saved);
        const i = eng.S.log.map(e => e.cls).lastIndexOf('pick');
        queue = [];
        recent = eng.S.log.slice(Math.max(0, i));
        baseStats = null;
        render();
      } catch { store.del(SAVE_KEY); renderTitle(); }
    });
    box.append(cont);
  }
  box.append(renderHistory(), el('div', 'ver', VERSION));
  panel.append(box);
}

// ── 取名 ──
// 姓、名分開填；骰子隨機取一個，也可以完全交給命運（不填直接隨機）
const NAME_KEY = 'sgrpg.lastName';
const BORN_KEY = 'sgrpg.born';
function renderNaming() {
  $('app').classList.add('bare');
  $('top').hidden = true;
  $('hud').hidden = true;
  $('dock').hidden = true;
  $('feed').replaceChildren();
  const panel = $('panel');
  panel.replaceChildren();
  panel.className = 'title-wrap';
  const box = el('div', 'title-screen naming');
  box.append(el('h1', null, '為你取個名字'));
  box.append(el('p', 'tagline', '姓一到兩個字，名一到兩個字。'));
  const [s0, g0] = (() => { try { return JSON.parse(store.get(NAME_KEY)) || randomName(); } catch { return randomName(); } })();
  const field = (label, value, id) => {
    const wrap = el('label', 'nfield');
    const input = el('input');
    input.id = id; input.value = value; input.autocomplete = 'off';
    input.setAttribute('lang', 'zh-Hant');
    wrap.append(el('span', null, label), input);
    return [wrap, input];
  };
  const [sw, sIn] = field('姓', s0, 'nameS');
  const [gw, gIn] = field('名', g0, 'nameG');
  const row = el('div', 'nrow');
  const dice = el('button', 'secondary', '🎲');
  dice.type = 'button';
  dice.setAttribute('aria-label', '隨機取名');
  row.append(sw, gw, dice);
  const seal = el('div', 'seal big', s0.slice(0, 1));
  const err = el('div', 'nerr');
  const go = el('button', 'primary', '以此名降生');
  const check = () => {
    const e = nameError(sIn.value, gIn.value);
    err.textContent = e || '';
    go.disabled = !!e;
    seal.textContent = [...sIn.value.trim()][0] || '？';
    return !e;
  };
  sIn.addEventListener('input', check);
  gIn.addEventListener('input', check);
  dice.addEventListener('click', () => { const [s, g] = randomName(); sIn.value = s; gIn.value = g; check(); });
  go.addEventListener('click', () => {
    if (!check()) return;
    const s = sIn.value.trim(); const g = gIn.value.trim();
    store.set(NAME_KEY, JSON.stringify([s, g]));
    store.set(BORN_KEY, String(born));
    const y = born || BIRTH_YEARS[Math.floor(Math.random() * BIRTH_YEARS.length)].year;
    startNew(undefined, s + g, y);
  });
  // 出生年：決定少年期遇到的時代、成年時的天下局勢
  const saved = store.get(BORN_KEY);
  let born = saved === '0' ? 0 : BIRTH_YEARS.find(b => String(b.year) === saved)?.year ?? BIRTH_YEARS.find(b => b.default).year;
  const years = el('fieldset', 'born');
  years.append(el('legend', null, '出生年'));
  const chips = el('div', 'ychips');
  const note = el('p', 'born-note');
  note.setAttribute('aria-live', 'polite');
  const showNote = () => {
    const b = BIRTH_YEARS.find(x => x.year === born);
    note.replaceChildren();
    if (b) note.append(el('b', null, `${b.name}（${b.year}）`), b.desc);
    else note.append(el('b', null, '隨機'), '交給天意，從七個年份裡抽一個');
  };
  for (const y of [...BIRTH_YEARS.map(b => b.year), 0]) {
    const lab = el('label', 'ychip');
    const input = el('input');
    input.type = 'radio'; input.name = 'born'; input.value = String(y);
    input.checked = y === born;
    input.addEventListener('change', () => { born = y; showNote(); });
    lab.append(input, el('span', null, y ? String(y) : '🎲 隨機'));
    chips.append(lab);
  }
  years.append(chips, note);
  showNote();
  const back = el('button', 'secondary', '返回');
  back.addEventListener('click', () => renderTitle());
  box.append(seal, row, err, years, go, back);
  panel.append(box);
  check();
}

function startNew(seed, name, born) {
  flush();
  recent = [];
  queue = [];
  baseStats = null;
  closeLog();
  eng.newGame(seed ?? Math.floor(Math.random() * 2147483647), { ...(name && { name }), ...(born && { born }) });
}

// ── 生平（原生 <dialog>）──
// showModal 提供焦點管理、Esc、背景不可操作；closedby="any" 點背景關閉（不支援的瀏覽器用下面的後備）。
// 關閉動畫：支援 overlay 與 display 轉場的瀏覽器直接 close()；其他先加 data-closing 播完淡出再關。
const drawer = $('drawer');
let displayTransition;
function canTransitionDisplay() {
  if (displayTransition !== undefined) return displayTransition;
  if (!window.CSS?.supports?.('transition-behavior', 'allow-discrete')) return (displayTransition = false);
  const probe = document.createElement('div');
  probe.style.cssText = 'transition: display 1s allow-discrete !important; display: block;';
  document.body.append(probe);
  getComputedStyle(probe).display;
  probe.style.display = 'none';
  displayTransition = getComputedStyle(probe).display === 'block';
  probe.remove();
  return displayTransition;
}
async function closeTopLayer(d) {
  if (!d.open) return;
  if (!(window.CSS?.supports?.('overlay', 'auto') && canTransitionDisplay())) {
    d.setAttribute('data-closing', '');
    const anims = d.getAnimations({ subtree: true });
    if (anims.length) await Promise.race([Promise.allSettled(anims.map(a => a.finished)), new Promise(r => setTimeout(r, 500))]);
    if (!d.hasAttribute('data-closing')) return;
    d.removeAttribute('data-closing');
  }
  d.close();
}
function openLog() {
  if (drawer.open) return;
  renderLog();
  drawer.showModal();
}
function closeLog() { closeTopLayer(drawer); }
$('openLog').addEventListener('click', openLog);
$('closeLog').addEventListener('click', e => { e.preventDefault(); closeLog(); });
drawer.addEventListener('cancel', e => { e.preventDefault(); closeLog(); });
if (!('closedBy' in HTMLDialogElement.prototype)) {
  // 點背景關閉的後備：看指標位置，不看 event.target（dialog 自己的空白處也是 target）
  const outside = e => {
    const r = drawer.getBoundingClientRect();
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  };
  let pressedOutside = false;
  drawer.addEventListener('pointerdown', e => { pressedOutside = outside(e); });
  drawer.addEventListener('pointerup', e => { if (pressedOutside && outside(e)) closeLog(); });
}

// ── 鍵盤 ──
// 1～9 選擇選項、空白鍵或 Enter 跳過播放、L 開關生平
document.addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('input, textarea')) return;
  if (e.key === 'l' || e.key === 'L') {
    if (!eng.S || $('dock').hidden) return;
    e.preventDefault();
    return drawer.open ? closeLog() : openLog();
  }
  if (drawer.open) return;
  if (playing() && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); flush(); render(); return; }
  if (/^[1-9]$/.test(e.key)) {
    const b = document.querySelectorAll('#panel .opts .opt')[Number(e.key) - 1];
    if (b && !b.disabled) { e.preventDefault(); b.click(); }
  }
});

// ── 啟動 ──
const params = new URLSearchParams(location.search);
if (params.has('speed')) setSpeed(params.get('speed'));
else setSpeed(speed);
if (params.has('seed')) startNew(Number(params.get('seed')));
else renderTitle();

// ?auto=1：自動遊玩（測試、展示用）
if (params.has('auto')) {
  setSpeed('0');
  if (!eng.S) startNew();
  const timer = setInterval(() => {
    if (!eng.S || eng.S.phase === 'end') return clearInterval(timer);
    flush();
    recent = [];
    eng.autoChoice();
  }, Number(params.get('auto')) > 1 ? Number(params.get('auto')) : 300);
}

// 除錯與瀏覽器測試用
window.__eng = eng;
window.__ui = { setSpeed, flush: () => { flush(); render(); }, playing, state: () => ({ recent: recent.length, queue: queue.length, timer: !!timer, speed }) };
