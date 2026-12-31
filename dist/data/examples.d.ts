import type { Ability, Condition, DamageType } from "../mechanic.js";
/** Грани отдельно: к20 и все прочие кости, в том порядке, в котором они падают. */
export interface Faces {
    d20?: number[];
    other?: number[];
}
/** Что уже действует: заклинание каталога от кого-то или состояние. */
export interface Laid {
    spell?: string;
    state?: Condition;
    from?: string;
    slot?: number;
    chosen?: Record<string, string>;
}
export interface RollCase {
    kind: "roll";
    roll: "attack" | "save" | "check" | "concentration";
    ability: Ability;
    bonus: number;
    on?: Laid[];
    faces: Faces;
    total: number;
    mode?: "advantage" | "disadvantage";
    /** Кости, которые игроку только предлагают: «Указание». */ offers?: string[];
    /** Источник ушёл, и тот же бросок повторили. */ then?: {
        without: string;
        faces: Faces;
        total: number;
    };
    /** Игрок назвал такой итог, а он невозможен. */ refused?: {
        said: number;
        min: number;
        max: number;
    };
    /** Против КД. */ ac?: number;
    critFrom?: number;
    hit?: "hit" | "miss" | "crit";
}
export interface DamageCase {
    kind: "damage";
    parts: {
        dice: string;
        type: DamageType;
    }[];
    crit?: true;
    faces: number[];
    guard?: Partial<Record<DamageType, ("resist" | "immune" | "weak")[]>>;
    dealt: {
        type: DamageType;
        amount: number;
    }[];
    total: number;
}
/** Одна кость урона на всех, каждому свой спасбросок. */
export interface AreaCase {
    kind: "area";
    dice: string;
    type: DamageType;
    ability: Ability;
    dc: number;
    faces: number[];
    saves: {
        bonus: number;
        d20: number;
    }[];
    dealt: number[];
}
export type LifeStep = {
    hurt: number;
    crit?: true;
} | {
    heal: number;
} | {
    death: number;
};
export interface LifeState {
    current: number;
    ok?: number;
    fail?: number;
    down?: true;
    prone?: true;
    dead?: true;
}
export interface LifeCase {
    kind: "life";
    max: number;
    current: number;
    ok?: number;
    fail?: number;
    steps: (LifeStep & {
        after: LifeState;
    })[];
}
export interface StatCase {
    kind: "stat";
    ac: number;
    speed: number;
    on: Laid[];
    after: {
        ac?: number;
        speed?: number;
    }; /** Остался только этот источник. */
    then?: {
        without: string;
        after: {
            ac?: number;
            speed?: number;
        };
    };
}
/** Герой 5 уровня с характеристикой 18: бонус атаки 7, сложность 15, модификатор 4. */
export interface Hero {
    level?: number;
    hero: "bard" | "wizard" | "cleric" | "warlock" | "druid" | "sorcerer" | "ranger";
    affinity?: DamageType; /** Умения, которые меняют заклинание: ключи data/boosts.ts. */
    features?: string[];
    subclass?: string;
}
export interface CastCase {
    kind: "cast";
    by: Hero | {
        creature: string;
    }; /** Номер заклинания или действия существа. */
    act: string;
    slot?: number;
    chosen?: Record<string, string>;
    /** Номера защищённых целей и предел «Построения заклинаний» на этом круге. */ protect?: {
        ids: number[];
        limit: number;
    };
    /** Номера в to для каждого снаряда по порядку, с нуля. */
    shots?: number[];
    /** Сколько хитов из общего запаса достаётся каждой цели, по порядку. */ shares?: number[];
    /** По кому, в порядке выбора: существа SRD и герои. hp — сколько сейчас, max — не меньше. */ to: {
        creature?: string;
        hp: number;
        max?: number;
        ac?: number;
    }[];
    faces: Faces;
    after: {
        hp: number;
        states?: Condition[];
        on?: string[];
    }[]; /** Заклинатель держит концентрацию. */
    holds?: true;
    /** Конец хода первой цели: повторный спасбросок. */ turnEnd?: {
        faces: Faces;
        states: Condition[];
        holds?: true;
    };
}
/** Числа сцены. Что они значат, сказано в title. */
export interface SceneCase {
    kind: "scene";
    in: readonly Side[];
    given: Readonly<Record<string, number>>;
    faces: readonly number[];
    after: Readonly<Record<string, number | readonly number[]>>;
}
export type Side = "core" | "sheet" | "server";
export type Example = {
    id: string;
    title: string;
    page: string;
} & (RollCase | DamageCase | AreaCase | LifeCase | StatCase | CastCase | SceneCase);
export declare const examples: readonly Example[];
/** Пример сцены для теста, который ставит её сам. */
export declare function scene(id: string): Example & SceneCase;
