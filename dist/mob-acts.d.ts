import { type Ability } from "./character.js";
import type { DamageType } from "./items.js";
import type { Condition, Mechanic } from "./mechanic.js";
import { type MobAct, type MobRecipe } from "./mob.js";
import { type SpellAct } from "./mob-spells.js";
import { type Face } from "./dice.js";
export type ActCost = "action" | "bonus" | "reaction" | "free" | "legendary";
export type ActShape = "one" | "self" | "cone" | "line" | "sphere" | "cube" | "cylinder";
/** Срок состояния: до конца хода цели, до конца следующего хода моба, минута с повторным спасброском, минута, пока не снимут. */
export type ActTerm = "turn" | "source" | "save" | "minute" | "stay";
export type ActStatus = Condition | "exhaustion";
/** rule есть только у числа, которое придумал мастер: столько вышло бы по правилу. */
export interface ActNumber {
    value: number;
    rule?: number;
}
/** Часть урона. type "" — тип стол спросит у мастера. n 0 — одна прибавка. */
export interface ActDamage {
    id: string;
    n: number;
    d: number;
    plus: number;
    mod: boolean;
    type: DamageType | "";
}
export interface ActState {
    id: ActStatus;
    /** Чем от него спасаются после попадания. null — ничем, без поля — спасбросок уже есть у самого действия. */ resist?: Ability | null;
    dc?: ActNumber; /** Характеристика моба, от которой считается сложность. */
    own?: Ability;
    /** У истощения срока нет: ступень держится до отдыха. */ term?: ActTerm;
}
/** Чего редактор не выражает. gm — и стол сам не разыгрывает. */
export interface ActRest {
    id: string;
    text: string;
    gm?: true;
}
export interface ActParts {
    cost: ActCost; /** Сколько легендарных действий стоит. */
    price?: number;
    limit: {
        kind: "none" | "recharge" | "day" | "slot";
        count: number;
    };
    shape?: ActShape;
    count: number;
    reach: number;
    long?: number;
    size: number;
    width?: number;
    check: {
        kind: "attack" | "save" | "auto";
        mode: "melee" | "ranged";
        number: ActNumber;
        own: Ability;
        versus: Ability;
        half: boolean;
    };
    parts: ActDamage[];
    status?: ActState;
    rest: ActRest[];
}
export type ActEdit = {
    name?: string;
    art?: string;
    cost?: ActCost;
    price?: number;
    limit?: ActParts["limit"];
    shape?: ActShape;
    count?: number;
    reach?: number; /** null — второй дальности нет. */
    long?: number | null;
    size?: number;
    width?: number;
    check?: Partial<Pick<ActParts["check"], "kind" | "mode" | "own" | "versus" | "half">>; /** null — вернуть число по правилу. */
    number?: number | null;
    parts?: readonly ActDamage[];
    status?: ActState | null; /** Убрать строку rest. */
    drop?: string;
};
export declare function readAct(r: MobRecipe, own: MobAct): ActParts;
/** Одна правка действия. Остальное в нём остаётся как было. */
export declare function changeAct(r: MobRecipe, own: MobAct, edit: ActEdit): MobAct;
/** Больше рецепт не хранит. */
export declare const mostActs = 64, mostParts = 16;
export declare const actOf: (r: MobRecipe, id: string) => MobAct | undefined;
export declare function editAct(r: MobRecipe, id: string, edit: ActEdit): MobRecipe;
export declare function addAct(r: MobRecipe, own: MobAct): {
    recipe: MobRecipe;
    id: string;
};
/** Копия встаёт следом. art — рисунок, который экран подобрал оригиналу по его номеру. */
export declare function copyAct(r: MobRecipe, id: string, art?: string): {
    recipe: MobRecipe;
    id: string;
};
export declare function dropAct(r: MobRecipe, id: string): MobRecipe;
/** Сколько таких ударов в наборе. way — номер набора, следующий за последним начинает новый. */
export declare function setStrikes(r: MobRecipe, way: number, id: string, n: number): MobRecipe;
export declare const dropWay: (r: MobRecipe, way: number) => MobRecipe;
/** Готовые действия. Дальше меняется любая часть. */
export declare const actKits: readonly {
    id: string;
    name: string;
    art: string;
}[];
export declare const addKit: (r: MobRecipe, kit: string) => {
    recipe: MobRecipe;
    id: string;
} | undefined;
/** Чем моб колдует. Пока не назвал мастер — самая сильная из трёх. */
export declare const casterOf: (r: Pick<MobRecipe, "magic" | "scores">) => Ability;
/** Число назвал мастер: эта ячейка сама больше не уйдёт. */
export declare const setSlots: (r: MobRecipe, level: number, n: number) => MobRecipe;
/** Заклинание каталога становится действием моба: его числа считаются от характеристики моба, дальше оно правится как любое.
 *  Внутри места остаются правила: сложность и бонус подставит стол в миг наложения. */
export declare function addSpell(r: MobRecipe, spell: SpellAct, limit: ActParts["limit"]): {
    recipe: MobRecipe;
    id: string;
};
/** Другая заклинательная характеристика: за ней идут все заклинания, которые считались от прежней. */
export declare function setCaster(r: MobRecipe, ability: Ability): MobRecipe;
type Rolled = {
    d: number;
    v: number;
};
export interface ActTrial {
    d20?: Rolled;
    total?: number;
    crit?: true;
    dice: (Rolled & {
        type?: string;
    })[];
    sums: {
        amount: number;
        type?: string; /** Не урон: хиты вернутся или станут временными. */
        kind?: "heal" | "temp";
    }[];
}
/** Средний урон действия, если всё вышло: попал, спасбросок провален. DMG RU, с. 278. */
export declare const meanOf: (act: Mechanic) => number;
/** Пробный бросок. Кости бросает тот, кто дал face. */
export declare function tryAct(act: Mechanic, face: Face): ActTrial;
/** Состояния, которые накладывает действие: четырнадцать и истощение на ступень. PHB RU, с. 290–292. */
export declare const actStatuses: readonly {
    id: ActStatus;
    name: string;
    art: string;
}[];
export {};
