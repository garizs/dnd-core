import type { Sheet } from "../derive.js";
import type { Ability } from "../catalog.js";
import type { Run } from "./runtime.js";
export declare function bindSheet(sheet: Sheet, r: Run, id: string): Sheet;
type Context = {
    sheet: Sheet;
    kind: "check" | "attack" | "save";
    ability?: Ability;
    skillId?: string;
    initiative?: boolean;
    purpose?: string;
};
/** PHB 173, 175. Всегда учитываем преимущества один раз и отмечаем обе
 * стороны отмены. Значение проверки и пассивное число уже пришли из value. */
export declare function checkSources(ctx: Context): {
    adv: string[];
    dis: string[];
    dice: import("../mechanic.js").PlanDie[];
};
export declare function passiveCheck(sheet: Sheet, skillId: keyof Sheet["passive"], advantage: boolean, disadvantage: boolean): {
    result: import("../derive.js").Calc;
    reasons: string[];
    cancelled: boolean;
};
export declare function protectedFrom(sheet: Sheet, key: string): "Невосприимчивость" | undefined;
/** Наложение, которое уже разрешено за пределами личного листа. Показываем
 * эффекты с собственным сроком и без ещё не принятых решений заклинателя. */
export declare function receivedChoices(sheet: Sheet): {
    key: string;
    name: string;
    art: string;
    op: {
        op: "apply";
        ref: string;
        choices: {
            [x: string]: string[];
        } | undefined;
        expiry: import("./world.js").Expiry[];
        slot: number;
    };
}[];
export {};
