// 少年期：5 個成長節點 + 成年禮。卡上寫的就是拿到的，不擲骰。

export const YOUTH_NODES = [
  { age: 6, name: '啟蒙' },
  { age: 9, name: '少學' },
  { age: 12, name: '拜師' },
  { age: 14, name: '遊歷' },
  { age: 16, name: '磨練' },
];
export const RITE_AGE = 18;

// ── 成長卡 ──
// cat：str / int / cha / fame。同一節點同一類別裡，符合家世的版本優先。
// family：只限某些家世（sanggong 四世三公、haozu 世家豪族、hanmen 寒門士族、pingmin 平民、shanggu 商賈、liukou 流寇）。
// nodes：出現在哪些節點（索引）。
export const CARDS = [
  // ── 啟蒙（6 歲） ──
  { id: 'y0_str', nodes: [0], cat: 'str', t: '舞刀弄棒', text: '你整天拿著木棍比劃，身子骨結實了。', fx: { str: 5 } },
  { id: 'y0_int', nodes: [0], cat: 'int', t: '識字開蒙', text: '你跟著鄉里塾師認字。', fx: { int: 5 } },
  { id: 'y0_cha', nodes: [0], cat: 'cha', t: '鄰里玩伴', text: '你是巷子裡的孩子王。', fx: { cha: 5 } },
  { id: 'y0_fame', nodes: [0], cat: 'fame', t: '孝順雙親', text: '你侍奉父母，鄉里稱讚。', fx: { fame: 4, cha: 1 } },
  { id: 'y0_int_sg', nodes: [0], cat: 'int', family: ['sanggong'], t: '家學淵源', text: '家中藏書萬卷，長輩親自教你讀書。', fx: { int: 8 } },
  { id: 'y0_fame_sg', nodes: [0], cat: 'fame', family: ['sanggong', 'haozu'], t: '世家子弟', text: '你隨長輩出入宴席，人人知道你是誰家的孩子。', fx: { fame: 5, cha: 2 } },
  { id: 'y0_int_hm', nodes: [0], cat: 'int', family: ['hanmen'], t: '父授經書', text: '父親每晚燈下教你讀經。', fx: { int: 7 } },
  { id: 'y0_cha_sg', nodes: [0], cat: 'cha', family: ['shanggu'], t: '隨父經商', text: '你跟著父親走街串巷，學會了看人臉色。', fx: { cha: 7 } },
  { id: 'y0_str_lk', nodes: [0], cat: 'str', family: ['liukou'], t: '山寨長大', text: '你在山寨裡跟著叔伯們摔打長大。', fx: { str: 7 } },
  { id: 'y0_int_lk', nodes: [0], cat: 'int', family: ['liukou'], t: '偷學識字', text: '你躲在私塾窗外偷聽，竟也學會了識字。', fx: { int: 4, cha: 2 } },
  { id: 'y0_str_pm', nodes: [0], cat: 'str', family: ['pingmin'], t: '下田務農', text: '你跟著父母下田，曬得黝黑，力氣也大了。', fx: { str: 5, cha: 1 } },
  { id: 'y0_str2', nodes: [0], cat: 'str', t: '爬樹掏鳥', text: '村口那棵老槐樹，全村只有你爬得上樹頂。', fx: { str: 5 } },
  { id: 'y0_int2', nodes: [0], cat: 'int', t: '數星星', text: '你每晚坐在院子裡數星星，問大人為什麼北斗會轉。', fx: { int: 4, cha: 1 } },
  { id: 'y0_cha2', nodes: [0], cat: 'cha', t: '讓梨', text: '分果子時你挑了最小的，大人們都誇你懂事。', fx: { cha: 4, fame: 1 } },
  { id: 'y0_fame2', nodes: [0], cat: 'fame', t: '早慧', text: '客人考你對子，你應聲而答，滿座皆驚。', fx: { fame: 3, int: 2 } },
  { id: 'y0_cha_pm', nodes: [0], cat: 'cha', family: ['pingmin', 'liukou'], t: '放牛娃', text: '你替人放牛，和村裡的孩子打成一片。', fx: { cha: 6 } },
  { id: 'y0_str_hz', nodes: [0], cat: 'str', family: ['haozu'], t: '塢堡長大', text: '家裡的塢堡有百餘部曲，你從小看他們操練。', fx: { str: 6, cha: 1 } },

  // ── 少學（9 歲） ──
  { id: 'y1_str', nodes: [1], cat: 'str', t: '學習騎射', text: '你學會了騎馬，也能拉開小弓。', fx: { str: 6 } },
  { id: 'y1_int', nodes: [1], cat: 'int', t: '誦讀經書', text: '你能背誦論語孝經。', fx: { int: 6 } },
  { id: 'y1_cha', nodes: [1], cat: 'cha', t: '結交同窗', text: '學堂裡的同窗都願意跟你玩。', fx: { cha: 6 } },
  { id: 'y1_fame', nodes: [1], cat: 'fame', t: '神童之名', text: '你對答如流，被人稱為神童。', fx: { int: 3, fame: 3 } },
  { id: 'y1_str_hz', nodes: [1], cat: 'str', family: ['haozu', 'sanggong'], t: '家將教武', text: '家中部曲教你刀馬功夫。', fx: { str: 7 } },
  { id: 'y1_cha_sg', nodes: [1], cat: 'cha', family: ['shanggu'], t: '學算記帳', text: '你幫家裡記帳，也認識了各路客商。', fx: { cha: 5, int: 2 } },
  { id: 'y1_str2', nodes: [1], cat: 'str', t: '摔角', text: '你在社日的摔角場上連贏三場，贏了一隻雞。', fx: { str: 6 } },
  { id: 'y1_int2', nodes: [1], cat: 'int', t: '算學', text: '你學會了九章算術，連塾師都算不過你。', fx: { int: 6 } },
  { id: 'y1_cha2', nodes: [1], cat: 'cha', t: '調解爭執', text: '同窗打架，你三言兩語就讓他們和好了。', fx: { cha: 6 } },
  { id: 'y1_fame2', nodes: [1], cat: 'fame', t: '拾金不昧', text: '你撿到一袋錢，在原地等了半天還給失主。', fx: { fame: 5 } },
  { id: 'y1_int_hm', nodes: [1], cat: 'int', family: ['hanmen'], t: '抄書換紙', text: '家貧買不起書，你替人抄書，順便背下了整部尚書。', fx: { int: 8 } },
  { id: 'y1_str_lk', nodes: [1], cat: 'str', family: ['liukou'], t: '放哨', text: '你在山口放哨，眼尖腿快，從沒誤過事。', fx: { str: 6, int: 1 } },
  { id: 'y1_fame_sg', nodes: [1], cat: 'fame', family: ['sanggong'], t: '入宮朝賀', text: '你隨祖父入宮朝賀，連天子都摸了摸你的頭。', fx: { fame: 7 } },

  // ── 拜師（12 歲） ──
  { id: 'y2_str', nodes: [2], cat: 'str', t: '拜武師', text: '你拜了一位老武師，每天站樁練拳。', fx: { str: 7 } },
  { id: 'y2_int', nodes: [2], cat: 'int', t: '拜經師', text: '你拜入經師門下，學習章句。', fx: { int: 7 } },
  { id: 'y2_cha', nodes: [2], cat: 'cha', t: '結交遊俠', text: '一位遊俠看你順眼，認你作小兄弟。', fx: { cha: 5, str: 2 } },
  { id: 'y2_fame', nodes: [2], cat: 'fame', t: '投名士門下', text: '你投入郡中名士門下，算是有了出身。', fx: { fame: 4, int: 3 } },
  { id: 'y2_fame_lk', nodes: [2], cat: 'fame', family: ['liukou'], t: '洗心改名', text: '你隱去出身，改名換姓重新做人。', fx: { fame: 8 } },
  { id: 'y2_str2', nodes: [2], cat: 'str', t: '學劍', text: '你跟一位落魄劍客學劍，三年不曾間斷。', fx: { str: 7 } },
  { id: 'y2_int2', nodes: [2], cat: 'int', t: '習律令', text: '你跟著縣裡的老書吏學律令文書。', fx: { int: 6, cha: 1 } },
  { id: 'y2_cha2', nodes: [2], cat: 'cha', t: '隨商隊跑腿', text: '你在商隊裡跑腿，學會了各地的方言。', fx: { cha: 7 } },
  { id: 'y2_fame2', nodes: [2], cat: 'fame', t: '為師守喪', text: '啟蒙老師去世，你為他守喪三月，鄉里稱道。', fx: { fame: 5, cha: 1 } },
  { id: 'y2_str_pm', nodes: [2], cat: 'str', family: ['pingmin'], t: '打獵', text: '你跟著獵戶進山，第一次射中了一頭鹿。', fx: { str: 8 } },
  { id: 'y2_int_sg', nodes: [2], cat: 'int', family: ['sanggong', 'haozu'], t: '家族私塾', text: '族中延請名儒，你與堂兄弟們一起讀書。', fx: { int: 8, fame: 1 } },
  { id: 'y2_cha_sg', nodes: [2], cat: 'cha', family: ['shanggu'], t: '學做買賣', text: '父親讓你獨自打理一間鋪子，你竟然賺了錢。', fx: { cha: 6, int: 2 } },

  // ── 遊歷（14 歲） ──
  { id: 'y3_str', nodes: [3], cat: 'str', t: '行俠仗義', text: '你路見不平，打跑了欺負鄉民的惡霸。', fx: { str: 5, fame: 2 } },
  { id: 'y3_int', nodes: [3], cat: 'int', t: '遊學四方', text: '你背著書箱遊學，見識大開。', fx: { int: 6, cha: 1 } },
  { id: 'y3_cha', nodes: [3], cat: 'cha', t: '結交豪傑', text: '你散盡零用錢，結交了一群年少豪傑。', fx: { cha: 7 } },
  { id: 'y3_fame', nodes: [3], cat: 'fame', t: '孝行感鄉里', text: '父親病重，你衣不解帶侍奉在旁，孝名傳遍鄉里。', fx: { fame: 6 } },
  { id: 'y3_cha_sg', nodes: [3], cat: 'cha', family: ['shanggu', 'haozu'], t: '揮金結客', text: '你出手闊綽，門下食客絡繹不絕。', fx: { cha: 7, fame: 2 } },
  { id: 'y3_str2', nodes: [3], cat: 'str', t: '護送商旅', text: '你受僱護送商旅，在路上打退了一夥山賊。', fx: { str: 7 } },
  { id: 'y3_int2', nodes: [3], cat: 'int', t: '觀風土', text: '你走過幾個郡縣，把山川險要都記在心裡。', fx: { int: 6, str: 1 } },
  { id: 'y3_cha2', nodes: [3], cat: 'cha', t: '酒肆聽書', text: '你在酒肆聽說書人講游俠故事，也跟著豪客喝了幾碗。', fx: { cha: 6, fame: 1 } },
  { id: 'y3_fame2', nodes: [3], cat: 'fame', t: '替人鳴冤', text: '你替被冤枉的鄰人奔走，終於讓縣令改判。', fx: { fame: 6, int: 1 } },
  { id: 'y3_str_lk', nodes: [3], cat: 'str', family: ['liukou'], t: '劫富濟貧', text: '你帶著幾個少年搶了為富不仁的鄉紳，把錢分給窮人。', fx: { str: 6, fame: 2 } },
  { id: 'y3_int_hm', nodes: [3], cat: 'int', family: ['hanmen'], t: '負笈求學', text: '你背著乾糧走了三百里，去拜訪一位隱居的經師。', fx: { int: 8 } },

  // ── 磨練（16 歲） ──
  { id: 'y4_str', nodes: [4], cat: 'str', t: '從軍邊塞', text: '你隨軍戍邊一年，見過真正的刀光劍影。', fx: { str: 8 } },
  { id: 'y4_int', nodes: [4], cat: 'int', t: '閉門苦讀', text: '你閉門三年，讀遍兵法史書。', fx: { int: 8 } },
  { id: 'y4_cha', nodes: [4], cat: 'cha', t: '散財結客', text: '你廣結四方之士，人人說你仗義。', fx: { cha: 6, fame: 2 } },
  { id: 'y4_fame', nodes: [4], cat: 'fame', t: '為民請命', text: '你替鄉民向縣令陳情，一時傳為美談。', fx: { fame: 5, cha: 2 } },
  { id: 'y4_str_lk', nodes: [4], cat: 'str', family: ['liukou'], t: '跟著打家劫舍', text: '你跟著叔伯們幹了幾票，下手又快又狠。', fx: { str: 9, fame: -2 } },
  { id: 'y4_str2', nodes: [4], cat: 'str', t: '剿匪', text: '縣裡募勇剿匪，你第一個報名，砍了兩顆首級。', fx: { str: 8, fame: 1 } },
  { id: 'y4_int2', nodes: [4], cat: 'int', t: '當郡吏書佐', text: '你在郡府抄寫文書，看懂了官府是怎麼運作的。', fx: { int: 7, cha: 1 } },
  { id: 'y4_cha2', nodes: [4], cat: 'cha', t: '結社', text: '你和幾個同齡人結了個社，互稱兄弟。', fx: { cha: 8 } },
  { id: 'y4_fame2', nodes: [4], cat: 'fame', t: '察舉有名', text: '郡守聽說你的名聲，把你的名字記在察舉名冊上。', fx: { fame: 6, int: 1 } },
  { id: 'y4_fame_hz', nodes: [4], cat: 'fame', family: ['haozu', 'sanggong'], t: '舉孝廉之望', text: '家族替你上下打點，郡中都說明年的孝廉非你莫屬。', fx: { fame: 8 } },
  { id: 'y4_cha_pm', nodes: [4], cat: 'cha', family: ['pingmin', 'shanggu'], t: '販馬', text: '你從北地販馬南下，結識了一路上的馬販與游俠。', fx: { cha: 7, str: 1 } },
];

