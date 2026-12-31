export interface Resource {
    id: string;
    name: string;
    max: number;
    used: number;
    reset: "short" | "long";
    /** die shown next to the counter, e.g. bardic inspiration d8 */
    die?: string;
    unlimited?: boolean;
    note?: string;
}
export declare const usesResourceId: (ownerKey: string, i: number) => string;
export type Counter = Pick<Resource, "max" | "used" | "unlimited">;
/** PHB RU, с. 101. Созданные ячейки обычные, до долгого отдыха. */
export declare const createSlotCost: number[];
export declare const flexiblePool = "sorcery-points";
type Exchange = {
    kind: "create" | "take" | "pact";
    id: string;
    level: number;
    change: number;
    used: number;
};
/** Знак change показывает выигрыш в единицах. Лишние единицы в запас не переходят. */
export declare function flexibleCasting(hero: {
    resources: readonly (Counter & {
        id: string;
    })[];
    pact?: {
        max: number;
        used: number;
        level: number;
    } | null;
}, levels: readonly {
    level: number;
    max: number;
    current: number;
}[], limit: number): Exchange[] | undefined;
export type Rest = Resource["reset"];
/** Signed changes are reserved for manual adjustments. No partial payment. */
export declare function adjustUsed(counter: Counter, delta: number): number | undefined;
/** Return the new usage, or undefined when the action cannot be paid for.
 * An unlimited resource doesn't accumulate a hidden debt. */
export declare function spendResource(counter: Counter, cost?: number): number | undefined;
/** A live build change may not erase spent uses, even when an id disappears.
 * Incoming counts are a snapshot, never authority to refill or spend. */
export declare function carrySpent<T extends Counter & {
    id: string;
}>(previous: readonly Pick<Resource, "id" | "used">[], incoming: readonly T[]): T[] | undefined;
export declare const recoversOn: (resource: Pick<Resource, "reset">, kind: Rest) => boolean;
interface RestState {
    used: Record<string, number>;
    hitDiceUsed: Record<string, number>;
    slotsUsed: number[];
    pactUsed: number;
    exhaustion: number;
}
interface RestLimits {
    level: number;
    resources: readonly Pick<Resource, "id" | "reset">[];
    hitDice: readonly {
        die: number;
    }[];
}
/** PHB RU, с. 186. Один предел на все размеры Костей Хитов героя. */
export declare const hitDiceRecoveryLimit: (level: number) => number;
export declare function afterRest(state: RestState, limits: RestLimits, kind: Rest): RestState;
export {};
