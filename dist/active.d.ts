import { incapacitated, type Effects, type Facts, type Reason } from "./influence.js";
import type { ActiveEffect, Change, Condition, Edge, Effect, Imposed, Mod, Stamp, Until } from "./mechanic.js";
/** Часть исхода, которую считает уже не этот модуль: урон, лечение, толчок, вопрос ГМу. */
export interface Run {
    uid: string;
    name: string;
    on: string;
    from?: string;
    power: number;
    chosen?: Record<string, string>;
    outcome: Effect[];
}
export type Note = 
/** Не наложено или наложено не целиком: иммунитет, недееспособность. */
{
    refused: string;
    on: string;
    why: Reason;
    conditions?: Condition[];
}
/** Роняет то, что держит. */
 | {
    drops: string;
};
export interface Step {
    effects: ActiveEffect[];
    changes: Change[];
    run: Run[];
    notes: Note[];
    /** Закончившиеся концентрации: стол убирает предметы, зоны и существ, которые на них держались. */
    released: string[];
}
export interface Context {
    now: Stamp;
    facts?: Facts;
    /** Держит ли концентрация что-то кроме наложений: предмет, зону, призванного. */
    holds?(concentration: string): boolean;
    /** Убрать без последствий окончания: правка ГМа, выход из боя. */
    quiet?: boolean;
}
/** Сама концентрация — тоже наложение, на заклинателе: у неё есть срок, имя и номер, на который ссылается всё, что она держит. */
/** Отвязываем прежний остаток временных хитов при их замене. */
export declare function replaceTemporary(effects: Effects, who: string): Step;
export declare const isHold: (e: ActiveEffect) => boolean;
export declare const concentrationOf: (effects: Effects, who: string) => ActiveEffect | undefined;
/** Всё, что держит концентрация, кроме неё самой. */
export declare const heldBy: (effects: Effects, concentration: string) => ActiveEffect[];
/** «Невосприимчиво к зловонию этого упыря на 24 часа»: у другого упыря зловоние своё. undefined — действует. */
export declare function usedTo(effects: Effects, who: string, rule: string, from?: string): {
    label: string;
    uid: string;
} | undefined;
/** Состояние само по себе, без заклинания: отметка ГМа, исход удара, старое сохранение. */
export declare const condition: (id: Condition, until?: Until[]) => Imposed;
export declare function impose(effects: Effects, draft: ActiveEffect | readonly ActiveEffect[], x: Context): Step;
export interface Hold {
    uid: string;
    on: string;
    name: string;
    art: string;
    until: Until[];
    power: number;
    rule?: string;
}
/** Начать концентрацию. Прежняя снимается до наложения нового (правило 6.4). Недееспособный сосредоточиться не может. */
export declare function concentrate(effects: Effects, hold: Hold, x: Context): Step;
/** Срок концентрации. «Пока сосредоточен» снимает её саму, поэтому у неё остаётся только время. */
export declare const holdTime: (until: readonly Until[]) => Until[];
export declare function endEffects(effects: Effects, uids: string | readonly string[], x: Context): Step;
export declare function remedyName(key: string): string | undefined;
export declare function afflicts(v: ActiveEffect, id: string): boolean;
/** Только то, что видно на этом экране. Единственный видимый недуг выбирается сразу. */
export declare function knownAilment(options: readonly string[], states?: readonly string[], effects?: Effects): string | undefined;
/** PHB RU, с. 218, 237, 240, 261, 278. Восстановление с выбором снимает одну причину.
 * Эффекты без выбора снимают все подходящие наложения. Истощение снимается по одной степени. */
export declare function remedy(effects: Effects, who: string, e: Extract<Effect, {
    kind: "end";
}>, x: Context, chosen?: Record<string, string>, source?: string): Step;
/** Концентрация прервана: уроном, новым заклинанием, по своей воле. */
export declare function breakConcentration(effects: Effects, who: string, x: Context): Step;
export type Happening = "hurt" | "shaken" | "attacks" | "casts" | "harms" | "down";
/** По носителю ударил или колдовал who. Кончается то, что не терпит союзников наложившего: «Щегольство», XGE RU, с. 49.
 * hurt — и нанёс урон: «Внушение» и «Дружба с животными» не терпят и вреда от самого наложившего, PHB RU, с. 215 и 224. */
export declare const assailed: (effects: Effects, on: string, who: string, x: Context, hurt?: boolean) => Step;
/** Событие, которое обрывает часть эффектов: атака снимает «Невидимость», урон будит спящего. */
export declare function happened(effects: Effects, who: string, what: Happening, x: Context): Step;
/** Бонусное действие в один из следующих ходов, дальность и видимость как при первом наложении. */
export declare function transferMark(effects: Effects, holder: string, uid: string, target: string, effect: Imposed, x: Context): Step | undefined;
/** Существо вышло из места, либо места больше нет. */
export declare const leftZone: (effects: Effects, zone: string, who: string | undefined, x: Context) => Step;
/** Существо убрали со сцены. Кончается его концентрация и состояния от него, которые без источника ничего не значат: захват, испуг,
 *  очарование. Остальное живёт по своему сроку. */
