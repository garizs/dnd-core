import type { Protection } from "./combat.js";
import type { Ability } from "./character.js";
import type { ActiveEffect, Condition, DamageType, Dice, Effect, Filter, Mechanic, Mod, Outcome, Peril, PlanDie, RollKind, RollPart, Size, When } from "./mechanic.js";
export type Effects = readonly ActiveEffect[];
/** PHB RU, с. 222, 248, XGE RU, с. 157. При перенаправлении способ удара
 * остаётся исходным. Дальность ответа считают от фактического получателя. */
export declare function answersHit(one: NonNullable<ActiveEffect["reacts"]>[number], close: boolean, distance: number): boolean;
/** Кто и чем виноват: подпись, номер наложения, кто его наложил. */
export interface Reason {
    label: string;
    uid?: string;
    source?: string;
    /** «Отравленный: помеха атакам и проверкам». */ text?: string;
}
/** Факты сцены. Чего приложение не знает, то не отвечает или отвечает undefined. */
export interface Facts {
    /** Дополнительная кость против своей добычи. XGE RU, с. 55. */
    preyDefense?(who: string, by: string): PlanDie | undefined;
    /** Расстояние до преследователя этой цели, которого призвал by. */
    pursuit?(who: string, by: string): {
        feet: number;
        saveFeet: number;
    }[];
    auras?(id: string): {
        modifiers: {
            label: string;
            mod: Mod;
        }[];
    } | undefined;
    sees?(viewer: string, seen: string): boolean | undefined;
    /** Не дальше 5 футов. */
    near?(a: string, b: string): boolean | undefined;
    /** by — кто спрашивает: «схвачен мной». */
    fits?(id: string, filter: Filter, by?: string): boolean | undefined;
    hp?(id: string): number | undefined;
    /** Собственные свойства существа: иммунитеты и сопротивления моба, вида, вещи. */
    own?(id: string): readonly {
        mod: Mod;
        label: string;
    }[] | undefined;
    /** Футы между ближайшими краями. */
    feet?(a: string, b: string): number | undefined;
    ally?(a: string, b: string): boolean | undefined;
    /** Есть ли у who дееспособный союзник в 5 футах от target. */
    pack?(who: string, target: string): boolean | undefined;
    meleeSupport?(who: string, target: string): string | undefined;
    /** Не дальше feet футов от носителя другой, на ком такое же наложение того же источника. */
    kin?(bearer: string, key: string, source: string, feet: number): boolean | undefined;
    /** Чей сейчас ход. Вне боя ходов нет. */ now?(): {
        round: number;
        turn: string;
    } | undefined;
    /** Полагается ли на зрение и поддаётся ли обману: слепое и истинное зрение видят иначе. */
    fooled?(viewer: string, seen: string): boolean | undefined;
    /** Сколько прибавило бы к этому броску владение, которого ещё нет: к спасброску без владения, к навыку без компетентности. */
    mastery?(id: string, roll: {
        save: Ability;
    } | {
        skill: string;
    }): number | undefined;
    /** Каким уроном задело существо с начала его прошлого хода: Body.took. */
    took?(id: string): readonly DamageType[] | undefined;
    /** Держит ли заклинание концентрацией. */
    focused?(id: string): boolean | undefined;
    /** Места, в которых оно стоит: «солнечный свет», «текучая вода». */
    inside?(id: string): readonly string[] | undefined;
}
export type Need = "source" | "attacker" | "target" | "ability" | "sight" | "hearing" | "social" | "magic" | "pack" | "threat" | "other";
export interface Unknown extends Reason {
    need: Need;
    mod: Mod;
}
/** Раунд, к которому эффект точно кончится сам. Без срока — Infinity. */
export declare const lastRound: (e: Pick<ActiveEffect, "since" | "until">) => number;
/** PHB RU, с. 273, 275. Неизвестный источник не считаем существом указанного вида. */
export declare const causedBy: (facts: Facts | undefined, source?: string, by?: Filter["type"]) => boolean;
/** Иммунитет к состояниям: свой и от наложений. */
export declare function conditionImmunity(effects: Effects, who: string, facts?: Facts, source?: string): Map<Condition, Reason>;
/** PHB RU с. 68, 79. После удара спасбросок только от состояний, к которым цель невосприимчива.
 * Любой иной исход, цена для источника или отдельное последствие сохраняют бросок. */
