type Rule = {
    level: number;
    range: number | 'self' | 'touch';
    economy: 'action' | 'bonus' | 'reaction';
    maxTargets?: number;
    targetGap?: number;
    /** A non-HP effect or trigger the table adjudicates separately. */
    rider?: string;
    dicePerSlot?: number;
    area?: {
        kind: 'sphere' | 'line' | 'cube' | 'cone';
        size: number;
        width?: number;
    };
    attack?: 'ranged' | 'melee';
    save?: 'dex' | 'con';
    half?: boolean;
    type: string;
    dice: number;
    sides: number;
};
export declare function spellRule(id: string): Readonly<Rule> | undefined;
export declare const combatSpellIds: string[];
export declare function manualSpellReason(spell: {
    id: string;
    level: number;
    manual?: boolean;
    economy: string;
    concentration: boolean;
    ritual: boolean;
    attack?: number | null;
    save?: {
        ability: string;
    } | null;
    mod?: number | null;
}, level: number): string | undefined;
export declare function effectDiceCount(rule: Readonly<Rule>, level: number, heroLevel: number): number;
export declare function spellFormula(spell: {
    id: string;
    mod?: number | null;
}, level: number, heroLevel: number): string;
export {};
