// 遊戲引擎：不碰 DOM，透過 hooks 通知 UI。可以在 Node 執行（測試、平衡模擬）。
// 整個狀態 S 是純 JSON；待決定的選項也是資料，存檔讀檔不會遺失。
import { mulberry32 } from './rng.js';
import { createKing, kingTitle } from './king.js';
import {
  STAT_NAMES, START_YEAR, BIRTH_YEARS, FREE_POINTS, FAMILIES, TALENTS, STATES, FACTIONS,
  SURNAMES, GIVEN, COMMANDERIES, neighbors, distance, isRulerNow, holdsCourt, COURT_RANK,
} from './data/world.js';
import { LIFE, FAMOUS, PEOPLE, alive, canMeet, genStats } from './data/people.js';
import { YOUTH_NODES, RITE_AGE, CARDS, QIYU, ERA, RITE, YOUTH_SCALE } from './data/youth.js';
import { ROUTES, MERIT_THRESHOLDS, RISE, RISE_TEXT, RANK_TAGS, rankName } from './data/adult.js';
import { EVENTS } from './data/events/index.js';

export { rankName };

export const SAVE_VERSION = 5;
const EVENT_RATE = 0.6;
// 異質化：有專屬事件（人物、家世、地域、路線）可選時，通用事件只有 15% 機會
const KIND_W = { person: 3, family: 2.5, region: 2, route: 1.2, generic: 1 };
const GENERIC_SHARE = 0.15;
export function eventKind(e) {
  if (e.year) return 'news';
  if (e.person) return 'person';
  if (e.family || e.life) return 'family'; // life：娶親、生子等人生大事，跟家世事件同等看待
  if (e.states) return 'region';
  if (e.routes) return 'route';
  return 'generic';
}
// 勢力國力 → 功業倍率：小勢力容易出頭，大勢力人才濟濟、難以出頭
// 成年期成長倍率：讓功業、名氣累積得快，早點走到自立，君主期才有時間發揮
export const ADULT_GAIN = { merit: 4, fame: 1.6 };
// 名氣達到這個程度，擇主時可以直接自立
export const RISE_FAME = 60;
// 主公對你的信任到這個程度，你們君臣相得，不會出現自立的機會（主公新喪的擁立除外）
export const LOYAL_TRUST = 60;
export const POWER_MUL = { 1: 1.3, 2: 1.15, 3: 1, 4: 0.9, 5: 0.85 };
// 人脈親疏：低於 BOND_FAR 就算疏遠，不再算知交（相關事件不會觸發），重新聯絡可以恢復
export const BOND_FAR = 30;
const DEEP_REL = /恩師|兄弟|救命恩人|主公/;
// 每年疏遠多少：依你和對方相隔幾州（同州、鄰州、隔兩州、更遠）
const BOND_DECAY = [2, 4, 6, 8];
// 投靠時的初始信任
export function lordTrust(S, f, friendly) {
  const d = distance(S.state, f.state);
  let t = 40 - 6 * Math.min(d, 4);
  const famHigh = S.family === 'sanggong' || S.family === 'haozu';
  for (const k of f.likes) {
    if (k === 'family' ? famHigh : S.st[k] >= 50) t += 15;
  }
  for (const k of f.dislikes || []) if (k === 'family' && famHigh) t -= 15;
  if (f.outsider && d > 0) t -= f.outsider;
  if (friendly) t += 20;
  t += TALENTS.find(x => x.id === S.talent)?.trustBonus || 0;
  return Math.max(5, Math.min(90, t));
}
const LIMITS = {
  str: [0, 100], int: [0, 100], cha: [0, 100], fame: [-50, 100], merit: [0, 999], trust: [0, 100],
};

// ── 純函式（UI 與測試也會用到）────────────────────────
// 加成 = 數值 ÷ 5：數值 70 → +14，對難度 14 的檢定有 95% 成功（擲 1 仍然失敗）。
export const bonusOf = v => Math.floor(v / 5);
export function mixValue(st, mix) {
  let v = 0;
  for (const k in mix) v += (st[k] || 0) * mix[k];
  return v;
}
export function mixLabel(mix) {
  return Object.keys(mix).map(k => STAT_NAMES[k]).join('＋');
}
// d20 + 加成 ≥ DC 的機率；擲 1 必敗、擲 critOn 以上必成。reroll：擲 1 時重擲一次。
export function successChance(bonus, dc, reroll = false, critOn = 20) {
  let n = 21 - critOn;
  for (let d = 2; d < critOn; d++) if (d + bonus >= dc) n++;
  const p = n / 20;
  return reroll ? p + p / 20 : p;
}
export function fxText(fx) {
  if (!fx) return '';
  return Object.entries(fx)
    .filter(([, v]) => v)
    .map(([k, v]) => `${STAT_NAMES[k]} ${v > 0 ? '+' : '−'}${Math.abs(v)}`)
    .join(' · ');
}
export function factionRuler(f, year) {
  if (year < f.from) return null;
  return f.rulers.find(r => year < r.to) || null;
}

export { kingTitle };