export declare function onlyImmuneConditions(effects: Effects, who: string, outcome: Outcome, facts?: Facts, source?: string): boolean;
/** 7.13. Один бросок на всех. Союзники тоже участвуют, невосприимчивые не тратят запас.
 * Хиты облика сообщает вызывающий. При равенстве сохраняется порядок целей. */
export declare function poolRecipients(pool: Extract<Effect, {
    kind: "pool";
}>, total: number, targets: readonly string[], effects: Effects, facts: Facts, only?: Filter, source?: string): string[];
export interface Standing {
    acting: ActiveEffect[];
    /** Слабее такого же действующего: ждёт, пока тот кончится. */
    waiting: ActiveEffect[];
    /** Приостановлен иммунитетом: яд в окаменевшем. */
    suspended: ActiveEffect[];
}
export declare function standing(effects: Effects, who: string, facts?: Facts): Standing;
/** Состояния и все их причины. Состояние держится, пока жива последняя. */
export declare function conditionsOf(effects: Effects, who: string, facts?: Facts): Map<Condition, ActiveEffect[]>;
export declare const incapacitated: (effects: Effects, who: string, facts?: Facts) => boolean;
/** Не смешиваем дальность слабого света с кругом более сильного. PHB RU, с. 275. */
export declare const carriedLights: (effects: Effects, who: string) => {
    power: number;
    bright: number;
    dim: number;
}[];
/** Дальность зрения и света в футах от носителя. Свет нескольких источников не суммируется. */
export declare function visionWith(effects: Effects, who: string, darkvision?: number): {
    darkvision: number;
    light?: {
        bright: number;
        dim: number;
    } | undefined;
};
/** На сколько футов носитель видит невидимое: «Третий глаз», PHB RU, с. 119, «Истинное зрение», с. 238. */
export declare const seesInvisible: (effects: Effects, who: string) => number;
/** hit — попала ли атака, о которой речь. */
export interface Sides {
    effects: Effects;
    bearer: string;
    effect?: ActiveEffect;
    other?: string;
    hit?: boolean;
    chase?: boolean;
    strike?: StrikeKind; /** Бросок против заклинания или другой магии. */
    magic?: boolean;
    facts?: Facts;
}
/** Чем ударили: ближний бой или дальний, какой в ударе урон. */
export interface StrikeKind {
    mode: "melee" | "ranged";
    types: readonly DamageType[];
}
/** undefined — не хватает факта, need говорит какого. */
export declare function holds(when: When | undefined, s: Sides): {
    ok: boolean | undefined;
    need?: Need;
};
/** Чьё проклятие открывает носителя этой атаке. «Путь к могиле», XGE RU, с. 34: бьёт сам источник или его союзник. */
/** Что лечащее заклинание этого существа даёт сверх себя: кость или число, кому и от какого эффекта. */
export declare const afterHealOf: (effects: Effects, who: string, facts?: Facts) => {
    dice: Dice | {
        fixed: number;
    };
    within?: number;
    recipients?: "inside";
    name: string;
    key?: string;
}[];
export declare const exposedTo: (effects: Effects, target: string, attacker: string, facts?: Facts) => Reason | undefined;
export interface RollQuery {
    /** Против заклинания или другой магии. Не указано — неизвестно. */ magic?: boolean;
    /** Чем грозит провал спасброска. */ threat?: readonly Peril[];
    /** Удар вслед. */ chase?: boolean;
    /** Каким оружием бьют: номер атаки героя. */ arms?: string;
    alertTarget?: boolean;
    who: string;
    kind: RollKind;
    ability?: Ability;
    /** Проверка конкретного навыка, не любой проверки той же характеристики. */
    skill?: string;
    /** Кто заставил спасаться или из чьего захвата вырываются. */
    saveFrom?: string;
    escapeFrom?: string;
    /** Только атака оружием, включая безоружный удар (XGE RU, с. 157). */
    weapon?: boolean;
    /** Ближняя ли это атака. */ melee?: boolean;
    /** По кому атака или с кем общение. */
    target?: string;
    /** Проверка требует зрения или слуха. Не указано — неизвестно. */
    needs?: "sight" | "hearing" | "none";
    /** Проверка в общении. Не указано — неизвестно. */
    social?: boolean;
}
export interface Offer {
    uid: string;
    label: string;
    die: PlanDie;
}
export interface RollMods {
    advantage: Reason[];
    disadvantage: Reason[];
    /** Кости, которые прибавляются сами, для planD20. */
    dice: PlanDie[];
    parts: RollPart[];
    /** Провал без броска. */
    autoFail?: Reason;
    /** Любое попадание — крит. */
    criticalOnHit?: Reason;
    /** Крит уже с такой грани. */ critFrom?: number;
    /** Кости, которые игрок может потратить: до броска или после, withDie. Потраченная гасит эффект через useUp. */
    offers: Offer[];
    /** Грань к20 меньше этой считается за неё: «Дракон», TCE RU, с. 39. */ min?: number;
    /** Эти грани к20 перебрасываются один раз. */ reroll?: number[];
    /** Наложения со счётчиком uses, которые этот бросок расходует сам. */
    uses: string[];
    unknown: Unknown[];
}
/** Вопрос к игроку или ГМу, когда факта нет. */
export declare const hintText: ({ label, need, mod }: Unknown) => string;
/** Что эффекты добавляют к одному броску: свои и, для атаки, висящие на цели. */
export declare function rollMods(effects: Effects, q: RollQuery, facts?: Facts): RollMods;
export interface StatChange {
    value: number;
    parts: RollPart[];
}
/** КД, скорость, максимум хитов поверх обычного расчёта. Сначала прибавки, затем умножение вниз, затем нижняя граница.
 *  only — часть расчёта: приложение само ставит прибавку до истощения, а полёт и плавание только умножает. */
