// TCE RU, с. 73, 75. Сосуд остаётся на поле, а обитатели уходят на другой план.
import type { ActiveEffect, Imposed, Placed } from "../mechanic.js";

const key = "genie-genies-vessel", art = "feature:" + key;
export const refuge = {
  item: "vessel", key, card: key + "#1", wrath: key + "#2", home: "Сосуд гения", welcome: "Спасительный сосуд",
  enter: "Войти в сосуд", exit: "Выйти из сосуда", open: "Открыть сосуд", missing: "Сосуд утерян",
} as const;
const interiors = new Map<string, typeof refuge>([[refuge.card, refuge], [refuge.key, refuge]]);
export const interiorOf = (rule?: string) => rule ? interiors.get(rule) : undefined;
export const refugeId = (e: Pick<ActiveEffect, "key" | "chosen">) => interiorOf(e.key) ? e.chosen?.refuge : undefined;

/** PHB RU, с. 189. Раунд длится шесть секунд. Для отдыха должно хватать оставшегося времени. */
export const canRestInside = (terms: Placed["respite"], left: number) =>
  terms && left * 6 >= terms.minutes * 60 ? terms : undefined;
