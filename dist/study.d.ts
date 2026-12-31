import type { CreatureType, Skill } from "./mechanic.js";
/** Навыки, которые знают о существе этого типа. Берётся лучший у героя. У стаи тип составляющих: в SRD это всегда звери. */
export declare const loreSkills: Readonly<Record<CreatureType, readonly Skill[]>>;
/** lore — знание о таких существах, perception — что видно глазами, insight — чего оно хочет. */
export type StudyWay = "lore" | "perception" | "insight";
/** Разделы, которые узнают по отдельности. Намерения здесь нет: оно у фигуры, а не у вида. */
export type StudyPart = "ac" | "hp" | "wound" | "defence" | "stats" | "acts" | "traits";
/** cr — показатель опасности, как в карточке, cha — модификатор Харизмы врага. Чего нет, то считается нулём. */
export declare const studyDc: (way: StudyWay, { cr, cha }: {
    cr?: string;
    cha?: number;
}) => number;
/** Что открыл бросок. Проницательность разделов не открывает: намерение называет мастер. */
export declare function reveals(way: StudyWay, total: number, dc: number): StudyPart[];
/** Невредим, ранен, с половины тяжело, с четверти едва стоит, повержен. */
export type Wound = "whole" | "hurt" | "bad" | "barely" | "down";
export declare const woundOf: (current: number, max: number) => Wound;
