export interface Turnable {
    id: string;
    total: number;
    /** Значение Ловкости, не спасбросок. */
    dex: number;
    hero?: boolean;
}
/** Порядок для sort: больше итог, больше Ловкость, герой раньше моба. По id — чтобы у равных порядок был один и тот же (правило 8.4). */
export declare function byInitiative(a: Turnable, b: Turnable): number;
export type Initiative = {
    order: string[];
    round: number;
    scores: Record<string, number>;
};
export type Tie = {
    dex: number;
    hero: boolean;
};
/** PHB 2014 p. 189. Scores descend, missing scores come last. The GM may still reorder. */
export declare function sortInitiative(order: string[], scores: Record<string, number>, tie: (id: string) => Tie): string[];
/** Newcomers enter by their scores, nobody else changes places. A participant
 * without a score counts as lower than any score. */
export declare function insertByScore(state: Initiative, ids: string[], scores: Record<string, number>, tie: (id: string) => Tie): Initiative;
