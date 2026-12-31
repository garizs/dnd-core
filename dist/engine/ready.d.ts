import type { Frame, Signal } from "./frame.js";
import { type Run } from "./runtime.js";
import type { Effect, Ready } from "./world.js";
export declare function hold(f: Frame): Ready | undefined;
export declare function canRelease(f: Frame): boolean;
/** Заклинание вязнет: держим его до следующего хода на том наложении, которое его задержало. */
export declare function suspend(f: Frame): void;
export declare function release(r: Run, a: Effect): void;
export declare function onReady(r: Run, e?: Signal): void;
