// 世界資料：數值名稱、家世、天賦、州、勢力、朝廷、姓名、郡。名人在 people.js。
// 全部是資料，新增內容只需要加進陣列。

export const STAT_NAMES = {
  str: '武力', int: '智力', cha: '魅力', fame: '名望', merit: '功業', trust: '信任',
};
// 可以加點、會顯示數字的三維；名望（fame）是隱藏數值，只顯示等級
export const CORE_STATS = ['str', 'int', 'cha'];
export function fameTier(v) {
  if (v < 0) return '聲名狼藉';
  if (v < 10) return '籍籍無名';
  if (v < 30) return '小有名氣';
  if (v < 55) return '聞名一方';
  if (v < 80) return '名動天下';
  return '天下景仰';
}

export const START_YEAR = 165;
export const FREE_POINTS = 20;

// ── 家世 ──────────────────────────────────────────────
// w：抽中的權重；base：起始數值；exempt：成年禮免舉孝廉檢定
export const FAMILIES = [
  { id: 'sanggong', name: '四世三公', w: 3, base: { str: 10, int: 20, cha: 15, fame: 30 }, exempt: true,
    desc: '累世公卿，門生故吏遍天下。' },
  { id: 'haozu', name: '世家豪族', w: 12, base: { str: 12, int: 15, cha: 18, fame: 18 }, exempt: true,
    desc: '郡中望族，田連阡陌。' },
  { id: 'hanmen', name: '寒門士族', w: 25, base: { str: 10, int: 18, cha: 12, fame: 8 },
    desc: '讀書人家，清貧守節。' },
  { id: 'pingmin', name: '平民', w: 35, base: { str: 14, int: 12, cha: 14, fame: 3 },
    desc: '耕織為生，無依無靠，也無包袱。' },
  { id: 'shanggu', name: '商賈之家', w: 15, base: { str: 10, int: 12, cha: 20, fame: 4 },
    desc: '家有餘財，卻為士人所輕。' },
  { id: 'liukou', name: '流寇之子', w: 10, base: { str: 20, int: 8, cha: 14, fame: -10 },
    desc: '生於草莽，是官府眼中的禍根。' },
];

