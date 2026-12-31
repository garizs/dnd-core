import { type Resource } from "../resources.js";
import type { Run } from "./runtime.js";
import type { Actor } from "./world.js";
/** Список для описи запасов. Цена и максимум принадлежат исходной части умения. */
export declare function sheetStocks(r: Run, u: Actor, initial: Resource[]): Omit<Resource, "used">[];
