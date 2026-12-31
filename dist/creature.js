// Что запись существа отвечает правилам: спасброски, навыки, защиты, особенности. Чисел здесь нет, они в data/creatures.
// Одно и то же для существа SRD и для своего моба: кто спрашивает, не знает, откуда запись.
import { abilityModifier } from "./character.js";
import { damageTypes } from "./items.js";
import { sizeRank } from "./geometry/grid.js";
/** Перенос сохранённых внешностей. Истинный облик временно открывает
 * все скрывающие его наложения. По окончании они снова действуют. */
export function disguised(effects = []) {
    const guises = effects.flatMap(e => e.mods.flatMap(m => "guise" in m ? [m.guise] : []));
    return guises.length > 0 && !guises.includes("true");
}
/** SRD 5.1, с. 307. Подходить по размеру должны и прежние цели, и новая. */
export function canGrip(limits, size, held) {
    return limits.some(({ count, maxSize }) => held.length < count && [size, ...held].every(s => sizeRank(s) <= sizeRank(maxSize)));
}
/** Мастерство уже внутри. Без мастерства — модификатор характеристики, SRD 5.1, с. 256. */
export const saveBonus = (c, ability) => c.saves[ability] ?? abilityModifier(c.scores[ability]);
/** Выученный навык прибавляется, только если карточка его называет, SRD 5.1, с. 257–258. */
export const checkBonus = (c, ability, skill) => (skill && c.skills[skill]) ?? abilityModifier(c.scores[ability]);
/** Проверка Ловкости, если карточка не называет другого числа. */
export const initiativeOf = ({ initiative, scores }) => initiative ?? abilityModifier(scores.dex);
/** Максимум хитов: напечатанный или средний с костей, вниз, DMG RU, с. 276. Меньше одного стол не считает. */
export const hitsOf = ({ hp: { dice, own } }) => Math.max(1, own ?? Math.floor(dice.n * (dice.d + 1) / 2) + (dice.plus ?? 0));
/** Числа, с которыми существо колдует. undefined — не колдует. */
export const magicOf = ({ magic, scores }) => {
    if (!magic)
        return undefined;
    const { ability, ...printed } = magic;
    return { mod: abilityModifier(scores[ability]), ...printed };
};
// ── Защиты от урона ──
const known = new Set(damageTypes);
const guards = { resist: "resistant", immune: "immune", weak: "vulnerable" };
/** Что существо делает с таким уроном. Строка — вопрос мастеру: условие защиты стол не видит. */
export function guardOf({ mods, wards = [] }, { type, spell, magical }) {
    const flags = {}, plain = mods.flatMap(mod => "damage" in mod ? [mod] : []);
    if (!type || !known.has(type)) {
        if (plain.length || wards.some(w => w.from !== "spells"))
            return "Уточните тип урона для применения защит.";
    }
    for (const { damage, how } of plain)
        if (damage === "all" || damage.includes(type))
            flags[guards[how]] = true;
    for (const { how, damage, from, except, ask } of wards) {
        if (damage !== "all" && !damage.includes(type))
            continue;
        if (from === "spells" ? !spell : spell || magical === (from === "nonmagical"))
            continue;
        if (ask)
            return ask;
        if (from !== "spells" && magical === undefined)
            return "Уточните, является ли оружие магическим.";
        if (except)
            return "Проверьте материал оружия и исключения из защиты существа.";
        flags[guards[how]] = true;
    }
    return flags;
}
/** Из неорганического ли оно. undefined — конструкт или элементаль, о котором книга не говорит. */
export const inorganicOf = ({ inorganic, type }) => inorganic ?? (type === "construct" || type === "elemental" ? undefined : false);
/** В каких обликах доступно действие, у двойника после двоеточия — как у основного. Пусто — облик ни при чём.
 *  Ответ для ГМа: имя действия читают игроки, и облика в нём нет. */
