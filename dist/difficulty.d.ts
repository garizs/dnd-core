/** Уровни героев, 1–20. Кого нет в списке, тот в бою не считается. */
export type Party = readonly number[];
type Four = readonly [number, number, number, number];
export declare const partyEdges: (party: Party) => Four;
/** Во сколько раз врагов вместе труднее одолеть, чем порознь. Меньше трёх героев — следующий множитель, шесть и больше — предыдущий. */
export declare function crowdOf(foes: number, heroes: number): number;
export interface Difficulty {
    /** 0 — ниже лёгкого, 1 — лёгкий, 2 — средний, 3 — тяжёлый, 4 — смертельный. */
    level: 0 | 1 | 2 | 3 | 4;
    foes: number;
    crowd: number;
    /** Сумма с множителем и пороги группы: для шкалы и для сравнения, не для показа. */
    value: number;
    edges: Four;
}
/** foes — опасность каждого врага. undefined: некого или не для кого считать. */
export declare function difficultyOf(party: Party, foes: readonly string[]): Difficulty | undefined;
/** Волны считаются отдельно, но если все части вместе тяжелее трети дня, бой труднее, чем каждая из них. С. 83. */
export declare const harderTogether: (party: Party, parts: readonly Pick<Difficulty, "value">[]) => boolean;
export {};
