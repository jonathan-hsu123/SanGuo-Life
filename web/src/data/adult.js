// 成年期規則：路線與行動卡、官階名稱、自立條件。
// 成年期事件在 events/（依種類分檔），格式說明見 events/index.js。

export const MERIT_THRESHOLDS = [0, 30, 75, 140, 200];

const dcByRank = base => S => base + S.rank;

export const ROUTES = {
  wujiang: {
    name: '武將',
    ranks: ['軍候', '校尉', '中郎將', '將軍', '大將軍'],
    titles: ['無名小卒', '一介武夫', '勇將', '名將', '一代名將'],
    hasLord: true,
    actions: [
      { id: 'chuzheng', t: '出征', desc: '上陣殺敵，搏取功名',
        check: { mix: { str: 1 }, dc: dcByRank(12) },
        ok: { text: '你率部出征，斬將奪旗。', fx: { merit: 8, fame: 2 } },
        crit: { text: '你陣斬敵將，威震一方！', fx: { merit: 14, fame: 5 } },
        fail: { text: '戰事不利，無功而返。', fx: { merit: 1 } },
        fumble: { text: '你中了埋伏，身負重傷。', fx: { merit: -3 }, wound: true } },
      { id: 'lianbing', t: '練兵', desc: '操練部曲，穩紮穩打',
        check: { mix: { cha: 0.5, str: 0.5 }, dc: 12 },
        ok: { text: '部曲日益精銳。', fx: { merit: 5, str: 1 } },
        fail: { text: '士卒怠惰，進展有限。', fx: { merit: 2 } } },
      { id: 'jiejiao', t: '結交同僚', desc: '在軍中結交豪傑',
        check: { mix: { cha: 1 }, dc: 13 },
        ok: { text: '你與{friend}把酒言歡，結為知己。', friend: 'local', fx: { fame: 1 } },
        fail: { text: '酒席之間，話不投機。' } },
      { id: 'jinyan', t: '進言', desc: '向主公獻策，爭取信任', when: S => !!S.lord,
        check: { mix: { int: 1 }, dc: 15 },
        ok: { text: '{lord}採納了你的建議。', fx: { trust: 10, merit: 3 } },
        fail: { text: '{lord}對你的進言不以為然。', fx: { trust: -5 } } },
    ],
  },
  wenguan: {
    name: '文官',
    ranks: ['縣吏', '縣令', '太守', '刺史', '三公'],
    titles: ['刀筆小吏', '地方能吏', '治世之臣', '封疆大吏', '三公重臣'],
    hasLord: true,
    actions: [
      { id: 'zhili', t: '治理', desc: '勸課農桑，安撫百姓',
        check: { mix: { int: 1 }, dc: dcByRank(12) },
        ok: { text: '政通人和，百姓稱頌。', fx: { merit: 7, fame: 2 } },
        crit: { text: '你的治績被上報朝廷，傳為典範。', fx: { merit: 12, fame: 4 } },
        fail: { text: '政務繁雜，成效平平。', fx: { merit: 1 } },
        fumble: { text: '轄內出了亂子，你受到責難。', fx: { trust: -8 } } },
      { id: 'shangshu', t: '上書', desc: '向主公陳述政見', when: S => !!S.lord,
        check: { mix: { int: 0.5, fame: 0.5 }, dc: 15 },
        ok: { text: '{lord}讀了你的奏疏，連聲稱善。', fx: { trust: 8, merit: 4 } },
        fail: { text: '你的奏疏石沉大海。', fx: { trust: -6 } } },
      { id: 'jiaoyou', t: '結交名士', desc: '與名士往來，提升聲望',
        check: { mix: { cha: 1 }, dc: 13 },
        ok: { text: '你與{friend}一見如故。', friend: 'local', fx: { fame: 2 } },
        fail: { text: '名士們對你不太理睬。' } },
      { id: 'jujian', t: '舉薦人才', desc: '為主公舉薦賢才',
        check: { mix: { fame: 1 }, dc: 14 },
        ok: { text: '你舉薦的人果然是人才，{lord}對你另眼相看。', fx: { merit: 5, trust: 4, fame: 1 } },
        fail: { text: '你舉薦的人不堪大用。', fx: { trust: -3 } } },
    ],
  },
  zeikou: {
    name: '賊寇',
    ranks: ['嘍囉', '頭目', '渠帥', '大帥', '一方賊王'],
    titles: ['小毛賊', '草莽頭目', '一方渠帥', '大寇', '一方賊王'],
    hasLord: false,
    actions: [
      { id: 'jielue', t: '劫掠', desc: '打家劫舍，擴充人馬',
        check: { mix: { str: 1 }, dc: dcByRank(11) },
        ok: { text: '你們劫了一支商隊，弟兄們吃得飽飽的。', fx: { merit: 8, fame: -1 } },
        crit: { text: '你們攻破了一座塢堡，聲勢大振！', fx: { merit: 14, fame: 1 } },
        fail: { text: '對方早有防備，空手而回。', fx: { merit: -2 } },
        fumble: { text: '你們撞上了官軍，你挨了一箭。', fx: { merit: -5 }, wound: true } },
      { id: 'juzhong', t: '聚眾', desc: '招攬流民與亡命之徒',
        check: { mix: { cha: 1 }, dc: 13 },
        ok: { text: '流民紛紛來投，山寨熱鬧了起來。', fx: { merit: 6 } },
        fail: { text: '來投的人不多。', fx: { merit: 1 } } },
      { id: 'bijiao', t: '避開圍剿', desc: '藏身山林，保存實力',
        check: { mix: { int: 1 }, dc: 13 },
        ok: { text: '你帶著弟兄們避開了官軍的鋒芒。', fx: { merit: 2, int: 2 } },
        fail: { text: '官軍圍剿，折損了不少人馬。', fx: { merit: -6 } } },
      { id: 'jieyi', t: '結義', desc: '與江湖豪傑結拜',
        check: { mix: { cha: 1 }, dc: 14 },
        ok: { text: '你和{friend}歃血為盟，結為兄弟。', friend: 'local', rel: '結義兄弟', fx: { merit: 2 } },
        fail: { text: '對方看不起你這草寇。', fx: { fame: -1 } } },
    ],
  },
  yinshi: {
    name: '隱士',
    ranks: ['無名', '處士', '名士', '大名士', '臥龍'],
    titles: ['山野村夫', '處士', '名士', '大名士', '臥龍'],
    hasLord: false,
    actions: [
      { id: 'dushu', t: '讀書', desc: '閉門讀書，學問日進',
        out: { text: '你讀完了一屋子的書。', fx: { int: 3, merit: 2 } } },
      { id: 'yunyou', t: '雲遊', desc: '前往鄰州，結交當地名士', noPolicy: true,
        out: { text: '你收拾行囊，準備遠行。', fx: { merit: 3, fame: 1 }, move: true } },
      { id: 'jiangxue', t: '講學', desc: '開館授徒，傳播學問',
        check: { mix: { int: 1 }, dc: dcByRank(12) },
        ok: { text: '四方學子慕名而來。', fx: { merit: 7, fame: 3 } },
        fail: { text: '來聽講的人寥寥無幾。', fx: { merit: 1 } } },
      { id: 'pingping', t: '品評人物', desc: '評點天下英雄',
        check: { mix: { int: 0.5, fame: 0.5 }, dc: 14 },
        ok: { text: '你一句評語，讓{friend}名聲大噪，他對你感激不盡。', friend: 'local', fx: { fame: 5, merit: 2 } },
        fail: { text: '你的評語得罪了人，被說成狂生。', fx: { fame: -2 } } },
    ],
  },
};

