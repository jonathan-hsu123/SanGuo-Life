# 三國人生（原型 v0.9）

依照 [../設計文件.md](../設計文件.md) 做的可玩版本：開局、少年期、成年禮、成年期、君主期。

## 怎麼玩

```bash
cd game
npm run serve        # 開啟 http://localhost:8080
```

- `?seed=42`：用固定種子開局，可以重玩同一生
- `?auto=1`：自動遊玩（`?auto=100` 可以調整每步毫秒數）
- `?speed=0`：紀錄不逐條播放（1、2、4 是播放速度；畫面底部的「速度」按鈕也能切換）

成年期一年一回合，沒有自動行動：時間會一年一年播過去，遇到事件、擇主、自立才停下來讓你選，數值只因你的抉擇而變。投靠哪個勢力、相隔多遠會影響信任與功業；人脈要常聯絡，否則會疏遠。自立後進入君主期：依自立年份套用劇本，一年一回合征伐相鄰的城，目標一統 37 座大城。事件以人物、家世、地域、路線等專屬事件為主，卡片左上角的色標標明類型。畫面只顯示上次抉擇後發生的事，完整紀錄在底部「生平」。

需要 Node 20 以上，沒有任何套件要安裝。

## 指令

```bash
npm test                         # 單元測試（31 項）
node tools/sim.js 3000 random    # 平衡模擬：隨機選擇
node tools/sim.js 3000 best      # 平衡模擬：總是選成功率最高的
# 瀏覽器端對端測試（先在另一個終端機執行 PORT=8765 node tools/serve.js）
node tools/browser-test.js "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe" <截圖資料夾>
```

## 檔案

```
game/
├── web/                     瀏覽器載入的所有東西
│   ├── index.html
│   ├── style.css
│   └── src/
│       ├── engine.js        遊戲引擎（不碰 DOM，Node 也能跑）
│       ├── rng.js           可存檔的種子隨機數
│       ├── king.js          君主期規則（攻伐、AI、事件）
│       ├── ui.js            介面
│       └── data/
│           ├── world.js     家世、天賦、州、相鄰、勢力、朝廷、姓名、郡
│           ├── people.js    名人表（籍貫、生卒、部將專長；一人一行）
│           ├── youth.js     少年期：成長卡、奇遇、成年禮條件
│           ├── adult.js     成年期規則：路線、行動卡、官銜、自立條件
│           ├── events/      成年期事件，依種類分檔
│           │   ├── index.js   合併所有事件；事件格式說明
│           │   ├── cond.js    事件條件共用的小函式（knows、isServant…）
│           │   ├── news.js    時局（year：那一年固定發生）
│           │   ├── person.js  人物（要認識那個人）、人脈維繫
│           │   ├── family.js  家世、人生大事（娶親、生子）
│           │   ├── region.js  地域（每州）
│           │   ├── route.js   路線（武將、文官、賊寇、隱士）
│           │   ├── generic.js 通用
│           │   └── rank.js    官階里程碑
│           ├── king.js      君主期：劇本（190～220）、地圖、大城、稱號
│           └── king_events.js 君主期事件
├── test/engine.test.js
└── tools/
    ├── serve.js             本機伺服器
    ├── sim.js               平衡模擬
    └── browser-test.js      真實瀏覽器測試
```

## 加內容

內容都是資料，不用改引擎：

- **少年期卡片**：在 `youth.js` 的 `CARDS` 加一筆。加上 `family` 就變成某家世專屬。
- **奇遇**：在 `QIYU` 加一筆，指定 `states`（州）和 `nodes`（節點）；只在某幾年發生的加上 `y: [起, 迄]`。
- **時代卡**：在 `ERA` 加一筆，指定 `y: [起, 迄]`（那幾年），可加 `states`。不同出生年的人少年期會遇到不同的時代卡。
- **成年期事件**：依種類加進 `events/` 裡對應的檔案（時局 `news.js`、人物 `person.js`、地域 `region.js`……），格式見 `events/index.js`。
- **名人**：在 `people.js` 的 `ROSTER` 對應的州加一行「名字 生年-卒年 專長」，例如 `'諸葛亮 181-234 智3'`。生死追蹤、隨機結交、君主期招募都會自動套用。
- **君主期事件**：加進 `king_events.js`。
- **家世、天賦、勢力、出生年**：在 `world.js` 對應的陣列加一筆。天賦可用的效果欄位列在 `TALENTS` 上方的註解。

加完跑一次 `npm test` 和 `node tools/sim.js`，確認新內容會出現、平衡沒有跑掉。

## 線上版

推上 GitHub 的 `main` 分支後，`.github/workflows/pages.yml` 會先跑 `npm test`，通過了才把 `web/` 發佈到 GitHub Pages（網址是 `https://<帳號>.github.io/<repo 名稱>/`）。第一次要在 repo 的 Settings → Pages → Source 選「GitHub Actions」。
