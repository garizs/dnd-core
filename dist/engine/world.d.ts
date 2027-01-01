import type { Ground, Renew, Way } from "../skills/kit/index.js";
import type { Book } from "./book.js";
export type Id = string;
export type Ref = string;
export type Point = {
    x: number;
    y: number;
    z?: number;
};
export type Scores = Record<string, number>;
export type Picked = Record<Ref, readonly string[]>;
export type Face = number | readonly number[];
export type Answer = Face | string | readonly string[] | Point | import("../mechanic.js").RollInput;
export type Answers = Readonly<Record<string, Answer>>;
export type Area = {
    s: "sphere" | "cube" | "cone" | "line" | "cylinder" | "wall" | "square" | "cells" | "hemisphere";
    size: number;
    height?: number;
    depth?: number;
    width?: number;
    thick?: number;
    ring?: number;
    bottomRadius?: number;
    cells?: Point[];
    direction?: Point;
    angle?: number;
    crossing?: true;
    side?: "left" | "right" | "inside" | "outside";
    maxRing?: number;
    count?: number;
    least?: number;
    /** Отсчёт от вещи в клетке, как у ауры, а не от точки сетки. */ reach?: true;
};
/** На проводе нет подсказок о стенах, укрытиях и точках с этой стороны препятствия.
 * Из значений игрока принимаем только обвод и положение, остальное выводим по записи. */