// ── 奇遇卡 ──
// 偶爾以第四張出現，依州與節點篩選，每局每張最多一次。
// friends：{ 名字: 關係 }，選了就加入人脈（那個人要活著，而且至少 8 歲）。
// 少年期年份（165 年出生）：6 歲 171 年、9 歲 174、12 歲 177、14 歲 179、16 歲 181；換了出生年就跟著移動。
// y：只在這幾年出現（有時代背景的奇遇）；結交的名人要活著而且至少 8 歲。
export const QIYU = [
  // ── 司隸 ──
  { id: 'q_taixue', y: [160, 189], states: ['司隸'], nodes: [3, 4], t: '入洛陽太學', text: '你進了洛陽太學，結識了不少公卿子弟。', fx: { int: 6, fame: 4 } },
  { id: 'q_guanyu', states: ['司隸'], nodes: [4], t: '結識關羽', text: '河東解縣有個紅臉大漢，正在讀春秋。', fx: { str: 5 }, friends: { '關羽': '知交' } },
  { id: 'q_shijing', y: [175, 195], states: ['司隸'], nodes: [1, 2, 3], t: '觀熹平石經', text: '太學門外立起了蔡邕手書的石經，你每天去抄，一筆一畫都記在心裡。', fx: { int: 8, fame: 1 } },
  { id: 'q_xuhuang', states: ['司隸'], nodes: [4], t: '河東結識徐晃', text: '楊縣有個少年郡吏，使一柄大斧，為人謹慎。', fx: { str: 5, cha: 1 }, friends: { '徐晃': '知交' } },

  // ── 豫州 ──
  { id: 'q_xushao', y: [172, 194], states: ['豫州'], nodes: [3, 4], t: '受許劭品評', text: '月旦評上，許劭評你一句，你的名字一夜傳遍汝南。', fx: { fame: 10 }, friends: { '許劭': '舊識' } },
  { id: 'q_yingchuan', states: ['豫州'], nodes: [2, 3], t: '潁川求學', text: '你在潁川書院讀書，同窗有荀彧。', fx: { int: 6, fame: 2 }, friends: { '荀彧': '同窗' } },
  { id: 'q_huatuo', states: ['豫州'], nodes: [1, 2], t: '華佗授五禽戲', text: '遊方郎中華佗教你一套五禽戲，說能延年益壽。', fx: { str: 4 }, flag: 'wuqin', friends: { '華佗': '恩師' } },
  { id: 'q_caocao', y: [168, 185], states: ['豫州'], nodes: [3, 4], t: '譙縣曹家公子', text: '曹家公子飛鷹走狗、任俠放蕩，卻跟你聊起了兵法，頭頭是道。', fx: { int: 4, cha: 4 }, friends: { '曹操': '舊識' } },
  { id: 'q_xuchu', states: ['豫州'], nodes: [4], t: '許褚的塢堡', text: '賊人來攻，塢堡裡一個大漢倒拽牛尾走了百步，賊人嚇得逃了。', fx: { str: 7 }, friends: { '許褚': '知交' } },

  // ── 兗州 ──
  { id: 'q_caiyong', states: ['兗州'], nodes: [2, 3], t: '從蔡邕學', text: '大儒蔡邕看你資質不錯，收你為弟子。', fx: { int: 7, fame: 3 }, friends: { '蔡邕': '恩師' } },
  { id: 'q_dianwei', states: ['兗州'], nodes: [3, 4], t: '結識典韋', text: '陳留有個力能扛鼎的壯士，為友報仇殺人，你幫他躲過了官差。', fx: { str: 5 }, friends: { '典韋': '知交' } },
  { id: 'q_chengyu', states: ['兗州'], nodes: [3, 4], t: '東阿程昱', text: '東阿有個長鬚高個的狂士，夢見自己在泰山上捧日。他說你骨相不凡。', fx: { int: 6, fame: 2 }, friends: { '程昱': '恩師' } },
  { id: 'q_baoxin', states: ['兗州'], nodes: [4], t: '鮑家養士', text: '泰山鮑家散財養士，你在他家住了半年，學了不少兵法。', fx: { str: 3, int: 4 }, friends: { '鮑信': '舊識' } },

  // ── 徐州 ──
  { id: 'q_lusu', states: ['徐州'], nodes: [3, 4], t: '結識魯肅', text: '東城魯家公子指著一座米倉，說要分一半給你。', fx: { cha: 5, fame: 2 }, friends: { '魯肅': '知交' } },
  { id: 'q_mizhu', states: ['徐州'], nodes: [4], t: '隨糜家商隊', text: '你跟著東海糜家的商隊跑了一趟，見識了天下貨殖。', fx: { cha: 6 }, friends: { '糜竺': '知交' } },
  { id: 'q_zhangzhao', states: ['徐州'], nodes: [2, 3], t: '從張昭學', text: '彭城張昭博覽群書，尤精左傳。你在他門下讀了兩年。', fx: { int: 7, fame: 2 }, friends: { '張昭': '恩師' } },
  { id: 'q_chendeng', states: ['徐州'], nodes: [3, 4], t: '下邳陳元龍', text: '陳家公子陳登豪氣干雲，你們一起在淮水邊縱論天下。', fx: { int: 3, cha: 4 }, friends: { '陳登': '知交' } },

  // ── 青州 ──
  { id: 'q_zhengxuan', states: ['青州'], nodes: [2, 3], t: '拜鄭玄為師', text: '你千里求學，拜入經學大師鄭玄門下。', fx: { int: 12 }, friends: { '鄭玄': '恩師' } },
  { id: 'q_guanning', states: ['青州'], nodes: [3, 4], t: '從管寧學', text: '你隨隱士管寧讀書，學會了淡泊。', fx: { int: 5, fame: 5 }, friends: { '管寧': '恩師' } },
  { id: 'q_taishici', states: ['青州'], nodes: [3, 4], t: '東萊太史慈', text: '你在北海遇到一個神射手，百步之外射中柳葉。', fx: { str: 7 }, friends: { '太史慈': '知交' } },
  { id: 'q_bingyuan', states: ['青州'], nodes: [2, 3], t: '從邴原學', text: '北海邴原家貧，卻學問淵博，你常去他家旁聽。', fx: { int: 6, fame: 3 }, friends: { '邴原': '恩師' } },

  // ── 冀州 ──
  { id: 'q_taiping', y: [170, 184], states: ['冀州', '青州', '兗州'], nodes: [3, 4], t: '聽太平道傳教', text: '大賢良師的弟子在村口施符水。你喝了一碗，記住了「蒼天已死」四個字。',
    fx: { cha: 6 }, flag: 'taiping' },
  { id: 'q_zhaoyun', states: ['冀州'], nodes: [4], t: '常山結識趙雲', text: '你在常山遇到一位白袍少年，槍法如神。', fx: { str: 4, cha: 2 }, friends: { '趙雲': '知交' } },
  { id: 'q_tianfeng', states: ['冀州'], nodes: [3, 4], t: '鉅鹿田豐', text: '鉅鹿田豐剛直敢言，他看你讀的書，搖頭說：「讀書不明大勢，讀了也是白讀。」', fx: { int: 8 }, friends: { '田豐': '恩師' } },
  { id: 'q_zhanghe', states: ['冀州'], nodes: [4], t: '河間張郃', text: '河間有個少年應募從軍，用兵竟頗有章法。', fx: { str: 5, int: 1 }, friends: { '張郃': '知交' } },

  // ── 幽州 ──
  { id: 'q_luzhi', y: [170, 183], states: ['幽州'], nodes: [2, 3], t: '入盧植門下', text: '大儒盧植回鄉講學，你和劉備、公孫瓚成了同窗。',
    fx: { int: 8, fame: 3 }, friends: { '盧植': '恩師', '劉備': '同窗', '公孫瓚': '同窗' } },
  { id: 'q_zhangfei', states: ['幽州'], nodes: [3, 4], t: '結識屠戶張飛', text: '涿郡有個賣肉的豪俠，和你打了一架，從此稱兄道弟。',
    fx: { str: 5, cha: 2 }, friends: { '張飛': '兄弟' } },
  { id: 'q_liubei', y: [172, 184], states: ['幽州'], nodes: [3, 4], t: '織席販履的少年', text: '涿縣有個賣草鞋的少年，耳朵很大，喜歡結交豪俠。', fx: { cha: 7 }, friends: { '劉備': '知交' } },
  { id: 'q_tianchou', states: ['幽州'], nodes: [4], t: '右北平田疇', text: '無終田疇好讀書、善擊劍，你們一起在徐無山中打獵。', fx: { str: 3, int: 4 }, friends: { '田疇': '知交' } },

  // ── 并州 ──
  { id: 'q_lvbu', states: ['并州'], nodes: [3, 4], t: '結識呂布', text: '五原有個弓馬無雙的少年，你們在草原上賽馬。', fx: { str: 6 }, friends: { '呂布': '知交' } },
  { id: 'q_kanghu', states: ['并州', '幽州'], nodes: [4], t: '邊塞抗胡', text: '胡騎入寇，你隨鄉勇守住了村子。', fx: { str: 8, fame: 2 } },
  { id: 'q_zhangliao', states: ['并州'], nodes: [4], t: '雁門張遼', text: '馬邑有個少年郡吏，騎術了得，說話卻很沉穩。', fx: { str: 6, cha: 1 }, friends: { '張遼': '知交' } },
  { id: 'q_wangyun', states: ['并州'], nodes: [2, 3], t: '太原王允', text: '太原王家的王允剛正不阿，聽說你好學，借了幾卷書給你。', fx: { int: 6, fame: 2 }, friends: { '王允': '舊識' } },

  // ── 涼州 ──
  { id: 'q_qiang', states: ['涼州'], nodes: [1, 2, 3], t: '隨羌人學騎射', text: '你在羌人部落住了一年，馬上功夫突飛猛進，但漢人看你的眼神變了。',
    fx: { str: 10, fame: -2 } },
  { id: 'q_dongzhuo', states: ['涼州'], nodes: [4], t: '結識董卓', text: '隴西豪俠董卓宰牛宴請羌人首領，你也在座。', fx: { str: 4, cha: 4 }, friends: { '董卓': '舊識' } },
  { id: 'q_jiaxu', states: ['涼州'], nodes: [3, 4], t: '武威賈詡', text: '一個沉默寡言的郎官告假回鄉，你問他天下事，他只說了一句：「明哲保身。」', fx: { int: 8 }, friends: { '賈詡': '舊識' } },
  { id: 'q_mateng', states: ['涼州'], nodes: [3, 4], t: '砍柴的馬騰', text: '扶風有個家貧砍柴的大漢，身長八尺，是伏波將軍之後。', fx: { str: 5, cha: 2 }, friends: { '馬騰': '知交' } },

  // ── 揚州 ──
  { id: 'q_sunjian', y: [168, 180], states: ['揚州'], nodes: [3, 4], t: '目睹孫堅斬海賊', text: '你親眼看見一個少年隻身衝向海賊，那人叫孫堅。', fx: { str: 6, fame: 3 }, friends: { '孫堅': '舊識' } },
  { id: 'q_yufan', states: ['揚州'], nodes: [3, 4], t: '會稽虞翻', text: '會稽虞家的少年精通易經，脾氣卻又臭又硬。', fx: { int: 7 }, friends: { '虞翻': '知交' } },
  { id: 'q_zhuzhi', states: ['揚州'], nodes: [4], t: '丹陽朱治', text: '丹陽朱治在州郡任吏，教你怎麼帶兵。', fx: { str: 4, cha: 3 }, friends: { '朱治': '舊識' } },

  // ── 荊州 ──
  { id: 'q_pangdegong', states: ['荊州'], nodes: [2, 3], t: '拜見龐德公', text: '你到襄陽拜見隱士龐德公，聽他談論天下。', fx: { int: 8 }, friends: { '龐德公': '恩師' } },
  { id: 'q_zhangji', states: ['荊州'], nodes: [0, 1], t: '張仲景診病', text: '你大病一場，南陽名醫張仲景把你救了回來。', fx: { int: 2 }, flag: 'zhangji', friends: { '張機': '恩人' } },
  { id: 'q_huangzhong', states: ['荊州'], nodes: [2, 3], t: '南陽老兵黃忠', text: '南陽有個老兵，開兩石弓，百發百中。他說你是塊材料，教你射箭。', fx: { str: 8 }, friends: { '黃忠': '恩師' } },
  { id: 'q_kuai', states: ['荊州'], nodes: [3, 4], t: '襄陽蒯家', text: '襄陽蒯家的蒯越看你談吐不俗，留你在府中做客。', fx: { int: 4, cha: 3 }, friends: { '蒯越': '舊識' } },

  // ── 益州 ──
  { id: 'q_wudoumi', states: ['益州'], nodes: [3, 4], t: '入五斗米道', text: '你繳了五斗米，成了道民。', fx: { cha: 5, fame: 2 }, flag: 'wudoumi' },
  { id: 'q_ganning', states: ['益州'], nodes: [3, 4], t: '結識錦帆甘寧', text: '巴郡有個少年俠客，帶著一群人腰繫鈴鐺招搖過市。', fx: { str: 5 }, friends: { '甘寧': '知交' } },
  { id: 'q_yanyan', states: ['益州'], nodes: [2, 3], t: '巴郡嚴顏', text: '巴郡老將嚴顏教你刀法，說蜀道雖險，人心更險。', fx: { str: 7 }, friends: { '嚴顏': '恩師' } },
  { id: 'q_zhangsong', states: ['益州'], nodes: [4], t: '過目不忘的張松', text: '成都有個其貌不揚的少年，看書一遍就能背誦。', fx: { int: 6 }, friends: { '張松': '知交' } },

  // ── 交州 ──
  { id: 'q_shixie', states: ['交州'], nodes: [2, 3], t: '士燮講學', text: '交趾太守士燮學問淵博，你在他門下讀書。', fx: { int: 7 }, friends: { '士燮': '恩師' } },
  { id: 'q_haichuan', states: ['交州'], nodes: [3, 4], t: '隨商船出海', text: '你搭上一艘南海商船，見識了扶南、林邑的珍奇。', fx: { cha: 7 } },
  { id: 'q_liuxi', states: ['交州'], nodes: [2, 3], t: '從劉熙學', text: '北海劉熙避地交州，在此講學。你跟他學訓詁，懂了萬物命名的道理。', fx: { int: 8 }, friends: { '劉熙': '恩師' } },
  { id: 'q_nanhai', states: ['交州'], nodes: [3, 4], t: '南海採珠', text: '你跟著珠民潛入深海，九死一生，帶回一顆明珠。', fx: { str: 5, cha: 2 } },
];

