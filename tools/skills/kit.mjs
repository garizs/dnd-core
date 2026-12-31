// Пересобирает kit/gear.ts, kit/classes.ts и kit/bestiary.ts: предметы, классы и существа объектами из данных Core и листа.
import { readFileSync, writeFileSync } from "node:fs";
import { weaponRows } from "../../dist/data/weaponForms.js";
const root = new URL("../../", import.meta.url), kit = new URL("src/skills/kit/", root), sheet = new URL("../dnd-sheet/src/data/gen/", root);
const rows = f => Object.values(JSON.parse(readFileSync(new URL(f, sheet), "utf8"))), camel = s => s.replace(/^\d+-?/, "").replace(/-+([a-z0-9])/g, (_, c) => c.toUpperCase());
const q = JSON.stringify, head = "// Создаёт tools/skills/kit.mjs. Руками не править.\n";
const list = (name, type, items, extra = () => "") => `export const ${name} = {\n${items.map(i => `  ${camel(i.id)}: { kind: ${q(type)}, id: ${q(i.id)}, name: ${q(i.name)}${extra(i)} },`).join("\n")}\n} as const;\n`;
const gear = rows("equipment.json"), armor = gear.filter(g => g.armor && g.cat === "armor" && !/^barding|скакун/i.test(g.id + g.name));
// SCAG RU, с. 121. Проверено по описанию доспеха в данных пути Бушующего в бою.
const extraArmor = [{ id: "spiked-armor", name: "Шипованный доспех", armor: { cat: "medium", base: 14, dex: true, max: 2, str: 0, stealth: true }, weight: 45, cost: { q: 75, u: "gp" } }];
const armorStats = ({ armor, weight, cost }) => {
  if (cost.u !== "gp") throw new Error("Нужен пересчёт цены доспеха в золотые");
  return `, armor: ${q(armor)}, weight: ${weight}, gold: ${cost.q}`;
};
const tools = gear.filter(g => g.cat === "tool" || g.cat === "tools");
writeFileSync(new URL("gear.ts", kit), head + 'import type { Armor, Thing, Weapon } from "./things.js";\n' + list("weapons", "weapon", [...new Map([...weaponRows.map(([id, name]) => [id, { id, name }]), ...gear.filter(g => g.weapon).map(g => [g.id, g])]).values()]).replace("as const", "as const satisfies Record<string, Weapon>")
  + list("armors", "armor", [...armor, ...extraArmor], armorStats).replace("as const", "as const satisfies Record<string, Armor>") + list("tools", "tool", tools).replace("as const", 'as const satisfies Record<string, Thing<"tool">>'));
const classes = rows("classes.json"), subs = rows("subclasses.json"), races = [...rows("races.json"), ...rows("subraces.json")];
const own = [...classes].sort((a, b) => a.id < b.id ? -1 : 1);
writeFileSync(new URL("classes.ts", kit), head + 'import type { Class, Race, Subclass } from "./things.js";\n' + own.map(c => `export const ${c.id}: Class = { kind: "class", id: ${q(c.id)}, name: ${q(c.name)} };`).join("\n") + "\n/** Подклассы: sub.battlerager. */\nexport const sub = {\n"
  + subs.map(s => `  ${camel(s.id)}: { kind: "subclass", id: ${q(s.id)}, name: ${q(s.name)}, of: ${s.class} },`).join("\n") + "\n} as const satisfies Record<string, Subclass>;\n" + list("races", "race", races).replace("as const", "as const satisfies Record<string, Race>"));
const { creatures } = await import("../../dist/data/creatures.js"), beasts = Array.isArray(creatures) ? creatures : Object.values(creatures);
writeFileSync(new URL("bestiary.ts", kit), head + 'import type { Creature } from "./things.js";\n/** Существа книги: bestiary.zombie. Числа и действия — в data/creatures.ts. */\n' + list("bestiary", "creature", beasts).replace("as const", "as const satisfies Record<string, Creature>"));
console.log(weaponRows.length, armor.length, tools.length, classes.length, subs.length, races.length, beasts.length);
