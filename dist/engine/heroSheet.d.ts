import type { Catalog } from "../catalog.js";
import type { CharacterBuild } from "../model.js";
import type { Calc, Part } from "../derive.js";
import { type Stat } from "../skills/kit/index.js";
import { type Previous } from "./heroPrevious.js";
import { FixedRead } from "./value.js";
import { type Scores } from "./world.js";
/** Статистика вне боя. Книжные ссылки не сериализуются в героя, готовых итогов в теле нет. */
export declare function reading(c: CharacterBuild, catalog: Catalog, scores: Scores, profs: Set<string>, expertise: Set<string>, additionalAc: () => Part[], old?: Previous): {
    world: FixedRead;
    u: import("./world.js").Actor;
    resistance: string[];
    read: (what: Stat, split?: Part[] | ((first: number) => Part[])) => Calc & {
        half?: true;
    };
    fromItems: (what: Stat) => number;
    casting: (what: Stat, ability: string) => Calc & {
        half?: true;
    };
    beforeFatigue: (what: Stat, current: number) => number;
    hpMax: Calc & {
        half?: true;
    };
    hpBeforeExhaustion: number;
    hitDice: {
        die: number;
        total: number;
        used: number;
    }[];
    slower: boolean;
    quiet: boolean;
};