export declare function statWith(effects: Effects, who: string, stat: "ac" | "speed" | "hpMax", base: number, facts?: Facts, only?: "flat" | "times", /** Против кого, если это важно. */ other?: string): StatChange;
/** Другая основа КД без доспеха: «Доспехи мага». */
export declare const acBases: (effects: Effects, who: string, facts?: Facts) => {
    label: string;
    uid?: string;
    source?: string;
    /** «Отравленный: помеха атакам и проверкам». */ text?: string;
    base: number;
    plus: ("cha" | "con" | "dex" | "int" | "str" | "wis")[];
}[];
/** Способы движения, которых у существа не было: «Полёт». */
export declare const extraSpeeds: (effects: Effects, who: string, facts?: Facts) => {
    label: string;
    uid?: string;
    source?: string;
    /** «Отравленный: помеха атакам и проверкам». */ text?: string;
    mode: "burrow" | "climb" | "fly" | "swim";
    feet: number | "walk";
}[];
/** Своё у существа, без наложений. bare — что остаётся от КД без основы: щит, кольцо. Нет bare — надет доспех, другая основа не действует. */
export interface OwnArmor {
    ac: number;
    bare?: number;
    mods?: Partial<Record<Ability, number>>;
}
/** КД со всеми наложениями: сначала лучшая основа, затем прибавки и нижняя граница. Смена основы видна в parts под именем эффекта. */
export declare function armorClass(effects: Effects, who: string, { ac, bare, mods }: OwnArmor, facts?: Facts, /** Кто бьёт. */ other?: string): StatChange;
export type SpeedMode = "walk" | "fly" | "swim" | "climb" | "burrow";
export type Speeds = {
    walk: number;
} & Partial<Record<SpeedMode, number>>;
/** Все скорости с наложениями. Прибавка идёт только ходьбе, данный эффектом способ движения берётся, если он быстрее своего.
 *  Затем множители всем видам, каждый с округлением вниз, истощение первым. Нельзя двигаться — везде 0. Чего у существа нет, того нет и в ответе. */
