// 君主期：自立之後，一年一回合，以大城為單位攻伐天下（全天下 37 城）。
// 不碰 DOM；由 engine.js 提供隨機、檢定、紀錄等工具（api）。
//
// 每年的流程：
//   news   天下大事（新劇本的群雄登場、君主更替、勢力滅亡）
//   act    你的決策：征伐鄰城、屯田練兵、招賢、結盟、勸降
//   ai     其他勢力互相攻伐；有人打你，就停下來讓你應戰
//   event  君主期事件
//   income 各勢力依城數補充兵力；檢查勝敗；過一年
import { EDGES, FACTIONS } from './data/world.js';
import { PEOPLE, canMeet, alive } from './data/people.js';
import {
  scenarioAt, scenarioCities, SCENARIOS, TERRAIN_DC, KING_TITLES,
  CITIES, CITY_NAMES, CITY_STATE, CITY_LINKS, cityOfJun,
} from './data/king.js';
import { KING_EVENTS } from './data/king_events.js';

const EVENT_RATE = 0.35;
const AI_AGGRESSION = 0.4;
const GRACE = 3;
// 兵力上限：基本 20 萬，每多一城再多養 5 萬；屯田每年 +3＋每城 1 萬
const troopCap = n => 20 + 5 * n;
const tuntianGain = n => 3 + n;
// 每年每城補兵（萬）
const INCOME = { player: 0.7, ai: 0.6, passive: 0.15 };
// 君主期的檢定難度：此時數值普遍很高，難度要跟著拉高
const DC = { attack: 24, fight: 17, hold: 17, peace: 15, recruit: 18, ally: 18, quan: 22, event: 6 };

const stateEdge = (a, b) => (EDGES.find(e => (e[0] === a && e[1] === b) || (e[0] === b && e[1] === a)) || [])[2];
// 城與城之間的路線：同州是平地，跨州照兩州之間的路線
const edgeType = (a, b) => (CITY_STATE[a] === CITY_STATE[b] ? '平地' : stateEdge(CITY_STATE[a], CITY_STATE[b]) || '平地');
const NEIGHBORS = Object.fromEntries(CITY_NAMES.map(c => [c, new Set()]));
for (const cs of Object.values(CITIES)) for (const a of cs) for (const b of cs) if (a !== b) NEIGHBORS[a.name].add(b.name);
for (const [a, b] of CITY_LINKS) { NEIGHBORS[a].add(b); NEIGHBORS[b].add(a); }
export const cityNeighbors = c => [...NEIGHBORS[c]];
const neighbors = cityNeighbors;
const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));

export function kingTitle(n) {
  return KING_TITLES.find(([min]) => n >= min)[1];
}

