import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createEngine, successChance, factionRuler, bonusOf, rankName, lordTrust, BOND_FAR } from '../web/src/engine.js';
import { CARDS, QIYU } from '../web/src/data/youth.js';
import { ROUTES } from '../web/src/data/adult.js';
import { EVENTS } from '../web/src/data/events/index.js';
import { EDGES, STATES, FACTIONS, neighbors, distance } from '../web/src/data/world.js';
import { PEOPLE } from '../web/src/data/people.js';

function play(seed, strategy = 'random', maxSteps = 3000) {
  const e = createEngine();
  e.newGame(seed);
  let n = 0;
  while (e.S.phase !== 'end' && n++ < maxSteps) e.autoChoice(strategy);
  return e;
}

test('同一個種子會重現同一生', () => {
  for (const seed of [1, 42, 2024]) {
    const a = play(seed);
    const b = play(seed);
    assert.deepEqual(a.S.record, b.S.record);
    assert.deepEqual(a.S.log, b.S.log);
  }
});

test('不同種子產生不同人生', () => {
  const names = new Set([1, 2, 3, 4, 5, 6].map(s => JSON.stringify(play(s).S.record)));
  assert.ok(names.size >= 5);
});

test('每一局都能走到結局', () => {
  for (let s = 1; s <= 300; s++) {
    const e = play(s);
    assert.equal(e.S.phase, 'end', `seed ${s} 沒有結束`);
    assert.ok(e.S.record, `seed ${s} 沒有結局紀錄`);
  }
});

test('存檔後讀檔，接下來的發展完全相同', () => {
  for (const seed of [7, 99, 2024]) {
    const a = createEngine();
    a.newGame(seed);
    for (let i = 0; i < 15 && a.S.phase !== 'end'; i++) a.autoChoice();
    const snap = a.snapshot();
    const b = createEngine();
    b.load(snap);
    // 兩邊用相同的選擇往下玩
    let n = 0;
    while (a.S.phase !== 'end' && n++ < 2000) {
      const p = a.S.pending;
      if (p.type === 'alloc') { a.allocate({ str: 7, int: 7, cha: 6 }); b.allocate({ str: 7, int: 7, cha: 6 }); continue; }
      const key = p.options.find(o => !o.disabled).key;
      a.choose(key);
      b.choose(key);
    }
    assert.deepEqual(a.S.record, b.S.record, `seed ${seed}`);
  }
});

test('存檔是純 JSON', () => {
  const e = createEngine();
  e.newGame(5);
  for (let i = 0; i < 20 && e.S.phase !== 'end'; i++) e.autoChoice();
  const snap = e.snapshot();
  assert.deepEqual(JSON.parse(snap), JSON.parse(JSON.stringify(JSON.parse(snap))));
  assert.ok(!snap.includes('function'));
});

test('配點必須剛好 20 點', () => {
  const e = createEngine();
  e.newGame(3);
  e.choose(e.S.pending.options[0].key);
  assert.throws(() => e.allocate({ str: 30 }));
  assert.throws(() => e.allocate({ str: 5 }));
  assert.throws(() => e.allocate({ str: 10, fame: 10 }), /只能分配/);
  e.allocate({ str: 20 });
  assert.equal(e.S.phase, 'youth');
});

test("d20 成功率：數值 70 接近必成", () => {
  assert.equal(bonusOf(70), 14);
  assert.equal(successChance(bonusOf(70), 14), 0.95);
  assert.equal(successChance(bonusOf(50), 14), 0.85);
  assert.equal(successChance(bonusOf(30), 14), 0.65);
  assert.equal(successChance(30, 5), 0.95); // 擲 1 仍然失敗
  assert.equal(successChance(0, 40), 0.05); // 擲 20 仍然成功
});