export declare function speedsWith(effects: Effects, who: string, own: Speeds, facts?: Facts): Speeds;
/** PHB RU, с. 225. Общее число атак за ход ограничено и в Мультиатаке.
 * Ограничение берём у действующего наложения, без сложения двух одинаковых. */
export type TurnLimits = Partial<Record<"oneOf" | "attacks", {
    n: number;
    why: Reason;
}>>;
export declare function turnLimits(effects: Effects, who: string, facts?: Facts): TurnLimits;
interface SpentTurn {
    action?: string | boolean | null;
    bonus?: string | boolean | null;
    limited?: boolean;
    attacks?: number;
}
/** Новая атака, уже оплаченное продолжение серии либо цена начала действия. */
export declare function turnLimit(limits: TurnLimits | undefined, t: SpentTurn, cost: string): string | undefined;
/** Действие уже обещано заклинанию не ниже этого круга. */
export declare const owesSpell: (effects: Effects, who: string) => number | undefined;
/** На сколько футов поднят над землёй заклинанием: «Левитация», PHB RU, с. 234. */
export declare const liftOf: (effects: Effects, who: string, facts?: Facts) => number;
export type Banned = "action" | "bonus" | "reaction" | "move" | "speak" | "audible" | "verbal" | "spells" | "cast";
/** Причина отказа: «Парализованный». ГМ может провести действие принудительно, это решает стол.
 *  Что запрещает действия, запрещает и бонусные (PHB RU, с. 189). */
export declare const forbidden: (effects: Effects, who: string, what: Banned, facts?: Facts) => Reason | undefined;
/** PHB RU, с. 104. Когда другие не слышат героя (89–90), речь остаётся
 * возможной. Спрошенная способность должна требовать именно слышимости. */
export declare function inaudible(effects: Effects, who: string, deafened: boolean, listener?: {
    id: string;
    effects?: Effects;
}): boolean;
/** Нельзя атаковать очаровавшего и приближаться к тому, кто напугал. */
export declare const forbiddenToward: (effects: Effects, who: string, other: string, what: "approachSource" | "attackSource", facts?: Facts) => Reason | undefined;
/** Почему этот не бьёт вслед идущему, хотя реакция есть: «Щегольство» и «Эфирный шаг», XGE RU, с. 49, 54. */
export declare const spared: (effects: Effects, guard: string, mover: string, facts?: Facts) => Reason | undefined;
/** Лишняя атака в действии «Атака»: чьё это наложение и что она добавляет. */
export declare function extraStrike(effects: Effects, who: string, facts?: Facts): {
    uid: string;
    label: string;
    dice: Dice;
} | undefined;
/** Сколько ударов оружием в действии «Атака» с тем, что сейчас на герое. */
export declare const strikesWith: (effects: Effects, who: string, perAction: number) => number;
/** Сколько ударов в действии «Атака» даёт заклинание само: «Трансформация Тензера», XGE RU, с. 167. */
export declare const giftedStrikes: (effects: Effects, who: string) => number;
/** Труднопроходимая местность не задерживает. */
export declare const unhindered: (effects: Effects, who: string) => boolean;
/** Чем бьют: вещь, её вид, своя ли в ней магия. fist: руками, это не оружие. */
export interface Arms {
    id: string;
    base?: string;
    magical?: boolean;
    fist?: boolean;
    ranged?: boolean;
}
/** Наложения на оружие, которым бьют: какое подходит, то и действует. Остальные на этот удар не влияют. */
export declare const armsEffects: (effects: Effects, who: string, arms: Arms) => Effects;
/** Первый удар закрепляет наложение за этим оружием. */
export declare const boundArms: (effects: Effects, who: string, arms: Arms) => {
    uid: string;
    key: string;
}[];
/** Тот же удар оружием, на которое наложена магия: другая кость, другая характеристика или вовсе другой урон. own — модификатор, с которым бьют без неё. */
type HandBlow = {
    toHit: number;
    damage: string;
    own?: number;
};
export declare const inHand: (effects: Effects, who: string, arms: Arms, blow: HandBlow) => {
    toHit: number;
    damage: string;
    type?: DamageType; /** Только вид, остальное у удара своё. */
    kind?: DamageType;
    label: string;
} | undefined;
type Weapon = {
    id: string;
    base?: string;
    magical?: boolean;
    unarmed?: boolean;
    ability?: Ability;
    toHit: number;
    damage: string;
    damageType?: string | null;
    extraDamage?: readonly unknown[];
};
/** PHB RU, с. 147, 224, 240, 277. Базовый удар до к20. Только стол подтвердит выбор оружия и расход.
 * У метательного оружия с двумя дистанциями выстрел может заменить весь урон только при броске. */
