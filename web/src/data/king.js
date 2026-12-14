// 君主期資料：勢力顏色、劇本、地圖、大城與連線、稱號。事件在 king_events.js。
//
// 劇本：自立那一年，天下是什麼樣子。
// 以大城為單位（方案 A）：每州 2～4 座大城，一場戰役決定一城歸屬。
// 兵力單位是「萬」。數字依史實估算後簡化，方便平衡。

// 勢力的顏色（地圖用）。玩家固定用印章紅。
export const KING_COLORS = {
  player: '#b8322a',
  han: '#8a8377',
  dongzhuo: '#5b4636', caocao: '#2e62a3', yuanshu: '#9a7b2f', zhangmiao: '#6f8f5a',
  taoqian: '#7a6aa8', kongrong: '#5f9ea0', yuanshao: '#a8761c', gongsunzan: '#c9c2b0',
  gongsundu: '#7d8c99', zhangyang: '#8c6d62', mateng: '#7b5ea7', hansui: '#a05a7a',
  sunjian: '#2f7a55', liubiao: '#4f8a8b', liuyan: '#9c6b30', shixie: '#6b8e23', liubei: '#3f7d3a',
};

// 劇本：start 之後（含）自立就用這個劇本開局。owners：州 → 勢力；troops：勢力 → 兵力（萬）
export const SCENARIOS = [
  {
    id: 's184', start: 0, name: '黃巾之亂', desc: '漢室雖衰，天下仍奉正朔。各州都由朝廷官吏守著。',
    owners: Object.fromEntries(['司隸', '豫州', '兗州', '徐州', '青州', '冀州', '幽州', '并州', '涼州', '揚州', '荊州', '益州', '交州'].map(s => [s, 'han'])),
    troops: { han: 40 },
  },
  {
    id: 's190', start: 190, name: '群雄割據', desc: '{dongzhuo}把持朝政，關東諸侯討伐不成，各據一方。',
    owners: {
      司隸: 'dongzhuo', 冀州: 'yuanshao', 幽州: 'gongsunzan', 并州: 'zhangyang', 涼州: 'mateng',
      兗州: 'zhangmiao', 豫州: 'yuanshu', 徐州: 'taoqian', 青州: 'kongrong', 揚州: 'sunjian',
      荊州: 'liubiao', 益州: 'liuyan', 交州: 'shixie',
    },
    troops: {
      dongzhuo: 20, yuanshao: 10, gongsunzan: 8, zhangyang: 3, mateng: 6, zhangmiao: 4,
      yuanshu: 8, taoqian: 5, kongrong: 2, sunjian: 5, liubiao: 6, liuyan: 6, shixie: 3,
    },
  },
  {
    id: 's195', start: 195, name: '群雄逐鹿', desc: '董卓已死，天下大亂。{caocao}據兗州，{liubei}領徐州，{sunjian}割據江東。',
    owners: {
      司隸: 'dongzhuo', 冀州: 'yuanshao', 幽州: 'gongsunzan', 并州: 'zhangyang', 涼州: 'mateng',
      兗州: 'caocao', 豫州: 'yuanshu', 徐州: 'liubei', 青州: 'kongrong', 揚州: 'sunjian',
      荊州: 'liubiao', 益州: 'liuyan', 交州: 'shixie',
    },
    troops: {
      dongzhuo: 8, yuanshao: 15, gongsunzan: 8, zhangyang: 3, mateng: 6, caocao: 10,
      yuanshu: 10, liubei: 4, kongrong: 2, sunjian: 5, liubiao: 10, liuyan: 8, shixie: 3,
    },
    cities: { 譙: 'caocao' },
  },
  {
    id: 's200', start: 200, name: '官渡之戰', desc: '{caocao}奉天子以令不臣，{yuanshao}據有河北。南北決戰在即。',
    owners: {
      司隸: 'caocao', 兗州: 'caocao', 豫州: 'caocao', 徐州: 'caocao',
      冀州: 'yuanshao', 幽州: 'yuanshao', 并州: 'yuanshao', 青州: 'yuanshao',
      涼州: 'mateng', 揚州: 'sunjian', 荊州: 'liubiao', 益州: 'liuyan', 交州: 'shixie',
    },
    troops: { caocao: 25, yuanshao: 40, mateng: 8, sunjian: 10, liubiao: 12, liuyan: 8, shixie: 3 },
  },
  {
    // 207 年袁氏覆滅、曹操北征烏桓；劉表仍據荊州
    id: 's207', start: 207, name: '北定河北', desc: '袁氏覆滅，{caocao}北征烏桓，盡有河北之地；{liubiao}坐擁荊襄，{sunjian}經營江東。',
    owners: {
      司隸: 'caocao', 兗州: 'caocao', 豫州: 'caocao', 徐州: 'caocao', 冀州: 'caocao',
      幽州: 'caocao', 并州: 'caocao', 青州: 'caocao',
      涼州: 'mateng', 揚州: 'sunjian', 荊州: 'liubiao', 益州: 'liuyan', 交州: 'shixie',
    },
    troops: { caocao: 45, mateng: 10, sunjian: 14, liubiao: 12, liuyan: 10, shixie: 3 },
  },
  {
    id: 's208', start: 208, name: '赤壁之戰', desc: '{caocao}一統北方，揮師南下；{sunjian}與{liubei}聯手抗曹。',
    owners: {
      司隸: 'caocao', 兗州: 'caocao', 豫州: 'caocao', 徐州: 'caocao', 冀州: 'caocao',
      幽州: 'caocao', 并州: 'caocao', 青州: 'caocao',
      涼州: 'mateng', 揚州: 'sunjian', 荊州: 'liubei', 益州: 'liuyan', 交州: 'shixie',
    },
    troops: { caocao: 50, mateng: 10, sunjian: 15, liubei: 5, liuyan: 10, shixie: 3 },
    cities: { 宛: 'caocao', 襄陽: 'caocao', 江陵: 'caocao' },
  },
  {
    id: 's215', start: 215, name: '三國鼎立', desc: '{caocao}據中原，{sunjian}有江東，{liubei}取益州。天下三分。',
    owners: {
      司隸: 'caocao', 兗州: 'caocao', 豫州: 'caocao', 徐州: 'caocao', 冀州: 'caocao',
      幽州: 'caocao', 并州: 'caocao', 青州: 'caocao', 涼州: 'caocao',
      揚州: 'sunjian', 交州: 'sunjian', 荊州: 'liubei', 益州: 'liubei',
    },
    troops: { caocao: 55, sunjian: 22, liubei: 22 },
    cities: { 漢中: 'caocao', 宛: 'caocao', 襄陽: 'caocao' },
  },
  {
    // 219 年劉備取漢中、孫權奪荊州；220 年曹操病逝，曹丕篡漢
    id: 's220', start: 220, name: '三帝並立', desc: '漢室已亡，魏、蜀、吳三國並立：{caocao}據中原，{liubei}守巴蜀，{sunjian}據江東與荊州。',
    owners: {
      司隸: 'caocao', 兗州: 'caocao', 豫州: 'caocao', 徐州: 'caocao', 冀州: 'caocao',
      幽州: 'caocao', 并州: 'caocao', 青州: 'caocao', 涼州: 'caocao',
      揚州: 'sunjian', 交州: 'sunjian', 荊州: 'sunjian', 益州: 'liubei',
    },
    troops: { caocao: 60, sunjian: 28, liubei: 18 },
    cities: { 宛: 'caocao', 襄陽: 'caocao' },
  },
];
// 劇本簡介可用 {勢力 id}，開局時換成那一年在位的君主（例如 220 年後的曹丕），見 king.js start()