// ── 天賦（三十種，開局隨機給三個選一）─────────────────
// 效果欄位（可以組合）：
//   stats：開局數值；checkBonus：某項檢定 +N；youthBonus：少年期該項成長 +N（只加在本來就有成長的項目）
//   ageShift：衰老延後幾年；mortMul：死亡率倍數；rerollFumble：擲 1 重擲；critOn：擲出這個數字以上就是大成功
//   woundYears：受傷虛弱幾年（預設 3）；lateBloom：少年期成長 −1、30 歲後成年歷練機會加倍
//   gainMul：功業、名望的增加倍數；bondDecay：人脈疏遠速度倍數；friendBond：新結交的人親疏加成
//   trustBonus：投靠時初始信任 +N；qiyuRate：奇遇出現機率；kindW：某類事件的抽中權重倍數
export const TALENTS = [
  // 武
  { id: 'shenli', name: '天生神力', desc: '武力檢定 +1', checkBonus: { str: 1 } },
  { id: 'jiangmen', name: '將門虎子', desc: '武力 +8', stats: { str: 8 } },
  { id: 'wenji', name: '聞雞起舞', desc: '少年期每次武力成長 +2', youthBonus: { str: 2 } },
  { id: 'tonggu', name: '銅皮鐵骨', desc: '受傷只虛弱一年', woundYears: 1 },
  { id: 'danda', name: '膽大包天', desc: '武力 +12，但名望 −6', stats: { str: 12, fame: -6 } },
  // 智
  { id: 'guomu', name: '過目不忘', desc: '少年期每次智力成長 +2', youthBonus: { int: 2 } },
  { id: 'yunchou', name: '運籌帷幄', desc: '智力檢定 +1', checkBonus: { int: 1 } },
  { id: 'bowen', name: '博聞強記', desc: '智力 +6、名望 +4', stats: { int: 6, fame: 4 } },
  { id: 'kuangao', name: '狂傲不羈', desc: '智力 +15，但魅力 −8', stats: { int: 15, cha: -8 } },
  { id: 'tiruo', name: '體弱多病', desc: '智力 +15，但死亡率加倍', stats: { int: 15 }, mortMul: 2 },
  { id: 'zaohui', name: '早慧', desc: '少年期智力、名望成長各 +1', youthBonus: { int: 1, fame: 1 } },
  // 魅
  { id: 'xiangmao', name: '相貌堂堂', desc: '魅力 +10', stats: { cha: 10 } },
  { id: 'shecan', name: '舌燦蓮花', desc: '魅力檢定 +1', checkBonus: { cha: 1 } },
  { id: 'linglong', name: '八面玲瓏', desc: '少年期每次魅力成長 +2', youthBonus: { cha: 2 } },
  { id: 'renyuan', name: '天生人緣', desc: '新結交的人格外親近（親疏 +15）', friendBond: 15 },
  { id: 'qingyi', name: '重情重義', desc: '人脈疏遠的速度減半', bondDecay: 0.5 },
  { id: 'zhonggan', name: '忠肝義膽', desc: '投靠主公時初始信任 +12', trustBonus: 12 },
  // 名與運
  { id: 'laocheng', name: '少年老成', desc: '名望 +8', stats: { fame: 8 } },
  { id: 'mingshi', name: '名士風流', desc: '名望增加的幅度 ×1.25', gainMul: { fame: 1.25 } },
  { id: 'gongming', name: '功名心切', desc: '功業增加的幅度 ×1.15', gainMul: { merit: 1.15 } },
  { id: 'fuxing', name: '福星高照', desc: '擲出 1 時重擲一次', rerollFumble: true },
  { id: 'tianming', name: '天命所歸', desc: '擲出 19 也算大成功', critOn: 19 },
  { id: 'jiyuan', name: '機緣深厚', desc: '少年期奇遇更常出現', qiyuRate: 0.75 },
  { id: 'huiyan', name: '慧眼識人', desc: '人物事件更常出現', kindW: { person: 1.6 } },
  { id: 'xiangtu', name: '鄉土情深', desc: '地域事件更常出現、魅力 +3', kindW: { region: 1.6 }, stats: { cha: 3 } },
  // 全才與體質
  { id: 'wenwu', name: '文武雙全', desc: '武力 +5、智力 +5', stats: { str: 5, int: 5 } },
  { id: 'qinneng', name: '勤能補拙', desc: '少年期武力、智力、魅力成長各 +1', youthBonus: { str: 1, int: 1, cha: 1 } },
  { id: 'dagi', name: '大器晚成', desc: '少年期成長 −1，但 30 歲後歷練的機會加倍', lateBloom: true },
  { id: 'changshou', name: '長壽之相', desc: '衰老延後 10 年', ageShift: 10 },
  { id: 'qiangjian', name: '身強體健', desc: '死亡率 ×0.75', mortMul: 0.75 },
];

// ── 出生年 ──────────────────────────────────────────
// 不同年份出生，少年期遇到的時代不同（少年期的「時代」卡），成年時天下的局勢也不同。
export const BIRTH_YEARS = [
  { year: 155, name: '永壽元年', desc: '黨錮之禍中長大，黃巾起事時已近而立' },
  { year: 160, name: '延熹三年', desc: '宦官專權的年代，黃巾起事時二十四歲' },
  { year: 165, name: '延熹八年', desc: '與曹操、劉備同代，弱冠之年逢黃巾之亂', default: true },
  { year: 170, name: '建寧三年', desc: '少年時遇黃巾之亂，成年時董卓進京' },
  { year: 175, name: '熹平四年', desc: '與孫策、周瑜同年，在群雄割據中長大' },
  { year: 180, name: '光和三年', desc: '童年就在亂世，成年時曹操已迎天子' },
  { year: 185, name: '中平二年', desc: '與諸葛亮同代，成年時北方即將一統' },
];