export declare function prepareWeapon<T extends Weapon>(all: Effects, who: string, weapon: T, { ranged, own, thrown }: {
    ranged: boolean;
    own?: number;
    thrown?: boolean;
}): {
    attack: T;
    effects: Effects;
    arms: Arms;
    held: {
        toHit: number;
        damage: string;
        type?: DamageType; /** Только вид, остальное у удара своё. */
        kind?: DamageType;
        label: string;
    } | undefined;
    bound: {
        uid: string;
        key: string;
    }[];
    shot: {
        type: "acid" | "bludgeoning" | "cold" | "fire" | "force" | "lightning" | "necrotic" | "piercing" | "poison" | "psychic" | "radiant" | "slashing" | "thunder";
        formula: string;
    } | undefined;
    uses: string[];
};
/** Урон оружием от этой характеристики вдвое меньше: «Луч слабости», PHB RU, с. 236. */
/** XGE RU, с. 147. Потоки в одной клетке не делят одно падение несколько раз. */
export declare const halvesFall: (effects: Effects, who: string, facts?: Facts) => boolean;
export declare const halvesDamage: (effects: Effects, who: string, ability: Ability | undefined, facts?: Facts) => Reason | undefined;
/** Кто нападает на носителя, сначала спасается: «Убежище», PHB RU, с. 284. */
export declare const guardOf: (effects: Effects, who: string, facts?: Facts) => {
    check: import("./mechanic.js").Check;
    why: Reason;
} | undefined;
/** Двойники: сколько их осталось, говорит запас применений. PHB RU, с. 252. */
export declare const imagesOf: (effects: Effects, who: string, facts?: Facts) => {
    uid: string;
    label: string;
    left: number;
} | undefined;
/** PHB RU, с. 252. С такой грани к20 удар достаётся двойнику, и такой у него КД. */
export declare const imageFrom: (left: number) => number;
export declare const imageArmor: (dex: number) => number;
/** Кому достаётся тот же урон: «Охраняющая связь», PHB RU, с. 252. */
export declare const sharedWith: (effects: Effects, who: string, facts?: Facts) => {
    from: string;
    why: Reason;
}[];
/** Оружие в руке стало магическим: «Священное оружие», PHB RU, с. 86. */
export declare const hallowed: (effects: Effects, who: string, arms: string) => boolean;
/** На цели метка этого героя: «Скрытая атака» не ждёт преимущества. XGE RU, с. 51. */
export declare const openedBy: (effects: Effects, target: string, who: string, facts?: Facts) => boolean;
/** Дополнительные действия с ограничением: «Ускорение». */
export declare const granted: (effects: Effects, who: string, facts?: Facts) => {
    label: string;
    uid?: string;
    source?: string;
    /** «Отравленный: помеха атакам и проверкам». */ text?: string;
    only: string[];
}[];
/** Эффект целиком гасит это правило: «Щит» против «Волшебной стрелы». */
export declare const blocks: (effects: Effects, who: string, rule: string, facts?: Facts) => Reason | undefined;
/** Заклинание наложено снаружи и до этого существа не доходит. level — круг самого заклинания. */
export declare const shutOut: (effects: Effects, who: string, caster: string, level: number, facts?: Facts, school?: string) => Reason | undefined;
/** PHB RU, с. 243. Магический датчик видит клетку, но не защищённое существо. */
export declare const veiled: (effects: Effects, who: string) => boolean;
/** Почему максимум хитов этого существа не уменьшить. */
export declare const keepsMax: (effects: Effects, who: string, facts?: Facts) => Reason | undefined;
export declare const crawling: (effects: Effects, who: string, facts?: Facts) => boolean;
/** PHB RU, с. 234 и 237. Запрет сильнее наибольшего лечения. На временные хиты не действует. */
export declare function healingRule(effects: Effects, who: string, facts?: Facts): "max" | "none" | undefined;
export declare function protectionFrom(effects: Effects, who: string, type: DamageType, facts?: Facts, magical?: boolean, weapon?: boolean): Protection & {
    reasons: Reason[];
};
/** Успех спасброска, который оставил бы половину урона, не оставляет ничего: «Круг силы», PHB RU, с. 233. */
export declare const shrugsOff: (effects: Effects, who: string, magic: boolean, facts?: Facts) => Reason | undefined;
/** Чем в счётчиках хода отмечена доплата «раз в свой ход». */
export declare const riderKey: (e: Pick<ActiveEffect, "key">) => string;
/** Доплата к попаданию attacker по target: метка на цели или усиление на самом атакующем. weapon — вид урона оружия, которым ударили:
 *  без него доплата к удару оружием не действует. */
