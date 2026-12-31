/** What a slot is called and how its bank is identified. Whether it can be spent is decided in spellcasting and conditions. */
export type SlotRef = {
    level: number;
    created?: boolean;
    id?: string;
} & ({
    source: "spell" | "pact";
} | {
    kind: "spellcasting" | "pact" | "mastery" | "signature";
});
export type SlotKind = "ordinary" | "pact" | "created" | "mastery" | "signature";
export declare function slotSource(slot: SlotRef): SlotKind;
/** Resource history stores these keys. Prepared wizard gifts have separate identities. */
export declare function slotKey(slot: SlotRef): string;
export declare const numeral: (level: number) => string;
/** "Договор II". An ordinary slot can go by its level alone when the source is clear from the place. */
export declare function slotName(slot: SlotRef, compact?: boolean): string;