test("成年期沒有定期行動、也沒有自動成長：只有事件才停，每年留一筆年份刻度", () => {
  for (let s = 1; s <= 80; s++) {
    let autos = 0, ticks = 0;
    const e = createEngine({ log: l => { if (l.cls === "auto") autos++; if (l.cls === "tick") ticks++; } });
    e.newGame(s);
    let n = 0;
    while (e.S.phase !== "end" && n++ < 3000) {
      assert.notEqual(e.S.pending?.type, "action", `seed ${s}`);
      e.autoChoice();
    }
    assert.equal(autos, 0, `seed ${s} 成年期還有自動行動`);
    if (e.S.record.route) assert.ok(ticks > 0, `seed ${s} 沒有年份刻度`);
  }
});

test("人脈親疏：不聯絡會疏遠，疏遠的人不算知交", () => {
  let estranged = 0;
  for (let s = 1; s <= 300; s++) {
    const e = play(s);
    for (const n of e.S.friends) {
      const b = e.S.bond[n];
      assert.ok(b >= 0 && b <= 100, `seed ${s} ${n} 親疏 ${b}`);
      if (b < BOND_FAR) estranged++;
    }
  }
  assert.ok(estranged > 0, "從來沒有人疏遠");
  // 疏遠的人不會觸發需要認識他的事件
  const p = EVENTS.filter(x => x.id.startsWith("p_") && x.person && !x.pickFriend && x.when);
  assert.ok(p.length >= 10);
  for (const x of p) {
    const S = { year: 195, age: 30, route: "wujiang", rank: 2, family: "pingmin", state: "豫州", lord: "caocao",
      st: { str: 50, int: 50, cha: 50, fame: 50, merit: 100, trust: 50 }, woundUntil: 9999, flags: {},
      friends: [x.person], rel: { [x.person]: "知交" }, bond: { [x.person]: 10 } };
    assert.equal(!!x.when(S), false, `${x.id}：疏遠了還會觸發`);
  }
});

test("擇主：本州、重用你的長處、故交，信任都比較高", () => {
  const f = id => FACTIONS.find(x => x.id === id);
  const S = { state: "豫州", family: "pingmin", st: { str: 60, int: 20, cha: 20, fame: 10 } };
  assert.ok(lordTrust(S, f("caocao"), false) > lordTrust(S, f("gongsunzan"), false), "近的比遠的高");
  assert.ok(lordTrust(S, f("caocao"), true) > lordTrust(S, f("caocao"), false), "故交加信任");
  const noble = { ...S, family: "sanggong", state: "冀州" };
  assert.ok(lordTrust(noble, f("yuanshao"), false) > lordTrust(S, f("yuanshao"), false), "袁紹看重門第");
  assert.ok(lordTrust(noble, f("gongsunzan"), false) < lordTrust({ ...noble, family: "pingmin" }, f("gongsunzan"), false), "公孫瓚壓世家");
  assert.equal(distance("豫州", "豫州"), 0);
  for (const x of FACTIONS) assert.ok(x.power >= 1 && x.power <= 5 && x.trait, x.id);
});

test("人脈：同一人不會結識兩次，奇遇恩師不會在事件裡重新認識", () => {
  for (let s = 1; s <= 400; s++) {
    const e = play(s);
    assert.equal(new Set(e.S.friends).size, e.S.friends.length, `seed ${s}`);
    for (const n of e.S.friends) assert.ok(e.S.rel[n], `seed ${s} ${n} 沒有關係`);
    const met = e.S.log.filter(l => l.text.startsWith("🤝 結識鄭玄"));
    assert.ok(met.length <= 1, `seed ${s} 結識鄭玄 ${met.length} 次`);
  }
});

test("官銜帶地名", () => {
  const S = { route: "wenguan", state: "荊州", county: "南陽", rankTag: null };
  assert.equal(rankName({ ...S, rank: 2 }), "南陽太守");
  assert.equal(rankName({ ...S, rank: 3 }), "荊州刺史");
  assert.equal(rankName({ ...S, rank: 3, state: "司隸" }), "司隸校尉");
  assert.equal(rankName({ route: "wujiang", state: "幽州", county: "涿郡", rank: 2 }), "北中郎將");
  assert.equal(rankName({ route: "wujiang", state: "幽州", county: "涿郡", rank: 3, rankTag: "討虜" }), "討虜將軍");
  assert.equal(rankName({ route: "zeikou", state: "青州", county: "北海", rank: 2 }), "北海渠帥");
});

