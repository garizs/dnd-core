export declare const abilities: readonly ["str", "dex", "con", "int", "wis", "cha"];
export type Ability = typeof abilities[number];
export declare const abilityModifier: (score: number) => number;
export declare const proficiencyBonus: (level: number) => number;
declare const disabling: readonly ["incapacitated", "paralyzed", "petrified", "stunned", "unconscious"];
type Conditions = Partial<Record<typeof disabling[number], boolean>>;
export declare const incapacitates: (id: string) => boolean;
export declare const incapacitated: (effects?: Conditions) => boolean;
export declare const speedAfterExhaustion: (speed: number, level?: number) => number;
export interface Health {
    current: number;
    max: number;
    temp: number;
}
export interface DeathSaves {
    ok: number;
    fail: number;
    stable?: boolean;
}
export declare const stable: (s: DeathSaves) => boolean;
export declare function loseHealth(hp: Health, amount: number): Health;
/** Call on a damaging hit that leaves the hero at zero, using HP before the hit. */
export declare function savesAfterDamage(hp: Health, previous: DeathSaves | undefined, amount: number, critical?: boolean): DeathSaves;
export declare function deathSave(previous: DeathSaves | undefined, face: number, total?: number): {
    current: number;
    saves: undefined;
} | {
    current: number;
    saves: {
        ok: number;
        fail: number;
        stable: boolean;
    } | {
        stable?: undefined;
        ok: number;
        fail: number;
    };
} | undefined;
export declare const exhaustionDisadvantage: (kind: "attack" | "save" | "check", level?: number) => boolean;
export {};
