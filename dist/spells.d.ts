type Cast = {
    economy: string;
    level: number;
};
export declare function bonusSpellConflict(previous: readonly Cast[], next: Cast): boolean;
export declare const concentrationDC: (damage: number) => number;
export declare const cantripCount: (level: number) => 1 | 2 | 3 | 4;
export interface SlotPool {
    level: number;
    max: number;
    used: number;
}
export declare function slotRemaining(pool: SlotPool, minimum: number): number;
export interface SlotChoice {
    source: "spell" | "pact";
    level: number;
    left: number;
}
export declare function spellSlots(max: readonly number[], used: readonly number[], pact?: SlotPool | null, minimum?: number): SlotChoice[];
export {};