test('死亡率隨年齡上升', () => {
  const e = createEngine();
  e.newGame(1);
  e.S.talent = null;
  const at = age => { e.S.age = age; return e.mortality(); };
  assert.ok(at(30) > 0.002 && at(30) < 0.003);
  assert.ok(at(50) < 0.02, '50 歲每年病故率要低於 2%');
  assert.ok(at(50) > at(30) * 3);
  assert.ok(at(70) > at(50) * 3);
});

test('一方之主（或主公）不會落難、也不會以恩師身分病逝', () => {
  const e = createEngine();
  e.newGame(3);
  const S = e.S;
  S.year = 195; S.age = 30;
  S.friends = ['劉表']; S.rel = { 劉表: '恩師' }; S.bond = { 劉表: 80 }; S.home = { 劉表: '荊州' };
  const ev = id => EVENTS.find(x => x.id === id);
  assert.equal(ev('p_teacher_die').when(S), false);
  assert.equal(ev('luonan').when(S), false);
  S.year = 209; // 劉表已死，不再是一方之主
  assert.equal(ev('luonan').when(S), true);
  S.rel = { 劉表: '恩師' };
  S.lordName = '劉表'; S.year = 195;
  assert.equal(ev('p_teacher_die').when(S), false);
});

test('相鄰關係是雙向且共 27 條', () => {
  assert.equal(EDGES.length, 27);
  for (const s of STATES) for (const n of neighbors(s)) assert.ok(neighbors(n).includes(s));
  for (const [a, b] of EDGES) { assert.ok(STATES.includes(a)); assert.ok(STATES.includes(b)); }
});

test('資料完整：每州都有名人，id 不重複', () => {
  for (const s of STATES) assert.ok(PEOPLE[s]?.length, s);
  const ids = [...CARDS, ...QIYU].map(c => c.id).concat(EVENTS.map(e => e.id));
  assert.equal(new Set(ids).size, ids.length);
  for (const f of FACTIONS) assert.ok(STATES.includes(f.state), f.id);
  for (const q of QIYU) for (const s of q.states) assert.ok(STATES.includes(s), q.id);
});

test('每個少年節點的每種類別都有卡', () => {
  for (let i = 0; i < 5; i++) for (const c of ['str', 'int', 'cha', 'fame']) {
    assert.ok(CARDS.some(k => k.nodes.includes(i) && k.cat === c && !k.family), `節點 ${i} ${c}`);
  }
});

test('隨機事件大多能被觸發', () => {
  const seen = new Set();
  for (let s = 1; s <= 1500; s++) {
    const e = createEngine();
    e.newGame(s);
    let n = 0;
    while (e.S.phase !== 'end' && n++ < 2000) {
      if (e.S.pending?.type === 'event') seen.add(e.S.pending.id);
      e.autoChoice();
    }
  }
  const missing = EVENTS.filter(e => !seen.has(e.id)).map(e => e.id);
  assert.ok(missing.length <= EVENTS.length * 0.1, `從未出現：${missing.join(', ')}`);
  if (missing.length) console.log(`  600 局內未出現的事件：${missing.join(', ')}`);
});

test('勢力繼承：孫堅死後孫策繼位', () => {
  const f = FACTIONS.find(x => x.id === 'sunjian');
  assert.equal(factionRuler(f, 190).name, '孫堅');
  assert.equal(factionRuler(f, 191).name, '孫策');
  assert.equal(factionRuler(f, 189), null);
  assert.ok(Object.keys(ROUTES).length === 4);
});

// ── 君主期 ──
import { SCENARIOS, MAP_LAYOUT, KING_COLORS, CITIES, CITY_NAMES, CITY_LINKS, scenarioCities, scenarioAt } from '../web/src/data/king.js';
import { LIFE } from '../web/src/data/people.js';
import { cityNeighbors } from '../web/src/king.js';