export function formsOf({ forms = [] }, act) {
    const having = (id) => forms.filter(f => f.acts.includes(id)), own = having(act), list = own.length ? own : having(act.split(":")[0]);
    return list.length < forms.length ? list : [];
}
/** Преимущество на спасбросок от заклинания или от другой магии: «Сопротивление магии». */
export const savesBetter = ({ traits = [] }, from) => traits.some(t => t.saves === "magic" ? from.spell || from.magical : t.saves === "spells" && from.spell);
export const strikesMagical = ({ traits = [] }) => traits.some(t => t.weapons === "magical");
export const evades = ({ traits = [] }) => traits.some(t => t.evasion);
export const fliesBy = ({ traits = [] }) => traits.some(t => t.flyby);
export const incorporeal = ({ traits = [] }) => traits.some(t => t.incorporeal === true);
/** XGE RU, с. 59. В предмете можно закончить ход, заплатив хитами. */
export const objectPassage = ({ traits = [] }) => traits.find(t => t.incorporeal && t.inObject);
export const sharesCell = ({ traits = [] }) => traits.some(t => t.shares);
export const keenOf = ({ traits = [] }) => traits.some(t => t.keen);
/** Реакция возвращается с началом каждого хода, SRD 5.1, с. 272. */
export const reactsEveryTurn = ({ traits = [] }) => traits.some(t => t.reacts === "everyTurn");
function fits(d, q) {
    if (d.at === "cast" && q.at === "cast")
        return d.aim ? d.aim.some(aim => q.aim.includes(aim)) : q.level <= (d.upTo ?? 9);
    if (d.at === "damage" && q.at === "damage")
        return d.type === q.type;
    if (d.at === "down" && q.at === "down")
        return !(d.unless?.crit && q.crit) && !d.unless?.type?.some(type => q.types.includes(type));
    return d.at === q.at;
}
/** Вопрос мастеру, который существо ставит в этот момент. Стол тогда не решает сам. */
export const doubtOf = ({ traits = [] }, q) => traits.flatMap(t => t.asks ?? []).find(d => fits(d, q))?.text;
// ── Что решает мастер ──
const inside = (outcome) => Object.values(outcome).flat().flatMap(e => e.kind === "check" ? [e, ...inside(e.outcome)] : e.kind === "if" ? [e, ...inside({ always: [...e.then, ...e.else ?? []] })] : [e]);
/** Слова, которые стол отдаёт мастеру вместо последствия. */
export const askedOf = (m) => inside(m.outcome).flatMap(e => e.kind === "ask" ? [e.text] : []);
const whole = (m) => !m.manual && !askedOf(m).length;
/** В свой ход стол разыгрывает его целиком. */
export const playsAct = (m) => m.when.kind === "turn" && whole(m);
/** Поводы, на которые стол отвечает за существо сам или спросив мастера: реакции, ауры, регенерация, легендарные действия и сопротивление. Реакцию своего моба мастер зовёт сам. */
const answered = ["attackKnown", "turnStart", "otherTurnEnd", "saveFailed", "ready"];
/** То же вне своего хода. Легендарное действие, которое делается другим своим действием, целиком настолько, насколько целиком оно. */
export const playsOff = (m, acts = []) => m.when.kind === "event" && answered.includes(m.when.trigger) && whole(m)
    && (m.outcome.always ?? []).every(e => e.kind !== "use" || !acts.some(a => a.id === e.mechanic && !whole(a)));
/** Лечит себя в начале своего хода, никого не спрашивая и ничего не тратя: регенерация. */
export const healsAtStart = ({ when, cost, target, check, outcome }) => when.kind === "event" && when.trigger === "turnStart" && !when.ask && !cost.length && target.kind === "self" && !check
    && !!outcome.always?.length && Object.keys(outcome).length === 1 && outcome.always.every(e => e.kind === "heal");
/** Где-то внутри стоит число, которое мастер поставил сам: Bonus.own. */
export const handmade = (part) => !!part && typeof part === "object" && (("fixed" in part && "own" in part && part.own === true) || Object.values(part).some(handmade));
/** Числа, которые мастер поставил сам, по именам Creature.own: «hp», «saves.dex». Числа действий отмечены в самих действиях. */
export function ownNumbers(c) {
    const of = (key) => {
        const [group, id] = key.split(".");
        return group === "saves" ? c.saves[id] : group === "skills" ? c.skills[id] : key === "hp" ? hitsOf(c) : key === "mastery" ? c.mastery : key === "passive" ? c.passive : key === "initiative" ? initiativeOf(c) : undefined;
    };
    return Object.fromEntries((c.own ?? []).flatMap(key => { const n = of(key); return n === undefined ? [] : [[key, n]]; }));
}
/** Успех вместо провала спасброска: число лежит в записи, особенность его только называет. */
export const resistId = "legendary-resistance";
/** Стол считает особенность целиком. Нет — в карточке стоит книга: решает мастер. */
export function playsTrait({ acts, legendaryResist }, t) {
    if (t.partly || t.asks)
        return false;
    if (t.id === resistId && legendaryResist)
        return true;
    if (t.counted || t.saves || t.weapons || t.evasion || t.flyby || t.keen || t.reacts)
        return true;
    return !!t.acts?.length && t.acts.every(id => { const m = acts.find(v => v.id === id); return !!m && (playsAct(m) || playsOff(m, acts)); });
}
/** Ответ на событие, а не заклинание: в панель хода он не попадает, чтобы стол не отдал его бесплатно. */
export const offTurn = (m) => m.when.kind === "event" && !m.spell;
