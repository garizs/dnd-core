/** Навыки, которые знают о существе этого типа. Берётся лучший у героя. У стаи тип составляющих: в SRD это всегда звери. */
export const loreSkills = {
    aberration: ["arcana"], construct: ["arcana"], humanoid: ["history"], giant: ["history"],
    elemental: ["arcana", "nature"], fey: ["arcana", "nature"], ooze: ["survival", "arcana"],
    beast: ["survival", "nature", "animal-handling"], plant: ["survival", "nature"], monstrosity: ["survival", "nature"],
    dragon: ["history", "arcana", "nature"], celestial: ["arcana", "religion"], fiend: ["arcana", "religion"], undead: ["arcana", "religion"],
};
/** «1/4» — 0: опасность вниз до целого, PHB RU, с. 7. Не число — не известна. */
const danger = (cr = "") => {
    const [, whole, part] = /^(\d+)(?:\/([1-9]\d*))?$/.exec(cr) ?? [];
    return whole === undefined ? 0 : Math.floor(Number(whole) / Number(part ?? 1));
};
/** cr — показатель опасности, как в карточке, cha — модификатор Харизмы врага. Чего нет, то считается нулём. */
export const studyDc = (way, { cr, cha = 0 }) => 10 + (way === "lore" ? danger(cr) : way === "insight" ? cha : 0);
/** Что открыл бросок. Проницательность разделов не открывает: намерение называет мастер. */
export function reveals(way, total, dc) {
    if (total < dc || way === "insight")
        return [];
    if (way === "perception")
        return ["ac", "wound"];
    return ["ac", "defence", ...(total >= dc + 5 ? ["stats", "acts"] : []), ...(total >= dc + 10 ? ["traits", "hp", "wound"] : [])];
}
export const woundOf = (current, max) => current <= 0 ? "down" : current >= max ? "whole" : current > max / 2 ? "hurt" : current > max / 4 ? "bad" : "barely";