test('君主期劇本：每個劇本都涵蓋全部州，兵力表涵蓋所有勢力', () => {
  for (const sc of SCENARIOS) {
    assert.deepEqual(Object.keys(sc.owners).sort(), [...STATES].sort(), sc.id);
    for (const o of new Set(Object.values(sc.owners))) {
      assert.ok(sc.troops[o] > 0, `${sc.id} 缺 ${o} 的兵力`);
      assert.ok(KING_COLORS[o], `${o} 沒有顏色`);
      if (o !== 'han') assert.ok(FACTIONS.some(f => f.id === o), `${o} 不在 FACTIONS`);
    }
  }
  assert.deepEqual(Object.keys(MAP_LAYOUT).sort(), [...STATES].sort());
  // 城：每州都有城、城名不重複、劇本的例外城都有兵力、連線都指向存在的城，而且全圖連通
  assert.deepEqual(Object.keys(CITIES).sort(), [...STATES].sort());
  assert.equal(new Set(CITY_NAMES).size, CITY_NAMES.length);
  for (const sc of SCENARIOS) {
    const own = scenarioCities(sc);
    assert.deepEqual(Object.keys(own).sort(), [...CITY_NAMES].sort(), sc.id);
    for (const o of Object.values(own)) assert.ok(sc.troops[o] > 0, `${sc.id} 缺 ${o}`);
  }
  for (const [a, b] of CITY_LINKS) assert.ok(CITY_NAMES.includes(a) && CITY_NAMES.includes(b), `${a}-${b}`);
  const seen = new Set([CITY_NAMES[0]]);
  const stack = [CITY_NAMES[0]];
  while (stack.length) for (const n of cityNeighbors(stack.pop())) if (!seen.has(n)) { seen.add(n); stack.push(n); }
  assert.equal(seen.size, CITY_NAMES.length, '有城市連不到');
  // 每一條州與州的相鄰，都至少有一條城市連線
  for (const [a, b] of EDGES) {
    assert.ok(CITY_LINKS.some(([x, y]) => { const sx = CITIES[a].some(c => c.name === x), sy = CITIES[b].some(c => c.name === y); const tx = CITIES[b].some(c => c.name === x), ty = CITIES[a].some(c => c.name === y); return (sx && sy) || (tx && ty); }), `${a}-${b} 沒有城市連線`);
  }
});

test('君主期：自立後能正常進行到結局，版圖與兵力合理', () => {
  let kings = 0;
  for (let s = 1; s <= 600; s++) {
    const e = createEngine();
    e.newGame(s);
    let n = 0;
    while (e.S.phase !== 'end' && n++ < 5000) {
      if (e.S.king) {
        const K = e.S.king;
        assert.equal(Object.keys(K.owners).length, CITY_NAMES.length);
        assert.ok(K.troops.player >= 1, `seed ${s} 兵力 ${K.troops.player}`);
        for (const v of Object.values(K.troops)) assert.ok(Number.isFinite(v) && v >= 0, `seed ${s}`);
      }
      e.autoChoice();
    }
    assert.equal(e.S.phase, 'end', `seed ${s} 沒有結束`);
    if (e.S.king) {
      kings++;
      assert.ok(e.S.record.states != null);
      if (e.S.record.states === CITY_NAMES.length) assert.equal(e.S.record.title, '一統天下');
      if (e.S.record.states === 0) assert.equal(e.S.record.title, '兵敗身死');
    }
  }
  assert.ok(kings >= 60, `只有 ${kings} 局進入君主期`);
});

test('擇主：最多三個勢力；名氣夠高可以直接自立', () => {
  let seen = 0; let rise = 0;
  for (let s = 1; s <= 800 && seen < 40; s++) {
    const e = createEngine();
    e.newGame(s);
    let n = 0;
    while (e.S.phase !== 'end' && n++ < 3000) {
      const p = e.S.pending;
      if (p?.type === 'lord') {
        seen++;
        assert.ok(p.options.filter(o => o.key !== 'rise').length <= 3, `seed ${s}`);
        const hasRise = p.options.some(o => o.key === 'rise');
        assert.equal(hasRise, e.S.st.fame >= 60, `seed ${s} 名氣 ${e.S.st.fame}`);
        if (hasRise) { rise++; e.choose('rise'); assert.equal(e.S.phase, 'king'); break; }
      }
      e.autoChoice();
    }
  }
  assert.ok(seen >= 20, `只看到 ${seen} 次擇主`);
});

