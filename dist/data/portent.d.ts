import type { RollPlan } from "../mechanic.js";
import { type Counter } from "../resources.js";
export declare const portent = "divination-portent";
/** У раннего профиля сохранился только запас. */
export declare const storedCard: {
    readonly id: string;
    readonly name: "Знамение";
    readonly art: string;
    readonly economy: "none";
    readonly cost: {
        readonly res: "divination-portent";
        readonly n: 1;
    };
    readonly perTurn: 1;
    readonly addsAction: false;
};
export type Omen = {
    face: number;
    spent: boolean;
};
interface Pool extends Counter {
    id: string;
    portents?: Omen[];
    foretold?: true;
}
export declare const foreteller: (pool: Pool) => boolean;
export declare const validOmens: (pool: Pool) => pool is Pool & {
    portents: Omen[];
};
export declare const newOmens: (pool: Pool, faces: number[]) => {
    face: number;
    spent: boolean;
}[] | undefined;
export declare function predictions(pool: Pool): {
    id: string;
    face: number;
    used: number;
    portents: Omen[];
}[];
/** PHB RU, с. 119, SRD 5.1, с. 4. Выбранное число не бросают заново даже при расовом перебросе единицы. */
export declare function predictedPlan(plan: RollPlan): RollPlan;
export {};