export declare const hitExtras: (effects: Effects, attacker: string, target: string, facts?: Facts, weapon?: DamageType, melee?: boolean, { arms, keen, blow }?: {
    arms?: string; /** С преимуществом. */
    keen?: boolean; /** Вид самого урона, хоть бы и от заклинания. */
    blow?: DamageType;
}) => {
    label: string;
    uid?: string;
    source?: string;
    /** «Отравленный: помеха атакам и проверкам». */ text?: string;
    fromTarget?: true | undefined;
    spends?: string | undefined;
    dice: Dice;
    type: "acid" | "bludgeoning" | "cold" | "fire" | "force" | "lightning" | "necrotic" | "piercing" | "poison" | "psychic" | "radiant" | "slashing" | "thunder";
    apart?: true | undefined;
    turn?: string | undefined;
    whole?: true | undefined;
}[];
/** Прибавка источника к любому его урону по носителю, не только к попаданию: «Проклятие Ведьмовского клинка», XGE RU, с. 36. */
export declare const harmExtras: (effects: Effects, source: string, target: string, facts?: Facts) => {
    label: string;
    uid?: string;
    source?: string;
    /** «Отравленный: помеха атакам и проверкам». */ text?: string;
    dice: Dice;
    type?: "acid" | "bludgeoning" | "cold" | "fire" | "force" | "lightning" | "necrotic" | "piercing" | "poison" | "psychic" | "radiant" | "slashing" | "thunder" | undefined;
}[];
/** Добавка к любому урону этих видов по носителю, не чаще раза в ход: когда сработала, стол отмечает у наложения. */
export declare const woundExtras: (effects: Effects, who: string, types: readonly string[], facts?: Facts) => {
    label: string;
    source?: string;
    /** «Отравленный: помеха атакам и проверкам». */ text?: string;
    dice: Dice;
    type: "acid" | "bludgeoning" | "cold" | "fire" | "force" | "lightning" | "necrotic" | "piercing" | "poison" | "psychic" | "radiant" | "slashing" | "thunder";
    uid: string;
}[];
/** Сопротивление этому виду урона пропало: «Проклятье стихий», XGE RU, с. 162. */
export declare const resistLost: (effects: Effects, who: string, type: string, facts?: Facts) => boolean;
/** Почему цель удара выбирает случай, а не сам бьющий. */
export declare const astray: (effects: Effects, who: string, facts?: Facts) => Reason | undefined;
/** Наложения носителя, по которым who всегда знает, где он. */
export declare const trackedBy: (effects: Effects, bearer: string, who: string) => boolean;
/** Размер с наложенным: сначала рост до названного размера, затем на размер больше или меньше. */
export declare const grownSize: (own: Size, effects: Effects) => Size;
/** PHB RU, с. 92. Порядок видов задан записью и ничего не говорит о порядке существ на карте. */
export declare function presentKinds(rule: Extract<Mod, {
    presence: unknown;
}>, creatures: readonly {
    kind?: string;
    feet: number;
}[], favored?: boolean): string[];
export declare const effectLines: (e: Pick<ActiveEffect, "mods" | "conditions" | "chosen"> & Partial<Pick<ActiveEffect, "until" | "tick" | "reacts" | "signs">>) => string[];
/** То же, что modLine, числом и знаком: рисует компонент Signs, одинаково на всех экранах. say — фразой, её читают по касанию.
 *  word — слово рядом, когда одного знака мало. К20 без слова значит удар: так его рисует и сама атака. */