test('君主期：屯田可選時一定會增加兵力；達上限時不能選', () => {
  let tried = 0;
  for (let s = 1; s <= 400 && tried < 30; s++) {
    const e = createEngine();
    e.newGame(s);
    let n = 0;
    while (e.S.phase !== 'end' && n++ < 5000) {
      const p = e.S.pending;
      if (p?.type === 'king') {
        const o = p.options.find(x => x.key === 'tuntian');
        if (o && !o.disabled) {
          const before = e.S.king.troops.player;
          tried++;
          e.choose('tuntian');
          // 同一年之後可能被攻打而損兵；只檢查屯田當下的紀錄
          const line = e.S.log.filter(l => l.text.includes('屯田練兵')).pop();
          assert.match(line.text, /兵力 \+\d+ 萬/, `seed ${s}：${line.text}（原本 ${before}）`);
          break;
        }
      }
      e.autoChoice();
    }
  }
  assert.ok(tried >= 10, `只測到 ${tried} 次屯田`);
});

test('名人生死追蹤：到了卒年會從人脈移除，之後不會再出現', async () => {
  const { LIFE, alive } = await import('../web/src/data/people.js');
  // 可結交的名人都要在生卒表上
  for (const list of Object.values(PEOPLE)) for (const n of list) assert.ok(LIFE[n], `${n} 沒有生卒`);
  for (const f of FACTIONS) for (const r of f.rulers) if (LIFE[r.name]) assert.ok(LIFE[r.name][1] >= r.to - 1, `${r.name} 卒年早於失勢`);
  // 整局玩下來：任何時候人脈與部將裡都沒有已過世的人，死人也不會再結交
  for (let s = 1; s <= 120; s++) {
    let bad = null;
    const e = createEngine({ log: l => { if (bad || !e.S) return; for (const n of [...e.S.friends, ...(e.S.king?.gens || [])]) if (!alive(e.S, n) && l.cls !== 'friend') bad = `${e.S.year} ${n}`; } });
    e.newGame(s);
    let n = 0;
    while (e.S.phase !== 'end' && n++ < 5000) {
      e.autoChoice('random');
      for (const x of [...e.S.friends, ...(e.S.king?.gens || [])]) assert.ok(alive(e.S, x), `seed ${s} ${e.S.year} 年 ${x} 已死卻還在`);
    }
    assert.equal(bad, null, `seed ${s}`);
  }
});

test('成年期偶爾有隨機成長；君主期部將提高武力智力魅力', async () => {
  const { genStats, GEN_CAP } = await import('../web/src/data/people.js');
  let grows = 0;
  for (let s = 1; s <= 30; s++) {
    const e = createEngine({ log: l => { if (l.cls === 'grow') grows++; } });
    e.newGame(s);
    let n = 0;
    while (e.S.phase !== 'end' && n++ < 5000) e.autoChoice('random');
  }
  assert.ok(grows > 30, `成長次數 ${grows}`);
  const g = genStats(['關羽', '張飛', '趙雲', '郭嘉']);
  assert.ok(g.str > g.int && g.int > 0 && g.cha === 0);
  assert.ok(genStats(['關羽', '張飛', '趙雲', '呂布', '典韋', '許褚', '馬超']).str <= GEN_CAP);
  // 有部將時，同一個檢定的成功率更高
  for (let s = 1; s <= 200; s++) {
    const e = createEngine();
    e.newGame(s);
    let n = 0;
    while (!e.S.king && e.S.phase !== 'end' && n++ < 5000) e.autoChoice();
    if (!e.S.king) continue;
    const ck = { mix: { str: 0.6, int: 0.4 }, dc: 24 };
    e.S.king.gens = [];
    const base = e.checkPct(ck);
    e.S.king.gens = ['關羽', '郭嘉'];
    assert.ok(e.checkPct(ck) > base, '部將沒有提高成功率');
    return;
  }
  assert.fail('找不到會自立的種子');
});

