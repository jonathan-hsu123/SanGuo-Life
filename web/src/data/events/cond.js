import { isRulerNow } from '../world.js';
export { isRulerNow };

export const close = (S, n) => (S.bond?.[n] ?? 60) >= 30;
export const knows = (S, name) => S.friends.includes(name) && close(S, name);
export const isServant = S => S.route === 'wujiang' || S.route === 'wenguan';
export const lordIs = (S, ...names) => isServant(S) && names.includes(S.lordName);
export const fading = (S, lo, hi) => S.friends.filter(n => (S.bond?.[n] ?? 60) >= lo && (S.bond?.[n] ?? 60) < hi)
  .sort((a, b) => S.bond[a] - S.bond[b])[0];
export const mortalTeacher = S => S.friends.some(n => S.rel[n] === '恩師' && close(S, n) && !isRulerNow(S, n));
