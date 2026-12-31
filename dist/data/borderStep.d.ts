import type { ActiveEffect, Placed } from "../mechanic.js";
/** XGE RU, с. 54, PHB RU, с. 289, SRD 5.1 Etherealness.
 * Пока герой в Пограничном эфире, он различает материальный план лишь в 60 футах. */
export declare const borderStep: {
    readonly ethereal: {
        readonly sight: 60;
        readonly perFoot: 2;
    };
};
type Bearer = {
    effects?: readonly ActiveEffect[];
    ethereal?: true;
};
export declare function border({ effects }: Bearer): {
    sight: number;
    perFoot: number;
} | undefined;
export declare const samePlane: (a: Bearer, b: Bearer) => boolean;
export declare const reentry: (rule: {
    perFoot: number;
}, feet: number) => {
    readonly type: "force";
    readonly amount: number;
};
/** PHB RU, с. 119, 214, 231. Эфирный взгляд и истинное зрение
 * позволяют видеть, но не переносить действие между планами. */
export declare function seesBorder({ effects }: Bearer): number;
export declare const blocksBorder: ({ kind, art, blocks }: Pick<Placed, "kind" | "art" | "blocks">) => boolean;
export {};
