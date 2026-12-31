// Осмотр врага: чем узнать, насколько это трудно и что откроется. Таблица навыков и сложность знания — TCE RU, с. 148.
// Что открывает успех, Внимательность и Проницательность — домашние правила, приняты владельцем 23 декабря.
import type { CreatureType, Skill } from "./mechanic.js";

/** Навыки, которые знают о существе этого типа. Берётся лучший у героя. У стаи тип составляющих: в SRD это всегда звери. */
export const loreSkills: Readonly<Record<CreatureType, readonly Skill[]>> = {
  aberration: ["arcana"], construct: ["arcana"], humanoid: ["history"], giant: ["history"],
  elemental: ["arcana", "nature"], fey: ["arcana", "nature"], ooze: ["survival", "arcana"],
  beast: ["survival", "nature", "animal-handling"], plant: ["survival", "nature"], monstrosity: ["survival", "nature"],
  dragon: ["history", "arcana", "nature"], celestial: ["arcana", "religion"], fiend: ["arcana", "religion"], undead: ["arcana", "religion"],
};

/** lore — знание о таких существах, perception — что видно глазами, insight — чего оно хочет. */
export type StudyWay = "lore" | "perception" | "insight";
/** Разделы, которые узнают по отдельности. Намерения здесь нет: оно у фигуры, а не у вида. */
export type StudyPart = "ac" | "hp" | "wound" | "defence" | "stats" | "acts" | "traits";

/** «1/4» — 0: опасность вниз до целого, PHB RU, с. 7. Не число — не известна. */
const danger = (cr = ""): number => {
  const [, whole, part] = /^(\d+)(?:\/([1-9]\d*))?$/.exec(cr) ?? [];
  return whole === undefined ? 0 : Math.floor(Number(whole) / Number(part ?? 1));
};
/** cr — показатель опасности, как в карточке, cha — модификатор Харизмы врага. Чего нет, то считается нулём. */
export const studyDc = (way: StudyWay, { cr, cha = 0 }: { cr?: string; cha?: number }): number =>
  10 + (way === "lore" ? danger(cr) : way === "insight" ? cha : 0);

/** Что открыл бросок. Проницательность разделов не открывает: намерение называет мастер. */
export function reveals(way: StudyWay, total: number, dc: number): StudyPart[] {
  if (total < dc || way === "insight") return [];
  if (way === "perception") return ["ac", "wound"];
  return ["ac", "defence", ...(total >= dc + 5 ? ["stats", "acts"] as const : []), ...(total >= dc + 10 ? ["traits", "hp", "wound"] as const : [])];
}

/** Невредим, ранен, с половины тяжело, с четверти едва стоит, повержен. */
export type Wound = "whole" | "hurt" | "bad" | "barely" | "down";
export const woundOf = (current: number, max: number): Wound =>
  current <= 0 ? "down" : current >= max ? "whole" : current > max / 2 ? "hurt" : current > max / 4 ? "bad" : "barely";
