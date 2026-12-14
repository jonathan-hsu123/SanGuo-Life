// 成年期事件・官階里程碑。格式見 index.js。
// 官階里程碑：升到某一階後觸發（when: S.rank === n）。

export const RANK = [
  // ── 武將 ──
  { id: 'r_wj1', title: '初領一軍', routes: ['wujiang'], w: 6, when: S => S.rank === 1,
    text: '你第一次獨自統領一軍。帳下的老兵們都在看你這個新校尉有幾斤幾兩。',
    choices: [
      { t: '身先士卒', check: { mix: { str: 1 }, dc: 14 },
        ok: { text: '你第一個衝上城頭，老兵們從此服了你。', fx: { merit: 6, cha: 2 } },
        fail: { text: '你衝得太前，被流矢所傷。', wound: true } },
      { t: '嚴明軍紀', check: { mix: { cha: 0.5, int: 0.5 }, dc: 13 },
        ok: { text: '你斬了一個違令的老兵，全軍肅然。', fx: { merit: 5, trust: 4 } },
        fail: { text: '老兵們陽奉陰違。', fx: { merit: -2 } } },
    ] },
  { id: 'r_wj3', title: '開府建牙', routes: ['wujiang'], w: 6, when: S => S.rank === 3,
    text: '你拜為將軍，可以開府建牙，自己任命部將了。',
    choices: [
      { t: '招攬當地名將', check: { mix: { fame: 0.5, cha: 0.5 }, dc: 15 },
        ok: { text: '{friend}應你之召，成了你的部將。', friend: 'local', rel: '部將', fx: { merit: 6 } },
        fail: { text: '名將們觀望不前。' } },
      { t: '提拔老部下', out: { text: '你把跟著你出生入死的老兵都提拔起來，軍心大振。', fx: { merit: 8, cha: 2 } } },
    ] },
  { id: 'r_wj2', title: '獨當一面', routes: ['wujiang'], w: 6, when: S => S.rank === 2,
    text: '你第一次被授予一支獨立的軍隊，帳下有數千兵馬。',
    choices: [
      { t: '嚴明軍紀', out: { text: '你定下軍規十七條，部下令行禁止。', fx: { merit: 5, str: 1 } } },
      { t: '恩結士卒', out: { text: '你與士卒同甘共苦，人人願為你效死。', fx: { merit: 4, cha: 2 } } },
    ] },
  { id: 'r_wj4', title: '位極人臣', routes: ['wujiang'], w: 6, when: S => S.rank === 4,
    text: '你成了天下兵馬的統帥，諸將見你都要下拜。',
    choices: [
      { t: '謙恭下士', out: { text: '你待人一如往昔，天下都稱你為長者。', fx: { fame: 6 } } },
      { t: '威嚴治軍', out: { text: '你恩威並施，三軍肅然。', fx: { merit: 8 } } },
    ] },

  // ── 文官 ──
  { id: 'r_wg2', title: '郡中三害', routes: ['wenguan'], w: 6, when: S => S.rank === 2,
    text: '你到任太守，發現郡中有三害：豪強兼併、山賊劫掠、屬吏貪腐。你只能先除一害。',
    choices: [
      { t: '打擊豪強', check: { mix: { int: 0.5, fame: 0.5 }, dc: 15 },
        ok: { text: '你抄了幾家豪強，把田地分給流民。百姓歡聲雷動。', fx: { fame: 6, merit: 6 } },
        fail: { text: '豪強聯合起來告你的狀。', fx: { trust: -8 } } },
      { t: '剿滅山賊', check: { mix: { str: 0.5, int: 0.5 }, dc: 14 },
        ok: { text: '你親自帶兵剿匪，郡中道路從此暢通。', fx: { merit: 10 } },
        fail: { text: '山賊遁入深山，你無功而返。', fx: { merit: -2 } } },
      { t: '整肅吏治', check: { mix: { int: 1 }, dc: 14 },
        ok: { text: '你罷黜了一批貪官，政令從此暢通無阻。', fx: { merit: 8, trust: 4 } },
        fail: { text: '貪吏們抱成一團，處處給你使絆子。', fx: { merit: -3 } } },
    ] },
  { id: 'r_wg3', title: '一州之主', routes: ['wenguan'], w: 6, when: S => S.rank === 3,
    text: '你成了一州長官，州中郡守都是你的下屬。有人勸你趁機擴充州兵。',
    choices: [
      { t: '擴充州兵', out: { text: '你招募了上萬州兵。朝廷那邊開始有人說閒話了。', fx: { merit: 15, trust: -8 } } },
      { t: '安民為先', out: { text: '你輕徭薄賦，州中百姓安居樂業。', fx: { fame: 8, merit: 5 } } },
    ] },
  { id: 'r_wg1', title: '初任縣令', routes: ['wenguan'], w: 6, when: S => S.rank === 1,
    text: '你第一次當上了一縣之長，衙門前擠滿了來告狀的百姓。',
    choices: [
      { t: '先審積案', out: { text: '你一口氣審完積案，百姓稱你為神明。', fx: { merit: 5, fame: 2 } } },
      { t: '先拜訪鄉紳', out: { text: '你先打好關係，往後施政順利多了。', fx: { merit: 3, cha: 2 } } },
    ] },
  { id: 'r_wg4', title: '位列三公', routes: ['wenguan'], w: 6, when: S => S.rank === 4,
    text: '你位列三公，總領朝政。',
    choices: [
      { t: '整頓吏治', out: { text: '你罷黜了一批貪官，朝野為之一清。', fx: { merit: 8, fame: 3 } } },
      { t: '休養生息', out: { text: '你輕徭薄賦，百姓安居樂業。', fx: { fame: 6 } } },
    ] },

  // ── 賊寇 ──
  { id: 'r_zk2', title: '排座次', routes: ['zeikou'], w: 6, when: S => S.rank === 2,
    text: '山寨越來越大，頭領們為了座次吵個不停。',
    choices: [
      { t: '論功排座', check: { mix: { int: 0.5, cha: 0.5 }, dc: 14 },
        ok: { text: '你排得公平，人人心服。', fx: { merit: 8 } },
        fail: { text: '有人不服，帶著人馬下山了。', fx: { merit: -6 } } },
      { t: '比武定座', check: { mix: { str: 1 }, dc: 14 },
        ok: { text: '你親自下場打服了所有人，穩坐頭把交椅。', fx: { merit: 6, fame: 2 } },
        fail: { text: '你輸了一場，威信大減。', fx: { merit: -4 } } },
    ] },
  { id: 'r_zk3', title: '打出旗號', routes: ['zeikou'], w: 6, when: S => S.rank === 3,
    text: '你的人馬已經數以萬計，需要一面旗號。',
    choices: [
      { t: '替天行道', out: { text: '你打出「替天行道」的大旗，百姓簞食壺漿來迎。', fx: { fame: 10, merit: 4 } } },
      { t: '黃天當立', out: { text: '你重舉黃巾大旗，太平道殘部紛紛來投。', fx: { merit: 14, fame: -4 } } },
      { t: '不立旗號', out: { text: '你不想太招搖。', fx: { int: 2 } } },
    ] },
  { id: 'r_zk1', title: '當上頭目', routes: ['zeikou'], w: 6, when: S => S.rank === 1,
    text: '大當家讓你帶一隊人馬，你成了頭目。',
    choices: [
      { t: '立威', out: { text: '你打服了隊裡最刺頭的人，從此沒人敢不聽。', fx: { merit: 4, str: 1 } } },
      { t: '收心', out: { text: '你跟弟兄們稱兄道弟，大家都服你。', fx: { merit: 3, cha: 2 } } },
    ] },
  { id: 'r_zk4', title: '一方賊王', routes: ['zeikou'], w: 6, when: S => S.rank === 4,
    text: '方圓數百里的山寨都奉你為王，連官府都不敢招惹你。',
    choices: [
      { t: '替天行道', out: { text: '你立下「不擾百姓」的規矩，百姓反而擁護你。', fx: { fame: 6 } } },
      { t: '橫行霸道', out: { text: '你四處劫掠，聲勢更大，卻也更招人恨。', fx: { merit: 10, fame: -4 } } },
    ] },

  // ── 隱士 ──
  { id: 'r_ys2', title: '名士來訪', routes: ['yinshi'], w: 6, when: S => S.rank === 2,
    text: '你的名聲傳開了，{state}的名士們相約來訪。',
    choices: [
      { t: '清談一夜', check: { mix: { int: 1 }, dc: 14 },
        ok: { text: '你們從經學談到天下大勢，{friend}與你引為知己。', friend: 'local', fx: { fame: 5 } },
        fail: { text: '你說得太多，被人覺得淺薄。', fx: { fame: -2 } } },
      { t: '閉門不見', out: { text: '你越是不見，他們越覺得你高深莫測。', fx: { fame: 4 } } },
    ] },
  { id: 'r_ys3', title: '天下名士榜', routes: ['yinshi'], w: 6, when: S => S.rank === 3,
    text: '有人編了一份天下名士榜，你的名字赫然在列。各路諸侯開始派人打探你的消息。',
    choices: [
      { t: '待價而沽', out: { text: '你靜待真正的明主出現。', fx: { fame: 6 } } },
      { t: '公開評點諸侯', check: { mix: { int: 1 }, dc: 16 },
        ok: { text: '你的評點字字中的，天下人都在傳抄。', fx: { fame: 10, merit: 8 } },
        fail: { text: '你得罪了好幾位諸侯。', fx: { fame: 2 }, flag: 'offended' } },
    ] },
  { id: 'r_ys1', title: '小有名氣', routes: ['yinshi'], w: 6, when: S => S.rank === 1,
    text: '鄉里開始有人登門向你請教學問了。',
    choices: [
      { t: '有教無類', out: { text: '你來者不拒，名聲慢慢傳開。', fx: { fame: 3, merit: 3 } } },
      { t: '閉門讀書', out: { text: '你謝絕來客，專心讀書。', fx: { int: 3 } } },
    ] },
  { id: 'r_ys4', title: '臥龍', routes: ['yinshi'], w: 6, when: S => S.rank === 4,
    text: '天下人把你和臥龍、鳳雛並稱，說：「得一可安天下。」',
    choices: [
      { t: '待價而沽', out: { text: '諸侯們爭相派人來請，你一一婉拒。', fx: { fame: 6 } } },
      { t: '著書傳世', out: { text: '你把一生所學寫成書，流傳千古。', fx: { int: 4, fame: 3 } } },
    ] },
];
