import { type Run } from "./runtime.js";
import { type Id, type Manual } from "./world.js";
export declare function fall(r: Run, id: Id, d: Omit<Extract<Manual, {
    op: "fall";
}>, "op">): void;
export declare function manual(r: Run, id: string, d: Manual): void;
