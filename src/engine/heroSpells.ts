import type { Spell } from "../catalog.js";
import type { Sheet } from "../derive.js";
import { heroSpellLimit } from "../progression.js";
import { entries } from "../skills/index.js";

export interface SpellAccess {
  spell: Spell;
  classId: string;
  prepared: boolean;
  always: boolean;
  prepares?: boolean;
  fixedSlot?: number;
  resourceId?: string;
  ritualOnly?: boolean;
}

// PHB RU, с. 53, 58, 66, 107, 114. TCE RU, с. 11. Для заклинаний из книги
// и для ритуалов отдельного дара во время подготовки есть свой путь.
const riteBooks = new Set(["wizard"]);
const riteLists = new Set(["bard", "cleric", "druid", "artificer"]);
// Ритуал из самого умения (PHB 108, Договор цепи).
const riteGifts = new Set(entries.flatMap(e => "rites" in e && "cls" in e.from ? e.rites?.map(s => (e.from as { cls: { id: string } }).cls.id + "/" + s.id) ?? [] : []));
export function canRitualCast(row: SpellAccess): boolean {
  if (!row.spell.ritual || row.spell.level > heroSpellLimit) return false;
  if (row.ritualOnly) return true;
  if (row.resourceId) return false;
  return riteBooks.has(row.classId) || !!(row.always && riteGifts.has(row.classId + "/" + row.spell.id)) ||
    (riteLists.has(row.classId) && (row.prepared || row.always));
}

/** Право на способ накладывания сохраняется независимо от остатка ячеек и очереди. */
export function readySpell(row: SpellAccess) {
  return row.spell.level <= heroSpellLimit && (row.fixedSlot ?? 0) <= heroSpellLimit && !row.ritualOnly &&
    (!row.spell.level || !row.prepares || row.always || row.prepared);
}

export interface ResourceSlot { source: "spell" | "pact"; level: number; left: number; created?: boolean }
export function slotChoices(c: { slotsUsed: readonly number[]; pactUsed: number }, sheet: Pick<Sheet, "slots" | "pact">, minimum = 1) {
  const slots: ResourceSlot[] = [];
  sheet.slots.forEach((max, i) => {
    if (max && i+1 >= minimum) slots.push({ source: "spell", level: i + 1, left: Math.max(0, max - (c.slotsUsed[i] ?? 0)) });
  });
  if (sheet.pact && sheet.pact.level >= minimum)
    slots.push({ source: "pact", level: sheet.pact.level, left: Math.max(0, sheet.pact.count - c.pactUsed) });
  return slots;
}
