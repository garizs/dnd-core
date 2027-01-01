import type { RollInput, RollPlan, RollResult } from "../mechanic.js";
import { type Change } from "./changes.js";
import { type Active, type Actor, type Alternative, type Answer, type Answers, type Id, type Notice, type Point, type Question, type Ref, type World } from "./world.js";
/** Самостоятельное последствие в общем изменении стола. В состояние боя и
 * в историю кампании эти границы не входят, они нужны при записи в журнал. */
export type Episode = {
    kind: "move" | "place" | "chase" | "action";
    actor: Id;
    first: number;
    end: number;
    changes: Change[];
};
/** Состояние до ответа видит только сервер. Это проекция для ожидания,
 * при повторе берём исходный мир и накопленные ответы. */
export type Result = {
    kind: "invalid";
    reason: string;
    code?: Invalid["code"];
} | {
    kind: "ask";
    questions: Question[];
    notices: Notice[];
    snapshot: World["state"];
    episodes?: Episode[];
} | {
    kind: "done";
    changes: Change[];
    notices: Notice[];
    episodes?: Episode[];
};
export declare class Invalid extends Error {
    readonly code?: "range" | "unseen" | "blocked" | "dead" | "stale" | undefined;
    constructor(message: string, code?: "range" | "unseen" | "blocked" | "dead" | "stale" | undefined);
}
export declare class Pause {
    readonly questions: Question[];
    constructor(questions: Question[]);
}
export declare const reject: (message: string, code?: Invalid["code"]) => never;
export declare function requireThat(ok: unknown, message: string, code?: Invalid["code"]): asserts ok;
type RollQ = Extract<Question, {
    kind: "roll";
}>;
type Bad = {
    min?: number;
    max?: number;
    faces?: number[];
};
export declare function normalizeRoll(q: RollQ, input: RollInput): {
    answer: Answer;
} | {
    bad: Bad;
};
export declare function plainPlan(count: number, sides: number, label: string, flat?: number): RollPlan;
export declare function validAnswer(q: Question, a: Answer): boolean;
type Request = Question extends infer Q ? Q extends Question ? Omit<Q, "key"> : never : never;
type DieUse = Extract<Question, {
    kind: "roll";
}>["purpose"];
/** Один рабочий экземпляр на попытку. Любую паузу разрешает вызов с изначальным снимком. */
export declare class Run implements World {
    readonly state: import("./world.js").State;
    readonly book: import("./book.js").Book;
    readonly map: import("./world.js").Geometry;
    readonly secret: World["secret"];
    private previous?;
    private fragment;
    private cursor;
    private readonly episodes;
    private close;
    episode(kind: "place" | "chase", actor: Id, run: () => void): void;
    reportSteps(finished: boolean): {
        episodes?: undefined;
    } | {
        episodes: Episode[];
    };
    readonly opportunities: World["opportunities"];
    readonly sites: World["sites"];
    private readonly watch?;
    observe(kind: string, entry: object, by: Id): void;
    readonly notices: Notice[];
    private secretFrom?;
    private seal;
    /** Скрытое наложение относится к своему срабатыванию. Реакция другой
     * фигуры на этот урон и собственный ответ игрока имеют свою видимость. */
    visibility<T>(hidden: boolean, run: () => T): T;
    private traits;
    private inTrait;
    /** Всё, что сказано за время срабатывания, помечено одним номером. Вопрос посреди него метку не снимает. */
    trait(run: () => void): void;
    /** Удаление фигур редактором не открывает вопросов боя. */
    editing: boolean;
    readonly used: Set<string>;
    readonly guard: Set<unknown>;
    /** Мастер закончил бой: последствия конца хода случаются, а отвечать на него уже незачем. */
    closing: boolean;
    /** Поправки, выданные только на время вложенного действия (приём даёт ответному удару кость). */
    readonly borrowed: {
        who: Id;
        at: readonly Id[];
        f: import("./frame.js").Frame;
        mods: readonly import("../skills/kit/index.js").Mod[];
    }[];
    lend<T>(row: Run["borrowed"][number], action: () => T): T;
    readonly declined: Set<string>;
    readonly seen: Set<string>;
    readonly rolled: Map<string, RollResult>;
    readonly tally: Map<string, number>;
    private nextIds;
    private path;
    private events;
    proposing: boolean;
    probe<T>(action: () => T): T;
    readonly answers: Answers;
    readonly preview: boolean;
    private readonly owned;
    records(u: Actor): string[];
    constructor(world: World, answers?: Answers, preview?: boolean);
    readonly implements: Map<string, Actor>;
    marker?: Actor;
    actor(id: Id): Actor;
    /** Все участники одного списка карточек: поле за это время не меняется, а спрашивают о нём тысячи раз. */
    units?: readonly Actor[];
    actors(): readonly Actor[];
    has(id: Id): boolean;
    alive(key: string): Active | undefined;
    serial(prefix: string): string;
    scope<T>(key: string, action: () => T): T;
    event(): string;
    /** Независимые спасброски имеют свои ключи. Порядок прихода ответов ничего не определяет. */
    batch<T>(ids: readonly Id[], f: (id: Id) => T): T[];
    ask(request: Request, key?: string): Answer;
    toss(who: Id, count: number, sides: number, purpose: DieUse, title: string, damageType?: string, key?: string, spec?: RollPlan, context?: Pick<RollQ, "effect" | "dc" | "cause" | "ability" | "deathSave" | "focus">): RollResult;
    /** Выбор одного случайного номера. У одной кости без прибавок итог однозначно задаёт грань. */
    die(who: Id, sides: number, purpose: DieUse, title: string): number;
    choose(who: Id, title: string, options: Alternative[], opts?: Pick<Question, "attacker" | "strike"> & {
        knockout?: Id;
        target?: Id;
        kind?: "target" | "choose" | "reaction";
        min?: number;
        max?: number;
        repeat?: boolean;
        source?: Ref;
    }): string[];
    point(who: Id, title: string, from: Point, range?: number, width?: number): Point;
}
export {};
