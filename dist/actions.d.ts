import type { Economy, ActCard } from "./acts.js";
import type { SlotChoice } from "./spells.js";
export type AttackKind = "weapon" | "unarmed";
interface AttackBudget {
    attacking?: boolean;
    attacks?: number;
    pool?: {
        left: number;
        kind?: AttackKind;
    } | null;
}
export declare function nextAttack(state: AttackBudget, perAction: number, kind: AttackKind): {
    readonly from: "continue";
    readonly attacks: number;
    readonly left?: undefined;
} | {
    readonly from: "pool";
    readonly left: number;
    readonly attacks?: undefined;
} | {
    readonly left?: undefined;
    readonly from: "start";
    readonly attacks: 1;
};
interface Budget {
    action?: string | null;
    bonus?: string | boolean | null;
    reaction?: string | boolean | null;
    outsideTurn?: boolean;
    extraActions?: number;
}
export declare function economyUse(state: Budget, cost: Economy): "available" | "extra" | "free" | "outside" | "spent";
interface Ability {
    id: string;
    key?: string | null;
    grants?: number | null;
    attacks?: number;
    addsAction?: boolean | null;
    perTurn?: number | null;
}
export declare function abilityRules(card: Ability): {
    key: string;
    grants: number;
    perTurn: number | null;
};
interface AbilityState extends AttackBudget {
    once?: Record<string, number>;
    extraActions?: number;
    raging?: boolean;
    turn: "own" | "other" | "inactive";
}
export declare function planAbility(card: Ability, state: AbilityState, perAction: number, reminders?: boolean): "attack" | "limit" | "manual" | "pool" | "rage" | "turn" | {
    key: string;
    rage: boolean;
    once: {
        [x: string]: number;
    } | undefined;
    pool: {
        left: number;
        kind?: "unarmed" | undefined;
    } | undefined;
    extraActions: number | undefined;
};
export type SlotId = number | "pact";
export declare const slotId: (s: SlotChoice) => SlotId;
export declare function slotRequestError(key: string, selected?: SlotId): "access" | "invalid" | undefined;
export declare function abilitySlot(slots: SlotChoice[], key: string, minimum: number, selected?: SlotId): SlotChoice | undefined;
export declare function canPayResources(c: {
    used: Record<string, number>;
}, cards: readonly ActCard[]): boolean;
export {};
