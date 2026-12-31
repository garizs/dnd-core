// Дальность и положение при атаке: достаёт ли она и что место на поле даёт броску. PHB RU, с. 192, 194–195.
// Причины от состояний («Невидимый», «Ослеплённый», «Сбитый с ног») собирает influence.ts, здесь только поле.
import { contains, feetPerCell } from "./geometry/grid.js";
import { rollMods } from "./influence.js";
/** В пределах досягаемости атака ближняя, даже за 15 футов. Дальше обычной дистанции — помеха, дальше максимальной нельзя.
 *  Дистанция одна — нельзя дальше неё. PHB RU, с. 195. */
export function inRange(feet, { reach, normal, long }) {
    if (reach !== undefined && feet <= reach)
        return { ok: true, melee: true, long: false };
    if (normal === undefined)
        return { ok: false, max: reach ?? 0 };
    const max = long ?? normal;
    return feet > max ? { ok: false, max } : { ok: true, melee: false, long: feet > normal };
}
const squeezed = { label: "Протискивается" };
/** Стрелку мешает любой дееспособный враг в 5 футах, который его видит, а не только цель. Несколько врагов — одна причина.
 *  PHB RU, с. 192 (протискивание), 194–195 (невидимая цель, дистанция, враг вплотную). */
export function positionMods(p) {
    const advantage = [], disadvantage = [];
    if (!p.melee) {
        if (p.long && !p.longAim)
            disadvantage.push({ label: "Дальняя дистанция" });
        const close = (p.threats ?? []).filter(t => t.able && t.sees && t.feet <= feetPerCell);
        const name = close.find(t => t.name)?.name;
        if (close.length && !p.pointBlank)
            disadvantage.push({ label: name ? `Вплотную: ${name}` : "Враг вплотную" });
    }
    if (!p.sees)
        disadvantage.push({ label: "Цели не видно" });
    if (!p.seen && !p.alertTarget)
        advantage.push({ label: "Цель вас не видит" });
    if (p.attackerSqueezed)
        disadvantage.push({ ...squeezed });
    if (p.targetSqueezed)
        advantage.push({ label: "Цель протискивается" });
    return { advantage, disadvantage };
}
/** PHB RU, с. 289. Материал надетого доспеха известен столу. */
export function armorEdge(mods, edges, worn) {
    if (worn)
        for (const edge of edges ?? [])
            if (edge.if?.metalArmor)
                mods[edge.mode].push({ label: "Металлический доспех" });
}
/** Все причины одной атаки: наложения обеих сторон, затем место на поле. Без target бьют по клетке наугад.
 *  Режим броска из них складывает combineRollMode: преимущество и помеха вместе — одна к20. PHB RU, с. 173. */
export function attackMods(effects, { who, target, weapon, arms, ability, place }, facts) {
    const mods = rollMods(effects, { who, kind: "attack", weapon, melee: place.melee, ...(arms !== undefined && { arms }), ...(ability && { ability }), alertTarget: place.alertTarget, ...(place.chase && { chase: true }), ...(target !== undefined && { target }) }, facts), field = positionMods(place);
    const support = target && place.melee && facts?.meleeSupport?.(who, target);
    if (support)
        mods.advantage.push({ label: support });
    return { ...mods, advantage: [...mods.advantage, ...field.advantage], disadvantage: [...mods.disadvantage, ...field.disadvantage] };
}
/** Протискивается: помеха спасброскам Ловкости. PHB RU, с. 192. */
export const squeezedSave = (ability, isSqueezed = false) => isSqueezed && ability === "dex" ? { ...squeezed } : undefined;
/** Атаковал клетку наугад: цели там нет — промах. PHB RU, с. 194. */
export const guessedRight = (guess, target) => contains(target, guess);
/** Цель стоит внутри места, из которого бьют: «Сфера бури», XGE RU, с. 166. */
export function insideEdge(mods, edges, inside) {
    if (inside)
        for (const edge of edges ?? [])
            if (edge.inside)
                mods[edge.mode].push({ label: "Цель внутри области" });
}