export function createKing(api) {
  // api：S（getter）、chance、pick、ri、roll、checkPct、add、log、setPending、yearPass、die、win、factionRuler、mixLabel
  const S = () => api.S;
  const K = () => api.S.king;

  // ── 查詢 ──
  const statesOf = fid => CITY_NAMES.filter(c => K().owners[c] === fid); // 其實是「城」
  const nStates = fid => statesOf(fid).length;
  const factionName = fid => {
    if (fid === 'player') return S().name;
    if (fid === 'han') return '漢室';
    if (fid === 'local') return '地方豪強';
    const f = FACTIONS.find(x => x.id === fid);
    return (f && api.factionRuler(f, S().year)?.name) || '殘部';
  };
  // 某城的守軍：本城駐軍，加上從其他城調來的援軍（城越多，能調的越多）
  const garrison = fid => {
    const n = Math.max(1, nStates(fid));
    return Math.max(1, Math.round((K().troops[fid] || 0) * (passive(fid) ? 1 / n : 0.25 + 0.75 / n)));
  };
  const allied = fid => (K().ally[fid] || 0) > S().year;
  const passive = fid => fid === 'han' || fid === 'local';
  // 從我方某城出發，進攻 target 最容易的路線
  function bestTerrain(from, target) {
    let best = null;
    for (const s of from) {
      if (!neighbors(s).includes(target)) continue;
      const t = TERRAIN_DC[edgeType(s, target)] ?? 0;
      if (best === null || t < best.dc) best = { dc: t, type: edgeType(s, target) };
    }
    return best;
  }
  const ratioBonus = (mine, theirs) => clamp(Math.round(4 * Math.log2(Math.max(0.1, mine) / Math.max(0.5, theirs))), -6, 6);

  // 根據地：一座城。S.state 是它所在的州、S.county 是城名
  function setSeat(c, quiet) {
    S().state = CITY_STATE[c];
    S().county = c;
    if (!quiet) api.log(`你把根據地遷到${S().state}${c}。`, 'ev');
  }

  // ── 開局 ──
  function start(kind) {
    const s = S();
    const scen = scenarioAt(s.year);
    const k = {
      scen: scen.id, start: s.year, owners: scenarioCities(scen), troops: { ...scen.troops },
      gens: [], ally: {}, fired: {}, lastAttackedBy: null, attackedThisYear: false, step: 'act', lost: [],
    };
    s.king = k;
    s.phase = 'king';
    // 已經滅亡（劇本開局時君主已死）的勢力，地盤歸地方豪強
    for (const st of CITY_NAMES) {
      const o = k.owners[st];
      if (!passive(o)) {
        const f = FACTIONS.find(x => x.id === o);
        if (!f || !api.factionRuler(f, s.year)) k.owners[st] = 'local';
      }
    }
    // 奪下你所在的城（依你待的郡決定是哪一城）
    const city = cityOfJun(s.state, s.county);
    setSeat(city, true);
    const prev = k.owners[city];
    if (prev && prev !== 'player') {
      const n = nStates(prev);
      k.troops[prev] = Math.max(0, Math.round((k.troops[prev] || 0) * (1 - 1 / n)));
    }
    k.owners[city] = 'player';
    k.troops.local = Math.max(k.troops.local || 0, nStates('local'));
    // 起始兵力：看你的功業和名氣能號召多少人
    k.troops.player = 5 + Math.floor(s.st.merit / 25) + Math.floor(Math.max(0, s.st.fame) / 10) + (s.route === 'zeikou' ? 3 : 0);
    // 還常聯絡的人脈，成為你的第一批部下
    const rulers = new Set(FACTIONS.map(f => api.factionRuler(f, s.year)?.name).filter(Boolean));
    k.gens = s.friends.filter(n => (s.bond[n] ?? 60) >= 30 && !rulers.has(n)).slice(0, 6);
    const desc = scen.desc.replace(/\{(\w+)\}/g, (m, id) => factionName(id));
    api.log(`📜 劇本：${scen.name}。${desc}`, 'news');
    api.log(`👑 ${s.year} 年，${s.name}據${s.state}${city}自立${prev && !passive(prev) ? `，從${factionName(prev)}手中奪下此地` : ''}。兵力 ${k.troops.player} 萬。`, 'big');
    if (k.gens.length) api.log(`🤝 ${k.gens.join('、')}願意追隨你。`, 'friend');
    if (prev && !passive(prev) && nStates(prev) === 0) api.log(`${factionName(prev)}失去了根據地，就此敗亡。`, 'news');
    k.step = 'news';
  }

  // ── 每年流程 ──
  function step() {
    const k = K();
    switch (k.step) {
      case 'news': k.step = 'act'; api.log(`${S().year} 年`, 'tick'); news(); return;
      case 'act': k.step = 'ai'; buildAction(); return;
      case 'ai': k.step = 'event'; aiTurn(); return;
      case 'event': k.step = 'income'; if (api.chance(EVENT_RATE)) maybeEvent(); return;
      case 'income': k.step = 'news'; income(); return;
    }
  }

  function news() {
    const s = S(); const k = K();
    k.attackedThisYear = false;
    // 新劇本：漢室底下的城，換成這一年登場的群雄
    const scen = SCENARIOS.find(x => x.start === s.year && x.start > 0);
    if (scen) {
      const own = scenarioCities(scen);
      for (const st of CITY_NAMES) {
        if (k.owners[st] !== 'han') continue;
        const fid = own[st];
        const f = FACTIONS.find(x => x.id === fid);
        if (!f || !api.factionRuler(f, s.year)) continue;
        if (nStates(fid) === 0) k.troops[fid] = scen.troops[fid] || 4;
        k.owners[st] = fid;
        api.log(`📜 ${factionName(fid)}佔據了${st}。`, 'news');
      }
      if (nStates('han') === 0) delete k.troops.han;
    }
    // 君主更替與勢力滅亡
    for (const f of FACTIONS) {
      if (!nStates(f.id)) continue;
      const now = api.factionRuler(f, s.year);
      const before = api.factionRuler(f, s.year - 1);
      if (!now) {
        // 勢力瓦解：每一城由相鄰最強的勢力併吞（像劉表死後荊州歸曹操）；四周沒有勢力才變成地方豪強
        const left = statesOf(f.id);
        const pool = Math.round((k.troops[f.id] || 0) / 2);
        delete k.troops[f.id];
        for (const st of left) k.owners[st] = 'local';
        const taken = {};
        for (const st of left) {
          const cands = [...new Set(neighbors(st).map(n => k.owners[n]))]
            .filter(o => o && o !== 'player' && !passive(o) && k.troops[o] > 0);
          if (!cands.length) continue;
          const to = cands.sort((x, y) => k.troops[y] - k.troops[x])[0];
          k.owners[st] = to;
          k.troops[to] += Math.round(pool / left.length);
          (taken[to] ||= []).push(st);
        }
        const parts = Object.entries(taken).map(([to, sts]) => `${factionName(to)}趁機併吞了${sts.join('、')}`);
        const rest = left.filter(st => k.owners[st] === 'local');
        if (rest.length) k.troops.local = (k.troops.local || 0) + Math.round(pool * rest.length / left.length);
        api.log(`📜 ${before?.name || '某勢力'}死後，部眾四散。${parts.length ? parts.join('；') + '。' : ''}${rest.length ? `${rest.join('、')}陷入群龍無首。` : ''}`, 'news');
      } else if (before && now.name !== before.name) {
        api.log(`📜 ${before.name}去世，${now.name}繼位。`, 'news');
        k.troops[f.id] = Math.round(k.troops[f.id] * 0.85);
      }
    }
  }

  function buildAction() {
    const s = S(); const k = K();
    const mine = statesOf('player');
    const targets = [...new Set(mine.flatMap(neighbors))].filter(st => k.owners[st] !== 'player');
    const opts = [];
    for (const st of targets) {
      const fid = k.owners[st];
      const g = garrison(fid);
      const t = bestTerrain(mine, st);
      const dc = DC.attack + t.dc - ratioBonus(k.troops.player, g);
      const check = { mix: { str: 0.6, int: 0.4 }, dc };
      opts.push({
        key: `atk:${st}`, t: `征伐${st}`,
        desc: `${factionName(fid)}・守軍約 ${g} 萬・${t.type}${allied(fid) ? '・會撕毀盟約' : ''}`,
        pct: Math.round(api.checkPct(check) * 100), checkLabel: api.mixLabel(check.mix), _g: g,
      });
    }
    opts.sort((a, b) => b.pct - a.pct);
    opts.splice(4);
    const cap = troopCap(nStates('player'));
    const gain = Math.max(0, Math.min(cap, k.troops.player + tuntianGain(nStates('player'))) - k.troops.player);
    opts.push({ key: 'tuntian', t: '屯田練兵', disabled: gain === 0,
      desc: `兵力 +${gain} 萬（上限 ${cap} 萬）`, reason: `兵力已達上限 ${cap} 萬，先多打下幾座城` });
    const zx = { mix: { cha: 1 }, dc: DC.recruit };
    opts.push({ key: 'zhaoxian', t: '招賢納士', desc: '招攬境內的名士名將，部下越多打仗越有利',
      pct: Math.round(api.checkPct(zx) * 100), checkLabel: '魅力' });
    const nb = neighborFactions();
    const strong = nb.filter(f => !allied(f)).sort((a, b) => k.troops[b] - k.troops[a])[0];
    if (strong) {
      const c = { mix: { cha: 0.5, int: 0.5 }, dc: DC.ally + (k.troops[strong] > k.troops.player ? 2 : 0) };
      opts.push({ key: `ally:${strong}`, t: `與${factionName(strong)}結盟`, desc: '五年內互不侵犯',
        pct: Math.round(api.checkPct(c) * 100), checkLabel: api.mixLabel(c.mix) });
    }
    const weak = nb.filter(f => k.troops[f] * 2 <= k.troops.player).sort((a, b) => k.troops[a] - k.troops[b])[0];
    if (weak) {
      const c = { mix: { cha: 0.5, fame: 0.5 }, dc: DC.quan };
      opts.push({ key: `quan:${weak}`, t: `勸降${factionName(weak)}`, desc: `兵不血刃，取得${statesOf(weak).join('、')}`,
        pct: Math.round(api.checkPct(c) * 100), checkLabel: api.mixLabel(c.mix) });
    }
    api.setPending({
      type: 'king', title: `${s.year} 年・${s.age} 歲`,
      body: `你據有 ${nStates('player')} 座城，兵力 ${k.troops.player} 萬，部下 ${k.gens.length} 人。今年的大計是……`,
      options: opts.map(({ _g, ...o }) => o),
    });
  }
  function neighborFactions() {
    const k = K();
    const set = new Set();
    for (const st of statesOf('player')) for (const n of neighbors(st)) {
      const o = k.owners[n];
      if (o !== 'player' && !passive(o)) set.add(o);
    }
    return [...set];
  }

  function recruitable() {
    const k = K(); const s = S();
    const rulers = new Set(FACTIONS.map(f => api.factionRuler(f, s.year)?.name).filter(Boolean));
    return [...new Set(statesOf('player').map(c => CITY_STATE[c]))].flatMap(st => PEOPLE[st] || [])
      .filter(n => !k.gens.includes(n) && !k.lost.includes(n) && !rulers.has(n) && canMeet(s, n));
  }
  function addGen(n) {
    if (!n || K().gens.includes(n) || !alive(S(), n)) return;
    K().gens.push(n);
    api.log(`🤝 ${n}投入你的帳下。`, 'friend');
  }

  // ── 你的決策 ──
  function choose(p, key) {
    const s = S(); const k = K();
    const opt = p.options.find(o => o.key === key);
    api.log(opt.t, 'pick');
    if (p.type === 'kevent') return resolveEvent(p, key);
    if (p.type === 'kdef') return resolveDefense(p, key);
    const [act, arg] = String(key).split(':');
    if (act === 'atk') {
      const fid = k.owners[arg];
      const g = garrison(fid);
      if (allied(fid)) { delete k.ally[fid]; api.add({ fame: -3 }); api.log(`你撕毀了與${factionName(fid)}的盟約。`, 'bad'); }
      const t = bestTerrain(statesOf('player'), arg);
      const r = api.roll({ mix: { str: 0.6, int: 0.4 }, dc: DC.attack + t.dc - ratioBonus(k.troops.player, g) });
      if (r.ok) {
        k.owners[arg] = 'player';
        k.troops.player = Math.max(1, k.troops.player - Math.max(1, Math.round(g * 0.4)));
        k.troops[fid] = Math.max(0, (k.troops[fid] || 0) - g);
        api.log(`⚔ 你攻下了${arg}！`, 'big');
        api.add({ fame: 2 });
        // 望風而降：同州裡同一勢力的其他城，看你的兵威決定降不降
        const same = CITIES[CITY_STATE[arg]].map(c => c.name).filter(c => k.owners[c] === fid);
        const fell = [];
        for (const c of same) {
          const pr = clamp(0.25 + 0.15 * Math.log2(k.troops.player / Math.max(1, garrison(fid))), 0.1, 0.75);
          if (api.chance(pr)) { k.owners[c] = 'player'; fell.push(c); k.troops[fid] = Math.max(0, (k.troops[fid] || 0) - Math.round(garrison(fid) / 2)); }
        }
        if (fell.length) api.log(`⚑ 兵威所至，${fell.join('、')}望風而降！`, 'big');
        if (r.crit) { const n = api.pick(recruitable()); if (n) { api.log(`你俘虜了敵將${n}，他願意歸降。`, 'ev'); addGen(n); } }
        if (!passive(fid) && nStates(fid) === 0) { api.log(`📜 ${factionName(fid)}的勢力就此覆滅。`, 'news'); delete k.troops[fid]; }
      } else {
        const loss = Math.max(1, Math.round(k.troops.player * 0.25));
        k.troops.player = Math.max(1, k.troops.player - loss);
        api.log(`你在${arg}城下吃了敗仗，折損 ${loss} 萬人馬。`, 'bad');
        api.add({ fame: -2 });
        if (r.fumble) api.wound();
      }
    } else if (act === 'tuntian') {
      const before = k.troops.player;
      k.troops.player = Math.max(before, Math.min(troopCap(nStates('player')), before + tuntianGain(nStates('player'))));
      const got = k.troops.player - before;
      api.log(got ? `你在境內屯田練兵，兵力 +${got} 萬，共 ${k.troops.player} 萬。` : `糧草只養得起 ${k.troops.player} 萬兵，要多養兵，得先多打下幾座城。`, 'ev');
    } else if (act === 'zhaoxian') {
      const r = api.roll({ mix: { cha: 1 }, dc: DC.recruit });
      const pool = recruitable();
      if (r.ok && pool.length) addGen(api.pick(pool));
      else if (r.ok) { api.log('境內的名士都已經在你帳下了，你的名聲因此更響亮。', 'ev'); api.add({ fame: 3 }); }
      else api.log('你求賢若渴，可惜無人應召。', 'ev');
    } else if (act === 'ally') {
      const r = api.roll({ mix: { cha: 0.5, int: 0.5 }, dc: DC.ally + (k.troops[arg] > k.troops.player ? 2 : 0) });
      if (r.ok) { k.ally[arg] = s.year + 5; api.log(`你與${factionName(arg)}結盟，五年內互不侵犯。`, 'ev'); }
      else api.log(`${factionName(arg)}沒把你放在眼裡，拒絕了結盟。`, 'ev');
    } else if (act === 'quan') {
      const r = api.roll({ mix: { cha: 0.5, fame: 0.5 }, dc: DC.quan });
      if (r.ok) {
        const got = statesOf(arg);
        for (const st of got) k.owners[st] = 'player';
        k.troops.player += Math.round((k.troops[arg] || 0) / 2);
        api.log(`⚑ ${factionName(arg)}開城投降，你兵不血刃取得${got.join('、')}。`, 'big');
        delete k.troops[arg];
        api.add({ fame: 4 });
      } else {
        api.log(`${factionName(arg)}斬了你的使者，誓言死戰。`, 'bad');
        api.add({ fame: -1 });
      }
    }
    checkEnd();
  }

  // ── 其他勢力 ──
  function aiTurn() {
    const s = S(); const k = K();
    const actors = Object.keys(k.troops).filter(f => f !== 'player' && !passive(f) && nStates(f) > 0);
    for (const fid of actors) {
      if (S().phase !== 'king' || !nStates(fid)) continue;
      if (!api.chance(AI_AGGRESSION)) continue;
      const mine = statesOf(fid);
      const cands = [...new Set(mine.flatMap(neighbors))].filter(st => {
        const o = k.owners[st];
        // 新立的勢力有兩年喘息期
        return o !== fid && !(o === 'player' && (allied(fid) || s.year < k.start + GRACE));
      });
      if (!cands.length) continue;
      // 挑最軟的柿子
      const score = st => garrison(k.owners[st]) + (bestTerrain(mine, st)?.dc || 0);
      const target = cands.sort((a, b) => score(a) - score(b))[0];
      const owner = k.owners[target];
      const atk = Math.round(k.troops[fid] * 0.6);
      const def = garrison(owner);
      if (atk < def * 1.2) continue;
      if (owner === 'player') {
        if (k.attackedThisYear) continue;
        k.attackedThisYear = true;
        k.lastAttackedBy = fid;
        buildDefense(fid, target, atk);
        return; // 等你應戰
      }
      const t = bestTerrain(mine, target)?.dc || 0;
      const p = clamp(0.5 + 0.3 * Math.log2(atk / def) - t * 0.04, 0.05, 0.9);
      if (api.chance(p)) {
        k.owners[target] = fid;
        k.troops[owner] = Math.max(0, (k.troops[owner] || 0) - def);
        k.troops[fid] = Math.max(1, k.troops[fid] - Math.round(def * 0.4));
        api.log(`📜 ${factionName(fid)}攻取了${target}${passive(owner) ? '' : `（原屬${factionName(owner)}）`}。`, 'news');
        if (!passive(owner) && nStates(owner) === 0) { api.log(`📜 ${factionName(owner)}的勢力就此覆滅。`, 'news'); delete k.troops[owner]; }
      } else {
        k.troops[fid] = Math.max(1, k.troops[fid] - Math.round(atk * 0.3));
      }
    }
  }

  function buildDefense(fid, target, atk) {
    const k = K();
    const t = bestTerrain(statesOf(fid), target)?.dc || 0;
    const rb = ratioBonus(k.troops.player, atk);
    const fight = { mix: { str: 0.7, cha: 0.3 }, dc: DC.fight - rb };
    const hold = { mix: { int: 1 }, dc: DC.hold - t - rb };
    const peace = { mix: { cha: 1 }, dc: DC.peace };
    const pct = c => Math.round(api.checkPct(c) * 100);
    const opts = [
      { key: 'fight', t: '親自迎戰', desc: '勝則重創敵軍', pct: pct(fight), checkLabel: api.mixLabel(fight.mix) },
      { key: 'hold', t: '據城死守', desc: `地形${t ? '有利' : '平坦'}，勝則敵軍退兵`, pct: pct(hold), checkLabel: '智力' },
    ];
    if (k.troops.player > 3) opts.push({ key: 'peace', t: '遣使求和', desc: '送上兵馬錢糧（兵力 −3），換對方退兵', pct: pct(peace), checkLabel: '魅力' });
    api.setPending({
      type: 'kdef', kind: 'war', tag: '來犯', title: `${factionName(fid)}來犯`,
      body: `${factionName(fid)}率軍約 ${atk} 萬，進攻你的${target}。你的兵力 ${k.troops.player} 萬。`,
      options: opts, ctx: { fid, target, atk, fight, hold, peace },
    });
  }
  function resolveDefense(p, key) {
    const k = K();
    const { fid, target, atk } = p.ctx;
    const r = api.roll(p.ctx[key]);
    if (key === 'peace') {
      if (r.ok) { k.troops.player -= 3; api.log(`${factionName(fid)}收下厚禮，引兵而去。`, 'ev'); api.add({ fame: -3 }); }
      else loseState(target, `${factionName(fid)}不受和議，攻破了${target}。`, fid);
    } else if (r.ok) {
      const hit = Math.round(atk * (key === 'fight' ? 0.6 : 0.35));
      k.troops[fid] = Math.max(1, (k.troops[fid] || 0) - hit);
      k.troops.player = Math.max(1, k.troops.player - Math.round(hit * (key === 'fight' ? 0.4 : 0.15)));
      api.log(key === 'fight' ? `⚔ 你大破${factionName(fid)}的軍隊，斬首 ${hit} 萬！` : `🛡 你堅守${target}，${factionName(fid)}久攻不下，只好退兵。`, 'big');
      api.add({ fame: key === 'fight' ? 4 : 2 });
    } else {
      loseState(target, `${target}失守了！`, fid);
      k.troops.player = Math.max(1, k.troops.player - Math.round(k.troops.player * (key === 'fight' ? 0.35 : 0.2)));
      if (r.fumble && key === 'fight') api.wound();
    }
    checkEnd();
  }
  function loseState(st, text, to = 'local') {
    const k = K();
    k.owners[st] = to;
    api.log(`🏳 ${text}`, 'bad');
    // 部下可能隨著失地流散
    if (k.gens.length && api.chance(0.3)) {
      const n = api.pick(k.gens);
      k.gens = k.gens.filter(x => x !== n);
      k.lost.push(n);
      api.log(`${n}在亂軍中與你失散了。`, 'bad');
    }
  }

  // ── 事件 ──
  const fillEv = (t, ctx) => String(t).replaceAll('{person}', ctx.person || '').replaceAll('{gen}', ctx.gen || '部將').replaceAll('{enemy}', ctx.enemy || '敵國');
  // 兵力最多的敵對勢力（不含地方豪強、漢室）
  function strongestEnemy() {
    const k = K();
    let best = null;
    for (const [fid, t] of Object.entries(k.troops)) {
      if (fid === 'player' || passive(fid) || !nStates(fid)) continue;
      if (!best || t > k.troops[best]) best = fid;
    }
    return best;
  }
  function maybeEvent() {
    const s = S(); const k = K();
    const pool = KING_EVENTS.filter(e => {
      if (e.y && (s.year < e.y[0] || s.year > e.y[1])) return false;
      if (e.id in k.fired && !(e.rep && s.year - k.fired[e.id] >= e.rep)) return false;
      if (e.when && !e.when(s, k)) return false;
      if (e.pickPerson && !recruitable().length) return false;
      if (e.pickGen && !k.gens.length) return false;
      return true;
    });
    if (!pool.length) return;
    const total = pool.reduce((a, e) => a + (e.w ?? 1), 0);
    let r = api.R() * total;
    let e = pool[pool.length - 1];
    for (const x of pool) { r -= x.w ?? 1; if (r < 0) { e = x; break; } }
    k.fired[e.id] = s.year;
    const ctx = {};
    if (e.pickPerson) ctx.person = api.pick(recruitable());
    if (e.pickGen) ctx.gen = api.pick(k.gens);
    const enemy = strongestEnemy();
    if (enemy) ctx.enemy = factionName(enemy);
    const f = t => fillEv(t, ctx);
    const options = e.choices.map((c, i) => {
      const o = { key: i, t: f(c.t), desc: f(c.desc || '') };
      if (c.check) { const ck = { ...c.check, dc: c.check.dc + DC.event }; o.pct = Math.round(api.checkPct(ck) * 100); o.checkLabel = api.mixLabel(ck.mix); }
      return o;
    });
    api.setPending({ type: 'kevent', id: e.id, kind: 'war', tag: '君主', title: e.title, body: f(e.text), ctx, options });
  }
  function resolveEvent(p, key) {
    const k = K(); const s = S();
    const e = KING_EVENTS.find(x => x.id === p.id);
    const c = e.choices[key];
    let o = c.out;
    if (c.check) { const r = api.roll({ ...c.check, dc: c.check.dc + DC.event }); o = r.ok ? c.ok : c.fail; }
    const f = t => fillEv(t, p.ctx);
    const before = { ...s.st };
    if (o.text) api.log(f(o.text), 'ev');
    if (o.fx) api.add(o.fx);
    if (o.troops) {
      k.troops.player = Math.max(1, k.troops.player + o.troops);
      api.log(`兵力 ${o.troops > 0 ? '+' : '−'}${Math.abs(o.troops)} 萬`, 'delta');
    }
    if (o.gen) addGen(p.ctx.person);
    if (o.loseGen && k.gens.length) { const n = api.pick(k.gens); k.gens = k.gens.filter(x => x !== n); k.lost.push(n); api.log(`${n}離你而去。`, 'bad'); }
    if (o.flag) s.flags[o.flag] = s.year;
    if (o.breakAlly) k.ally = {};
    if (o.hitEnemy && k.troops[o.hitEnemy]) k.troops[o.hitEnemy] = Math.round(k.troops[o.hitEnemy] * 0.5);
    // 削弱最強的敵國（例如反間計、奉天子令討伐）
    if (o.hitStrongest) {
      const en = strongestEnemy();
      if (en) {
        const lost = Math.max(1, Math.round(k.troops[en] * (1 - o.hitStrongest)));
        k.troops[en] = Math.max(1, k.troops[en] - lost);
        api.log(`${factionName(en)}兵力 −${lost} 萬`, 'delta');
      }
    }
    if (o.wound) api.wound();
    // 獻城：相鄰的一座別人的城歸你（優先地方豪強，其次兵力最弱的勢力）
    if (o.gainCity) {
      const front = [...new Set(statesOf('player').flatMap(neighbors))].filter(c => k.owners[c] !== 'player');
      if (front.length) {
        const pickC = front.find(c => k.owners[c] === 'local') || front.sort((a, b) => (k.troops[k.owners[a]] || 0) - (k.troops[k.owners[b]] || 0))[0];
        const fid = k.owners[pickC];
        k.owners[pickC] = 'player';
        if (k.troops[fid]) k.troops[fid] = Math.max(0, k.troops[fid] - Math.round(garrison(fid) / 2));
        api.log(`⚑ ${pickC}歸附了你。`, 'big');
      }
    }
    // 與最強的敵國和親：五年內互不侵犯
    if (o.allyStrongest) {
      const en = strongestEnemy();
      if (en) { k.ally[en] = s.year + 5; api.log(`你與${factionName(en)}約為婚姻，五年內互不侵犯。`, 'ev'); }
    }
    if (o.loseNamedGen && p.ctx.gen && k.gens.includes(p.ctx.gen)) {
      k.gens = k.gens.filter(x => x !== p.ctx.gen); k.lost.push(p.ctx.gen);
      api.log(`${p.ctx.gen}離你而去。`, 'bad');
    }
    if (o.loseState && nStates('player') > 1) { const c = api.pick(statesOf('player').filter(x => x !== s.county)); loseState(c, `${c}脫離了你的掌控。`); }
    const diff = {};
    for (const x in s.st) if (s.st[x] !== before[x]) diff[x] = s.st[x] - before[x];
    api.logDelta(diff);
    checkEnd();
  }

  // ── 年終 ──
  function income() {
    const k = K();
    for (const fid of Object.keys(k.troops)) {
      const n = nStates(fid);
      if (!n) { if (fid !== 'player') delete k.troops[fid]; continue; }
      const per = fid === 'player' ? INCOME.player : passive(fid) ? INCOME.passive : INCOME.ai;
      k.troops[fid] = Math.max(k.troops[fid], Math.min(troopCap(n), Math.round(k.troops[fid] + per * n)));
    }
    // 根據地丟了，就搬到還有的城
    if (k.owners[S().county] !== 'player' && nStates('player')) setSeat(statesOf('player')[0]);
    if (checkEnd()) return;
    api.yearPass();
  }
  function checkEnd() {
    const n = nStates('player');
    if (S().phase !== 'king') return true;
    if (n === 0) { api.die('兵敗身死'); return true; }
    if (n === CITY_NAMES.length) { api.win(); return true; }
    if (K().owners[S().county] !== 'player') setSeat(statesOf('player')[0]);
    return false;
  }

  return { start, step, choose, nStates: () => nStates('player'), total: CITY_NAMES.length, statesOf, factionName, garrison };
}