// ── 自訂姓名 ──
// 姓 1～2 字、名 1～2 字，只收漢字；不能和史書上的人物同名（避免和名人、君主混淆）
const HAN = /^\p{Script=Han}+$/u;
export function nameError(surname, given) {
  const s = String(surname || '').trim();
  const g = String(given || '').trim();
  if (!s || !g) return '姓和名都要填';
  if (!HAN.test(s) || !HAN.test(g)) return '只能用漢字';
  if ([...s].length > 2) return '姓最多兩個字';
  if ([...g].length > 2) return '名最多兩個字';
  const full = s + g;
  if (LIFE[full] || FAMOUS.has(full) || FACTIONS.some(f => f.rulers.some(r => r.name === full))) return `${full}是史書上的人物，換一個名字吧`;
  return null;
}
// 隨機取一個名字（給取名畫面的骰子用）：回傳 [姓, 名]
export function randomName(rand = Math.random) {
  const p = a => a[Math.floor(rand() * a.length)];
  for (;;) {
    const s = p(SURNAMES);
    const g = p(GIVEN) + (rand() < 0.5 ? p(GIVEN) : '');
    if (!nameError(s, g)) return [s, g];
  }
}
export function createEngine(hooks = {}) {
  const H = { log() {}, change() {}, save() {}, end() {}, ...hooks };
  let S = null;
  let R = null;

  // 君主期（規則在 king.js）
  const KG = createKing({
    get S() { return S; },
    R: () => R(), chance: p => chance(p), pick: a => pick(a), roll: c => roll(c), checkPct: c => checkPct(c),
    add: fx => add(fx), log: (t, c) => log(t, c), setPending: p => setPending(p), yearPass: () => yearPass(),
    die: c => die(c), win: () => win(), factionRuler, mixLabel, wound: () => wound(),
    logDelta: d => { const t = fxText(d); if (t) log(t, 'delta'); },
  });

  // ── 隨機 ──
  const ri = (lo, hi) => lo + Math.floor(R() * (hi - lo + 1));
  const chance = p => R() < p;
  const pick = arr => arr[Math.floor(R() * arr.length)];
  function wpick(arr, wf) {
    const total = arr.reduce((s, x) => s + wf(x), 0);
    let r = R() * total;
    for (const x of arr) { r -= wf(x); if (r < 0) return x; }
    return arr[arr.length - 1];
  }

  // ── 基本工具 ──
  const talent = () => TALENTS.find(t => t.id === S.talent) || null;
  const family = () => FAMILIES.find(f => f.id === S.family);
  const critOn = () => talent()?.critOn || 20;
  const born = () => S.born ?? START_YEAR;
  const route = () => (S.route ? ROUTES[S.route] : null);

  function log(text, cls = 'ev') {
    const e = { year: S.year, age: S.age, text, cls };
    S.log.push(e);
    if (S.log.length > 800) S.log.shift();
    H.log(e);
  }
  function add(fx) {
    const f = S.lord && S.lord !== 'han' && FACTIONS.find(x => x.id === S.lord);
    if (f && fx.merit > 0) fx = { ...fx, merit: Math.round(fx.merit * POWER_MUL[f.power]) };
    if (S.phase === 'adult') {
      fx = { ...fx };
      for (const k in ADULT_GAIN) if (fx[k] > 0) fx[k] = Math.round(fx[k] * ADULT_GAIN[k]);
    }
    const gm = talent()?.gainMul;
    if (gm) { fx = { ...fx }; for (const k in gm) if (fx[k] > 0) fx[k] = Math.round(fx[k] * gm[k]); }
    for (const k in fx) {
      const [lo, hi] = LIMITS[k];
      S.st[k] = Math.max(lo, Math.min(hi, (S.st[k] || 0) + fx[k]));
    }
  }
  function fmt(text, ctx = {}) {
    return String(text)
      .replaceAll('{lord}', S.lordName || '主公')
      .replaceAll('{friend}', ctx.friend || '一位豪傑')
      .replaceAll('{oldfriend}', ctx.oldfriend || '故人')
      .replaceAll('{teacher}', ctx.teacher || '恩師')
      .replaceAll('{brother}', ctx.brother || '兄弟')
      .replaceAll('{person}', ctx.person || '故人')
      .replaceAll('{state}', S.state)
      .replaceAll('{name}', S.name);
  }
  function resolveDc(dc) { return typeof dc === 'function' ? dc(S) : dc; }
  // 君主期：檢定用的數值 = 自己 + 部將加成
  function effStats() {
    if (!S.king) return S.st;
    const g = genStats(S.king.gens);
    return { ...S.st, str: S.st.str + g.str, int: S.st.int + g.int, cha: S.st.cha + g.cha };
  }
  function checkBonus(mix) {
    let b = bonusOf(mixValue(effStats(), mix));
    const t = talent();
    if (t?.checkBonus) for (const k in t.checkBonus) if (mix[k]) b += t.checkBonus[k];
    return b;
  }
  function checkPct(check) {
    return successChance(checkBonus(check.mix), resolveDc(check.dc), !!talent()?.rerollFumble, critOn());
  }
  function roll(check) {
    const bonus = checkBonus(check.mix);
    const dc = resolveDc(check.dc);
    let d = ri(1, 20);
    let rerolled = false;
    if (d === 1 && talent()?.rerollFumble) { d = ri(1, 20); rerolled = true; }
    const crit = d >= critOn();
    const ok = crit || (d !== 1 && d + bonus >= dc);
    const r = { d, bonus, dc, ok, crit, fumble: d === 1, rerolled, label: mixLabel(check.mix) };
    const verdict = r.crit ? '大成功' : r.fumble ? '大失敗' : ok ? '成功' : '失敗';
    log(`${verdict}｜${r.label} 擲 ${d}${rerolled ? '（重擲）' : ''}${bonus >= 0 ? '+' : '−'}${Math.abs(bonus)}，難度 ${dc}`,
      r.crit ? 'roll crit' : r.fumble ? 'roll fumble' : ok ? 'roll ok' : 'roll fail');
    return r;
  }

  // ── 死亡 ──
  function mortality() {
    const t = talent();
    const a = S.age - (t?.ageShift || 0);
    // 50 歲前死亡約一成五、60 歲前約三成、中位數約 66 歲
    let q = a < 18 ? 0.0003 : 0.0025 * Math.exp(0.09 * (a - 30));
    if (t?.mortMul) q *= t.mortMul;
    if (S.flags.wuqin) q *= 0.8;
    if (S.flags.zhangji) q *= 0.85;
    if (S.year <= S.woundUntil) q *= 2.5;
    return Math.min(0.6, q);
  }
  function causeOfDeath() {
    if (S.year <= S.woundUntil) return '舊傷復發';
    if (S.age < 15) return pick(['夭折', '染上時疫']);
    if (S.age < 40) return pick(['暴病而亡', '染疾不治']);
    if (S.age < 60) return pick(['積勞成疾', '病逝']);
    return '壽終正寢';
  }
  // 成年期的歷練：每年有機會自然長進一點（依路線偏重），年老則體力衰退
  const GROW_W = {
    wujiang: { str: 3, int: 1, cha: 1 }, wenguan: { str: 0.5, int: 3, cha: 2 },
    zeikou: { str: 2.5, int: 0.5, cha: 2 }, yinshi: { str: 0.5, int: 3, cha: 1.5 },
  };
  const GROW_TEXT = {
    str: ['勤練弓馬，身手更加矯健', '幾番廝殺下來，武藝精進', '每日聞雞起舞，膂力漸增'],
    int: ['挑燈夜讀，見識日深', '閱歷漸豐，看事情更透徹', '研讀兵書，若有所得'],
    cha: ['廣結善緣，待人處事更見圓融', '說話越來越有分量', '鄉里間的口碑越來越好'],
  };
  function yearGrowth() {
    if (S.age >= 50 && chance(0.35)) {
      log('歲月不饒人，你的體力大不如前。', 'grow');
      logDiff(() => add({ str: -ri(1, 2) }));
      return;
    }
    const late = talent()?.lateBloom && S.age >= 30 ? 2 : 1;
    if (!chance(Math.min(0.9, (S.age >= 40 ? 0.3 : 0.45) * late))) return;
    const w = GROW_W[S.route] || { str: 1, int: 1, cha: 1 };
    const keys = Object.keys(w);
    let r = R() * keys.reduce((a, k) => a + w[k], 0);
    let k = keys[keys.length - 1];
    for (const x of keys) { r -= w[x]; if (r < 0) { k = x; break; } }
    // 越高越難再進步
    const amt = S.st[k] >= 80 ? 1 : S.st[k] >= 55 ? ri(1, 2) : ri(1, 3);
    log(`${pick(GROW_TEXT[k])}。`, 'grow');
    logDiff(() => add({ [k]: amt }));
  }
  function logDiff(fn) {
    const before = { ...S.st };
    fn();
    const diff = {};
    for (const x in S.st) if (S.st[x] !== before[x]) diff[x] = S.st[x] - before[x];
    const t = fxText(diff);
    if (t) log(t, 'delta');
  }

  // 名人到了卒年就去世：從人脈（與君主期的部將）移除，之後不會再出現
  function obituary() {
    S.dead ||= {};
    const gone = [...S.friends, ...(S.king?.gens || [])].filter(n => LIFE[n] && S.year >= LIFE[n][1] && !S.dead[n]);
    for (const n of new Set(gone)) {
      S.dead[n] = S.year;
      const rel = S.rel[n];
      if (S.friends.includes(n)) dropFriend(n);
      if (S.king) S.king.gens = S.king.gens.filter(x => x !== n);
      log(`🕯 ${rel ? rel + '・' : ''}${n}去世了。`, 'friend');
    }
  }
  // 主公失去了天子（或轉換路線、沒有主公），朝廷大位就保不住
  function courtCheck() {
    if (S.rank >= COURT_RANK && courtRoute() && !holdsCourt(S.lord, S.year)) {
      const was = rankName(S);
      S.rank = COURT_RANK - 1;
      pickRankTag();
      S.capNote = S.lord;
      log(`朝廷已不在${S.lord ? S.lordName : '你'}手中，${was}的頭銜成了空名，你改以${rankName(S)}自居。`, 'bad');
    }
  }
  function yearPass() {
    S.age++;
    S.year++;
    if (S.phase === 'adult') courtCheck();
    obituary();
    if (chance(mortality())) die(causeOfDeath());
  }

  // ── 勢力 ──
  // 只有武將、文官的最高官階是朝廷大位
  const COURT_TITLE = { wujiang: '大將軍', wenguan: '三公' };
  const courtRoute = () => !!COURT_TITLE[S.route];
  function setLord(id, trust = 50) {
    S.lord = id;
    if (!id) { S.lordName = null; return; }
    if (id === 'han') { S.lordName = '漢室'; S.st.trust = 50; return; }
    const f = FACTIONS.find(x => x.id === id);
    S.lordName = factionRuler(f, S.year)?.name || null;
    S.st.trust = trust;
    // 已經位列朝廷大位，改投不掌握天子的勢力：只能改授一方的將軍、刺史（功業不扣）
    if (S.rank >= COURT_RANK && courtRoute() && !holdsCourt(id, S.year)) {
      const was = rankName(S);
      S.rank = COURT_RANK - 1;
      pickRankTag();
      log(`${S.lordName}不是天子，授不了${was}，改任你為${rankName(S)}。`, 'ev');
    }
  }
  function checkLord() {
    if (!S.lord || S.lord === 'han') return;
    const f = FACTIONS.find(x => x.id === S.lord);
    const ruler = factionRuler(f, S.year + 1);
    if (!ruler) {
      log(`${S.lordName}兵敗身亡，勢力土崩瓦解。你失去了主公。`, 'news');
      setLord(null);
      if (route()?.hasLord) S.needLord = true;
      return;
    }
    if (ruler.name !== S.lordName) {
      log(`主公${S.lordName}去世，${ruler.name}繼位。`, 'news');
      S.lordName = ruler.name;
      S.st.trust = Math.round(S.st.trust * 0.7);
      if (S.rank >= 3 && S.st.trust >= 40) S.yongli = true;
    }
  }

  // ── 路線 ──
  function setRoute(r, rankSpec) {
    const rank = typeof rankSpec === 'number' ? rankSpec
      : rankSpec === 'keep' ? S.rank : Math.max(0, S.rank - 1);
    S.route = r;
    S.rank = rank;
    pickRankTag();
    const lo = MERIT_THRESHOLDS[rank];
    const hi = (MERIT_THRESHOLDS[rank + 1] ?? 1000) - 1;
    S.st.merit = Math.max(lo, Math.min(hi, S.st.merit));
    if (!ROUTES[r].hasLord) setLord(null);
    log(`你成為了${ROUTES[r].name}，身分：${rankName(S)}。`, 'big');
  }
  function addFriend(name, rel = '知交') {
    if (!name) return false;
    if (!alive(S, name)) return false; // 死人不會再出現
    if (S.friends.includes(name)) { touch(name, 40); return false; } // 再次見面＝重新聯絡
    S.friends.push(name);
    S.rel[name] = rel;
    S.bond[name] = Math.min(100, (DEEP_REL.test(rel) ? 80 : 60) + (talent()?.friendBond || 0));
    S.home[name] = S.state;
    log(`🤝 結識${name}（${rel}）`, 'friend');
    return true;
  }
  const isClose = n => (S.bond[n] ?? 60) >= BOND_FAR;
  const closeFriends = () => S.friends.filter(isClose);
  function dropFriend(n) {
    S.friends = S.friends.filter(x => x !== n);
    delete S.rel[n]; delete S.bond[n]; delete S.home[n];
  }
  // 聯絡：見面、通信、一起經歷事件
  function touch(n, amt = 30) {
    if (!n || !S.friends.includes(n)) return;
    const was = S.bond[n] ?? 60;
    S.bond[n] = Math.min(100, was + amt);
    if (was < BOND_FAR && S.bond[n] >= BOND_FAR) log(`🤝 你和${n}重新熱絡起來。`, 'friend');
  }
  // 每年：沒聯絡的人慢慢疏遠，住得越遠越快
  function bondYear() {
    for (const n of S.friends) {
      if (n === S.lordName) { S.bond[n] = Math.min(100, (S.bond[n] ?? 60) + 5); continue; } // 天天見面
      const d = Math.min(3, distance(S.state, S.home[n] || S.state));
      const loss = BOND_DECAY[d] * (DEEP_REL.test(S.rel[n] || '') ? 0.5 : 1) * (talent()?.bondDecay ?? 1);
      const was = S.bond[n] ?? 60;
      S.bond[n] = Math.max(0, was - loss);
      if (was >= BOND_FAR && S.bond[n] < BOND_FAR) log(`🍂 你和${n}久未聯絡，漸漸疏遠了。`, 'bad');
    }
  }
  function pickRankTag() {
    const tags = RANK_TAGS[S.route]?.[S.rank];
    S.rankTag = tags ? pick(tags) : null;
  }
  function moveTo(st) {
    S.state = st;
    S.county = pick(COMMANDERIES[st]);
  }
  function localPerson() {
    const pool = (PEOPLE[S.state] || []).filter(n => !S.friends.includes(n) && n !== S.lordName && canMeet(S, n));
    return pool.length ? pick(pool) : null;
  }
  function wound() {
    const n = talent()?.woundYears || 3;
    S.woundUntil = S.year + n;
    log(`🩸 你受了傷，${n === 1 ? '一' : '三'}年內身體虛弱。`, 'bad');
  }

  // 執行一個結果
  function applyOutcome(o, ctx) {
    if (!o) return;
    if (o.friend === 'local') ctx.friend = localPerson();
    else if (o.friend) ctx.friend = o.friend;
    if (o.text) log(fmt(o.text, ctx), 'ev');
    if (o.fx) add(o.fx);
    if (o.flag) for (const f of [].concat(o.flag)) S.flags[f] = S.year;
    if (o.wound) wound();
    if (o.heal && S.woundUntil >= S.year) { S.woundUntil = 0; log('🩹 你的舊傷痊癒了。', 'ev'); }
    if (ctx.friend) addFriend(ctx.friend, o.rel);
    else if (o.rel && ctx.person && S.friends.includes(ctx.person)) {
      S.rel[ctx.person] = o.rel;
      log(`🤝 ${ctx.person}成了你的${o.rel}`, 'friend');
    }
    if (o.heal && S.woundUntil >= S.year) { S.woundUntil = 0; log('✚ 傷勢痊癒了。', 'friend'); }
    if (o.bond && ctx.person) touch(ctx.person, o.bond);
    if (o.loseFriend && S.friends.includes(o.loseFriend)) {
      dropFriend(o.loseFriend);
      log(`✝ ${o.loseFriend}戰死了。`, 'bad');
    }
    if (o.friends) for (const [n, r] of Object.entries(o.friends)) addFriend(n, r);
    if (o.leaveLord) setLord(null);
    if (o.route) setRoute(o.route[0], o.route[1]);
    if (o.needLord || (o.leaveLord && route()?.hasLord)) S.needLord = true;
    if (o.move) S.moving = true;
    if (o.kill) S.dying = o.kill;
  }
  function resolveChoice(choice, ctx = {}) {
    const before = { ...S.st };
    let o;
    if (choice.check) {
      const r = roll(choice.check);
      o = r.crit ? (choice.crit || choice.ok) : r.fumble ? (choice.fumble || choice.fail) : r.ok ? choice.ok : choice.fail;
    } else {
      o = choice.out;
    }
    applyOutcome(o, ctx);
    const diff = {};
    for (const k in S.st) if (S.st[k] !== before[k]) diff[k] = S.st[k] - before[k];
    const d = fxText(diff);
    if (d) log(d, 'delta');
    if (S.dying) { const c = S.dying; S.dying = null; die(c); }
  }

  // ── 選項建構 ──
  function optionOf(key, c) {
    const o = { key, t: c.t, desc: c.desc || '' };
    if (c.check) {
      o.pct = Math.round(checkPct(c.check) * 100);
      o.checkLabel = mixLabel(c.check.mix);
    }
    return o;
  }
  function setPending(p) { S.pending = p; }

  function presentEvent(e) {
    S.fired[e.id] = S.year;
    const ctx = {};
    // humble 事件（落難、病逝）不會落到一方之主或你的主公頭上
    const pool = () => closeFriends().filter(n => !e.humble || !isRulerNow(S, n));
    if (e.text.includes('{oldfriend}')) ctx.oldfriend = pick(pool());
    if (e.text.includes('{teacher}')) ctx.teacher = pick(pool().filter(n => S.rel[n] === '恩師'));
    if (e.text.includes('{brother}')) ctx.brother = pick(pool().filter(n => /兄弟/.test(S.rel[n])));
    if (e.pickFriend) ctx.person = e.pickFriend(S);
    else if (e.person) ctx.person = ctx.teacher || ctx.brother || e.person;
    const options = e.choices
      .map((c, i) => (c.when && !c.when(S) ? null : optionOf(i, c)))
      .filter(Boolean);
    if (!options.length) { log(`【${e.title}】${fmt(e.text, ctx)}`, e.year ? 'news' : 'ev'); return false; }
    const kind = eventKind(e);
    const tag = kind === 'news' ? '時局' : kind === 'person' ? `人物・${ctx.person}`
      : kind === 'family' ? (e.life ? '人生' : `家世・${family().name}`) : kind === 'region' ? `地域・${S.state}`
      : kind === 'route' ? route().name : '際遇';
    setPending({ type: 'event', id: e.id, ctx, kind, tag, title: e.title, body: fmt(e.text, ctx), news: !!e.year, options });
    return true;
  }
  function eligible(e) {
    if (e.year && e.year !== S.year) return false;
    if (e.routes && !e.routes.includes(S.route)) return false;
    if (e.states && !e.states.includes(S.state)) return false;
    if (e.y && (S.year < e.y[0] || S.year > e.y[1])) return false;
    if (e.age && (S.age < e.age[0] || S.age > e.age[1])) return false;
    if (e.id in S.fired && !(e.rep && S.year - S.fired[e.id] >= e.rep)) return false;
    if (e.family && !e.family.includes(S.family)) return false;
    if (e.when && !e.when(S)) return false;
    // 事件裡點名的人物要還活著；會結交的人要活著而且成年
    const { met, named } = peopleOf(e);
    if (!named.every(n => alive(S, n)) || !met.every(n => canMeet(S, n))) return false;
    return true;
  }
  // 事件牽涉的名人：person 標籤、選項裡結交的人（只算生卒表上有的）
  const PEOPLE_CACHE = new Map();
  function peopleOf(e) {
    if (PEOPLE_CACHE.has(e.id)) return PEOPLE_CACHE.get(e.id);
    const met = new Set();
    for (const c of e.choices || []) for (const o of [c.out, c.ok, c.fail, c.crit]) {
      if (!o) continue;
      if (o.friend && o.friend !== 'local') met.add(o.friend);
      for (const n of Object.keys(o.friends || {})) met.add(n);
    }
    const r = { met: [...met].filter(n => LIFE[n]), named: [e.person].filter(n => LIFE[n]) };
    PEOPLE_CACHE.set(e.id, r);
    return r;
  }

  function youthFx(card) {
    const fx = {};
    for (const k in card.fx) fx[k] = Math.round(card.fx[k] * YOUTH_SCALE);
    const yb = talent()?.youthBonus;
    if (yb) for (const k in yb) if (fx[k] > 0) fx[k] += yb[k];
    if (talent()?.lateBloom) for (const k in fx) if (fx[k] > 1) fx[k] -= 1;
    return fx;
  }
  function buildYouth(i) {
    const node = YOUTH_NODES[i];
    let pool = ['str', 'int', 'cha', 'fame'];
    const cats = [];
    while (cats.length < 3) {
      const c = wpick(pool, x => (x === 'fame' ? 0.6 : 1));
      cats.push(c);
      pool = pool.filter(x => x !== c);
    }
    cats.sort((a, b) => ['str', 'int', 'cha', 'fame'].indexOf(a) - ['str', 'int', 'cha', 'fame'].indexOf(b));
    const cards = cats.map(c => {
      const cands = CARDS.filter(k => k.nodes.includes(i) && k.cat === c && (!k.family || k.family.includes(S.family)));
      const specific = cands.filter(k => k.family);
      return specific.length ? pick(specific) : pick(cands);
    });
    const inYears = c => !c.y || (S.year >= c.y[0] && S.year <= c.y[1]);
    const qs = QIYU.filter(q => q.states.includes(S.state) && q.nodes.includes(i) && !S.usedQiyu.includes(q.id) && inYears(q)
      && Object.keys(q.friends || {}).every(n => canMeet(S, n, 8)));
    if (qs.length && chance(talent()?.qiyuRate ?? 0.4)) cards.push(pick(qs));
    // 時代：那幾年天下發生的事，出生年不同就遇到不同的事
    const era = ERA.filter(e => inYears(e) && (!e.states || e.states.includes(S.state)) && !S.usedQiyu.includes(e.id));
    if (era.length) cards.push(pick(era));
    setPending({
      type: 'youth', title: `${node.age} 歲・${node.name}`,
      body: '這幾年，你把心思花在……',
      options: cards.map(k => ({
        key: k.id, t: k.t,
        desc: fxText(youthFx(k)) + (k.friends ? `｜結識${Object.keys(k.friends).join('、')}` : ''),
        qiyu: QIYU.includes(k), era: ERA.includes(k),
      })),
    });
  }
  function buildRite() {
    let xiaolian;
    if (family().exempt) {
      xiaolian = true;
      log('家世顯赫，郡守不待考察，直接舉你為孝廉。', 'ev');
    } else {
      log('郡守考察鄉里子弟，準備舉孝廉。', 'ev');
      xiaolian = roll(RITE.xiaolian).ok;
    }
    const o = [
      { key: 'wujiang', t: '從軍為將', desc: '以武力建功立業', ok: S.st.str >= RITE.minStr, reason: `需要武力 ${RITE.minStr}` },
      { key: 'wenguan', t: '入仕為官', desc: '舉孝廉，踏入仕途', ok: xiaolian, reason: '未被舉為孝廉' },
      { key: 'yinshi', t: '隱居求學', desc: '韜光養晦，以待天時', ok: S.st.int >= RITE.minInt, reason: `需要智力 ${RITE.minInt}` },
      { key: 'zeikou', t: '落草為寇', desc: '亂世之中，拳頭就是道理', ok: true },
    ];
    setPending({
      type: 'route', title: `${RITE_AGE} 歲・成年禮`, body: '你行了冠禮，該決定此生要走的路了。',
      options: o.map(x => ({ key: x.key, t: x.t, desc: x.desc, disabled: !x.ok, reason: x.ok ? '' : x.reason })),
    });
  }
  function buildLord() {
    if (S.year < 190) { setLord('han'); log('你在漢室朝廷任職。', 'ev'); return false; }
    // 三州以內的勢力都能投靠：越遠越陌生（信任低），千里投奔路上也危險
    const opts = [];
    for (const f of FACTIONS) {
      const ruler = factionRuler(f, S.year);
      if (!ruler) continue;
      const d = distance(S.state, f.state);
      if (d > 3) continue;
      const friendly = S.friends.includes(ruler.name) && isClose(ruler.name);
      const trust = lordTrust(S, f, friendly);
      const where = d === 0 ? '本州' : d === 1 ? `鄰州${f.state}` : `${f.state}・相隔 ${d} 州，途中有風險`;
      const join = f.join ? `・投靠時${fxText(f.join)}` : '';
      const mul = POWER_MUL[f.power];
      const size = mul > 1 ? `勢弱，功業 ×${mul}` : mul < 1 ? `勢大，功業 ×${mul}` : '勢力中等';
      opts.push({
        key: f.id, d, t: `投靠${ruler.name}`,
        desc: `${f.trait}
${where}・${size}${join}
初始信任 ${trust}${friendly ? '（故交）' : ''}`,
      });
    }
    opts.sort((x, y) => x.d - y.d);
    opts.splice(3); // 只列最近的三個
    // 威望夠高，可以不投靠任何人，直接自立
    if (S.st.fame >= RISE_FAME) {
      opts.push({ key: 'rise', t: '自立門戶', desc: `名望遠播，足以號召一方
進入君主期，在${S.state}起兵` });
    }
    if (!opts.length) {
      S.needLord = false;
      log('天下之大，竟無你可投靠之人。', 'ev');
      return false;
    }
    setPending({ type: 'lord', title: '擇主', body: '良禽擇木而棲。你要投靠誰？', options: opts });
    return true;
  }
  // 日常：每年自動做一件本分的事，不用玩家選；越有把握的事越常做。只有事件才停下來。
  function availableActions() {
    return route().actions.filter(a => !a.when || a.when(S));
  }
  function yearAction() {
    const a = wpick(availableActions(), x => (x.noPolicy ? 0.3 : x.check ? Math.max(0.05, checkPct(x.check)) ** 2 : 0.7));
    log(`這一年，你${a.t}。`, 'auto');
    resolveChoice(a, {});
    if (S.moving && S.phase !== 'end') {
      S.moving = false;
      const from = S.state;
      moveTo(pick(neighbors(S.state)));
      log(`你離開${from}，來到了${S.state}${S.county}。`, 'ev');
    }
  }
  function buildTravel() {
    setPending({
      type: 'travel', title: '遠行', body: `你要從${S.state}前往哪裡？`,
      options: neighbors(S.state).map(n => ({ key: n, t: n, desc: '' })),
    });
  }

  // ── 流程 ──
  function advance() {
    let guard = 0;
    while (!S.pending && S.phase !== 'end' && guard++ < 5000) {
      if (S.phase === 'youth') youthStep();
      else if (S.phase === 'adult') adultStep();
      else if (S.phase === 'king') KG.step();
      else break;
    }
    H.change();
    H.save();
  }
  function ageTo(target) {
    while (S.age < target && S.phase !== 'end') yearPass();
  }
  function youthStep() {
    if (S.step < YOUTH_NODES.length) {
      ageTo(YOUTH_NODES[S.step].age);
      if (S.phase !== 'end') buildYouth(S.step);
    } else {
      ageTo(RITE_AGE);
      if (S.phase !== 'end') buildRite();
    }
  }
  function adultStep() {
    switch (S.step) {
      case 'news': {
        // 時間刻度：每年一筆，讓畫面能一年一年播過去
        if (S.tickYear !== S.year) { S.tickYear = S.year; log(`${S.year} 年`, 'tick'); }
        const e = EVENTS.find(x => x.year && eligible(x));
        if (e) { presentEvent(e); return; }
        S.step = 'lord';
        return;
      }
      case 'lord':
        S.step = 'action';
        if (S.needLord && route()?.hasLord) { if (!buildLord()) S.needLord = false; }
        else S.needLord = false;
        return;
      case 'action':
        // 沒有「日常自動行動」要選；只是偶爾在歷練中有所長進
        S.step = 'event';
        yearGrowth();
        return;
      case 'event': {
        S.step = 'end';
        if (!chance(EVENT_RATE)) return;
        const pool = EVENTS.filter(x => !x.year && eligible(x));
        const spec = pool.filter(x => eventKind(x) !== 'generic');
        const gen = pool.filter(x => eventKind(x) === 'generic');
        const src = spec.length && (!gen.length || !chance(GENERIC_SHARE)) ? spec : gen;
        if (src.length) presentEvent(wpick(src, x => (x.w ?? 1) * KIND_W[eventKind(x)] * (talent()?.kindW?.[eventKind(x)] ?? 1)));
        return;
      }
      case 'end': {
        const r = route();
        courtCheck();
        while (S.rank < 4 && S.st.merit >= MERIT_THRESHOLDS[S.rank + 1]) {
          // 大將軍、三公是朝廷的位子：主公不掌握天子就封不了
          if (S.rank + 1 === COURT_RANK && courtRoute() && !(holdsCourt(S.lord, S.year) && holdsCourt(S.lord, S.year + 1))) {
            if (S.capNote !== S.lord) {
              S.capNote = S.lord;
              log(`你功勳卓著，但${S.lord ? S.lordName + '不是天子，無權授你' : '無主之身，沒有人能授你'}${COURT_TITLE[S.route]}之位。`, 'ev');
            }
            break;
          }
          S.rank++;
          pickRankTag();
          log(`⬆ 晉升為${rankName(S)}！`, 'big');
        }
        checkLord();
        bondYear();
        S.step = 'rise';
        return;
      }
      case 'rise': {
        S.step = 'pass';
        let kind = null;
        if (S.yongli) { kind = 'yongli'; S.yongli = false; }
        else if (S.year >= S.riseCd && !(S.lord && S.st.trust >= LOYAL_TRUST) && RISE[S.route](S)) kind = S.route === 'wujiang' && !S.lord ? 'wujiang_free' : S.route;
        if (kind) {
          const t = RISE_TEXT[kind];
          setPending({
            type: 'rise', kind, title: t.title, body: fmt(t.text),
            options: [{ key: 'yes', t: t.yes, desc: '進入君主期，以州為單位攻伐天下' }, { key: 'no', t: t.no, desc: '' }],
          });
        }
        return;
      }
      case 'pass':
        S.step = 'news';
        yearPass();
        return;
    }
  }

  // ── 結局 ──
  function evaluate(cause) {
    const r = route();
    const n = S.king ? KG.nStates() : 0;
    const title = S.king ? kingTitle(n)
      : r ? r.titles[S.rank] : (S.age < 18 ? '早夭' : '無名之輩');
    const score = Math.round(
      S.rank * 25 + S.st.merit * 0.5 + Math.max(0, S.st.fame) + S.friends.length * 5
      + (S.rose ? 100 : 0) + n * 15 + (n === KG.total ? 300 : 0),
    );
    return {
      name: S.name, seed: S.seed, family: family().name, state: S.state, born: born(),
      route: r ? r.name : null, rank: r ? rankName(S) : null, title, cause,
      age: S.age, year: S.year, score, rose: S.rose || null, states: S.king ? n : null, friends: [...S.friends], st: { ...S.st },
    };
  }
  function die(cause) {
    S.phase = 'end';
    S.pending = null;
    log(`✝ ${S.year} 年，${S.name}${cause}，享年 ${S.age} 歲。`, 'death');
    S.record = evaluate(cause);
    H.change();
    H.end(S.record);
  }
  // 自立：進入君主期
  function finishRise(kind) {
    S.rose = kind;
    S.pending = null;
    log(`👑 ${S.year} 年，${S.name}${RISE_TEXT[kind].yes}，天下震動！`, 'big');
    setLord(null);
    KG.start(kind);
  }
  function win() {
    S.phase = 'end';
    S.pending = null;
    log(`🐉 ${S.year} 年，${S.name}掃平群雄，一統天下！`, 'big');
    S.record = evaluate('一統天下');
    H.change();
    H.end(S.record);
  }

  // ── 對外 API ──
  // setup.name：玩家自訂的姓名（已經用 nameError 檢查過）；沒給就隨機取名
  function newGame(seed = (Date.now() % 2147483647), setup = {}) {
    R = mulberry32(seed);
    const C = mulberry32(seed ^ 0x5ea5011); // 外觀用的第二條隨機流
    const fam = wpick(FAMILIES, f => f.w);
    const cpick = a => a[Math.floor(C() * a.length)];
    let rolled;
    do { rolled = [cpick(SURNAMES), cpick(GIVEN) + (C() < 0.5 ? cpick(GIVEN) : '')]; } while (nameError(...rolled));
    rolled = rolled.join('');
    const name = setup.name || rolled; // 隨機流照樣消耗，自訂姓名不影響同一種子的其他結果
    const BIRTH = BIRTH_YEARS.some(b => b.year === setup.born) ? setup.born : START_YEAR;
    const state = pick(STATES);
    S = {
      v: SAVE_VERSION, seed, name, family: fam.id, state, county: cpick(COMMANDERIES[state]), talent: null,
      born: BIRTH, year: BIRTH, age: 0, phase: 'setup', step: 0,
      st: { ...fam.base, merit: 0, trust: 0 },
      route: null, rank: 0, rankTag: null,
      lord: null, lordName: null, needLord: false, yongli: false, riseCd: 0,
      flags: {}, friends: [], rel: {}, bond: {}, home: {}, usedQiyu: [], fired: {}, dead: {}, woundUntil: 0,
      moving: false, dying: null, rose: null, record: null, pending: null, log: [],
    };
    log(`${BIRTH} 年，${S.name}生於${S.state}${S.county}的${fam.name}。${fam.desc}`, 'big');
    const pool = [...TALENTS];
    const opts = [];
    while (opts.length < 3) { const t = pick(pool); opts.push(t); pool.splice(pool.indexOf(t), 1); }
    setPending({
      type: 'talent', title: '天賦', body: '上天賜予你……',
      options: opts.map(t => ({ key: t.id, t: t.name, desc: t.desc })),
    });
    H.change();
    H.save();
    return S;
  }

  function choose(key) {
    const p = S.pending;
    if (!p || p.type === 'alloc') throw new Error('沒有可選的選項');
    const opt = p.options.find(o => o.key === key);
    if (!opt) throw new Error(`無效的選項：${key}`);
    if (opt.disabled) throw new Error(`選項不可用：${key}`);
    S.pending = null;

    switch (p.type) {
      case 'talent': {
        const t = TALENTS.find(x => x.id === key);
        S.talent = t.id;
        if (t.stats) add(t.stats);
        log(`天賦：${t.name}（${t.desc}）`, 'ev');
        setPending({ type: 'alloc', title: '配點', body: `分配 ${FREE_POINTS} 點自由點數。`, points: FREE_POINTS });
        break;
      }
      case 'youth': {
        const card = CARDS.find(k => k.id === key) || QIYU.find(k => k.id === key) || ERA.find(k => k.id === key);
        const before = { ...S.st };
        log(`【${card.t}】${card.text}`, QIYU.includes(card) ? 'qiyu' : ERA.includes(card) ? 'era' : 'ev');
        add(youthFx(card));
        if (!CARDS.includes(card)) S.usedQiyu.push(card.id);
        if (card.flag) S.flags[card.flag] = S.year;
        for (const [n, r] of Object.entries(card.friends || {})) addFriend(n, r);
        const diff = {};
        for (const k in S.st) if (S.st[k] !== before[k]) diff[k] = S.st[k] - before[k];
        log(fxText(diff), 'delta');
        S.step++;
        break;
      }
      case 'route': {
        log(`你選擇了「${opt.t}」。`, 'ev');
        setRoute(key, 0);
        if (ROUTES[key].hasLord) { if (S.year < 190) setLord('han'); else S.needLord = true; }
        S.phase = 'adult';
        S.step = 'news';
        break;
      }
      case 'event': {
        const e = EVENTS.find(x => x.id === p.id);
        log(`【${e.title}】${p.body}`, 'echo');
        log(opt.t, 'pick');
        const c = { ...p.ctx };
        resolveChoice(e.choices[key], c);
        // 一起經歷了事，也算聯絡（聯絡事件本身的親疏由選項決定）
        // 事件中過世的人（例如恩師病逝）從人脈移除，之後不會再出現
        if (e.kills && c[e.kills]) { (S.dead ||= {})[c[e.kills]] = S.year; dropFriend(c[e.kills]); log(`🕯 ${c[e.kills]}已經不在人世。`, 'friend'); }
        if (!e.pickFriend) for (const n of new Set([c.person, c.oldfriend, c.teacher, c.brother])) if (S.friends.includes(n)) touch(n, 20);
        break;
      }
      case 'action': {
        const a = route().actions.find(x => x.id === key);
        log(a.t, 'pick');
        resolveChoice(a, {});
        break;
      }
      case 'travel': {
        const from = S.state;
        moveTo(key);
        log(`你離開${from}，來到了${key}${S.county}。`, 'ev');
        break;
      }
      case 'king': case 'kdef': case 'kevent':
        KG.choose(p, key);
        break;
      case 'lord': {
        if (key === 'rise') { finishRise('fame'); break; }
        const f = FACTIONS.find(x => x.id === key);
        const d = distance(S.state, f.state);
        const trust = lordTrust(S, f, isClose(factionRuler(f, S.year).name) && S.friends.includes(factionRuler(f, S.year).name));
        if (d > 0) {
          log(`你離開${S.state}，前往${d > 1 ? `${d} 州之外的` : ''}${f.state}。`, 'ev');
          if (d > 1) {
            const r = roll({ mix: { str: 0.5, cha: 0.5 }, dc: 6 + 2 * d });
            if (!r.ok) { log('千里投奔，路上遇到亂兵劫掠。', 'bad'); wound(); }
          }
          moveTo(f.state);
        }
        setLord(key, trust);
        S.needLord = false;
        log(`你投入${S.lordName}帳下（${f.trait.split('：')[0]}）。`, 'big');
        if (f.join) resolveChoice({ out: { fx: f.join } });
        break;
      }
      case 'rise': {
        if (key === 'yes') { finishRise(p.kind); break; }
        log(`你選擇了「${opt.t}」。`, 'ev');
        if (p.kind !== 'yongli') S.riseCd = S.year + 4;
        break;
      }
    }
    if (S.moving && S.phase !== 'end') { S.moving = false; buildTravel(); }
    advance();
    return S;
  }

  function allocate(pts) {
    const p = S.pending;
    if (!p || p.type !== 'alloc') throw new Error('現在不能配點');
    const keys = ['str', 'int', 'cha']; // 名望不能加點
    if (Object.keys(pts).some(k => !keys.includes(k) && pts[k])) throw new Error('只能分配武力、智力、魅力');
    let sum = 0;
    for (const k of keys) {
      const v = pts[k] || 0;
      if (!Number.isInteger(v) || v < 0) throw new Error('點數必須是非負整數');
      sum += v;
    }
    if (sum !== p.points) throw new Error(`必須剛好分配 ${p.points} 點`);
    S.pending = null;
    add(Object.fromEntries(keys.map(k => [k, pts[k] || 0])));
    log(`配點：${fxText(Object.fromEntries(keys.map(k => [k, pts[k] || 0])))}`, 'delta');
    S.phase = 'youth';
    S.step = 0;
    advance();
    return S;
  }

  // 自動選擇（自動遊玩、平衡模擬用）
  function autoChoice(strategy = 'random') {
    const p = S.pending;
    if (!p) return;
    if (p.type === 'alloc') {
      const pts = { str: 0, int: 0, cha: 0 };
      const keys = Object.keys(pts);
      for (let i = 0; i < p.points; i++) pts[keys[ri(0, 2)]]++;
      return allocate(pts);
    }
    const opts = p.options.filter(o => !o.disabled);
    let o;
    if (strategy === 'best' && opts.some(x => x.pct != null)) {
      o = opts.reduce((a, b) => ((b.pct ?? 100) > (a.pct ?? 100) ? b : a));
    } else {
      o = pick(opts);
    }
    return choose(o.key);
  }

  function snapshot() {
    return JSON.stringify({ ...S, rng: R.state() });
  }
  function load(json) {
    const d = typeof json === 'string' ? JSON.parse(json) : json;
    if (!d || d.v !== SAVE_VERSION) throw new Error('存檔版本不符');
    R = mulberry32(0);
    R.setState(d.rng);
    delete d.rng;
    S = d;
    H.change();
    return S;
  }

  return {
    newGame, choose, allocate, autoChoice, snapshot, load,
    get S() { return S; },
    king: KG,
    mortality: () => mortality(),
    checkPct: c => checkPct(c),
  };
}
