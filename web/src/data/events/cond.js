// 事件條件共用的小函式。
import { isRulerNow } from '../world.js';
export { isRulerNow };

// 認識而且還常聯絡（疏遠的人不算）
export const close = (S, n) => (S.bond?.[n] ?? 60) >= 30;
export const knows = (S, name) => S.friends.includes(name) && close(S, name);
// 在某人麾下當官（武將、文官）
export const isServant = S => S.route === 'wujiang' || S.route === 'wenguan';
export const lordIs = (S, ...names) => isServant(S) && names.includes(S.lordName);
// 最該聯絡的人：親疏落在 [lo, hi) 之間、最疏的那位
export const fading = (S, lo, hi) => S.friends.filter(n => (S.bond?.[n] ?? 60) >= lo && (S.bond?.[n] ?? 60) < hi)
  .sort((a, b) => S.bond[a] - S.bond[b])[0];
// 恩師病逝：一方之主的恩師照史實的時間退場，不在這裡死
export const mortalTeacher = S => S.friends.some(n => S.rel[n] === '恩師' && close(S, n) && !isRulerNow(S, n));
