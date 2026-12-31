import type { Mod } from "../mechanic.js";
export interface TimerOwner {
    int: number;
    features: ReadonlySet<string>;
}
export interface FeatureTimer {
    source: {
        book: string;
        page: number;
    };
    name: string;
    art?: string;
    minutes: number;
    mods: (owner: TimerOwner) => Mod[];
    /** Расход уже оплачен. Вместо отдыха запас возвращается по окончании этого срока. */
    cooldown?: string;
    toggle?: string;
    mind?: true;
    /** Окончание от снаряжения и удара, TCE RU, с. 78. */
    lightOnly?: true;
    oneHand?: true;
}
/** PHB RU, с. 59. Уровень жреца, включая улучшение на 20-м. */
export declare const intervention: {
    key: string;
    name: string;
    source: {
        book: string;
        page: number;
    };
    cooldown: string;
    minutes: number;
    mods: () => never[];
    die: number;
    first: number;
    automatic: number;
    channel: string;
    success: string;
    failure: string;
};
export declare const featureTimers: Readonly<Record<string, FeatureTimer>>;