// ── 時代卡 ──
// 依那一年天下發生的事出現，每個節點最多一張、每張一局一次；不同年份出生，遇到的時代就不同。
// y：年份範圍（含）；states：只限某些州（沒寫就是全國）。
export const ERA = [
  { id: 'e_danggu1', y: [166, 168], t: '黨人逃亡', text: '朝廷大捕黨人，一位被通緝的名士半夜敲門。大人們把他藏進了柴房。', fx: { int: 4, fame: 3 } },
  { id: 'e_danggu2', y: [169, 176], t: '黨錮再起', text: '太學生千餘人被捕。你站在路旁，看著囚車一輛輛經過，大人說：「記住這些人。」', fx: { cha: 4, fame: 3 } },
  { id: 'e_xianbei', y: [168, 182], states: ['幽州', '并州', '冀州'], t: '鮮卑寇邊', text: '檀石槐的騎兵年年南下。這一次，你家的村子也被劫了，你跟著大人拿起了木矛。', fx: { str: 7 } },
  { id: 'e_yi', y: [171, 182], t: '大疫', text: '瘟疫一年接一年，鄰居家的門一戶戶關上。你大病一場，撐過來後看事情不一樣了。', fx: { int: 5, cha: 2 } },
  { id: 'e_hongdu', y: [178, 184], states: ['司隸', '豫州', '兗州'], t: '鴻都門學', text: '天子設鴻都門學，專收擅長辭賦書畫的人。士大夫們嗤之以鼻，你卻偷偷去學了書法。', fx: { int: 4, cha: 3 } },
  { id: 'e_maiguan', y: [178, 188], t: '西園賣官', text: '西園明碼標價賣官，連三公都有價錢。你聽著大人們嘆氣：「這天下要亂了。」', fx: { int: 5, fame: 1 } },
  { id: 'e_hj_flee', y: [184, 185], t: '黃巾來了', text: '黃巾軍打到了縣城，全家連夜逃難。你背著弟妹走了三天三夜。', fx: { str: 5, cha: 4 } },
  { id: 'e_hj_wubao', y: [184, 186], t: '守塢堡', text: '黃巾圍了塢堡，連孩子都上了牆。你往下丟石頭，一直丟到手臂抬不起來。', fx: { str: 7, fame: 2 } },
  { id: 'e_qiang', y: [184, 190], states: ['涼州', '司隸', '并州'], t: '羌亂', text: '北宮伯玉、韓遂起兵，羌騎掠過三輔。你在逃難路上學會了騎馬。', fx: { str: 6, cha: 1 } },
  { id: 'e_heishan', y: [185, 197], states: ['冀州', '并州', '司隸'], t: '黑山軍徵糧', text: '山裡的黑山軍下來徵糧。你替家裡跟頭目討價還價，居然只被拿走一半。', fx: { cha: 6 } },
  { id: 'e_yizhou', y: [188, 200], states: ['益州'], t: '東州兵', text: '劉焉入蜀，帶來的東州兵橫行鄉里。你學會了在亂兵面前低頭，也記住了他們的臉。', fx: { str: 3, int: 3 } },
  { id: 'e_luoyang', y: [190, 191], states: ['司隸', '豫州', '兗州'], t: '洛陽大火', text: '董卓焚燒洛陽，驅趕百姓西遷長安。你在流民隊伍裡回頭，看見整座城都在燒。', fx: { str: 4, int: 4 } },
  { id: 'e_changan', y: [192, 195], states: ['司隸', '涼州'], t: '長安之亂', text: '李傕、郭汜在長安城裡互相攻殺，連天子都被劫來劫去。你躲在地窖裡過了一個冬天。', fx: { str: 3, int: 5 } },
  { id: 'e_xuzhou', y: [193, 194], states: ['徐州'], t: '泗水不流', text: '曹操為報父仇攻徐州，所過之處雞犬不留。你躲在死人堆裡，逃過了一劫。', fx: { str: 4, int: 4 }, flag: 'hateCao' },
  { id: 'e_huang', y: [193, 197], t: '人相食', text: '大旱又鬧蝗災，糧價一斛五十萬錢，路邊開始出現餓死的人。你和家人挖野菜度日。', fx: { str: 3, cha: 4 } },
  { id: 'e_jiangdong', y: [195, 200], states: ['揚州'], t: '小霸王渡江', text: '孫策帶著幾千人渡江，所向披靡，江東豪族一個個歸附。少年們都想跟著他。', fx: { str: 5, fame: 2 } },
  { id: 'e_tuntian', y: [196, 206], states: ['豫州', '兗州', '司隸'], t: '許下屯田', text: '曹操在許下屯田，流民分到了田和耕牛。你家總算又有了一口飯吃。', fx: { str: 3, cha: 3 } },
  { id: 'e_xiangyang', y: [192, 207], states: ['荊州'], t: '襄陽學官', text: '劉表在襄陽立學官，四方避亂的學者雲集。你也在學舍裡有了一席之地。', fx: { int: 8 } },
  { id: 'e_jiaozhou', y: [185, 205], states: ['交州'], t: '中原士人南來', text: '中原大亂，許多士人逃到交州，士燮都以禮相待。你跟著他們讀了不少書。', fx: { int: 7, fame: 1 } },
  { id: 'e_wuhuan', y: [195, 207], states: ['幽州', '冀州'], t: '烏桓劫掠', text: '烏桓騎兵南下，擄走了幾千戶人家。你跟著鄉勇追了三天，搶回了幾個孩子。', fx: { str: 6, fame: 2 } },
];

// 成年禮的路線條件
// 少年期卡片數值的倍率（卡上顯示的是乘過之後的值）
export const YOUTH_SCALE = 1.5;

export const RITE = {
  xiaolian: { mix: { int: 0.5, fame: 0.5 }, dc: 16 },
  minStr: 40, // 武將
  minInt: 40, // 隱士
};