export type Template = Pick<import("../geometry/areas.js").Area, "kind" | "size" | "angle" | "width" | "origin" | "hollow">;
export interface Build {
    classes?: Scores;
    /** Уровни, подтверждённые карточками прежнего листа без полных данных. */
    classFloor?: Scores;
    subclasses?: string[];
    race?: string;
    ancestry?: string[];
    feats?: string[];
    selected?: string[];
    excluded?: string[];
    /** Заученные заклинания без подготовки и отдельно подготовленные из книги. */
    learned?: string[];
    spellbook?: string[];
    prepared?: string[];
    choices?: Picked;
}
export interface Weapon {
    thrown?: {
        normal: number;
        long: number | null;
    };
    id: Id;
    name: string;
    mode: "melee" | "ranged";
    tags: string[];
    props: string[];
    range: number;
    long?: number;
    ability: string;
    dice: [number, number];
    damage: string;
    proficient: boolean;
    hit?: number;
    plus?: number;
    flat?: number;
    /** own: ещё кости самого оружия, «2к6 + 1к4» своей вещи. */
    extra?: {
        dice: [number, number];
        type: string;
        flat?: number;
        own?: true;
    }[];
}
export interface Item {
    id: Id;
    kind: string;
    name: string;
    count: number;
    ref?: Ref;
    weapon?: Weapon;
    worn?: boolean;
    held?: boolean;
    attuned?: boolean;
    magic?: boolean;
    stats?: {
        acBonus?: number;
        abilityBonuses?: Scores;
    };
    tags?: string[];
    enchantments?: Ref[];
    skill?: Ref;
    spell?: Ref;
    baseId?: string;
    magicId?: string;
    active?: boolean;
    materials?: Ref[];
    gold?: number;
    weight?: number;
    handed?: number;
    owner?: Id;
    maker?: Id;
    armor?: {
        cat: string;
        base: number;
        dex: boolean;
        max: number | null;
        stealth: boolean;
        str: number;
    };
}
export interface Resource {
    used: number;
    max: number;
    renew: Renew;
    die?: number;
    recharge?: number;
}
export interface Economy {
    interaction?: boolean;
    deathSave?: true;
    action: number;
    bonus: number;
    reaction: number;
    attacks: number;
    moved: number;
    legendary: number;
    odd?: true;
    trail: Point[];
    attacked: Id[];
    hurt: number;
    spells: {
        ref: Ref;
        bonus: boolean;
        level: number;
    }[];
    ordered?: boolean;
    dodging?: boolean;
    disengaged?: boolean;
    surprised?: boolean;
    /** Начатая серия существа: сколько ударов каждого шага осталось. Между ними можно идти (PHB, с. 190). */
    series?: {
        key: string;
        part: number;
        left: number[];
    };
}
export interface MagicSource {
    stock?: string;
    fixedSlot?: number;
    mod?: number;
    id: string;
    cls?: string;
    ability: string;
    dc?: number;
    hit?: number;
    via?: Ref;
    free?: boolean;
    prepared?: boolean;
    /** Ритуал: без ячейки, на десять минут дольше, поэтому только вне боя (PHB 2014, с. 201). */ ritual?: boolean;
}
export interface Body {
    magic?: Record<Ref, MagicSource[]>;
    name: string;
    species?: Ref;
    type: string;
    kinds: string[];
    size: string;
    alignment?: string;
    cr?: number;
    level: number;
    prof?: number;
    scores: Scores;
    saves: Scores;
    skills: Scores;
    trained: string[];
    expertise: string[];
    casting?: string;
    spellAttack?: number;
    spellDc?: number;
    ac?: number;
    speed: Partial<Record<Way, number>>;
    senses: Scores;
    hitDie?: number;
    maxHp: number;
    hpOverride?: number;
    initiativeBonus?: number;
    known: Ref[];
    build?: Build;
}
export interface Life {
    hp: number;
    temp: number;
    dead?: boolean;
    stable?: boolean;
    success: number;
    failed: number;
    diedAt?: number;
    /** PHB 197. Момент возврата 1 хита, в секундах часов боя. */
    stableUntil?: number;
}
export interface Actor extends Body, Life {
    /** Заданная мастером граница выхода, включая фигуру без карточки. */
    reachOverride?: number;
    /** Выбор между отдыхами сохраняется и при отказе выбрать заново. */
    restChoices?: Picked;
    /** Снимок источника постоянной области после удаления фигуры. Не участник и не цель. */
    detached?: true;
    /** Только в личном листе. ГМ играет за эту цель без передачи её показателей. */
    external?: true;
    /** Участник стола без листа. Мастер знает его спасброски, а хиты и смерть ведёт стол. */
    manualSaves?: true;
    /** Фигура без заведённых хитов. Урон показываем, остаток не придумываем. */
    noHp?: true;
    id: Id;
    side: string;
    player?: Id;
    position: Point;
    initiative: number;
    npc?: boolean;
    object?: boolean;
    plane?: string;
    pact?: {
        level: number;
        left: number;
        max: number;
    };
    items: Item[];
    slots: Scores;
    slotMax: Scores;
    createdSlots?: Scores;
    stock: Record<Ref, Resource>;
    diceLeft: number;
    turn: Economy;
    focus?: Id;
    summonedBy?: Id;
    controller?: Id;
    hiddenFrom?: Id[];
    exhaustion?: number;
    weight?: number;
    mount?: Id;
    languages?: string[];
    racialSenses?: Scores;
    tempSource?: Ref;
    traits?: Scores;
    inventoryKnown?: boolean;
    flags?: string[];
    orders?: Ref[];
    lastSpells?: Economy["spells"];
    /** Открытое представление не знает секретных величин даже для вычислений. */
    unknown?: boolean;
    secretType?: boolean;
    /** Что о незнакомом видно всякому: стоит он или лежит без хитов. */
    looks?: "up" | "down" | "stable";
}
export interface Expiry {
    /** Номер части с on.passed/on.every. Срабатывание само не снимает эффект. */
    timer?: number;
    site?: Id;
    condition?: number;
    rounds?: number;
    long?: true;
    owner?: Id;
    edge?: "start" | "end";
    fromTurn?: number;
    rest?: "short" | "long" | "dawn";
    moving?: Id;
    action?: Id;
}
/** Снимок оплаченного заклинания. Карточку и шаги получаем из общей книги. */
export interface Stored {
    spell: Ref;
    part: number;
    slot: number;
    dc: number;
    hit: number;
    ability: string;
    choices?: Picked;
    form?: Ref;
}
export interface Binding {
    /** Поправки на весь срок заклинания, в том числе на следующих ходах. */
    saveDis?: true;
    maxDamage?: true;
    retype?: {
        from: string;
        to: string;
    };
    stored?: Stored;
    /** Сохраняем, кто наложил эффект, после удаления исходной фигуры. */
    provenance?: Id;
    /** Подпись из файла героя, не номер участника и не право управления. */
    importedFrom?: string | null;
    hidden?: boolean;
    dc?: number;
    retry?: {
        ability: string;
        dc: number;
        edge: "start" | "end";
    };
    key: string;
    ref: Ref;
    origin: Ref;
    source: Id;
    bearer: Id;
    slot: number;
    cast: string;
    choices: Picked;
    expiry: Expiry[];
    created: number;
    focus?: Id;
    power?: number;
    stacks: number;
    rolls?: Scores;
    spent?: number;
    total?: number;
    /** Расти было некуда: размера это наложение не меняет, остальное действует (PHB 284, TCE 45). */ cramped?: true;
    path?: (number | string)[];
    parent?: Id;
    group?: string;
    item?: Id;
    summoned?: Id;
    activeWhile?: number[];
}
export interface Ready {
    command: Use;
    when: "seen" | "nearer" | "step" | "attack" | "cast" | "manual";
    watch?: Id;
    seen?: Id[];
    /** Вязнущее заклинание. Ячейка уже отдана, завершают его ещё одним действием (PHB 225). */
    slowed?: true;
}
export interface Effect extends Binding {
    kind: "effect" | "spell";
    ready?: Ready;
}
export interface Place extends Binding {
    kind: "zone";
    at: Point; /** Клетка по ту сторону стены, откуда область легла: центр стоит на самой стене. */
    near?: Point;
    area: Area;
    spare: Id[]; /** Куда дует ветер или течёт вода: 0 — вверх карты, дальше по часовой. */
    flow?: number; /** Самый сильный ветер, который его уже накрыл, миль в час. */
    wind?: number; /** Сгорая, забирает эти участки у места. */
    burns?: string;
    known?: Id[]; /** Невидимое место: рука ловкача, стена силы. */
    unseen?: true;
    follows?: Id; /** Ширина тела, вокруг которого поставили: круг меряют от его клеток. */
    body?: number;
    gaps?: Point[];
    hp?: number;
    pieces?: {
        cells: Point[];
        hp: number;
    }[];
}
export interface Shapechange extends Binding {
    kind: "form";
    before: Body & Life;
    into: Ref;
}
export interface Companion extends Binding {
    /** Предмет или труп, из которого оно поднялось. */ was?: Id;
    quarry?: Id;
    kind: "being";
    idle?: "dodge" | "defend" | "nothing" | "attackNearest" | "retaliate";
    order: "own" | "afterMe" | "myTurn" | "none";
    under: "me" | "gm" | "itself";
    step?: number;
}
export type Active = Effect | Place | Shapechange | Companion;
/** action: этим применением потрачено действие, а не бонусное и не часть другого умения. */
export interface Mark {
    action?: true;
    weapon?: Id;
    part?: number;
    kind: string;
    by: Id;
    to?: Id;
    ref?: Ref;
    n?: number;
    turn: number;
    round: number;
}
export interface Clock {
    order: Id[];
    current: Id;
    round: number;
    turn: number;
    elapsed: number;
    resume?: Id;
    extra?: Id[];
    sequence: number;
    night?: boolean;
    marks: Mark[];
}
export interface State {
    ground?: {
        at: Point;
        item: Item;
    }[];
    actors: Record<Id, Actor>;
    active: Active[];
    clock: Clock;
}
export type Cover = 0 | 2 | 5 | "total";
/** Все расстояния в футах. x и y — номера клеток, у крупной фигуры верхняя левая. Высота в футах. */
export interface Geometry {
    actorId?(serial: string): Id;
    stepDistance?(odd: boolean, from: Point, to: Point, who: Id): {
        feet: number;
        odd: boolean;
    };
    distance(a: Point, b: Point): number;
    sees(a: Point, b: Point, from?: Id, to?: Id): boolean;
    cover(a: Point, b: Point): Cover;
    /** Свободен ли путь от клетки до перекрестья сетки, где стоит центр области (DMG, с. 251). near — с какой стороны стены он лежит. */
    crossing?(from: Point, at: Point): {
        near?: Point;
    } | undefined;
    /** Доходит ли область от своего начала до клетки, если её режут стены карты. Нет метода или ответа — стен нет. */
    opens?(area: Area, at: Point, from: {
        near?: Point;
        body?: number;
        corners?: boolean;
    }): ((cell: Point) => boolean) | undefined;
    path(a: Point, b: Point, who: Id): readonly Point[] | undefined;
    walkable(p: Point, who: Id): boolean;
    /** Не режет ли место такой ширины стена или обрыв. Нет метода — стен нет. */
    holds?(p: Point, width: number): boolean;
    terrain(p: Point, from?: Point, who?: Id): readonly Ground[];
    /** Фигура, которую мастер скрыл. Открытые её места не замечают: отказ выдал бы её игроку. */
    offstage?(who: Id): boolean;
    /** Летит своей скоростью полёта. Высоту в футах карта при этом не ведёт. */
    aloft?(who: Id): boolean;
    /** Только признаки, которых цифровая карта не сообщает. */
    unknownTerrain?: Partial<Record<Ground, string>>;
    /** Клетка, где прячутся: за нарисованным укрытием или в сильной завесе. Нет ответа — карта этого не знает. */
    hides?(p: Point, who: Id): boolean;
    lighting?(p: Point): "sun" | "bright" | "dim" | "dark";
    barrier?(a: Point, b: Point): {
        stone: number;
        metal: number;
        lead: boolean;
    };
    contains(area: Area, center: Point, p: Point, size?: number): boolean;
}
/** Решение об ударе вслед. Траекторию и состав выходящих проверяет стол по видимой карте. */
export interface Opportunities {
    by: "gm" | "table" | "off";
    habits: Record<Id, "auto" | "ask">;
    hidden: readonly Id[];
}
export interface ExitJudgment {
    cost: number;
    exits: {
        id: Id;
        from: Point;
        to: Point;
    }[];
}
export interface World {
    /** Закрытую проверку не выдаём посторонним даже предложением изменить кость. */
    secret?: Id;
    history?: true;
    opportunities?: Opportunities;
    sites?: readonly import("./sites.js").Site[];
    trace?(kind: string, record: object, actor: Id): void;
    state: State;
    book: Book;
    map: Geometry;
}
export interface Aim {
    /** Номер выбранного способа наложения в книге источника. */
    prepare?: string;
    /** Выданное заклинание бывает из нескольких действий: ослепить или оглушить. */
    way?: number;
    area?: Template;
    side?: Area["side"];
    ring?: number;
    /** Меньший размер области, если правило разрешает его выбрать. */
    size?: number;
    shares?: readonly number[];
    place?: Id;
    mode?: "advantage" | "disadvantage" | "normal";
    cells?: readonly Point[];
    targets?: readonly Id[];
    point?: Point;
    direction?: Point;
    spare?: readonly Id[];
    picks?: Picked;
    slot?: number;
    weapon?: Id;
    form?: Ref;
    magic?: string;
    item?: Id;
    pact?: boolean;
}
export type Use = Aim & {
    type: "use";
    outside?: boolean;
    actor: Id;
    skill: Ref;
    part?: number;
    active?: Id;
    by?: Id;
};
export type Manual = {
    op: "damage" | "heal" | "temp";
    n: number;
    damageType?: string;
    critical?: boolean;
} | {
    op: "health";
    current: number;
    max: number;
    temp: number;
    success?: number;
    failed?: number;
    stable?: boolean;
} | {
    op: "deathSave";
} | {
    op: "shake";
} | {
    op: "clearHealth";
} | {
    op: "check";
    action?: true;
    skill?: string;
    save?: string;
    dc?: number;
    targets: Id[];
    secret?: boolean;
} | {
    op: "pay";
    what: "action" | "bonus" | "reaction" | "attack" | "interaction";
    use?: Ref;
} | {
    op: "stand";
    force?: boolean;
} | {
    op: "slots";
    limits?: number[];
} | {
    op: "conditions";
    speeds?: Partial<Record<Exclude<Way, "walk" | "hover">, number>>;
    states: {
        ref: Ref;
        active: boolean;
        from?: Id;
    }[];
    fear?: Id;
    exhaustion: number;
} | {
    op: "fall";
    feet: number;
    others?: Id[];
} | {
    op: "apply";
    ref: Ref;
    rounds?: number;
    targets?: Id[];
    expiry?: Expiry[];
    hidden?: boolean;
    slot?: number;
    choices?: Picked;
    focus?: boolean;
    retry?: Binding["retry"];
} | {
    op: "exhaustion";
    level: number;
    targets?: Id[];
} | {
    op: "remove";
    key: string;
} | {
    op: "earlier";
    key: Id;
    previous: Id;
} | {
    op: "end";
    keys: string[];
} | {
    op: "hide";
    key: string;
    hidden: boolean;
} | {
    op: "position" | "push";
    at: Point;
} | {
    op: "budget";
    what: "action" | "bonus" | "reaction" | "interaction" | "attacks" | "moved";
    left: number;
} | {
    op: "trigger";
    key: Id;
} | {
    op: "zone";
    key: Id;
    ignite?: Point;
    part?: number;
    at?: Point;
    cells?: Point[];
    dc?: number;
    hidden?: boolean;
    hp?: number;
    hit?: {
        amount: number;
        damageType?: string;
        at?: Point;
    };
} | {
    op: "time";
    minutes: number;
} | {
    op: "slot";
    level: number;
    left: number;
} | {
    op: "resource";
    ref: Ref;
    left: number;
};
export interface RestOptions {
    stockOnly?: Id[];
    all?: boolean;
    targets?: Id[];
    minutes?: number;
    dice?: Record<Id, number[]>;
    focus?: Id[];
    getUp?: Id[];
}
export type Command = Use | (Aim & {
    type: "attack";
    actor: Id;
    weapon: Id;
}) | {
    type: "move";
    actor: Id;
    to: Point;
    explore?: true;
    overrun?: true;
    path?: readonly Point[];
    way?: Way;
    judgment?: ExitJudgment;
} | {
    type: "enroll";
    actor: Id;
    rolls: Record<Id, import("./initiative.js").InitiativeRoll>;
    scores?: Scores;
} | {
    type: "start";
    actor: Id;
    rolls?: Record<Id, import("./initiative.js").InitiativeRoll>;
    existing?: true;
} | {
    type: "next" | "stop" | "dropFocus";
    actor: Id;
} | (RestOptions & {
    type: "rest";
    actor: Id;
    rest: "short" | "long" | "dawn";
}) | {
    type: "manual";
    actor: Id;
    change: Manual;
};
export interface Price {
    kind: "interaction" | "action" | "bonus" | "reaction" | "slot" | "pool" | "hp" | "hitDice" | "attack" | "feet" | "item" | "legendary" | "effect" | "exhaustion";
    count: number;
    ref?: Ref;
    name?: string;
    level?: number;
    payer?: Id;
    pact?: boolean;
}
export interface Alternative {
    armor?: number; /** Рисунок ответа, когда он виден из того, что ответ делает. */
    art?: string; /** Готовая карточка руки: рисует её стол, как и саму карточку. */
    card?: Pick<import("./forecast.js").Card, "category" | "art" | "icon">; /** Что даёт этот ответ. */
    signs?: import("../influence.js").Sign[];
    costs?: Price[];
    id: string;
    name: string;
    price?: string;
    note?: string;
}
export interface Ask {
    gm?: boolean;
    attacker?: Id;
    strike?: {
        total?: number;
        armor: number;
        critical?: boolean;
    };
    knockout?: Id;
    key: string;
    who: Id;
    title: string;
    source?: Ref;
}
export type Question = Ask & ({
    kind: "roll";
    effect?: Id;
    dc?: number;
    ability?: string;
    deathSave?: true; /** Что держит бросающий, когда решается концентрация. */
    focus?: Ref;
    cause?: {
        actor: Id;
        name: string;
        site?: Id; /** Чем вызвано: по этой записи берут рисунок. */
        source?: Ref;
    };
    plan?: import("../mechanic.js").RollPlan;
    count: number;
    sides: number;
    purpose: "attack" | "check" | "save" | "damage" | "heal" | "other";
    damageType?: string;
} | {
    kind: "choose" | "reaction" | "target";
    options: Alternative[];
    min: number;
    max: number;
    repeat?: boolean; /** О ком вопрос. Имени в заголовке нет: как его назвать, зависит от того, кто читает. */
    target?: Id;
} | {
    kind: "point";
    from: Point;
    range?: number; /** Сторона места того, кто туда встанет, если оно больше клетки. */
    width?: number;
} | {
    kind: "number";
    min: number;
    max: number;
    target?: Id;
});
export interface Notice {
    /** Причины и источники, доступные только мастеру. */
    why?: string[];
    dc?: number;
    dispelled?: boolean;
    at?: Point;
    place?: Id;
    site?: Id;
    kind: "reveal" | "use" | "hit" | "miss" | "save" | "check" | "roll" | "damage" | "heal" | "apply" | "remove" | "move" | "fall" | "death" | "summon" | "turn" | "tell" | "cost";
    actor: Id;
    to?: Id;
    name?: string;
    source?: Ref;
    amount?: number;
    stable?: boolean;
    spared?: true;
    applied?: number;
    absorbed?: number;
    damageType?: string;
    plan?: import("../mechanic.js").RollPlan;
    result?: import("../mechanic.js").RollResult;
    purpose?: Extract<Question, {
        kind: "roll";
    }>["purpose"];
    /** Переброс: какие прежние грани заменены новыми. Пусто, если оставили старые. */
    was?: number[];
    faces?: number[];
    die?: number;
    total?: number;
    pass?: boolean;
    crit?: boolean;
    gm?: boolean;
    deathSave?: true; /** Номер того, что сработало на границе хода: у него свой хозяин и своё название. */
    trait?: number; /** Спасбросок решал, удержится ли концентрация. */
    focus?: true;
}
export declare function own<T>(values: Readonly<Record<string, T>>, key: string): T | undefined;
export declare function never(x: never): never;
export declare const freshTurn: (overrides?: Partial<Economy>) => Economy;
export declare function actor(id: Id, init?: Partial<Actor>): Actor;
export declare function initial(actors: Actor[], order?: string[]): State;
