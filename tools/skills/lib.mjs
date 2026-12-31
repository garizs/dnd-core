// Список всех записей: имя, файл, полный текст умения и разбор его частей. Тексты берутся из данных листа и карточек существ на месте, в этот список они не записаны.
import { readFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { textOf } from "./mobtext.mjs";
export const root = fileURLToPath(new URL("../../../", import.meta.url)), src = root + "dnd-core/src/skills/", here = root + "dnd-core/tools/skills/";
const read = f => JSON.parse(readFileSync(f, "utf8")), gen = f => {
  const p = root + "dnd-sheet/src/data/gen/" + f + ".json"; if (!existsSync(p)) { console.log("Нет данных листа. Выполни: npm run data в dnd-sheet"); process.exit(1); } return Object.values(read(p)); };
/** Разбор умений лежит только в общем рабочем репозитории, в публичном его нет. Бою хватает записей и данных листа. */
export const analysed = existsSync(root + "run/mechanics");
const rows = f => !analysed ? [] : readFileSync(root + "run/mechanics/" + f + ".jsonl", "utf8").trim().split("\n").map(l => JSON.parse(l));
export const records = read(here + "records.json");
export const explained = read(here + "explained.json");
const plain = d => [d ?? []].flat().map(x => typeof x === "string" ? x : JSON.stringify(x)).join("\n");
const heroes = new Map([...gen("features").map(f => [f.id, f]), ...gen("traits").map(f => ["trait:" + f.id, f]), ...gen("feats").map(f => ["feat:" + f.id, f])]);
const spells = new Map(gen("spells").map(s => [s.id, s])), abilities = new Map(rows("abilities").map(x => [x.id, x])), spellRows = new Map(rows("spells").map(x => [x.id, x])), mobRows = rows("mobs");
for (const r of records) {
  if (r.file.startsWith("mobs/")) {
    const kind = r.file === "mobs/acts" ? "действие:" : "особенность:"; r.rows = r.titles.flatMap(t => mobRows.filter(x => x.id === kind + t)); r.parts = r.rows.flatMap(x => x.parts); r.title = r.titles[0];
    r.texts = r.who.map(id => [id, r.titles.map(t => textOf(t, id)).find(Boolean) ?? ""]); r.text = r.texts.map(x => x[1]).join("\n");
  } else if (r.file.startsWith("spells/")) {
    const s = spells.get(r.key), a = spellRows.get(r.key); r.title = s?.name ?? r.key; r.parts = a?.parts ?? []; r.note = a?.note;
    r.text = s ? `время: ${s.cast}; дистанция: ${s.range}; длится: ${s.dur}${s.conc ? ", концентрация" : ""}\n${plain(s.desc)}${s.higher?.length ? "\nНа большем уровне: " + plain(s.higher).replace(/\n/g, " ") : ""}` : "";
  } else { const a = abilities.get(r.key), f = heroes.get(r.key); r.title = a?.name ?? r.key; r.where = a?.where; r.parts = a?.parts ?? []; r.note = a?.note; r.text = plain(f?.desc); }
}
/** Готова ли запись: у умения и заклинания есть части, у моба описаны все существа. */
export const undone = (r, v) => !v || (r.maker === "mobText" ? v.use !== "text" || r.who.some(id => !v.variants.some(x => x.of.some(c => c.id === id))) : r.maker === "mobSkill" ? r.who.some(id => !v.variants.some(x => x.parts.length && x.of.some(c => c.id === id))) : (r.maker === "skill" || r.maker === "spell") && !v.parts.length);
