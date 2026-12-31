import { type Ability, type Act, type Check, type Choice, type Cond, type Effect, type Event, type How, type Lasts, type Mod, type Moment, type Part, type Role, type SkillRef, type Spell, type Stat, type Step, type Thing, type Who } from "../skills/kit/index.js";
import { type Action } from "./book.js";
import { type Active, type Actor, type Aim, type Id, type Picked, type Point, type Ref, type Weapon } from "./world.js";
import { type Run } from "./runtime.js";
/** Цель существует до исхода одной атаки либо спасброска. */
export interface Decoy {
    ac: number;
    stack?: Id;
    saveAs?: Id;
    loseOnDamageFail?: true;
}
export interface Roll {
    why?: string[];
    dice?: import("../mechanic.js").PlanDie[];
    decoy?: Decoy;
    kind: Check["check"];
    stat: Stat;
    by: Id;
    faces: number[];
    bonus: number;
    dc: number;
    /** Две кости преимущества или помехи после переброса одной из них. */
    pair?: number[];
    /** Кость до чужой удачи: вторая такая же трата возвращает её (PHB 167). */
    luck?: {
        by: Ref;
        die: number;
        faces: number[];
        pair?: number[];
    };
    die: number;
    total: number;
    pass: boolean;
    crit: boolean;
    adv: boolean;
    dis: boolean;
    pending?: Hit;
    automatic?: boolean;
    sense?: "sight" | "hearing" | "smell";
    ability?: Ability;
    fixed?: boolean;
    cancelled?: boolean;
    critFrom?: number;
    ac?: number;
    closeCrit?: boolean; /** Новая цель удара, который увели ответом. */
    aside?: Id;
    against?: Extract<Check, {
        check: "save";
    }>["against"];
}
export interface Blow {
    item?: Id;
    adjusted?: true;
    critDice?: number;
    mode: "melee" | "ranged";
    tags: string[];
    props: string[];
    ability?: Ability; /** Чем бьёт существо, чьё попадание готовым числом стоит в блоке. */
    arm?: Ability;
    weapon?: Weapon;
    range: number;
    crit?: boolean;
}
export interface Portion {
    groups?: import("./reroll.js").Group[];
    amount: number;
    type: string;
    magical: boolean;
    faces: number[];
    ignore?: Extract<Step, {
        do: "damage";
    }>["ignores"] | "share";
}
export interface Hit {
    pieces: Portion[]; /** Виды урона, который попадание ещё только нанесёт. */
    types?: string[];
    scale: number;
    less: number;
    minHp?: number;
    ignoreResist?: boolean;
    weak?: boolean;
    resist?: boolean;
    transfer?: Id; /** Какую долю дошедшего урона забирает связанный. */
    split?: {
        to: Id;
        share: number;
        up?: true;
    };
    shared?: true;
}
export interface Casting {
    /** Наложено вовсе без составляющих. */ mute?: true;
    menu?: boolean;
    metamagic?: boolean;
    noMetamagic?: true;
    firstSave?: Id[];
    retype?: {
        from: string;
        to: string;
    };
    part?: number;
    choices?: Picked;
    magic?: import("./world.js").MagicSource;
    spell: Spell;
    slot: number;
    by: Id;
    tweaks: Extract<Step, {
        do: "spell";
    }>[];
    spare: Id[];
    noHalf?: Id[];
    stopped?: boolean;
    origin?: Point;
    /** Где прошло заклинание: накрытые области и отрезки до целей. */
    swept?: Swept[];
    /** Кому ещё досталось заклинание «на себя» (PHB 240). */
    also?: Id[];
}
export interface Swept {
    at: Point;
    to?: Point;
    area?: import("./world.js").Area;
    feet?: number;
    width?: number;
}
export interface Signal {
    released?: Id;
    /** Уходит, не вызывая обычного удара вслед. */
    spared?: true;
    automatic?: true;
    intercept?: {
        weapon: string;
        decided?: boolean;
    };
    maxHealing?: boolean;
    healing?: Portion;
    key: string;
    at: Moment;
    actor: Id;
    victim: Id;
    ref?: Ref;
    through?: Ref;
    via?: Thing;
    how?: How;
    check?: Roll;
    blow?: Blow;
    hit?: Hit;
    casting?: Casting;
    stopped?: boolean;
    redirect?: Id;
    decoy?: Decoy;
    repeatEntry?: true;
    distance?: number;
    after?: number;
    cast?: Id;
    cause?: Id;
    active?: Active;
    n?: number;
    movement?: "own" | "force" | "teleport";
    from?: Point;
    to?: Point;
    dealt?: Record<string, number>;
    slot?: number;
    magic?: boolean;
    prior?: Signal;
    /** Сколько целей у действия. Это видит и защита того, кто бросает против него. */
    aimed?: number;
}
export interface Source {
    entry?: Action;
    live?: Active;
    item?: Id;
    owner: Id;
    source: Id;
    bearer: Id;
    key: string;
    parts: readonly Part[];
    mods: readonly Mod[];
}
export interface Frame extends Source {
    change?: Frame;
    noMetamagic?: true;
    spot?: Point;
    /** Клетка, о которой спрашивают условие местности, если это не место самого участника. */
    ground?: Point;
    stored?: import("./world.js").Stored;
    release?: import("./world.js").Stored;
    site?: Id;
    /** Компонент может остаться привязкой эффекта, но не источником действия. */
    component?: Id;
    /** Выбран предмет на видимой фигуре. Номер остаётся внутри Core. */
    equipment?: {
        holder: Id;
        item?: Id;
        bundle?: Id[];
    };
    cell?: {
        at: Point;
        target: Id;
        blind?: true;
        empty?: true;
        place?: Id;
    };
    share?: number;
    r: Run;
    by: Id;
    target: Id;
    part?: Part;
    index: number;
    aim: Aim;
    picks: Picked;
    slot: number;
    /** Внешняя цена прямой выдачи заклинания у существа. */
    grant?: Part;
    cast: string;
    signal?: Signal;
    action?: Act | SkillRef;
    spell?: Spell;
    casting?: Casting;
    /** Вид урона исходного удара, когда его последствие достаётся другой цели. */
    blowType?: string;
    /** Что дошло до цели от шага урона, по видам. */
    dealtOf?: Record<string, number>;
    blow?: Blow;
    roll?: Roll;
    dealt: number;
    healed: number;
    spent: number;
    rolled: number;
    hitDice?: number;
    available?: number;
    power?: number;
    overkill?: number;
    die?: number;
    chosen?: Id[]; /** Следующий удар серии можно отложить и сперва пройти. */
    wait?: true;
    leap?: true; /** Сколько футов сдвинул последний шаг. */
    feet?: number;
    count?: number;
    origin?: Id; /** Кого уже били удары этой серии. */
    struck?: Id[]; /** Кого этим ударом бить нельзя. */
    except?: readonly Id[];
    summoned?: Id;
    item?: Id;
    focus?: Id;
    area?: string;
    half?: boolean;
    crit?: boolean;
    itemSpell?: Ref;
    noMaterials?: boolean;
    noComponents?: boolean;
    noConcentration?: boolean;
    before?: Frame;
    skip?: Set<string>;
    shared?: Map<string, number[]>;
    block?: number;
}
export declare const ability: (id: string | undefined) => Ability | undefined;
export declare const numbers: (f: Frame) => Actor;
/** Все призванные этим же заклинанием: событие стаи касается того, с кем случилось. */
export declare const pack: (f: Frame) => Id[];
export declare function role(f: Frame, who: Role): Id;
export declare function matches(f: Frame, who: Who, id: Id): boolean;
export declare function picks(f: Frame, c: Choice): readonly string[];
export declare function picked(f: Frame, c: Choice, v: Thing): boolean;
export declare function selected(f: Frame, c: Choice): Thing | undefined;
export declare function seed(r: Run, owner: Id, target?: string): Frame;
export declare function frame(r: Run, s: Source, part: Part | undefined, index: number, signal?: Signal, aim?: Aim): Frame;
export declare function unitSource(r: Run, unit: Actor, entry: Action, live?: Active, bearer?: string): Source;
export declare function alongside(effect: Effect): Effect[];
export declare function canHearEvent(f: Frame, hook: Event, e: Signal): boolean;
export declare function noticeTarget(f: Frame): {
    to?: string | undefined;
    at?: Point | undefined;
    place?: string | undefined;
};
/** Одна ссылка в журнале для нарисованного места и действующей области. */
export declare function siteOf(f: Frame): string | undefined;
export declare function noticeSite(f: Frame): {
    site: string;
} | {
    site?: undefined;
};
/** Кто вызвал урон или бросок. За место и наложение отвечает тот, кто их создал. */
export declare const sourceOf: (f: Frame) => string;
/** Шаг записи, который повесил это наложение или призвал существо. */
export declare function linkedStep(r: Run, a: Active): {
    ends?: Event[];
    lasts?: Lasts;
    on?: Event;
    then?: Step[];
    also?: readonly Mod[];
    staysIf?: readonly Cond[];
    extra?: Lasts;
    freeWhenMasterUnable?: true;
} | undefined;
