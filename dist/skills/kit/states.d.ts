import { type Effect } from "./effect.js";
export declare const conditions: {
    readonly surprised: Effect;
    readonly blinded: Effect;
    readonly charmed: Effect;
    readonly deafened: Effect;
    readonly frightened: Effect;
    readonly grappled: Effect;
    readonly incapacitated: Effect;
    readonly invisible: Effect;
    readonly paralyzed: Effect;
    readonly petrified: Effect;
    readonly poisoned: Effect;
    readonly prone: Effect;
    readonly restrained: Effect;
    readonly stunned: Effect;
    readonly unconscious: Effect;
};
/** Истощение копится ступенями, действует ступень и все прежние. На шестой смерть. */
export declare const exhaustion: Effect;