export function scenarioAt(year) {
  return [...SCENARIOS].reverse().find(s => year >= s.start);
}
// 劇本的城市歸屬：先照州，再套用 cities 裡個別城的例外
export function scenarioCities(sc) {
  const out = {};
  for (const [st, cs] of Object.entries(CITIES)) for (const c of cs) out[c.name] = sc.owners[st];
  return { ...out, ...(sc.cities || {}) };
}

// 地圖排版（6 列 × 4 欄），大致照方位
export const MAP_LAYOUT = {
  幽州: [1, 3], 并州: [2, 2], 冀州: [2, 3], 青州: [2, 4],
  涼州: [3, 1], 司隸: [3, 2], 兗州: [3, 3], 徐州: [3, 4],
  荊州: [4, 2], 豫州: [4, 3], 益州: [5, 1], 揚州: [5, 3], 交州: [6, 2],
};

// ── 大城（君主期的地圖單位）──────────────────────────
// 每州 2～4 座大城；jun 是該城管轄的郡（決定自立時你佔的是哪一城）
export const CITIES = {
  司隸: [{ name: '洛陽', jun: ['河南', '河內', '弘農'] }, { name: '長安', jun: ['京兆', '馮翊', '扶風', '河東'] }],
  豫州: [{ name: '許昌', jun: ['潁川', '陳國'] }, { name: '譙', jun: ['沛國', '梁國', '魯國'] }, { name: '汝南', jun: ['汝南'] }],
  兗州: [{ name: '陳留', jun: ['陳留', '濟陰', '山陽'] }, { name: '濮陽', jun: ['東郡', '東平', '任城', '泰山', '濟北'] }],
  徐州: [{ name: '下邳', jun: ['下邳', '東海', '琅琊'] }, { name: '彭城', jun: ['彭城'] }, { name: '廣陵', jun: ['廣陵'] }],
  青州: [{ name: '北海', jun: ['北海', '東萊'] }, { name: '臨淄', jun: ['齊國', '樂安', '濟南'] }, { name: '平原', jun: ['平原'] }],
  冀州: [{ name: '鄴', jun: ['魏郡', '趙國', '鉅鹿', '清河'] }, { name: '南皮', jun: ['渤海', '河間', '安平'] }, { name: '中山', jun: ['中山', '常山'] }],
  幽州: [{ name: '薊', jun: ['廣陽', '涿郡', '代郡', '上谷'] }, { name: '北平', jun: ['漁陽', '右北平', '遼西'] }, { name: '遼東', jun: ['遼東', '玄菟', '樂浪'] }],
  并州: [{ name: '晉陽', jun: ['太原', '西河', '雁門', '雲中', '五原', '朔方', '定襄', '上郡'] }, { name: '上黨', jun: ['上黨'] }],
  涼州: [{ name: '天水', jun: ['漢陽', '隴西', '武都', '安定', '北地'] }, { name: '金城', jun: ['金城'] }, { name: '武威', jun: ['武威', '張掖', '酒泉', '敦煌'] }],
  揚州: [{ name: '壽春', jun: ['九江', '廬江'] }, { name: '吳', jun: ['吳郡', '丹陽'] }, { name: '會稽', jun: ['會稽'] }, { name: '豫章', jun: ['豫章'] }],
  荊州: [{ name: '宛', jun: ['南陽'] }, { name: '襄陽', jun: ['南郡', '江夏'] }, { name: '江陵', jun: ['武陵'] }, { name: '長沙', jun: ['長沙', '零陵', '桂陽'] }],
  益州: [{ name: '漢中', jun: ['漢中'] }, { name: '成都', jun: ['蜀郡', '廣漢', '犍為', '巴郡'] }, { name: '建寧', jun: ['益州郡', '越巂', '牂牁', '永昌'] }],
  交州: [{ name: '番禺', jun: ['南海', '蒼梧', '鬱林', '合浦'] }, { name: '交趾', jun: ['交趾', '九真', '日南'] }],
};
export const CITY_NAMES = Object.values(CITIES).flat().map(c => c.name);
export const CITY_STATE = Object.fromEntries(Object.entries(CITIES).flatMap(([st, cs]) => cs.map(c => [c.name, st])));
export const cityOfJun = (st, jun) => (CITIES[st].find(c => c.jun.includes(jun)) || CITIES[st][0]).name;

