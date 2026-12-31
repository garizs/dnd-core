import { type Part } from "../skills/kit/index.js";
import { type Frame } from "./frame.js";
import { type Plan } from "./price.js";
/** Поправки, которые меняют уже объявляемую цену или выбор цели.
 * Срабатывания после броска остаются ответами на событие этого броска. */
export declare function beforeCast(part: Part): false | {
    do: "spell";
    limit?: import("../skills/kit/time.js").Lasts;
    noReusableMaterials?: true;
    retypeFrom?: import("../skills/kit/things.js").DamageType | import("../skills/kit/part.js").Choice;
    saves?: "disadvantage";
    range?: import("../skills/kit/numbers.js").Num;
    rangeTimes?: import("../skills/kit/numbers.js").Num;
    targets?: import("../skills/kit/numbers.js").Num;
    lasts?: "double" | import("../skills/kit/time.js").Lasts;
    spareIf?: readonly import("../skills/kit/needs.js").Cond[];
    alsoTo?: import("../skills/kit/things.js").Role;
    halfOnSave?: true;
    plainTime?: true;
    spare?: import("../skills/kit/numbers.js").Num | "all";
    spareNoDamage?: true;
    time?: "bonus" | "action";
    silent?: true;
    still?: true;
    noMaterials?: true;
    retype?: import("../skills/kit/things.js").DamageType | import("../skills/kit/part.js").Choice;
    firstSave?: "disadvantage";
    fromPlace?: import("../skills/kit/effect.js").Zone | import("../skills/kit/part.js").Being | import("../skills/kit/things.js").Role;
    free?: true;
    noConcentration?: true;
    levelUp?: import("../skills/kit/numbers.js").Num;
    reroll?: import("../skills/kit/numbers.js").Num;
    ignores?: "resist" | "cover" | "immuneAsResist";
    attack?: "advantage";
    max?: true;
    affects?: import("../skills/kit/numbers.js").Num;
    dc?: import("../skills/kit/numbers.js").Num;
    save?: import("../skills/kit/things.js").Ability;
    store?: true;
    delay?: true;
} | undefined;
/** Карта действия и её варианты берутся из тех же источников. Проверка
 * конкретного круга и стоимости остаётся в плане, как у прочих ответов. */
export declare function preparations(f: Frame): Frame[];
/** Сервер не доверяет номеру доплаты из команды. */
export declare function prepared(f: Frame, id?: string): Frame;
export declare function priceChange(f: Frame, p: Plan): Plan[];
