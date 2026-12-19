import { type SlotChoice } from "./spells.js";
export { concentrationDC, type SlotChoice } from "./spells.js";
import type { CharacterBuild } from "./model.js";
import type { Turn } from "./turn.js";
export interface Combatant extends Omit<CharacterBuild, "turn"> {
    turn?: Turn;
    hp: CharacterBuild["hp"] & {
        current: number;
        temp: number;
    };
    deathSaves: {
        ok: number;
        fail: number;
        stable?: boolean;
    };
    conditions: string[];
    concentrationSlot?: number;
    slotsUsed: number[];
    pactUsed: number;
}
type Character = Combatant;
import type { Sheet } from "./derive.js";
export declare const isStable: (c: Character) => boolean;
export declare function resolveConcentrationSave(c: Character, total: number, dc: number): boolean;
export declare function setRage(c: Character, active: boolean): void;
/** PHB Appendix A: these conditions include incapacitation, which ends concentration. */
export declare function setCondition(c: Character, id: string, active: boolean): void;
/** A completed rest advances time; longer concentration spells can survive a short rest. */
export declare function finishRestEffects(c: Character, concentrationDuration: string | undefined, minutes: number): void;
export declare function stabilize(c: Character): void;
export declare function takeDamage(c: Character, amount: number, max: number, critical?: boolean): void;
export declare function resolveDeathSave(c: Character, roll: number, total?: number): void;
export declare function slotChoices(c: Character, sheet: Sheet, minimum?: number): SlotChoice[];
export declare function availableSlots(c: Character, sheet: Sheet, minimum?: number): SlotChoice[];
export declare function spendSlot(c: Character, sheet: Sheet, choice: SlotChoice): boolean;
export declare const divineSmiteDice: (slotLevel: number, undeadOrFiend?: boolean) => import("./dice.js").DiceExpr;
