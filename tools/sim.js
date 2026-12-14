// 平衡模擬：node tools/sim.js [局數] [random|best]
import { createEngine } from '../web/src/engine.js';
import { FAMILIES } from '../web/src/data/world.js';
import { ROUTES } from '../web/src/data/adult.js';

const N = Number(process.argv[2]) || 2000;
const strategy = process.argv[3] || 'random';

const recs = [];
const clicks = { youth: [], adult: [], king: [] };
const eventCount = {};
const kindCount = {};
const rolls = { ok: 0, all: 0 };
const t0 = performance.now();
for (let i = 1; i <= N; i++) {
  const e = createEngine();
  e.newGame(i);
  let youth = 0;
  let adult = 0;
  let king = 0;
  let g = 0;
  while (e.S.phase !== 'end' && g++ < 2000) {
    const p = e.S.pending;
    if (p?.type === 'event') { eventCount[p.id] = (eventCount[p.id] || 0) + 1; kindCount[p.kind] = (kindCount[p.kind] || 0) + 1; }
    if (p) { if (e.S.phase === 'adult') adult++; else if (e.S.phase === 'king') king++; else youth++; }
    e.autoChoice(strategy);
  }
  for (const l of e.S.log) if (l.cls.startsWith('roll')) { rolls.all++; if (/ok|crit/.test(l.cls)) rolls.ok++; }
  clicks.youth.push(youth);
  clicks.adult.push(adult);
  if (e.S.king) clicks.king.push(king);
  recs.push({ ...e.S.record, familyId: e.S.family, routeId: e.S.route, rankIdx: e.S.rank, adultYears: Math.max(0, e.S.year - 183) });
}
const ms = performance.now() - t0;

const pct = (a, b) => `${((a / b) * 100).toFixed(1)}%`;
const q = (arr, p) => { const s = [...arr].sort((a, b) => a - b); return s[Math.floor((s.length - 1) * p)]; };
const mean = arr => (arr.reduce((a, b) => a + b, 0) / arr.length).toFixed(1);

console.log(`\n${N} 局，策略 ${strategy}，耗時 ${ms.toFixed(0)} ms\n`);

const ages = recs.map(r => r.age);
console.log(`壽命：中位數 ${q(ages, 0.5)}，p10 ${q(ages, 0.1)}，p90 ${q(ages, 0.9)}；少年期夭折 ${pct(recs.filter(r => r.age < 18).length, N)}`);
console.log(`需要手選的次數：少年期平均 ${mean(clicks.youth)}，成年期平均 ${mean(clicks.adult)}（中位數 ${q(clicks.adult, 0.5)}，p90 ${q(clicks.adult, 0.9)}）`);
if (clicks.king.length) console.log(`君主期手選次數：平均 ${mean(clicks.king)}（中位數 ${q(clicks.king, 0.5)}，p90 ${q(clicks.king, 0.9)}）`);
const adultRecs = recs.filter(r => r.routeId);
console.log(`成年期年數：中位數 ${q(adultRecs.map(r => r.adultYears), 0.5)}，p90 ${q(adultRecs.map(r => r.adultYears), 0.9)}`);
console.log(`檢定成功率：${pct(rolls.ok, rolls.all)}`);
console.log(`自立（進入君主期）：${pct(recs.filter(r => r.rose).length, N)}`);

console.log('\n── 依最終路線 ──');
for (const [id, r] of Object.entries(ROUTES)) {
  const g = recs.filter(x => x.routeId === id);
  if (!g.length) continue;
  const ranks = r.ranks.map((name, i) => `${name} ${pct(g.filter(x => x.rankIdx === i).length, g.length)}`).join('、');
  console.log(`${r.name}（${pct(g.length, N)}）：自立 ${pct(g.filter(x => x.rose).length, g.length)}，平均分 ${mean(g.map(x => x.score))}｜${ranks}`);
}

console.log('\n── 依家世 ──');
for (const f of FAMILIES) {
  const g = recs.filter(x => x.familyId === f.id);
  if (!g.length) continue;
  const routes = Object.entries(ROUTES).map(([id, r]) => `${r.name} ${pct(g.filter(x => x.routeId === id).length, g.length)}`).join('、');
  console.log(`${f.name}（${g.length} 局）：平均分 ${mean(g.map(x => x.score))}，自立 ${pct(g.filter(x => x.rose).length, g.length)}｜${routes}`);
}

console.log('\n── 隨機事件出現次數（每局平均）──');
const KN = { news: '時局', person: '人物', family: '家世', region: '地域', route: '路線', generic: '通用' };
const kt = Object.values(kindCount).reduce((a, b) => a + b, 0);
console.log(Object.entries(kindCount).sort((a, b) => b[1] - a[1]).map(([k, c]) => `${KN[k]} ${pct(c, kt)}`).join('、') + `（每局 ${(kt / N).toFixed(1)} 件事件）\n`);
const ev = Object.entries(eventCount).sort((a, b) => b[1] - a[1]);
console.log(ev.map(([id, c]) => `${id} ${(c / N).toFixed(2)}`).join('、'));