// ── 州與相鄰 ──────────────────────────────────────────
export const STATE_DESC = {
  司隸: '京畿重地，宦官與外戚爭權。',
  豫州: '名士雲集，潁川學風鼎盛。',
  兗州: '中原要衝，豪強林立。',
  徐州: '富庶臨海，浮屠初傳。',
  青州: '儒學重鎮，卻也是黃巾最盛之地。',
  冀州: '北方糧倉，太平道在此發源。',
  幽州: '邊塞苦寒，烏桓出沒，良馬遍野。',
  并州: '胡漢雜居，匈奴與鮮卑時常南下。',
  涼州: '羌亂不絕，民風尚武。',
  揚州: '江東豪族盤據，山越潛伏。',
  荊州: '相對安定，隱士和學者聚集。',
  益州: '天府之國，蜀道艱難。',
  交州: '天高皇帝遠，瘴氣瀰漫，海船往來。',
};
export const STATES = Object.keys(STATE_DESC);

// [甲, 乙, 類型]：平地 / 渡河 / 險要
export const EDGES = [
  ['司隸', '豫州', '平地'], ['司隸', '兗州', '平地'], ['司隸', '冀州', '平地'],
  ['司隸', '并州', '險要'], ['司隸', '涼州', '險要'], ['司隸', '荊州', '險要'], ['司隸', '益州', '險要'],
  ['豫州', '兗州', '平地'], ['豫州', '徐州', '平地'], ['豫州', '揚州', '平地'], ['豫州', '荊州', '平地'],
  ['兗州', '徐州', '平地'], ['兗州', '青州', '平地'], ['兗州', '冀州', '渡河'],
  ['徐州', '青州', '平地'], ['徐州', '揚州', '平地'], ['青州', '冀州', '渡河'],
  ['冀州', '幽州', '平地'], ['冀州', '并州', '險要'], ['幽州', '并州', '險要'],
  ['并州', '涼州', '平地'], ['涼州', '益州', '險要'],
  ['荊州', '揚州', '渡河'], ['荊州', '益州', '險要'], ['荊州', '交州', '險要'],
  ['揚州', '交州', '險要'], ['益州', '交州', '險要'],
];
export function neighbors(st) {
  return EDGES.filter(e => e[0] === st || e[1] === st).map(e => (e[0] === st ? e[1] : e[0]));
}

// 兩州之間要經過幾條邊（同州為 0）
// 朝廷大位（大將軍、三公）只有掌握天子、或自己稱帝的勢力才能授予
// 漢室；董卓、李傕挾天子（到 195 年天子東歸）；曹操 196 年迎天子、曹丕 220 年篡漢；
// 袁術 197 年僭號；劉備 221 年、孫權 229 年稱帝
const COURT = { dongzhuo: [0, 196], caocao: [196, 999], yuanshu: [197, 999], liubei: [221, 999], sunjian: [229, 999] };
export function holdsCourt(lord, year) {
  if (lord === 'han') return true;
  const c = COURT[lord];
  return !!c && year >= c[0] && year < c[1];
}
export const COURT_RANK = 4; // 第 5 級官階（大將軍、三公）

// 這個人現在是不是一方之主（或你的主公）：不會落難、也不會無故病逝
export function isRulerNow(S, n) {
  if (S.lordName === n) return true;
  return FACTIONS.some(f => S.year >= f.from && f.rulers.find(r => S.year < r.to)?.name === n);
}