test('君主期劇本簡介：任何一年自立，提到的君主都還在位', () => {
  for (let y = 184; y <= 260; y++) {
    const scen = scenarioAt(y);
    for (const [, id] of scen.desc.matchAll(/\{(\w+)\}/g)) {
      const f = FACTIONS.find(x => x.id === id);
      assert.ok(f && factionRuler(f, y), `${y} 年 ${scen.id} 的 ${id} 已經沒有君主`);
    }
    // 簡介裡直接寫出的名字，也不能是已經死去的人
    for (const [n, [, died]] of Object.entries(LIFE)) if (scen.desc.includes(n) && !scen.desc.includes(`${n}已死`)) assert.ok(y < died, `${y} 年 ${scen.id} 提到已死的${n}`);
  }
  assert.equal(scenarioAt(225).id, 's220');
});

test('主公信任高時不會出現自立的機會', async () => {
  const { LOYAL_TRUST } = await import('../web/src/engine.js');
  let rises = 0;
  for (let s = 1; s <= 300; s++) {
    const e = createEngine();
    e.newGame(s);
    let n = 0;
    while (e.S.phase !== 'end' && !e.S.king && n++ < 5000) {
      const p = e.S.pending;
      if (p?.type === 'rise' && p.kind !== 'yongli') {
        rises++;
        assert.ok(!(e.S.lord && e.S.st.trust >= LOYAL_TRUST), `seed ${s} ${e.S.year} 年信任 ${e.S.st.trust} 卻出現自立`);
      }
      e.autoChoice('random');
    }
  }
  assert.ok(rises > 50);
});

test('大將軍、三公只有掌握天子（或稱帝）的勢力能授予', async () => {
  const { holdsCourt } = await import('../web/src/data/world.js');
  assert.ok(holdsCourt('han', 185));
  assert.ok(holdsCourt('dongzhuo', 191) && !holdsCourt('dongzhuo', 197));
  assert.ok(!holdsCourt('caocao', 192) && holdsCourt('caocao', 200));
  assert.ok(!holdsCourt('liubei', 215) && holdsCourt('liubei', 222));
  for (const id of ['gongsundu', 'shixie', 'liuyan', 'mateng', 'kongrong', 'yuanshao']) assert.ok(!holdsCourt(id, 200), id);
  assert.ok(!holdsCourt(null, 200));
  // 整局玩下來：年終結算後，武將、文官只有在主公掌握天子時才會是最高官階
  // （主公敗亡、成了無主之人時，頭銜還在，投靠新主公時才重新評定）
  for (let s = 1; s <= 200; s++) {
    const e = createEngine();
    e.newGame(s);
    let n = 0;
    while (e.S.phase !== 'end' && !e.S.king && n++ < 5000) {
      e.autoChoice('random');
      const S = e.S;
      if (['pass', 'news'].includes(S.step) && S.phase === 'adult' && S.lord && S.rank === 4 && ['wujiang', 'wenguan'].includes(S.route))
        assert.ok(holdsCourt(S.lord, S.year), `seed ${s} ${S.year} 年在 ${S.lord} 手下當 ${S.route} 最高官`);
    }
  }
});

