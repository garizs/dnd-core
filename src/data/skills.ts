import type { Ability, Skill } from "../mechanic.js";

/** Навык и его обычная характеристика: PHB RU, с. 174–179; SRD 5.1, Ability Checks, Skills. */
export const skills: Readonly<Record<Skill, { name: string; ability: Ability }>> = {
  athletics: { name: "Атлетика", ability: "str" },
  acrobatics: { name: "Акробатика", ability: "dex" }, "sleight-of-hand": { name: "Ловкость рук", ability: "dex" }, stealth: { name: "Скрытность", ability: "dex" },
  arcana: { name: "Магия", ability: "int" }, history: { name: "История", ability: "int" }, investigation: { name: "Анализ", ability: "int" },
  nature: { name: "Природа", ability: "int" }, religion: { name: "Религия", ability: "int" },
  "animal-handling": { name: "Уход за животными", ability: "wis" }, insight: { name: "Проницательность", ability: "wis" }, medicine: { name: "Медицина", ability: "wis" },
  perception: { name: "Внимательность", ability: "wis" }, survival: { name: "Выживание", ability: "wis" },
  deception: { name: "Обман", ability: "cha" }, intimidation: { name: "Запугивание", ability: "cha" }, performance: { name: "Выступление", ability: "cha" },
  persuasion: { name: "Убеждение", ability: "cha" },
};
