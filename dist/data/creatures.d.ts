import type { Creature } from "../mechanic.js";
/** Ключ — номер существа в SRD: "hell-hound". */
export declare const creatures: Readonly<Record<string, Creature>>;
export declare const creature: (id: string) => Creature | undefined;
