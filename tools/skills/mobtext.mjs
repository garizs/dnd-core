// Полный текст умения существа из его карточки.
import { creatureCards } from "../../dist/data/creatureCards.js";
const norm = s => s.replace(/[\u00a0\u202f]/g, " ").toLowerCase().replace(/ё/g, "е");
export const textOf = (name, id) => {
  const card = creatureCards[id]?.text; if (!card) return "";
  const ls = card.split("\n"), base = norm(name.replace(/ \(.*|: .*/, ""));
  let k = ls.findIndex(l => norm(l).startsWith(base + ".") || norm(l).startsWith(base + " (")); if (k < 0) k = ls.findIndex(l => norm(l).includes(base)); if (k < 0) return "";
  let r = ls[k]; for (let j = k + 1; j < ls.length && j < k + 14 && !/^(Действия|Реакции|Легендарные действия)$|^[А-ЯЁ][^.:«]{2,60}\. /.test(ls[j]); j++) r += "\n" + ls[j];
  return r;
};
/** Все числа текста: кости, сложности, попадание, футы. */
export const numbersOf = t => [...t.replace(/[\u00a0\u202f]/g, " ").matchAll(/(\d+)к(\d+)(?:\s*([+−–-])\s*(\d+))?|Сл\.?\s*(?:высвобождения\s*)?(\d+)|\+(\d+) к попаданию|(\d+)(?:\/(\d+))?[ -]*(?:фт|фут)/g)].map(m => m[0].replace(/\s+/g, " "));
