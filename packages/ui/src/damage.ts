import { damageId } from "@garizs/dnd-core/damageTypes";

export { damageId };

const colors: Record<string, [string, string]> = {
  acid: ["#397000", "#b8e875"], bludgeoning: ["#74502b", "#ddbc91"], cold: ["#096c88", "#82d5ee"],
  fire: ["#ad350a", "#ffa079"], force: ["#7042aa", "#d0b1ff"], lightning: ["#775c00", "#f3dc74"],
  necrotic: ["#65506f", "#d5b5e5"], piercing: ["#5d586b", "#c6c0d7"], poison: ["#31713f", "#8edb9f"],
  psychic: ["#a23380", "#f5a2dc"], radiant: ["#856000", "#ffe392"], slashing: ["#8d4149", "#edacb3"],
  thunder: ["#3d5da1", "#a9c2ff"],
};

/** CSS color usable outside the badge; follows the document's color-scheme. */
export function damageColor(id: string): string {
  if (id === "healing") return "var(--mobile-positive)";
  const [light, dark] = colors[damageId(id) ?? ""] ?? ["#5f5a52", "#b1abbd"];
  return `light-dark(${light}, ${dark})`;
}
