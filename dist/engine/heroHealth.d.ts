import type { CharacterBuild } from "../model.js";
import type { Actor, Build, World } from "./world.js";
export declare function physique(build: Build): {
    armorStride: number;
} | undefined;
type GrowthHp = Pick<CharacterBuild, "classes" | "hitDiceUsed" | "hpMethod" | "hp">;
/** PHB с. 15, 163. Хиты от класса и Телосложения до влияний предметов и умений на максимум. */
export declare function health(world: World, body: Actor, hero: GrowthHp, source?: {
    [k: string]: {
        name: string;
        hitDie: number;
    };
}): {
    base: number;
    parts: {
        label: string;
        value: number;
    }[];
    hitDice: {
        die: number;
        total: number;
        used: number;
    }[];
};
export {};
