// Статические ссылки проверяет TypeScript. При запуске партии каталоги на диске не читаются.
import { readFileSync, writeFileSync } from "node:fs";
const src = new URL("../../src/skills/", import.meta.url);
const records = JSON.parse(readFileSync(new URL("records.json", import.meta.url), "utf8"));
const common = readFileSync(new URL("heroes/common.ts", src), "utf8");
const groups = new Map([["heroes/common", [...common.matchAll(/^export const (\w+) = (?:skill|card)\(/gm)].map(m => m[1])]]);
for (const { file, name } of records) {
  if (!groups.has(file)) groups.set(file, []);
  groups.get(file).push(name);
}
let imports = "", definitions = "";
for (const [path, names] of groups) {
  const id = path.split("/")[1];
  imports += `import * as ${id} from "./${path}.js";\n`;
  for (let i = 0; i < names.length; i += 5) definitions += "  " + names.slice(i, i + 5).map(n => id + "." + n).join(", ") + ",\n";
}
const header = '// Создаёт tools/skills/catalog.mjs. Общие действия и книга.\nimport { itemSkills } from "./items.js";\nimport type { Skill_, Spell, MobSkill } from "./kit/index.js";\n';
writeFileSync(new URL("index.ts", src), header + imports + "\nexport const entries: readonly (Skill_ | Spell | MobSkill)[] = [\n" + definitions + "  ...itemSkills,\n];\n");
