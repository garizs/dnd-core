import type { ActiveEffect, Creature, Effect, Mechanic, Stamp } from "./mechanic.js";
export { type PermanentCompanion, permanentCompanion, companionMaximum, permanentCompanions, companionRule, diesWithMaster } from "./data/beastOrders.js";
/** XGE RU, с. 59. Наследуем напечатанные хиты, действия и особенности даже при другом размере. */
export declare function summonedForm(kind: Creature, form: Extract<Effect, {
    kind: "summon";
}>["form"], mute?: boolean): Creature;
/** У старых боёв приказ зверю записан только на хозяине. */
export declare const acted: (rule: string, action?: string | null, once?: Record<string, number>) => boolean;
/** TCE RU, с. 108–114. У духов есть бесплатные словесные приказы.
 * Первая часть Мультиатаки уже приказ. Сам призыв не приказ. */
export declare function unbidden(rule: string, ongoing: ActiveEffect | undefined, now: Stamp): boolean;
/** Приказ с карточки хозяина становится собственным действием спутника.
 * Берём готовый удар с теми же числами. Ресурсы хозяина не копируем. */
export declare function independentStrike(act: Mechanic): Mechanic | undefined;
/** Зверь следопыта: вид из бестиария с числами хозяина. Бонус мастерства прибавлен к КД, спасброскам и навыкам, которыми зверь владеет. PHB RU, с. 93.
 * kind — запись вида из бестиария, её читает стол: лист существ не загружает. Вида нет — запись остаётся такой, какой её дало умение. */
export declare function companionBody(body: Creature, kind: Creature | undefined): Creature;
