import { type Source } from "./frame.js";
import type { Run } from "./runtime.js";
import type { Active, Actor, Id, State } from "./world.js";
export declare const isExhaustion: (a: Active) => boolean;
export declare const passingExhaustion: (state: State, id: Id) => number;
export declare const exhaustionOf: (state: State, id: Id) => number;
export declare function exhaustionSource(r: Run, u: Actor): Source | undefined;
