import type { Thing } from "./things.js";
/** Умение или заклинание, на которое ссылается другое. */
export interface SkillRef {
    readonly kind: "skill" | "spell";
    readonly id: string;
    readonly name: string;
}
export type Act = Thing<"act">;
export declare const acts: {
    readonly applyPoison: Act;
    /** Действие Атака целиком, со всеми её ударами. */ readonly attack: Act;
    readonly strike: Act;
    readonly meleeStrike: Act;
    readonly rangedStrike: Act;
    readonly unarmedStrike: Act;
    readonly offhand: Act;
    readonly opportunity: Act;
    readonly dash: Act;
    readonly disengage: Act;
    readonly dodge: Act;
    readonly help: Act;
    readonly hide: Act;
    readonly search: Act;
    readonly ready: Act;
    readonly hitDie: Act;
    readonly useObject: Act;
    readonly grapple: Act;
    readonly shove: Act;
    readonly castSpell: Act;
    readonly pickLock: Act;
    readonly stand: Act;
    readonly jump: Act;
    readonly potion: Act;
    readonly deathSave: Act;
    readonly escape: Act;
    readonly move: Act;
    readonly check: Act;
    readonly mount: Act;
    readonly stayMounted: Act;
    readonly putOn: Act;
    readonly multiattack: Act;
};