export declare const sourceGone: (effects: Effects, who: string, x: Context) => Step;
/** Одно применение потрачено: кость «Указания», атака после «Направляющего снаряда». */
export declare function useUp(effects: Effects, uids: string | readonly string[], x: Context): Step;
/** Ступени, которые уйдут вместе со сроком. Два таких воздействия держатся порознь, поэтому ключ у каждого свой. XGE RU, с. 147. */
export declare const tiring: (id: string, name: string, art: string, levels: number, until: Until[]) => Imposed;
/** Приказ эффекта отдан: сколько ещё можно в этот ход без цены, и одно применение из запаса. */
/** once — приказ «раз в день»: он занимает весь ход того, кому приказали. */
export declare function ordered(effects: Effects, uid: string, free: boolean | "bonus", x: Context, hand?: "leaves" | "returns", once?: string): Step;
/** undefined — в этот ход им ещё не приказывали и наложен он раньше. */
export declare function freeOrders(e: Pick<ActiveEffect, "owed" | "since" | "again">, now?: Pick<Stamp, "round" | "turn">): number | undefined;
/** Истощение — одно наложение со ступенью. Новое воздействие ступень прибавляет (PHB RU, с. 291). */
export declare const exhaustionLevel: (effects: Effects, who: string) => number;
export declare function setExhaustion(effects: Effects, who: string, level: number, x: Context): Step;
export interface Moment {
    who: string;
    at: Edge["at"];
    now: Stamp;
    /** Очередь инициативы: по ней узнаётся, прошло ли место того, чей ход был при наложении. */
    order?: readonly string[];
}
/** Всё, у чего есть срок: наложение, предмет, зона. */
export type Timed = Pick<ActiveEffect, "on" | "from" | "since" | "until">;
/** Кончается сразу, как только носитель оказался дальше: проверяют после каждого перемещения. */
export declare const strayed: (e: Timed, facts?: Facts) => boolean;
/** Кончается ли на этой границе хода. */
export declare const ends: (e: Timed, m: Moment, facts?: Facts) => boolean;
export declare function spentJump(effects: Effects, uid: string, x: Context): Step;
export interface Beat {
    uid: string;
    act: "tick" | "retry" | "end";
}
/** Что происходит в начале или в конце хода, по порядку: урон, повторные спасброски, снятие по сроку. Внутри — по времени
 *  наложения. Тот, чей ход идёт, может назвать свой порядок в first (правило 6.9, XGE RU, с. 77). */
export declare function beats(effects: Effects, m: Moment, first?: readonly string[], facts?: Facts): Beat[];
/** XGE RU, с. 77. Сохраняем только пожелание ходящего. Состав и применимость
 * при каждом наступлении хода всё равно решает beats. Скрытые от ходящего
 * наложения сохраняют своё место, даже если поменяли двух их соседей. */
export interface EffectOrder {
    at: Edge["at"];
    act: Beat["act"];
    uids: string[];
}
/** Варианты до броска. Нужны и вне своего хода, чтобы назначить порядок начала хода. */
export declare function effectOrders(effects: Effects, who: string, preferences?: readonly EffectOrder[]): EffectOrder[];
export declare function orderedBeats(effects: Effects, m: Moment, preferences?: readonly EffectOrder[], facts?: Facts): Beat[];
/** PHB RU, с. 284. Видимость смотрим из клетки носителя к источнику. */
export declare function retriesNow(e: ActiveEffect, facts?: Facts): boolean | undefined;
/** Исход части эффекта после броска: tick, проверка внутри него, повтор, попытка вырваться.
 *  passed — удался ли спасбросок, frees — успех снимает эффект. Счётчик count растёт здесь же. */
export declare function answered(effects: Effects, uid: string, answer: {
    outcome?: readonly Effect[];
    passed?: boolean;
    frees?: boolean;
}, x: Context): Step;
/** Сколько раундов осталось, считая от now. Infinity — срок не по времени. */
export declare const roundsLeft: (e: Pick<Timed, "since" | "until">, now: Stamp) => number;
/** Прошло время без ходов: вне боя, отдых, перемотка. Снимается всё, чей срок вышел. */
export declare const outlived: (effects: Effects, x: Context) => Step;
/** Срок до минуты включительно: после боя такое не остаётся. */
export declare const brief: (until: readonly Until[]) => boolean;
/** Короткий остаток срока восстановления не прекращается с боем. */
export declare const briefEffect: (e: ActiveEffect) => boolean;
/** После боя остаётся только то, что дольше минуты, и то, что держится не временем: до отдыха, вручную, до выхода из места. */
export declare const leaveCombat: (effects: Effects, x: Context) => Step;
/** Отдых закончен. now уже сдвинут на 600 или 4800 раундов. Длинный отдых снимает и то, что до короткого. */
export declare function rested(effects: Effects, who: readonly string[], kind: "short" | "long", x: Context): Step;
/** Приказ сменил наложению вид: «Смена обличья», PHB RU, с. 277. Срок, концентрация и приказы прежние. */
export declare function became(effects: Effects, uid: string, { name, mods }: {
    name: string;
    mods: Mod[];
}): Step;
/** Применить записанные изменения наложений: из журнала, после перезапуска. */
export declare function applyEffects(effects: Effects, changes: readonly Change[]): ActiveEffect[];
/** Отменить их. Чего после события коснулся кто-то ещё, то не трогается и возвращается в lost: решает ГМ. */
export declare function undoEffects(effects: Effects, changes: readonly Change[]): {
    effects: ActiveEffect[];
    lost: Change[];
};
export { incapacitated };
