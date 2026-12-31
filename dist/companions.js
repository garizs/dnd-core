import { commanded, pet, companionRule } from "./data/beastOrders.js";
export { permanentCompanion, companionMaximum, permanentCompanions, companionRule, diesWithMaster } from "./data/beastOrders.js";
/** XGE RU, с. 59. Наследуем напечатанные хиты, действия и особенности даже при другом размере. */
export function summonedForm(kind, form, mute) {
    const body = form ? { ...kind, ...form, traits: [...kind.traits ?? [], ...form.traits ?? []] } : kind;
    return mute ? { ...body, languages: undefined } : body;
}
/** У старых боёв приказ зверю записан только на хозяине. */
export const acted = (rule, action, once) => !!action || rule === pet && commanded(once);
/** TCE RU, с. 108–114. У духов есть бесплатные словесные приказы.
 * Первая часть Мультиатаки уже приказ. Сам призыв не приказ. */
export function unbidden(rule, ongoing, now) {
    if (!ongoing?.drives?.some(a => a.by === rule))
        return !!companionRule(rule);
    return ongoing.owed?.turn !== now.turn || ongoing.owed.round !== now.round;
}
/** Приказ с карточки хозяина становится собственным действием спутника.
 * Берём готовый удар с теми же числами. Ресурсы хозяина не копируем. */
export function independentStrike(act) {
    if (!act.by || act.check?.kind !== "attack")
        return;
    const { by, card, ...attack } = act;
    return { ...attack, id: "attack:0", cost: [{ economy: "action" }] };
}
/** Зверь следопыта: вид из бестиария с числами хозяина. Бонус мастерства прибавлен к КД, спасброскам и навыкам, которыми зверь владеет. PHB RU, с. 93.
 * kind — запись вида из бестиария, её читает стол: лист существ не загружает. Вида нет — запись остаётся такой, какой её дало умение. */
export function companionBody(body, kind) {
    if (!kind)
        return body;
    const raised = (of) => Object.fromEntries(Object.entries(of).map(([key, value]) => [key, value + body.mastery]));
    const { id, name, ac, hp, art, onZero, acts } = body;
    return { ...kind, id, name, ac, hp, art, onZero, acts, saves: raised(kind.saves), skills: raised(kind.skills), passive: kind.passive + (kind.skills.perception === undefined ? 0 : body.mastery) };
}
