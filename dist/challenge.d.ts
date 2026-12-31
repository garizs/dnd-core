import type { Creature, Mechanic, Ward } from "./mechanic.js";
/** Строка таблицы с. 274, опыт — с. 275. Хиты и урон — верхние границы: нижняя на единицу больше прошлой строки. */
export interface ChallengeRow {
    cr: string;
    value: number;
    mastery: number;
    ac: number;
    hp: number;
    attack: number;
    damage: number;
    dc: number;
    xp: number;
}
export declare const challenges: readonly ChallengeRow[];
export declare const challenge: (cr: string) => ChallengeRow | undefined;
/** Ближайшая строка, посередине — верхняя: 1,5 → 2, как обычное округление, а между дробями ближайшая дробь. */
export declare const challengeNear: (value: number) => ChallengeRow;
/** Область и то, что выбирает несколько целей, — по двум, 10.4. */
export declare const damageOf: ({ outcome, target }: Pick<Mechanic, "outcome" | "target">) => number;
export type Uncounted = {
    kind: "act" | "trait" | "status" | "guard" | "weak";
    name: string;
} | {
    kind: "legendary";
}
/** Защита от урона, у которой важно, чем бьют. */  | {
    kind: "ward";
    name: Ward["from"];
};
export interface Danger {
    cr: string;
    mastery: number;
    /** hp и ac — уже с поправками, остальное говорит, с какими. */
    defence: {
        cr: string;
        share: number;
        hp: number;
        ac: number;
        factor: number;
        regeneration: number;
        armor: {
            magic?: number;
            saves?: number;
            flight?: number;
            parry?: number;
        };
    };
    /** damage — за раунд, вниз. number — бонус атаки или сложность, по которой поправка. */
    offence: {
        cr: string;
        share: number;
        damage: number;
        by: "attack" | "save" | "none";
        number?: number;
        pack?: number;
    };
    uncounted: Uncounted[];
}
/** make — существо с таким мастерством: атаки и сложности своего моба зависят от него, а оно от опасности. fixed — мастерство уже назначено. */
export declare function dangerOf(make: (mastery: number) => Creature, fixed?: number): Danger;
