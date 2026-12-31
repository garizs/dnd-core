import { type Step } from "../skills/kit/index.js";
import { type Frame, type Hit, type Signal } from "./frame.js";
type Damage = Extract<Step, {
    do: "damage";
}>;
/** Какой урон объявлен за попадание. Свойства удара спрашивают о виде до броска костей (TCE 80, 81). */
export declare const plannedTypes: (f: Frame) => string[];
export declare function bendDamage(f: Frame, d: Extract<Step, {
    do: "harm";
}>): void;
/** PHB 197. После вычитаний сначала сопротивление, затем уязвимость. */
export declare function afterDefence(n: number, immune?: boolean, resistant?: boolean, weak?: boolean): number;
/** Как существо примет урон каждого вида, который назовёт мастер: ровно так его потом и уменьшит take. */
export declare function defencesOf(r: Frame["r"], id: string): {
    [k: string]: {
        immune?: true | undefined;
        resistant?: true | undefined;
        vulnerable?: true | undefined;
    };
};
/** PHB 197–198. Срок назначается один раз при стабилизации, не при
 * выходе из боя, смене ведущего или открытии сохранённой кампании. */
export declare function stabilize(f: Frame): void;
export declare function recover(r: Frame["r"]): void;
export declare function die(f: Frame, how?: "dead" | "destroyed"): void;
export declare function zero(f: Frame, excess: number, was: number, fatal?: boolean, context?: Partial<Signal>): void;
export declare function take(f: Frame, hit: Hit, fatal?: boolean): void;
/** PHB 2014, с. 203. Урон или сильная помеха извне. */
export declare const environmentalConcentration = 10;
export declare function keepFocus(f: Frame, id: string, hurt?: number): void;
/** PHB 196. Бросок мгновенной области не выдаёт присутствия скрытых
 * целей и не пропадает, если область пуста. Изменять в этом случае нечего. */
export declare function emptyDamage(f: Frame, d: Damage): void;
export declare function damage(f: Frame, ds: Damage[], key?: string): void;
export declare function heal(f: Frame, d: Extract<Step, {
    do: "heal";
}>, key?: string): void;
export {};
