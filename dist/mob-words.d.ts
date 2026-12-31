import type { Condition, Imposed, Until } from "./mechanic.js";
export declare const basicNames: Readonly<Record<string, string>>;
export declare const searchAct: string;
export declare const condition: (id: Condition, until?: Until[]) => Imposed;
export declare function effectLines(effect: Pick<Imposed, "conditions" | "mods">): string[];
