// Drawings are found by key: "spell:fireball", "item:dagger", "damage:fire".
// The registry and the hashes are in Git, the files are not: tools/art.mjs fetches them
// and the build puts them into the package.
import index from "./registry/art-index.json" with { type: "json" };
import preview from "./registry/art-bases.json" with { type: "json" };
import lock from "./registry/bg3-lock.json" with { type: "json" };

const files: Readonly<Record<string, string | null>> = index;
const bases: Readonly<Record<string, string>> = preview;
const hashes: Readonly<Record<string, string>> = lock;
const own = <T>(table: Readonly<Record<string, T>>, key: string): T | undefined => Object.hasOwn(table, key) ? table[key] : undefined;

/** Only basis-dependent illustrations change with a different equipment type. */
export function itemArtKey(baseId?: string | null, magicId?: string | null): string {
  if (!magicId) return baseId ? "item:" + baseId : "";
  const base = own(bases, magicId);
  return "item:" + (baseId && base !== undefined && base !== baseId ? baseId : magicId);
}
export const itemArt = (item: { baseId?: string | null; magicId?: string | null }) => itemArtKey(item.baseId, item.magicId);

/**
 * An action's key identifies its owner. Its id also contains the original #index
 * (including #0 for singles). Resolve a documented variant before any alias.
 * Unknown personal entries and headings without art must stay unillustrated.
 */
export function fileForArt(key: string): string | undefined {
  const file = own(files, key);
  if (file) return file;
  if (/^feature:[\w:-]+#0$/.test(key)) return own(files, key.slice(0, -2)) ?? undefined;
  if (key.startsWith("resource:signature-spell:")) {
    return own(files, "spell:" + key.slice("resource:signature-spell:".length)) ?? undefined;
  }
  return undefined;
}

/** What a card of the fight tells about its look. */
export interface DrawnCard {
  category?: string; art?: string; icon?: { /** Chosen by hand, before any other. */ art?: string; baseId?: string; magicId?: string; damage?: string };
  gives?: readonly { kind: string; sign?: { kind: string; id?: string; off?: boolean }; parts?: readonly { kind?: string; type?: string | null }[] }[];
}
export const noArt = "feature:base:help";
/** The drawing of a card of the fight, the same at the table and in the sheet. The id of its entry stays
 * for the description: the drawing is looked for by the item, the action or the source. */
export function cardArt({ art, icon, category, gives = [] }: DrawnCard): string {
  const source = art && art.replace(/^(mob|spell|skill|feature|item):/, "");
  const sign = gives.map(g => g.sign).find(s => s?.kind === "state" && !s.off);
  const sum = gives.flatMap(g => g.kind === "effects" ? g.parts ?? [] : [])[0];
  // An act of an own mob that has come from a book keeps its English name at the end of its key.
  const act = art && /^custom\/.+\/act\/([a-z-]+)[^/]*$/.exec(art)?.[1];
  const choices = [
    icon?.art, icon && itemArt(icon),
    art && (category === "common" ? "feature:base:" + source : category === "spell" ? "spell:" + source :
      category === "item" || category === "creature" ? "item:" + source : "feature:" + source),
    // A hit of a beast looks as it does in its own card.
    ...(art?.startsWith("mob:") ? ["beastact:" + source, "beastact:" + source!.replace(/s$/, "")] : []),
    ...(act ? ["item:" + act, "beastact:" + act, "beastact:" + act.replace(/s$/, "")] : []),
    art, art && "feature:" + art, art && "condition:" + source, art && "spell:" + source,
    icon?.damage && "damage:" + icon.damage,
    // An entry without a drawing of its own is known by what it does.
    sum?.type && "damage:" + sum.type, sign && "condition:" + sign.id, sum && sum.kind !== "damage" && "spell:cure-wounds",
  ];
  return choices.find((key): key is string => !!key && !!fileForArt(key)) ?? noArt;
}

/** Damage signs retain their specific type. Only the three physical dice share a material. */
export function dieArt(sides: number, type?: string | null): string {
  if (sides === 20) return "die:D20";
  if (![4, 6, 8, 10, 12].includes(sides)) return "";
  const material = !type || ["piercing", "slashing", "bludgeoning"].includes(type) ? "physical" : type;
  const key = "die:D" + sides + "_" + material[0].toUpperCase() + material.slice(1);
  return own(files, key) ? key : "";
}

/** Increment the packing version whenever size or encoding changes. URLs are immutable. */
export function packedName(file: string, hash: string): string {
  return "bg3-p2-" + hash.slice(0, 24) + file.slice(file.lastIndexOf("."));
}

let locate = (name: string): string | undefined => "assets/" + name;
/** Where the host serves the drawings: an address ending with "/", or a function when they are inlined. */
export function setArtSource(source: string | ((name: string) => string | undefined)) {
  locate = typeof source === "string" ? name => source + name : source;
}

/** The renderer only accepts a locked game file. User-entered values never become URLs. */
export function resolveGameArt(id: string) {
  const file = fileForArt(id), hash = file && own(hashes, file);
  const src = hash && locate(packedName(file, hash));
  return src ? { kind: "art", id, file: file!, src } as const : undefined;
}
export const imageSource = (art: string) => resolveGameArt(art)?.src;