export function distance(a, b) {
  if (a === b) return 0;
  const seen = new Set([a]);
  let frontier = [a];
  for (let d = 1; frontier.length; d++) {
    const next = [];
    for (const s of frontier) for (const n of neighbors(s)) {
      if (n === b) return d;
      if (!seen.has(n)) { seen.add(n); next.push(n); }
    }
    frontier = next;
  }
  return 99;
}

// ── 勢力（190 年群雄並起後）──────────────────────────
// rulers：依序繼承，to 為該人去世或失勢的年份
export const FACTIONS = [
  { id: 'dongzhuo', power: 5, likes: ['str'], join: { fame: -8 }, trait: '殘暴專權：重用武人，但投靠者為士林所不齒', state: '司隸', from: 190, rulers: [{ name: '董卓', to: 192 }, { name: '李傕', to: 198 }] },
  { id: 'caocao', power: 4, likes: ['str', 'int'], trait: '唯才是舉：不問出身，只看本事', state: '豫州', from: 190, rulers: [{ name: '曹操', to: 220 }, { name: '曹丕', to: 226 }, { name: '曹叡', to: 239 }, { name: '曹芳', to: 254 }, { name: '曹髦', to: 260 }, { name: '曹奐', to: 266 }] },
  { id: 'yuanshu', power: 3, likes: ['family'], trait: '驕奢自大：只看門第', state: '豫州', from: 190, rulers: [{ name: '袁術', to: 199 }] },
  { id: 'zhangmiao', power: 2, likes: ['fame'], trait: '好結名士：看重名聲', state: '兗州', from: 190, rulers: [{ name: '張邈', to: 195 }] },
  { id: 'taoqian', power: 2, likes: ['int'], trait: '徐州富庶：重用文士', state: '徐州', from: 190, rulers: [{ name: '陶謙', to: 194 }, { name: '陳登', to: 201 }] },
  { id: 'kongrong', power: 1, likes: ['int', 'fame'], join: { fame: 3 }, trait: '清流領袖：投靠可得名聲，但兵弱', state: '青州', from: 190, rulers: [{ name: '孔融', to: 208 }] },
  { id: 'yuanshao', power: 5, likes: ['family', 'fame'], trait: '四世三公：門閥子弟備受重用', state: '冀州', from: 190, rulers: [{ name: '袁紹', to: 202 }, { name: '袁尚', to: 207 }] },
  { id: 'gongsunzan', power: 3, likes: ['str'], dislikes: ['family'], trait: '白馬義從：重武人、壓世家', state: '幽州', from: 190, rulers: [{ name: '公孫瓚', to: 199 }] },
  { id: 'gongsundu', power: 2, likes: ['str'], trait: '遼東一隅：遠離中原戰火', state: '幽州', from: 190, rulers: [{ name: '公孫度', to: 204 }, { name: '公孫康', to: 221 }] },
  { id: 'zhangyang', power: 1, likes: ['str'], trait: '河內小勢力：容易出頭', state: '并州', from: 190, rulers: [{ name: '張楊', to: 198 }] },
  { id: 'mateng', power: 2, likes: ['str'], trait: '西涼鐵騎：只服勇武', state: '涼州', from: 190, rulers: [{ name: '馬騰', to: 212 }] },
  { id: 'hansui', power: 2, likes: ['str'], trait: '羌胡共主：只服勇武', state: '涼州', from: 190, rulers: [{ name: '韓遂', to: 215 }] },
  { id: 'sunjian', power: 3, likes: ['str', 'cha'], trait: '江東猛虎：重勇略與人望', state: '揚州', from: 190, rulers: [{ name: '孫堅', to: 191 }, { name: '孫策', to: 200 }, { name: '孫權', to: 252 }, { name: '孫亮', to: 258 }, { name: '孫休', to: 264 }, { name: '孫皓', to: 280 }] },
  { id: 'liubiao', power: 4, likes: ['int'], join: { fame: 2 }, trait: '荊襄名士匯聚：重文輕武', state: '荊州', from: 190, rulers: [{ name: '劉表', to: 208 }] },
  { id: 'liuyan', power: 3, likes: [], outsider: 15, trait: '閉關自守：外地人難得信任', state: '益州', from: 190, rulers: [{ name: '劉焉', to: 194 }, { name: '劉璋', to: 214 }] },
  { id: 'liubei', power: 2, likes: ['cha'], trait: '仁德布於四海：重人望', state: '徐州', from: 194, rulers: [{ name: '劉備', to: 223 }, { name: '劉禪', to: 263 }] },
  { id: 'shixie', power: 1, likes: ['int'], trait: '偏安嶺南：安穩，但難建大功', state: '交州', from: 190, rulers: [{ name: '士燮', to: 226 }] },
];

