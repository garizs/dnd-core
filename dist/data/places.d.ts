import type { Placed } from "../mechanic.js";
/** page нет — в книге такого места нет, число взял стол. secret — его прячут от игроков, пока мастер не решит иначе. */
export interface Preset {
    id: string;
    what: Placed;
    page?: {
        book: string; /** Нет — книга сетевая, назван раздел. */
        page?: number;
    };
    note?: string;
    secret?: true;
}
export declare const places: Readonly<Record<string, Preset>>;
/** «Страж веры», PHB RU, с. 280, правило 7.10: занимает место 2 × 2 и исчезает, нанеся 60 урона. */
export declare const guardianOfFaith: Placed;
