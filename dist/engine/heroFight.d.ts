import { type Previous } from "./heroPrevious.js";
import type { Book } from "./book.js";
import { type HeroNumbers } from "./hero.js";
import { type Answers, type Command, type Notice, type Question, type State, type World } from "./world.js";
export interface Personal extends Previous {
    state?: State;
    pending?: {
        command: Command;
        answers: Answers;
    };
    notices?: Notice[];
}
/** У стола — свой мир. На личном листе нет чужой карточки и нет брошенных за неё костей. */
export declare function personal<P extends HeroNumbers>(book: Book, profile: P, character: unknown, previous?: Personal, feet?: number): {
    available: boolean;
    world: World;
    options: import("./forecast.js").Card[];
    playing: boolean;
    command: (type: "start" | "stop" | "next") => Command;
    play: (cmd: Command, answers?: Answers) => {
        kind: "invalid";
        reason: string;
        code?: import("./runtime.js").Invalid["code"];
    } | {
        kind: "ask";
        questions: Question[];
        notices: Notice[];
        snapshot: World["state"];
        episodes?: import("./runtime.js").Episode[];
    } | {
        readonly kind: "invalid";
        readonly reason: "Уровни 1–12";
        readonly questions?: undefined;
        readonly carry?: undefined;
        readonly after?: undefined;
        readonly current?: undefined;
    } | {
        readonly kind: "invalid";
        readonly reason: "Бой уже идёт";
        readonly questions?: undefined;
        readonly carry?: undefined;
        readonly after?: undefined;
        readonly current?: undefined;
    } | {
        readonly kind: "ask";
        readonly questions: readonly [import("./world.js").Ask & {
            kind: "roll";
            effect?: import("./world.js").Id;
            dc?: number;
            ability?: string;
            deathSave?: true;
            focus?: import("./world.js").Ref;
            cause?: {
                actor: import("./world.js").Id;
                name: string;
                site?: import("./world.js").Id;
                source?: import("./world.js").Ref;
            };
            plan?: import("../mechanic.js").RollPlan;
            count: number;
            sides: number;
            purpose: "attack" | "check" | "save" | "damage" | "heal" | "other";
            damageType?: string;
        }];
        readonly reason?: undefined;
        readonly carry?: undefined;
        readonly after?: undefined;
        readonly current?: undefined;
    } | {
        readonly questions?: undefined;
        readonly kind: "invalid";
        readonly reason: "Нужен бросок инициативы";
        readonly carry?: undefined;
        readonly after?: undefined;
        readonly current?: undefined;
    } | {
        readonly questions?: undefined;
        readonly kind: "invalid";
        readonly reason: "Проверьте инициативу";
        readonly carry?: undefined;
        readonly after?: undefined;
        readonly current?: undefined;
    } | {
        readonly questions?: undefined;
        readonly reason?: undefined;
        readonly kind: "done";
        readonly carry: Personal;
        readonly after: P;
        readonly current: import("./world.js").Actor;
    };
    self: string;
    other: string;
};
