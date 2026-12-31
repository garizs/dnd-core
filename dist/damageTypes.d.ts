/** The thirteen damage types of the SRD (p. 97), in Russian as the sheet has always named them. */
export type DamageTypeId = "acid" | "bludgeoning" | "cold" | "fire" | "force" | "lightning" | "necrotic" | "piercing" | "poison" | "psychic" | "radiant" | "slashing" | "thunder";
export declare const DAMAGE_TYPES: Readonly<Record<DamageTypeId, string>>;
/** One unambiguous damage type, including the grammatical forms used in action text. */
export declare function damageId(type?: string | null): DamageTypeId | undefined;
/** The name of a known type. Anything else is returned as it was written. */
export declare function damageName(type: string): string;
