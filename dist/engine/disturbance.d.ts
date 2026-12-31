import type { Run } from "./runtime.js";
import type { Actor } from "./world.js";
/** PHB 278, XGE 163. Солнечный свет заклинания вредит тем же, кому и настоящее солнце: стоящему в его лучах, ярких или тусклых. */
export declare function sunlit(r: Run, u: Actor): boolean;
/** Участник помнит границу, даже если отказался тратить реакцию.
 * Вновь предлагаем её после затишья. Чужие номера не сохраняются. */
export declare function disturbances(r: Run): void;