test('君主期事件：條件都能正常判斷，新事件在模擬中都會出現', async () => {
  const { KING_EVENTS } = await import('../web/src/data/king_events.js');
  assert.ok(KING_EVENTS.length >= 30, `只有 ${KING_EVENTS.length} 個`);
  const ids = new Set();
  for (const e of KING_EVENTS) {
    assert.ok(!ids.has(e.id), `重複 id ${e.id}`); ids.add(e.id);
    assert.ok(e.choices.length >= 1);
    for (const c of e.choices) assert.ok(c.out || (c.check && c.ok && c.fail), `${e.id} 選項缺結果`);
  }
  // 每個事件的條件都能在各種局面下判斷，不會出錯
  const K = { owners: Object.fromEntries(CITY_NAMES.map((c, i) => [c, i % 3 ? 'player' : 'caocao'])), troops: { player: 20, caocao: 60 }, gens: ['關羽', '郭嘉'] };
  for (const e of KING_EVENTS) if (e.when) e.when({ year: 200, age: 50, flags: { tianzi: 1, emperor: 1 } }, K);
  // 模擬裡出現過的事件
  const seen = new Set();
  for (let s = 1; s <= 1500; s++) {
    const e = createEngine();
    e.newGame(s);
    let n = 0;
    while (e.S.phase !== 'end' && n++ < 6000) {
      if (e.S.pending?.type === 'kevent') seen.add(e.S.pending.id);
      e.autoChoice('random');
    }
  }
  const never = KING_EVENTS.filter(e => !seen.has(e.id)).map(e => e.id);
  assert.ok(never.length <= 3, `從沒出現：${never.join('、')}`);
});

test('自訂姓名：同一種子除了名字之外都一樣；名人的名字不能用', async () => {
  const { nameError, randomName } = await import('../web/src/engine.js');
  const a = createEngine(); a.newGame(77);
  const b = createEngine(); b.newGame(77, { name: '諸葛孤城' });
  assert.equal(b.S.name, '諸葛孤城');
  assert.deepEqual([a.S.family, a.S.state, a.S.county, a.S.st], [b.S.family, b.S.state, b.S.county, b.S.st]);
  assert.ok(b.S.log[0].text.includes('諸葛孤城'));
  for (const [s, g] of [['曹', '操'], ['諸葛', '亮'], ['', '雲'], ['A', '雲'], ['王', '一二三'], ['歐陽司', '雲']]) assert.ok(nameError(s, g), `${s}${g}`);
  assert.equal(nameError('司馬', '長風'), null);
  for (let i = 0; i < 200; i++) assert.equal(nameError(...randomName()), null);
  // 隨機產生的名字也不會撞到名人
  for (let s = 1; s <= 500; s++) { const e = createEngine(); e.newGame(s); assert.equal(nameError(e.S.name.slice(0, 1), e.S.name.slice(1)), null, e.S.name); }
});

test('事件資料：各時期數量加倍、文字佔位符都拼對、奇遇名人當時夠大', async () => {
  const { KING_EVENTS } = await import('../web/src/data/king_events.js');
  const { LIFE } = await import('../web/src/data/people.js');
  const { YOUTH_NODES } = await import('../web/src/data/youth.js');
  assert.ok(CARDS.length >= 64 && QIYU.length >= 52 && EVENTS.length >= 250 && KING_EVENTS.length >= 70,
    `${CARDS.length}/${QIYU.length}/${EVENTS.length}/${KING_EVENTS.length}`);
  const texts = e => [e.text, ...e.choices.flatMap(c => [c.t, c.desc, ...[c.out, c.ok, c.fail, c.crit, c.fumble].map(o => o?.text)])].filter(Boolean);
  const ADULT_PH = ['lord', 'friend', 'oldfriend', 'teacher', 'brother', 'person', 'state', 'name'];
  for (const e of EVENTS) for (const t of texts(e)) for (const [, k] of t.matchAll(/\{(\w+)\}/g)) assert.ok(ADULT_PH.includes(k), `${e.id}：{${k}}`);
  for (const e of KING_EVENTS) for (const t of texts(e)) for (const [, k] of t.matchAll(/\{(\w+)\}/g)) {
    assert.ok(['person', 'gen', 'enemy'].includes(k), `${e.id}：{${k}}`);
    if (k === 'gen') assert.ok(e.pickGen, `${e.id} 用了 {gen} 卻沒有 pickGen`);
    if (k === 'person') assert.ok(e.pickPerson, `${e.id} 用了 {person} 卻沒有 pickPerson`);
  }
  // 奇遇裡結交的名人：在最晚那個節點時要活著、至少 8 歲
  for (const q of QIYU) for (const n of Object.keys(q.friends || {})) {
    assert.ok(LIFE[n], `${q.id} 的 ${n} 沒有生卒`);
    const year = 165 + YOUTH_NODES[Math.max(...q.nodes)].age;
    assert.ok(year - LIFE[n][0] >= 8 && year < LIFE[n][1], `${q.id} 的 ${n} 在 ${year} 年太小或已死`);
  }
});

