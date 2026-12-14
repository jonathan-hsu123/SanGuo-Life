// 成年期事件：依種類分檔，這裡合在一起。
//
// 事件格式：
//   { id, title, text, choices,
//     year?: 該年固定發生（時局）, y?: [起, 迄] 年份範圍, age?: [起, 迄] 年齡範圍,
//     states?: 限定州, routes?: 限定路線, family?: 限定家世, life?: 人生大事, person?: 標籤上的人名,
//     when?(S), w?: 權重（預設 1）, rep?: 幾年後可再發生（否則一生一次）, humble?: 一方之主不會遇到 }
// 種類（決定抽中權重，見 engine.js 的 eventKind）：year → 時局、person → 人物、family / life → 家世、
// states → 地域、routes → 路線、其他 → 通用。
//
// 選項格式：
//   { t: 標題, desc?: 說明, when?(S), check?: { mix: {str:1}, dc: 數字或 (S)=>數字 },
//     ok / fail / crit / fumble / out: 結果 }
// 沒有 check 的選項用 out。crit（擲 20）、fumble（擲 1）沒寫時分別沿用 ok、fail。
//
// 結果格式：
//   { text, fx: {數值: 增減}, flag, wound, friend: 'local' | 名字, rel: 關係, friends: { 名字: 關係 },
//     route: [路線, 官階], needLord, leaveLord, move, kill: 死因, rise: 種類, heal: 治好舊傷, bond: 親疏增減 }
// 文字可用 {lord}（主公）、{friend}（剛結交的人）、{oldfriend}（舊識）、{teacher}（恩師）、{state}（所在州）、
// {person}（pickFriend 挑的人）。

import { NEWS } from './news.js';
import { PERSON } from './person.js';
import { FAMILY } from './family.js';
import { REGION } from './region.js';
import { ROUTE } from './route.js';
import { GENERIC } from './generic.js';
import { RANK } from './rank.js';

export const EVENTS = [...NEWS, ...PERSON, ...FAMILY, ...REGION, ...ROUTE, ...GENERIC, ...RANK];
