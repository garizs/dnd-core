import type { ActiveEffect, Imposed, RollPlan } from "../mechanic.js";
export declare const luckyFriend: {
    readonly id: string;
    readonly feet: 30;
    readonly name: "Щедрое везение";
    readonly art: string;
};
export declare const luckSpent: Imposed;
export declare const sharedLuck: (effects: readonly ActiveEffect[], id: string) => boolean;
/** PHB RU, с. 173. Перебрасывают только одну кость. При преимуществе и помехе сравнивают заново.
 * Если переброс этого броска уже есть в плане, ещё одного не дают. При вводе суммы без граней не угадываем вторую. */
export declare function luckIndex(plan: RollPlan | undefined, faces: readonly number[], on?: number): number;
export declare function withLuck(plan: RollPlan | undefined, faces: readonly number[], replacement: number, on?: number): {
    values: number[];
    natural: number;
    change: number;
    dropped?: number | undefined;
} | undefined;
export declare const cosmic: {
    readonly pool: "stars-cosmic-omen";
    readonly id: "stars-cosmic-omen#0";
    readonly name: "Космическое знамение";
    readonly art: "feature:stars-cosmic-omen";
    readonly feet: 30;
    readonly die: 6;
    readonly otherOnly: true;
};
export type SignRule = {
    pool: string;
    die: number;
    name: string;
};
export declare function cosmicDie({ id, omen }: {
    id: string;
    omen?: number;
}, rule?: SignRule): {
    source: string;
    d: number;
    negative?: true | undefined;
} | undefined;
export declare function cosmicPlan(plan: RollPlan, die: NonNullable<ReturnType<typeof cosmicDie>>): RollPlan;
