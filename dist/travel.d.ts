import type { Effects } from "./influence.js";
import type { ActiveEffect, Stamp } from "./mechanic.js";
/** В дорогу: только висящее на who, раунды от «сейчас» (now.round вычтен), чужой ход в since стёрт. */
export declare const packEffects: (effects: Effects, who: string, now: Stamp) => ActiveEffect[];
/** На месте: from — прежний номер героя, to — новый. Раунды прибавлены к now. Чужой источник остаётся как есть.
 *  Номер записи получает приставку нового хозяина, а приставка прежнего снимается: вернувшись, запись носит тот же номер. */
export declare function unpackEffects(effects: Effects, from: string, to: string, now: Stamp): ActiveEffect[];
