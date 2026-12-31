// Тексты карточек SRD: src/data/creatureCards.ts. Здесь они лежат один раз, числа из них достаёт tools/creatures.mjs.
//   node tools/srd/cards.mjs --unpack [папка]  разложить на monsters.ts, localized.ts и russian.ts для generate.py, translate.py и audit_bestiary.py
//   node tools/srd/cards.mjs --pack [папка]    собрать обратно. После этого npm run build и node tools/creatures.mjs
// Папка по умолчанию — work/srd рядом с репозиторием, туда же пишет generate.py.
import fs from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { blockOf } from "./block.mjs";

const [, , mode, folder = fileURLToPath(new URL("../../../work/srd", import.meta.url))] = process.argv, out = new URL("../../src/data/creatureCards.ts", import.meta.url);
const row = (key, value) => `  ${JSON.stringify(key)}: ${JSON.stringify(value)},`;
if (mode === "--pack") {
  const from = name => import(pathToFileURL(join(resolve(folder), name)));
  const { monsters } = await from("monsters.ts"), { russianCards } = await from("localized.ts"), { monsterTypes, monsterAliases, legacyRussianAttackNames } = await from("russian.ts");
  const cards = monsters.map(m => row(m.id, { english: m.name, page: m.page, attacks: m.attacks.map(({ name }, i) => [name, russianCards[m.id].attacks[i], ...(legacyRussianAttackNames[m.id]?.[i] ? [legacyRussianAttackNames[m.id][i]] : [])]),
    ...(monsterAliases[m.name] ? { aliases: monsterAliases[m.name] } : {}), text: russianCards[m.id].text, source: m.text }));
  fs.writeFileSync(out, `// Собрано tools/srd/cards.mjs. Чисел отдельно здесь нет: они в creatures.ts и достаются из этих же текстов.
// This work includes material taken from the System Reference Document 5.1 (“SRD 5.1”) by Wizards of the Coast LLC and available at https://dnd.wizards.com/resources/systems-reference-document. The SRD 5.1 is licensed under the Creative Commons Attribution 4.0 International License available at https://creativecommons.org/licenses/by/4.0/legalcode.
// Russian translation adapted from © 2026 Petr Radilov (OmnisGM), https://rules.omnisgm.com, CC BY 4.0.
// Changes: selected monster blocks, normalized structure, typography and terminology and corrected the translation against the SRD 5.1.
// https://media.dndbeyond.com/compendium-images/srd/5.1/SRD_CC_v5.1.pdf

export interface CreatureCard {
  /** Название в книге. Русское — первая строка text, оно же имя записи в creatures.ts. */ english: string;
  page: number;
  /** Удары по порядку блока: имя в книге, по-русски и прежнее русское, под которым удар лежит в старых кампаниях. */ attacks: readonly (readonly [string, string, string?])[];
  /** Другие русские названия, только для поиска. */ aliases?: readonly string[];
  /** Русская карточка целиком, строка в строку с блоком книги. */ text: string;
  /** Блок SRD слово в слово. */ source: string;
}
/** Виды существ. Рой книга называет отдельно, хотя в записи он зверь. */
export const creatureTypeNames: Readonly<Record<string, string>> = ${JSON.stringify(monsterTypes)};
/** Порядок книги. Ключ тот же, что в creatures.ts. */
export const creatureCards: Readonly<Record<string, CreatureCard>> = {
${cards.join("\n")}
};
`);
  console.log(`Карточек ${cards.length}, ${Math.round(fs.statSync(out).size / 1024)} КБ`);
} else if (mode === "--unpack") {
  const { creatureCards, creatureTypeNames } = await import("../../dist/data/creatureCards.js"), list = Object.entries(creatureCards), to = (name, text) => fs.writeFileSync(join(resolve(folder), name), text);
  fs.mkdirSync(folder, { recursive: true });
  to("monsters.ts", `export const monsters = [\n${list.map(([id, card]) => "  " + JSON.stringify(blockOf(id, card)) + ",").join("\n")}\n];\n`);
  to("localized.ts", `export const russianCards = {\n${list.map(([id, { text, attacks }]) => row(id, { text, attacks: attacks.map(v => v[1]) })).join("\n")}\n};\n`);
  to("russian.ts", `export const monsterNames: Record<string, string> = {\n${list.map(([, { english, text }]) => `  '${english.replace(/'/g, "\\'")}': '${text.split("\n")[0]}',`).join("\n")}\n};\n\nexport const monsterTypes: Record<string, string> = {\n${Object.entries(creatureTypeNames).map(([type, name]) => `  '${type}': '${name}',`).join("\n")}\n};
export const legacyRussianAttackNames = ${JSON.stringify(Object.fromEntries(list.flatMap(([id, { attacks }]) => attacks.some(v => v[2]) ? [[id, Object.fromEntries(attacks.flatMap((v, i) => v[2] ? [[i, v[2]]] : []))]] : [])))};
export const monsterAliases = ${JSON.stringify(Object.fromEntries(list.flatMap(([, { english, aliases }]) => aliases ? [[english, aliases]] : [])))};\n`);
  console.log("Разложено в " + resolve(folder));
} else console.log("--pack или --unpack");
