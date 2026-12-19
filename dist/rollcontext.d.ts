import type { CharacterBuild as Character } from "./model.js";
import type { Sheet } from "./derive.js";
import type { Ability } from "./catalog.js";
import { type RollMode } from "./dice.js";
export interface RollContext {
    character: Pick<Character, "exhaustion"> & {
        conditions: string[];
    };
    sheet: Sheet;
    kind: "check" | "save" | "attack";
    ability?: Ability;
    skillId?: string;
}
export declare function unproficientArmor(sheet: Sheet): {
    item: import("./model.js").InvItem;
    base: import("./catalog.js").Equipment | null;
    magic: import("./catalog.js").MagicItem | null;
} | undefined;
/** Only unconditional disadvantages are inferred; target, visibility and distance stay manual. */
export declare function automaticDisadvantages({ character: c, sheet, kind, ability, skillId }: RollContext): string[];
export declare function contextualRollMode(manual: RollMode, context?: RollContext): {
    mode: RollMode;
    note?: string;
};