export type Sign = {
    say: string;
    word?: string;
} & ({
    kind: "roll";
    mode?: "advantage" | "disadvantage";
    add?: string;
} | {
    kind: "damage";
    add: string;
    type?: DamageType;
} | {
    kind: "temp" | "armor" | "hits" | "sight" | "light";
    add: string;
} | {
    kind: "move";
    way: "walk" | "fly" | "swim" | "climb" | "burrow";
    add: string;
}
/** resist — половина, immune — ничего, weak — вдвое. */
 | {
    kind: "ward";
    how: "resist" | "immune" | "weak";
    types: DamageType[];
}
/** off — это состояние не действует. */
 | {
    kind: "state";
    id: Condition;
    off?: true;
}
/** Действие или реакция: лишнее либо, off, отнятое. */
 | {
    kind: "turn";
    of: "action" | "reaction";
    off?: true;
} | {
    kind: "word";
});
/** Что делает наложение, знаками. self — читает тот, на ком оно. */
export declare const effectSigns: (e: Pick<ActiveEffect, "mods" | "conditions" | "chosen"> & Partial<Pick<ActiveEffect, "until" | "tick" | "reacts" | "signs">>, self?: boolean) => Sign[];
/** Наложения исхода словами, вместе с тем, во что они перейдут по счёту провалов. */
export declare const resultLines: (act: Pick<Mechanic, "check" | "outcome">) => string[];
/** То же, что resultLines, знаками. */
export declare const resultSigns: (act: Pick<Mechanic, "check" | "outcome">, self?: boolean) => Sign[];
/** Чем грозит провал: состояниями из исхода и ядом, если он ранит. По этому «Дварфская устойчивость» и «Храбрый» узнают свой спасбросок. */
export declare function perilOf(act: Pick<Mechanic, "check" | "outcome">): Peril[];
/** Чем кончится действие, если сработает: состояния, размер, истощение. Игрок видит это на плашке до подтверждения.
 *  Из одного исхода больше трёх состояний разом не бывает: там бросают, какое выпадет, и заранее его не знают. */
export declare function resultsOf(act: Pick<Mechanic, "check" | "outcome">): {
    states: Condition[];
    grows?: string;
    tires?: true; /** Уйдёт с поля, число — с какой грани к20 в конце каждого хода. */
    away?: true | number;
};
export {};