// 跨州的城市連線（地形跟著兩州之間的路線）；同州的城彼此相連（平地）
export const CITY_LINKS = [
  ['洛陽', '許昌'], ['洛陽', '陳留'], ['洛陽', '鄴'], ['洛陽', '上黨'],
  ['長安', '天水'], ['長安', '宛'], ['長安', '漢中'],
  ['許昌', '陳留'], ['譙', '彭城'], ['汝南', '壽春'], ['譙', '壽春'], ['汝南', '宛'], ['許昌', '宛'],
  ['濮陽', '彭城'], ['濮陽', '平原'], ['濮陽', '鄴'],
  ['下邳', '北海'], ['廣陵', '壽春'], ['廣陵', '吳'],
  ['平原', '南皮'], ['中山', '薊'], ['南皮', '北平'],
  ['鄴', '上黨'], ['中山', '晉陽'], ['薊', '晉陽'], ['晉陽', '武威'],
  ['天水', '漢中'], ['長沙', '豫章'], ['江陵', '成都'], ['長沙', '番禺'],
  ['豫章', '番禺'], ['建寧', '交趾'],
];

// 進攻難度：依兩州之間的路線
export const TERRAIN_DC = { 平地: 0, 渡河: 2, 險要: 4 };

// 稱號：依結局時擁有幾座城（全天下 37 城）
export const KING_TITLES = [
  [37, '一統天下'],
  [18, '天下雄主'],
  [10, '割據霸主'],
  [4, '一方諸侯'],
  [1, '偏安一隅'],
  [0, '兵敗身死'],
];
