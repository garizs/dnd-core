/** The thirteen damage types of the SRD (p. 97), in Russian as the sheet has always named them. */
export type DamageTypeId = "acid" | "bludgeoning" | "cold" | "fire" | "force" | "lightning" | "necrotic" | "piercing"
  | "poison" | "psychic" | "radiant" | "slashing" | "thunder";

export const DAMAGE_TYPES: Readonly<Record<DamageTypeId, string>> = {
  acid: "кислота", bludgeoning: "дробящий", cold: "холод", fire: "огонь", force: "силовое поле",
  lightning: "электричество", necrotic: "некротическая энергия", piercing: "колющий", poison: "яд",
  psychic: "психическая энергия", radiant: "излучение", slashing: "рубящий", thunder: "звук",
};

const stems: Record<DamageTypeId, RegExp> = {
  acid: /кислот/, bludgeoning: /дробящ|дроблен/, cold: /холод/, fire: /огн|огон/,
  force: /силов|силов[а-я]* пол/, lightning: /электр|молни/, necrotic: /некрот/,
  piercing: /колющ/, poison: /(?:^|[\s(])яд[а-яё]*|отрав/, psychic: /психич|психичес/,
  radiant: /излуч|лучист/, slashing: /рубящ|режущ/, thunder: /звук|гром/,
};
const ids = Object.keys(stems) as DamageTypeId[];

/** One unambiguous damage type, including the grammatical forms used in action text. */
export function damageId(type?: string | null): DamageTypeId | undefined {
  if (!type) return undefined;
  const text = type.toLowerCase().trim();
  const exact = ids.find(id => id === text);
  if (exact) return exact;
  const found = ids.filter(id => stems[id].test(text) || new RegExp(`\\b${id}\\b`).test(text));
  return found.length === 1 ? found[0] : undefined;
}

/** The name of a known type. Anything else is returned as it was written. */
export function damageName(type: string): string {
  const id = damageId(type);
  return id ? DAMAGE_TYPES[id] : type;
}
