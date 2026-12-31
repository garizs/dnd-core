import { type Previous } from "./heroPrevious.js";
import type { Answer } from "./world.js";
import { type Book } from "./book.js";
import { type Card } from "./forecast.js";
import { type HeroNumbers } from "./hero.js";
/** Дома лист принимает ту же карточку, что за столом. Адрес действителен лишь на снимке выдачи. */
export type OutsideCard = Pick<Card, "id" | "name" | "art" | "level" | "costs" | "part" | "reason"> & {
    source?: string;
    item?: string;
    category?: Card["category"];
};
export declare function outside<P extends HeroNumbers>(book: Book, p: P, character: unknown, previous?: Previous): {
    cards: OutsideCard[];
    use: (card: string, answers?: Record<string, Answer>) => {
        readonly reason: string;
        readonly question?: undefined;
        readonly after?: undefined;
        readonly feature?: undefined;
        readonly state?: undefined;
    } | {
        readonly question: import("./world.js").Question | undefined;
        readonly reason: "Требуется выбор";
        readonly after?: undefined;
        readonly feature?: undefined;
        readonly state?: undefined;
    } | {
        readonly question?: undefined;
        readonly reason?: undefined;
        readonly after: P;
        readonly feature: {
            id: string;
            name: string;
            rounds: number | undefined;
        } | undefined;
        readonly state: import("./world.js").State;
    };
};
