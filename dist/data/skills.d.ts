import type { Ability, Skill } from "../mechanic.js";
/** Навык и его обычная характеристика: PHB RU, с. 174–179; SRD 5.1, Ability Checks, Skills. */
export declare const skills: Readonly<Record<Skill, {
    name: string;
    ability: Ability;
}>>;
