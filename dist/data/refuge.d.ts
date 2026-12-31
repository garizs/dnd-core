import type { ActiveEffect, Placed } from "../mechanic.js";
export declare const refuge: {
    readonly item: "vessel";
    readonly key: "genie-genies-vessel";
    readonly card: string;
    readonly wrath: string;
    readonly home: "Сосуд гения";
    readonly welcome: "Спасительный сосуд";
    readonly enter: "Войти в сосуд";
    readonly exit: "Выйти из сосуда";
    readonly open: "Открыть сосуд";
    readonly missing: "Сосуд утерян";
};
export declare const interiorOf: (rule?: string) => {
    readonly item: "vessel";
    readonly key: "genie-genies-vessel";
    readonly card: string;
    readonly wrath: string;
    readonly home: "Сосуд гения";
    readonly welcome: "Спасительный сосуд";
    readonly enter: "Войти в сосуд";
    readonly exit: "Выйти из сосуда";
    readonly open: "Открыть сосуд";
    readonly missing: "Сосуд утерян";
} | undefined;
export declare const refugeId: (e: Pick<ActiveEffect, "key" | "chosen">) => string | undefined;
/** PHB RU, с. 189. Раунд длится шесть секунд. Для отдыха должно хватать оставшегося времени. */
export declare const canRestInside: (terms: Placed["respite"], left: number) => {
    minutes: number;
    healing: number;
} | undefined;
