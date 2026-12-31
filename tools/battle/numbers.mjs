// Сопоставляем вопросы о бросках с прошедшими через вычислитель костями.
// Выверенные тексты берём только в памяти тем же способом, что и check.mjs.
import assert from "node:assert/strict";
import { facts, numbers, perCreature } from "../skills/check.mjs";
import { records, explained } from "../skills/lib.mjs";
import { bindings } from "./owners.mjs";

const catalog = new Map(records.map(r => [r.name, r]));
const reported = new Map();
export function compareEntry(entry) {
  if (reported.has(entry)) return reported.get(entry);
  const row = catalog.get(bindings.get(entry)?.name);
  if (!row) return;
  const f = facts(entry);
  const warnings = row.who ? perCreature(row, entry) : numbers(row.text, f, row);
  const result = { name: row.name, warnings, resolved: !!explained[row.name], dice: f.dice };
  reported.set(entry, result);
  return result;
}

export function compareRolls(result, entry) {
  const row = compareEntry(entry);
  const seen = result.trace.filter(t => t.kind === "dice").map(t => t.record);
  const announcements = result.notices.filter(t => t.kind === "roll");
  const counted = [];
  for (const q of result.path.filter(q => q.kind === "roll")) {
    const index = announcements.findIndex(n => n.actor === q.who && n.name === q.title && n.purpose === q.purpose);
    assert.ok(index >= 0, "Потерян бросок " + q.key);
    const n = announcements.splice(index, 1)[0], answer = result.answers[q.key];
    assert.deepEqual(n.faces, answer, "Пересчёт поменял выпавшие грани " + q.key);
    assert.deepEqual(n.plan, q.plan, "Изменился план " + q.key);
    if (!["attack", "check", "save"].includes(q.purpose)) {
      const i = seen.findIndex(t => (typeof t.sides !== "number" || t.sides === q.sides) &&
        (typeof t.count !== "number" || t.count === q.count || t.count * 2 === q.count && result.notices.some(n => n.crit)));
      const notation = q.count + "к" + q.sides;
      if (i >= 0) {
        const d = seen.splice(i, 1)[0];
        const key = (typeof d.count === "number" ? d.count : "?") + "к" + q.sides;
        // Для повышения круга количество меняется в самом вычислителе.
        const bound = row && (row.dice.has(key) || row.dice.has("?к" + q.sides));
        counted.push({ roll: notation, via: bound ? "entry" : "expression" });
      } else counted.push({ roll: notation, via: "system" });
    }
  }
  assert.equal(announcements.length, 0, "Бросок без вопроса");
  return counted;
}
