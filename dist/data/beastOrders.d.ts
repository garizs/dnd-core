import type { Mechanic } from "../mechanic.js";
export declare const pet = "beast-master-rangers-companion", training = "beast-master-exceptional-training";
type Once = Readonly<Record<string, number>>;
/** Приказ быстрее отдать, у зверя по-прежнему одно действие. Проверяем оба порядка. */
export declare function conflictingOrder(id: string, once?: Once): boolean;
/** Все приказы тратят одно действие. Ключ тот же, что в прежних сохранениях после удара. */
export declare function companionOrder(id: string, once?: Once): {
    "beast-master-rangers-companion": number;
} | undefined;
export declare function commanded(once?: Once): boolean;
/** Удар вслед в ход следопыта не тратит действие зверя, но исключает быстрый приказ даже при промахе. */
export declare function petReaction(rule: string, cards?: readonly {
    id: string;
}[], once?: Once): {
    "beast-master-exceptional-training": number;
} | undefined;
/** PHB RU, с. 93 и решение стола о звере. TCE RU, с. 17, 23, 30, 36.
 * Спутник без приказа уклоняется. Если хозяин без сознания, independent даёт
 * спутнику собственный ход. Смерть хозяина проверяется отдельно. */
export declare const steel = "battle-smith-steel-defender", servant = "infusion-homunculus-servant";
export declare const permanentCompanions: readonly ["beast-master-rangers-companion", "battle-smith-steel-defender", "infusion-homunculus-servant"];
export type PermanentCompanion = typeof permanentCompanions[number];
export declare const permanentCompanion: (rule: string) => rule is PermanentCompanion;
interface CompanionRule {
    independent?: "beast" | "card";
    dies?: true;
    replies?: Mechanic[];
}
/** PHB RU, с. 93. TCE RU, с. 17, 23. Передаётся уровень класса хозяина. */
export declare function companionMaximum(id: PermanentCompanion, level: number, intelligence: number, printed?: number): number;
export declare const companionRule: (rule: string) => CompanionRule | undefined;
export declare const diesWithMaster: (rule: string) => boolean;
export {};