// ── 官銜：依所在州、郡加上地名前綴 ──
// 中郎將依州的方位命名；校尉、將軍、三公在晉升時抽一個名號（存在 S.rankTag）
const DIR = {
  幽州: '北', 并州: '北', 冀州: '北', 涼州: '西', 益州: '西', 揚州: '南', 交州: '南', 荊州: '南',
  青州: '東', 徐州: '東', 兗州: '東', 豫州: '東', 司隸: '虎賁',
};
export const RANK_TAGS = {
  wujiang: { 1: ['步兵', '越騎', '屯騎', '長水', '射聲'], 3: ['討虜', '破虜', '揚武', '奮威', '建威', '振威', '虎威', '鷹揚', '折衝', '橫野', '討逆', '盪寇', '征虜', '平難'] },
  wenguan: { 4: ['太尉', '司徒', '司空'] },
};
export function rankName(S, rank = S.rank, tag = S.rankTag) {
  const base = ROUTES[S.route].ranks[rank];
  const c = S.county;
  switch (S.route) {
    case 'wujiang':
      return [base, `${tag || '步兵'}校尉`, `${DIR[S.state]}中郎將`, `${tag || '討虜'}將軍`, base][rank];
    case 'wenguan':
      return [`${c}郡吏`, `${c}縣令`, `${c}太守`, S.state === '司隸' ? '司隸校尉' : `${S.state}刺史`, tag || '司徒'][rank];
    case 'zeikou':
      return [base, base, `${c}渠帥`, `${S.state}大帥`, `${S.state}賊王`][rank];
    case 'yinshi':
      return [base, `${c}處士`, `${c}名士`, `${S.state}大名士`, base][rank];
    default:
      return base;
  }
}

// 自立條件（成年期進入君主期的門）
// 威望（名氣）達到 RISE_FAME_ANY，不論官階都會出現自立的機會
const RISE_FAME_ANY = 80;
export const RISE = {
  wujiang: S => S.year >= 190 && ((S.rank >= 3 && S.st.merit >= 180 && (S.st.trust < 40 || !S.lord)) || S.st.fame >= RISE_FAME_ANY),
  wenguan: S => S.year >= 190 && ((S.rank >= 3 && S.st.merit >= 180 && S.st.fame >= 60) || S.st.fame >= RISE_FAME_ANY),
  zeikou: S => (S.rank >= 3 && S.st.merit >= 180) || S.st.fame >= RISE_FAME_ANY,
  yinshi: () => false,
};
export const RISE_TEXT = {
  wujiang: { title: '自立的機會', text: '你手握重兵，{lord}卻對你猜忌日深。帳下將士都在等你一句話。', yes: '起兵自立', no: '繼續效忠' },
  wujiang_free: { title: '自立的機會', text: '你沒有主公，手下卻有一支效忠於你的大軍。', yes: '起兵自立', no: '暫且等待' },
  wenguan: { title: '割據的機會', text: '你坐鎮一方，威望素著，州郡官吏唯你馬首是瞻。', yes: '割據一方', no: '恪守臣節' },
  zeikou: { title: '起事的機會', text: '你的人馬已經多到藏不住了，弟兄們要你稱王。', yes: '起事稱王', no: '再等等' },
  fame: { title: '自立門戶', text: '', yes: '自立門戶', no: '' },
  yongli: { title: '擁立的機會', text: '主公新喪，眾將推舉你主持大局。', yes: '接掌大權', no: '輔佐少主' },
};
