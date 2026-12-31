/** What a slot is called and how its bank is identified. Whether it can be spent is decided in spellcasting and conditions. */
export type SlotRef = { level: number; created?: boolean; id?: string } & (
  | { source: "spell" | "pact" }
  | { kind: "spellcasting" | "pact" | "mastery" | "signature" }
);
export type SlotKind = "ordinary" | "pact" | "created" | "mastery" | "signature";

export function slotSource(slot: SlotRef): SlotKind {
  if (slot.created) return "created";
  if ("source" in slot) return slot.source === "pact" ? "pact" : "ordinary";
  return slot.kind === "spellcasting" ? "ordinary" : slot.kind;
}

/** Resource history stores these keys. Prepared wizard gifts have separate identities. */
export function slotKey(slot: SlotRef): string {
  const source = slotSource(slot);
  if (source === "mastery" || source === "signature") return slot.id ?? source;
  if (source === "pact") return "pact";
  return (source === "created" ? "created:" : "slot:") + slot.level;
}

const ROMAN = ["Заговор", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX"];
export const numeral = (level: number): string => ROMAN[level] ?? String(level);

const PREFIX: Record<SlotKind, string> = {
  ordinary: "Обычная ", pact: "Договор ", created: "Создана ", mastery: "Мастерство ", signature: "Фирменное ",
};

/** "Договор II". An ordinary slot can go by its level alone when the source is clear from the place. */
export function slotName(slot: SlotRef, compact = false): string {
  const source = slotSource(slot);
  return (compact && source === "ordinary" ? "" : PREFIX[source]) + numeral(slot.level);
}
