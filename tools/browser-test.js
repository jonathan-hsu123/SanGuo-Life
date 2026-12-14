// 真實瀏覽器端對端測試（Chrome DevTools Protocol，零依賴）。
// 先啟動伺服器：PORT=8765 node tools/serve.js
// 再執行：node tools/browser-test.js "<msedge.exe 或 chrome.exe 路徑>" <截圖輸出資料夾>
import { spawn } from 'node:child_process';
import { writeFile, mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const [browserPath, outDir = '.'] = process.argv.slice(2);
const BASE = 'http://localhost:8765/';
const PORT = 9334;
const sleep = ms => new Promise(r => setTimeout(r, ms));

const profile = await mkdtemp(join(tmpdir(), 'cdp-'));
const proc = spawn(browserPath, ['--headless=new', '--disable-gpu', `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, 'about:blank'], { stdio: 'ignore' });

let ws; let id = 0;
const waiting = new Map();
const send = (method, params = {}) => new Promise((res, rej) => {
  const i = ++id; waiting.set(i, { res, rej });
  ws.send(JSON.stringify({ id: i, method, params }));
});
const js = async expr => {
  const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
  return r.result.value;
};
const shot = async name => {
  const r = await send('Page.captureScreenshot', { format: 'png' });
  await writeFile(join(outDir, name), Buffer.from(r.data, 'base64'));
};
const results = [];
const check = (name, ok, info = '') => { results.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${info ? '  — ' + info : ''}`); };
const clickFirstOpt = () => js(`(() => { const b = [...document.querySelectorAll('#panel .opt')].find(x => !x.disabled); if (!b) return null; const t = b.querySelector('.t').textContent; b.click(); return t; })()`);

try {
  let target;
  for (let i = 0; i < 50 && !target; i++) {
    try { target = (await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json()).find(t => t.type === 'page'); } catch { /* 還沒起來 */ }
    if (!target) await sleep(200);
  }
  ws = new WebSocket(target.webSocketDebuggerUrl);
  const errors = [];
  ws.onmessage = m => {
    const msg = JSON.parse(m.data);
    if (msg.id && waiting.has(msg.id)) { const p = waiting.get(msg.id); waiting.delete(msg.id); msg.error ? p.rej(new Error(msg.error.message)) : p.res(msg.result); }
    if (msg.method === 'Runtime.exceptionThrown') errors.push(msg.params.exceptionDetails.exception?.description || msg.params.exceptionDetails.text);
    if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') errors.push(msg.params.args.map(a => a.value ?? a.description).join(' '));
  };
  await new Promise(r => (ws.onopen = r));
  await send('Page.enable'); await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });

  // 標題畫面
  await send('Page.navigate', { url: BASE });
  await sleep(1200);
  check('標題畫面出現', await js(`document.querySelector('.title-screen h1')?.textContent === '三國人生'`));
  check('手機寬度沒有橫向捲動（標題）', await js('document.documentElement.scrollWidth <= innerWidth'), await js('document.documentElement.scrollWidth + " vs " + innerWidth'));
  await shot('1-title.png');

  // 播放：預設 ×1 會一條一條捲出來，播完才出現抉擇卡；點舞台可跳過
  await send('Page.navigate', { url: BASE + '?seed=5&speed=1' });
  await sleep(1500);
  await clickFirstOpt();
  await js('__ui.flush()');
  await js(`(() => { const rows = document.querySelectorAll('.alloc .row'); for (let i = 0; i < 20; i++) rows[0].querySelectorAll('button')[1].click(); document.querySelector('.alloc .primary').click(); })()`);
  // 用自動選擇跳到成年期，再點一個選項（之後會連續跑好幾年）
  await js(`(() => { let n = 0; while (__eng.S.phase !== 'adult' && n++ < 200) __eng.autoChoice(); while (__eng.S.pending?.type !== 'event' && n++ < 400) __eng.autoChoice(); __ui.flush(); })()`);
  await clickFirstOpt();
  await sleep(300);
  check('播放中先不出現抉擇卡', await js(`__ui.playing() && !document.querySelector('#panel .opt') && !!document.querySelector('#panel .skip')`));
  await sleep(500);
  const midShown = await js(`document.querySelectorAll('#feed .item').length`);
  check('紀錄會逐條出現', midShown > 0, `${midShown} 條 ${await js('JSON.stringify(__ui.state())')} ${await js('document.getElementById("feed").innerHTML.slice(0,200)')}`);
  await js(`document.getElementById('stage').click()`);
  await sleep(200);
  check('點舞台跳過後出現抉擇卡', await js(`!__ui.playing() && !!document.querySelector('#panel .opt')`));
  await js(`document.querySelector('#speed [data-k="2"]').click()`);
  check('速度按鈕可以切換並記住', await js(`document.querySelector('#speed [aria-pressed="true"]')?.textContent === '×2' && localStorage.getItem('sgrpg.speed') === '2'`));
  // 鍵盤：播放中按空白鍵跳過
  await js(`(() => { const o = document.querySelector('#panel .opt'); if (o) o.click(); })()`);
  await sleep(150);
  const wasPlaying = await js(`__ui.playing()`);
  await js(`document.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true }))`);
  await sleep(100);
  check('空白鍵跳過播放', !wasPlaying || await js(`!__ui.playing() && !!document.querySelector('#panel .opt, #panel .alloc, #panel .end')`));
  // 其餘測試用即時速度
  await js(`__ui.setSpeed('0')`);

  // 固定種子開局
  await send('Page.navigate', { url: BASE + '?seed=42' });
  await sleep(1200);
  const who = await js('__eng.S.name + "|" + __eng.S.state + "|" + __eng.S.family');
  await send('Page.navigate', { url: BASE + '?seed=42' });
  await sleep(1200);
  check('種子 42 每次都是同一個人', who === await js('__eng.S.name + "|" + __eng.S.state + "|" + __eng.S.family'), who);
  check('出現天賦三選一', await js(`__eng.S.pending.type === 'talent' && document.querySelectorAll('#panel .opt').length === 3`));
  await clickFirstOpt();
  check('選天賦後進入配點', await js(`__eng.S.pending.type === 'alloc' && !!document.querySelector('.alloc')`));
  check('配點列有數值條與加成', await js(`document.querySelectorAll('.alloc .meter').length === 3 && /加成/.test(document.querySelector('.alloc .mod').textContent)`));
  check('還沒加點時減號不能按', await js(`document.querySelector('.alloc .row .step').disabled`));
  check('配點未滿不能確定', await js(`document.querySelector('.alloc .primary').disabled`));
  check('只能分配武力、智力、魅力三項', await js(`document.querySelectorAll('.alloc .row').length === 3`));
  check('名望只顯示等級、沒有數字', await js(`(() => { const f = document.querySelector('#stats .stat.fame'); return !!f && !/\d/.test(f.textContent); })()`), await js(`document.querySelector('#stats .stat.fame')?.textContent`));
  await js(`[...document.querySelectorAll('.alloc-tools button')].find(b => b.textContent.includes('隨機')).click()`);
  check('隨機分配會一次分完所有點數', await js(`!document.querySelector('.alloc .primary').disabled && document.querySelector('.alloc .left').classList.contains('done')`), await js(`[...document.querySelectorAll('.alloc .add')].map(x => x.textContent).join(' ')`));
  await js(`[...document.querySelectorAll('.alloc-tools button')].find(b => b.textContent.includes('重設')).click()`);
  check('重設後點數歸零', await js(`document.querySelector('.alloc .primary').disabled`));
  await js(`(() => { const rows = document.querySelectorAll('.alloc .row'); for (let i = 0; i < 12; i++) rows[0].querySelectorAll('button')[1].click(); for (let i = 0; i < 8; i++) rows[1].querySelectorAll('button')[1].click(); })()`);
  await sleep(500);
  await shot('2-alloc.png');
  await js(`document.querySelector('.alloc .primary').click()`);
  check('配點後進入少年期', await js(`__eng.S.phase === 'youth' && __eng.S.pending.type === 'youth'`));
  check('手機寬度沒有橫向捲動（遊戲中）', await js('document.documentElement.scrollWidth <= innerWidth'), await js('document.documentElement.scrollWidth + " vs " + innerWidth'));
  await shot('3-youth.png');

  // 點到成年
  let n = 0;
  while ((await js('__eng.S.phase')) === 'youth' && n++ < 20) await clickFirstOpt();
  check('少年期點擊 6 次以內走完', n <= 6, `${n} 次`);
  const phase = await js('__eng.S.phase');
  if (phase === 'adult') {
    const y0 = await js('__eng.S.year');
    let k = 0;
    let noAction = true;
    while ((await js('__eng.S.phase')) === 'adult' && (await js('__eng.S.year')) < y0 + 6 && k++ < 40) {
      if (await js(`__eng.S.pending?.type === 'action'`)) noAction = false;
      await clickFirstOpt();
    }
    check('成年期不再出現定期方針選擇', noAction, `${y0} → ${await js('__eng.S.year')}`);
    check('成年期沒有自動行動、改為逐年刻度', await js(`!__eng.S.log.some(l => l.cls === 'auto') && __eng.S.log.some(l => l.cls === 'tick')`));
    check('沒有自動推進：不點就不動', await (async () => { const y = await js('__eng.S.year'); await sleep(2000); return y === await js('__eng.S.year'); })());
    await shot('5-adult.png');
  }

  // 存檔與讀檔
  const before = await js('JSON.stringify({y: __eng.S.year, st: __eng.S.st, p: __eng.S.pending?.title})');
  check('進度已存進 localStorage', await js(`!!localStorage.getItem('sgrpg.save.v6')`));
  await send('Page.navigate', { url: BASE });
  await sleep(1200);
  await js(`[...document.querySelectorAll('.title-screen .secondary')].find(b => b.textContent.includes('繼續'))?.click()`);
  await sleep(300);
  check('重新整理後可以繼續同一世', before === await js('JSON.stringify({y: __eng.S.year, st: __eng.S.st, p: __eng.S.pending?.title})'), before);

  // 事件卡：玩到出現事件為止
  n = 0;
  while ((await js(`__eng.S.phase === 'adult' && __eng.S.pending?.type !== 'event'`)) && n++ < 60) await clickFirstOpt();
  if (await js(`__eng.S.pending?.type === 'event'`)) {
    check('事件卡帶有類型標籤', await js(`!!document.querySelector('#panel .card .ktag')?.textContent && document.querySelector('#panel .card').className.includes('k-')`), await js(`document.querySelector('#panel .ktag')?.textContent + ' / ' + document.querySelector('#panel .card')?.className`));
    await sleep(400);
    await shot('5b-event.png');
  }
  check('舞台只顯示最近發生的事', await js(`document.querySelectorAll('#feed .item').length < __eng.S.log.length`), await js(`document.querySelectorAll('#feed .item').length + ' / ' + __eng.S.log.length`));
  await js(`document.getElementById('openLog').click()`);
  await sleep(300);
  check('生平抽屜列出完整紀錄', await js(`document.getElementById('drawer').open && document.getElementById('drawer').matches(':modal') && document.querySelectorAll('#log .item').length >= document.querySelectorAll('#feed .item').length`));
  await shot('5c-drawer.png');
  await js(`document.getElementById('closeLog').click()`);
  await sleep(400);
  check('生平抽屜可以關閉', await js(`!document.getElementById('drawer').open`));
  await js(`document.dispatchEvent(new KeyboardEvent('keydown', { key: 'l', bubbles: true }))`);
  await sleep(100);
  check('按 L 開啟生平', await js(`document.getElementById('drawer').open`));
  await js(`document.dispatchEvent(new KeyboardEvent('keydown', { key: 'l', bubbles: true }))`);
  await sleep(400);
  check('再按 L 關閉生平', await js(`!document.getElementById('drawer').open`));
  // 數字鍵選擇選項
  {
    const before = await js(`__eng.S.log.length`);
    const hasOpt = await js(`!!document.querySelector('#panel .opts .opt:not(:disabled)')`);
    const idx = await js(`[...document.querySelectorAll('#panel .opts .opt')].findIndex(b => !b.disabled) + 1`);
    if (hasOpt && idx >= 1 && idx <= 9) {
      await js(`document.dispatchEvent(new KeyboardEvent('keydown', { key: '${idx}', bubbles: true }))`);
      await sleep(150);
      check('數字鍵可以選擇選項', await js(`__eng.S.log.length > ${before}`));
    }
  }

  // 一路玩到結局
  n = 0;
  let lordSeen = false;
  while ((await js('__eng.S.phase')) !== 'end' && n++ < 400) {
    const t = await js('__eng.S.pending?.type');
    if (t === 'lord' && !lordSeen) {
      lordSeen = true;
      check('擇主選項寫明距離、特性與信任', await js(`[...document.querySelectorAll('#panel .opt .d')].every(d => d.textContent.includes('信任'))`), await js(`document.querySelector('#panel .opt .d')?.textContent`));
      await sleep(400);
      await shot('5d-lord.png');
    }
    if (t === 'alloc' || t === 'auto') await js(`__eng.autoChoice()`); else await clickFirstOpt();
  }
  check('人脈很多時也不會溢位', await js(`(() => { const S = __eng.S; for (const n of ['關羽','張飛','趙雲','諸葛亮','龐統','魯肅','周瑜','荀彧','郭嘉','賈詡']) if (!S.friends.includes(n)) { S.friends.push(n); S.rel[n] = '知交'; S.bond[n] = 60; } window.__ui.flush(); const fr = document.getElementById('friends'); return document.documentElement.scrollWidth <= innerWidth && fr.getBoundingClientRect().right <= innerWidth + 1; })()`), await js(`document.documentElement.scrollWidth + ' vs ' + innerWidth`));
  await shot('5e-friends.png');
  check('人脈最多先顯示 6 位，其餘收在＋N', await js(`document.querySelectorAll('#friends .chip:not(.more)').length === Math.min(6, __eng.S.friends.length) && (__eng.S.friends.length <= 6) === !document.querySelector('#friends .more')`), await js(`[...document.querySelectorAll('#friends .chip')].map(c => c.textContent).join('、')`));
  if (await js(`!!document.querySelector('#friends .more')`)) {
    await js(`document.querySelector('#friends .more').click()`);
    check('展開後列出全部人脈且不溢位', await js(`document.querySelectorAll('#friends .chip:not(.more)').length === __eng.S.friends.length && document.documentElement.scrollWidth <= innerWidth`));
    await shot('5f-friends-open.png');
    await js(`document.querySelector('#friends .more').click()`);
  }
  check('玩到結局', await js(`__eng.S.phase === 'end' && !!document.querySelector('.end h1')`), await js(`document.querySelector('.end h1')?.textContent + '・' + document.querySelector('.end .score')?.textContent`));
  check('結局畫面顯示最後的時光', await js(`document.querySelectorAll('.end .last .item').length > 0`), await js(`[...document.querySelectorAll('.end .last .item')].slice(-2).map(x => x.textContent).join(' / ')`));
  check('結局後清除存檔、寫入往世', await js(`!localStorage.getItem('sgrpg.save.v6') && JSON.parse(localStorage.getItem('sgrpg.history.v1')).length >= 1`));
  await js(`document.getElementById('stage').scrollTop = 0`);
  await shot('6-end.png');

  // 君主期：種子 8 用自動選擇會自立
  await send('Page.navigate', { url: BASE + '?seed=8' });
  await sleep(1200);
  n = 0;
  while ((await js(`!__eng.S.king && __eng.S.phase !== 'end'`)) && n++ < 3000) await js('__eng.autoChoice()');
  check('進入君主期', await js(`__eng.S.phase === 'king'`), await js(`__eng.S.king?.scen`));
  if (await js(`__eng.S.phase === 'king'`)) {
    check('君主期顯示天下地圖（13 州、37 城）', await js(`document.querySelectorAll('#panel .map .cell').length === 13 && document.querySelectorAll('#panel .map .city').length === 37 && document.querySelectorAll('#panel .city.mine').length >= 1`));
    check('君主期畫面沒有橫向捲動', await js('document.documentElement.scrollWidth <= innerWidth'), await js('document.documentElement.scrollWidth + " vs " + innerWidth'));
    check('君主期決策卡有征伐選項與成功率', await js(`__eng.S.pending?.type !== 'king' || [...document.querySelectorAll('#panel .opt')].some(b => b.textContent.includes('征伐') && b.querySelector('.pct'))`));
    await sleep(400);
    await shot('7-king.png');
    // 深色模式與寬螢幕版面
    await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'dark' }] });
    await sleep(900);
    check('深色模式換了底色', await js(`getComputedStyle(document.body).backgroundColor !== 'rgb(243, 237, 225)'`), await js(`getComputedStyle(document.body).backgroundColor`));
    await shot('7b-king-dark.png');
    await send('Emulation.setDeviceMetricsOverride', { width: 1366, height: 860, deviceScaleFactor: 1, mobile: false });
    await sleep(900);
    check('寬螢幕是左右兩欄', await js(`document.getElementById('stage').getBoundingClientRect().left >= document.getElementById('hud').getBoundingClientRect().right - 1`));
    check('寬螢幕沒有橫向捲動', await js('document.documentElement.scrollWidth <= innerWidth'));
    await shot('7c-king-desktop-dark.png');
    await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }] });
    await sleep(900);
    await shot('7d-king-desktop.png');
    await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
    await sleep(900);
    n = 0;
    while ((await js(`__eng.S.phase`)) === 'king' && n++ < 300) await clickFirstOpt();
    check('君主期能玩到結局', await js(`__eng.S.phase === 'end' && document.querySelector('.end dl').textContent.includes('版圖')`), await js(`document.querySelector('.end h1')?.textContent`));
    await shot('8-king-end.png');
  }

  // 自訂姓名
  await send('Page.navigate', { url: BASE });
  await sleep(1200);
  await js(`[...document.querySelectorAll('.title-screen .primary')].find(b => b.textContent.includes('開始新的一生')).click()`);
  await sleep(200);
  check('開新局先進入取名畫面', await js(`!!document.getElementById('nameS') && !!document.getElementById('nameG')`));
  const setName = (a, b) => js(`(() => { const s = document.getElementById('nameS'), g = document.getElementById('nameG'); s.value = '${a}'; g.value = '${b}'; s.dispatchEvent(new Event('input')); return document.querySelector('.nerr').textContent; })()`);
  check('不能和史書人物同名', /史書/.test(await setName('曹', '操')) && await js(`document.querySelector('.naming .primary').disabled`));
  check('只能用漢字', /漢字/.test(await setName('Ab', '雲')));
  await js(`document.querySelector('.nrow .secondary').click()`);
  check('骰子會給一個可用的名字', await js(`!document.querySelector('.naming .primary').disabled && !!document.getElementById('nameS').value`));
  await setName('諸葛', '孤城');
  check('出生年有七個年份加隨機，預設 165', await js(`document.querySelectorAll('.born input').length === 8 && document.querySelector('.born input:checked').value === '165'`));
  await js(`(() => { const i = document.querySelector('.born input[value="180"]'); i.click(); })()`);
  check('選出生年會顯示那個年代', await js(`document.querySelector('.born-note').textContent.includes('光和三年')`));
  check('取名畫面不必捲動', await js(`(() => { const s = document.getElementById('stage'); return s.scrollHeight <= s.clientHeight + 1; })()`), await js(`(() => { const s = document.getElementById('stage'); return s.scrollHeight + ' vs ' + s.clientHeight + ' doc ' + document.documentElement.scrollHeight; })()`));
  await shot('0-naming.png');
  await js(`document.querySelector('.naming .primary').click()`);
  await sleep(300);
  check('用自訂的名字開局', await js(`__eng.S.name === '諸葛孤城' && document.getElementById('seal').textContent === '諸'`), await js(`__eng.S.name`));
  check('依選的年份出生', await js(`__eng.S.year === 180 && __eng.S.born === 180`), await js(`__eng.S.year`));
  check('記住上次選的出生年', await js(`localStorage.getItem('sgrpg.born') === '180'`));
  check('記住上次取的名字', await js(`localStorage.getItem('sgrpg.lastName') === JSON.stringify(['諸葛', '孤城'])`));

  // 儲存空間被封鎖時仍能遊玩
  await send('Page.addScriptToEvaluateOnNewDocument', { source: `Object.defineProperty(window, 'localStorage', { get() { throw new Error('blocked'); } });` });
  await send('Page.navigate', { url: BASE + '?seed=7' });
  await sleep(1200);
  await clickFirstOpt();
  check('localStorage 被封鎖時仍能遊玩', await js(`__eng.S.pending.type === 'alloc'`));

  check('沒有未捕捉的錯誤', errors.length === 0, errors.slice(0, 3).join(' | '));
} catch (err) {
  console.error(err);
  results.push(false);
} finally {
  proc.kill();
  const fails = results.filter(x => !x).length;
  console.log(`\n${results.length - fails}/${results.length} 通過`);
  process.exit(fails ? 1 : 0);
}
