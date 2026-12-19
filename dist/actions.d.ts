export type AttackKind = "weapon" | "unarmed";
interface AttackBudget {
    attacking?: boolean;
    attacks?: number;
    pool?: {
        left: number;
        kind?: AttackKind;
    } | null;
}
export declare function nextAttack(state: AttackBudget, perAction: number, kind: AttackKind): {
    readonly from: "continue";
    readonly attacks: number;
    readonly left?: undefined;
} | {
    readonly from: "pool";
    readonly left: number;
    readonly attacks?: undefined;
} | {
    readonly left?: undefined;
    readonly from: "start";
    readonly attacks: 1;
};
export {};
