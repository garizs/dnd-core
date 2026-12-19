type Character = {
    turn?: Turn;
};
import type { Economy, ActCard } from "./acts.js";
export interface Turn {
    /** One minute, including the turn in which the transformation started. */
    revelation?: {
        form: string;
        rounds: number;
    };
    action?: string | null;
    bonus?: string | null;
    reaction?: string | null;
    /** attacks made with the Attack action */
    attacks?: number;
    /** extra actions this turn (Action Surge) */
    extraActions?: number;
    /** attacks granted by a used ability, rolled from the attack list: { label: "Шквал ударов", left: 2 } */
    pool?: {
        label: string;
        left: number;
        kind?: "unarmed";
    } | null;
    /** Spellcasting restrictions are tracked separately for each creature's turn. */
    spells?: {
        economy: Economy;
        level: number;
    }[];
    outsideTurn?: boolean;
    /** uses this turn by ability key — all cards of one ability share it (Sneak Attack, Gathered Swarm: once per turn) */
    once?: Record<string, number>;
}
export declare const ATTACK_ACTION = "\u0410\u0442\u0430\u043A\u0430";
export declare const turnOf: (c: Character) => Turn;
/** mutable access inside store.update */
export declare const turnMut: (x: Character) => Turn;
export declare function newTurn(x: Character): void;
/**
 * Spend an economy slot on something. Returns a hint when the slot was already taken (the spend
 * still happens: the player knows better — a readied action, a house rule, a mistake to undo).
 */
export declare function spendEconomy(t: Turn, economy: Economy, label: string): string | null;
/**
 * The slot is already spent this turn: an action (unless Action Surge gave one more), the bonus
 * action, the reaction. Free it by tapping the slot in the turn strip or with «Новый ход».
 */
export declare function economyBlocked(t: Turn, economy: Economy): string | null;
/** "Атака, Атака, Рывок" → "Атака ×2, Рывок" (what a slot went to, repeats counted) */
export declare function spentLabel(s: string): string;
/**
 * One attack roll from the attack list. Takes, in order: an attack of the Attack action already
 * started, a granted bonus attack (Flurry of Blows), or starts the Attack action.
 */
export declare function attackStep(t: Turn, perAction: number, kind?: "unarmed" | "weapon"): {
    from: "action" | "pool" | "none";
    n: number;
    of: number;
    hint: string | null;
};
/** Action Surge and the like: one more action this turn */
export declare function addAction(t: Turn): void;
export declare function usedThisTurn(t: Turn, id: string): number;
export declare function markOnce(t: Turn, id: string): void;
export declare function cardPlan(t: Turn, card: ActCard, attacks: number, raging: boolean, reminders: boolean): "attack" | "limit" | "manual" | "pool" | "rage" | "turn" | {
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
export declare function applyCardPlan(t: Turn, card: ActCard, plan: Exclude<ReturnType<typeof cardPlan>, string>): string | null;
/** Recheck a whole hit before mutating the store, including shared
 * allowances and a pact slot reserved for either or both smites. */
export declare function planHit(t: Turn, cards: readonly ActCard[], attacks: number, raging: boolean, slots: import("./spells.js").SlotChoice[], smite?: import("./spells.js").SlotChoice): {
    next: {
        /** One minute, including the turn in which the transformation started. */
        revelation?: {
            form: string;
            rounds: number;
        };
        action?: string | null;
        bonus?: string | null;
        reaction?: string | null;
        /** attacks made with the Attack action */
        attacks?: number;
        /** extra actions this turn (Action Surge) */
        extraActions?: number;
        /** attacks granted by a used ability, rolled from the attack list: { label: "Шквал ударов", left: 2 } */
        pool?: {
            label: string;
            left: number;
            kind?: "unarmed";
        } | null;
        /** Spellcasting restrictions are tracked separately for each creature's turn. */
        spells?: {
            economy: Economy;
            level: number;
        }[];
        outsideTurn?: boolean;
        /** uses this turn by ability key — all cards of one ability share it (Sneak Attack, Gathered Swarm: once per turn) */
        once?: Record<string, number>;
    };
    selected: ({
        card: ActCard;
        slot: import("./spells.js").SlotChoice;
    } | {
        card: ActCard;
        slot: null;
    })[];
} | undefined;
export {};
