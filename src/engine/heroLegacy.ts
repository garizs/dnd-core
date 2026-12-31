import type { ActiveEffect } from "../mechanic.js";

type Previous = readonly ActiveEffect[];

// Только при переходе описи v1. Повторный источник с тем же ключом не удваивал
// максимум (PHB RU, с. 205). Вытягивание жизни не возвращает уже потерянное.
function boost(list: Previous, who: string) {
  const rows = new Map<string, number>();
  for (const e of list) if (e.on === who) for (const m of e.mods) {
    if (!("stat" in m) || m.stat !== "hpMax" || !m.flat) continue;
    const key = m.flat < 0 ? e.uid : e.key;
    if (m.flat < 0 || (rows.get(key) ?? 0) < m.flat) rows.set(key, m.flat);
  }
  const values = [...rows.values()];
  return { max: values.reduce((n, v) => n + v, 0), gain: values.reduce((n, v) => n + Math.max(v, 0), 0) };
}
export function shiftedHealth<T extends { current: number; max?: number; temp?: number }>(before: Previous, after: Previous, who: string, hp: T): T {
  const from = boost(before, who), to = boost(after, who);
  const max = hp.max === undefined ? undefined : Math.max(1, hp.max - from.max + to.max);
  const current = Math.min(max ?? Infinity, Math.max(0, hp.current + to.gain - from.gain));
  const lost = hp.temp && before.some(e => e.on === who && e.chosen?.temp === e.uid && !after.some(n => n.uid === e.uid));
  return { ...hp, current, ...(max !== undefined && { max }), ...(lost && { temp: 0 }) };
}