// ── 姓名 ──────────────────────────────────────────────
export const SURNAMES = ['王', '李', '張', '劉', '陳', '楊', '趙', '黃', '周', '吳', '徐', '孫', '胡', '朱', '高', '林', '何', '郭', '馬', '羅', '梁', '宋', '鄭', '謝', '韓', '唐', '馮', '于', '董', '蕭', '程', '曹', '袁', '鄧', '許', '傅', '沈', '曾', '彭', '呂', '蘇', '盧', '蔣', '蔡', '賈', '丁', '魏', '薛', '葉', '閻', '杜', '鍾', '汪', '田', '姜', '范', '方', '石', '姚', '譚', '廖', '鄒', '熊', '陸', '郝', '孔', '白', '崔', '康', '毛', '邱', '秦', '江', '史', '顧', '侯', '邵', '孟', '龍', '萬', '段', '雷', '錢', '湯', '尹', '黎', '易', '常', '武', '喬', '賀', '賴', '龔', '文'];
export const GIVEN = ['雲', '翼', '遠', '德', '謙', '彥', '昭', '瑾', '允', '達', '方', '毅', '翔', '烈', '玄', '韜', '略', '紹', '恭', '朗', '儀', '泰', '康', '肅', '覽', '統', '承', '宣', '弘', '奉', '義', '忠', '信', '平', '安', '業', '興', '武', '威', '猛', '霸', '超', '雄', '傑', '英', '豪', '殊', '節', '靖', '徽', '叡', '良', '淵', '恆', '寧', '伯', '仲', '叔', '季', '子'];

// ── 郡（官銜地名前綴用）──────────────────────────────
export const COMMANDERIES = {
  司隸: ['河南', '河內', '河東', '弘農', '京兆', '馮翊', '扶風'],
  豫州: ['潁川', '汝南', '沛國', '梁國', '陳國', '魯國'],
  兗州: ['陳留', '東郡', '東平', '任城', '泰山', '濟北', '山陽', '濟陰'],
  徐州: ['東海', '琅琊', '彭城', '下邳', '廣陵'],
  青州: ['齊國', '北海', '東萊', '樂安', '濟南', '平原'],
  冀州: ['魏郡', '鉅鹿', '常山', '中山', '安平', '河間', '清河', '趙國', '渤海'],
  幽州: ['涿郡', '廣陽', '代郡', '上谷', '漁陽', '右北平', '遼西', '遼東', '玄菟', '樂浪'],
  并州: ['太原', '上黨', '西河', '雁門', '雲中', '五原', '朔方', '定襄', '上郡'],
  涼州: ['隴西', '漢陽', '武都', '金城', '安定', '北地', '武威', '張掖', '酒泉', '敦煌'],
  揚州: ['九江', '丹陽', '廬江', '會稽', '吳郡', '豫章'],
  荊州: ['南陽', '南郡', '江夏', '長沙', '零陵', '桂陽', '武陵'],
  益州: ['漢中', '巴郡', '廣漢', '蜀郡', '犍為', '越巂', '益州郡', '牂牁', '永昌'],
  交州: ['南海', '蒼梧', '鬱林', '合浦', '交趾', '九真', '日南'],
};