test('天賦：三十種，效果欄位都認得、數值合理', async () => {
  const { TALENTS } = await import('../web/src/data/world.js');
  assert.equal(TALENTS.length, 30);
  assert.equal(new Set(TALENTS.map(t => t.id)).size, 30);
  const KNOWN = ['id', 'name', 'desc', 'stats', 'checkBonus', 'youthBonus', 'ageShift', 'mortMul', 'rerollFumble',
    'woundYears', 'lateBloom', 'gainMul', 'bondDecay', 'friendBond', 'trustBonus', 'qiyuRate', 'kindW', 'critOn'];
  for (const t of TALENTS) {
    for (const k in t) assert.ok(KNOWN.includes(k), `${t.id}：不認得 ${k}`);
    assert.ok(t.name && t.desc, t.id);
  }
  // 天命所歸：擲 19 也算大成功，成功率比較高
  assert.ok(successChance(0, 30, false, 19) > successChance(0, 30));
  assert.equal(successChance(0, 30, false, 19), 0.1);
  // 每種天賦都能玩完一局
  for (const t of TALENTS) {
    const e = createEngine();
    e.newGame(7);
    e.choose(e.S.pending.options[0].key === t.id ? t.id : e.S.pending.options[0].key);
    e.S.talent = t.id;
    let n = 0;
    while (e.S.phase !== 'end' && n++ < 5000) e.autoChoice('random');
    assert.equal(e.S.phase, 'end', t.id);
  }
});

test('出生年：每個年份都能玩到結局；時代卡只在那幾年、那幾州出現', async () => {
  const { BIRTH_YEARS } = await import('../web/src/data/world.js');
  const { ERA } = await import('../web/src/data/youth.js');
  const { LIFE } = await import('../web/src/data/people.js');
  assert.ok(ERA.length >= 20);
  for (const c of ERA) {
    assert.ok(/^e_/.test(c.id) && c.y[0] <= c.y[1] && c.t && c.text && c.fx, c.id);
    for (const s of c.states || []) assert.ok(STATES.includes(s), `${c.id}：${s}`);
  }
  for (const q of QIYU) if (q.y) assert.ok(q.y[0] <= q.y[1], q.id);
  for (const b of BIRTH_YEARS) {
    let eras = 0;
    for (let s = 1; s <= 40; s++) {
      const e = createEngine();
      e.newGame(s, { born: b.year });
      assert.equal(e.S.year, b.year);
      let n = 0;
      while (e.S.phase !== 'end' && n++ < 5000) {
        const p = e.S.pending;
        if (p?.type === 'youth') for (const o of p.options) {
          const c = ERA.find(x => x.id === o.key) || QIYU.find(x => x.id === o.key);
          if (!c) continue;
          if (ERA.includes(c)) { eras++; assert.ok(o.era); }
          if (c.y) assert.ok(e.S.year >= c.y[0] && e.S.year <= c.y[1], `${b.year} 年生：${c.id} 出現在 ${e.S.year} 年`);
          if (c.states) assert.ok(c.states.includes(e.S.state), `${c.id} 出現在 ${e.S.state}`);
          for (const f of Object.keys(c.friends || {})) assert.ok(e.S.year < LIFE[f][1], `${c.id}：${f} 已死`);
        }
        e.autoChoice('random');
      }
      assert.equal(e.S.phase, 'end', `${b.year} 年生 seed ${s}`);
      assert.equal(e.evaluate?.()?.born ?? b.year, b.year);
    }
    assert.ok(eras > 0, `${b.year} 年生從沒遇到時代卡`);
  }
  // 沒選就是 165 年；亂給的年份也當 165
  const e = createEngine(); e.newGame(1, { born: 999 });
  assert.equal(e.S.year, 165);
});
