// PHB RU, с. 144–145, 289. Доспех состоит из металла. Щит и клёпки на коже не подходят.
const metal = new Set(["chain-shirt", "scale-mail", "breastplate", "half-plate-armor", "ring-mail", "chain-mail", "splint-armor", "plate-armor"]);
export const wearsMetal = (items: readonly { equipped: boolean; baseId: string | null }[]) =>
  items.some(i => i.equipped && i.baseId !== null && metal.has(i.baseId));

// PHB RU, с. 149. Цельное дерево, кожа и верёвка. Остальное обычное оружие кованое.
const unforged = new Set(["club", "greatclub", "quarterstaff", "sling", "whip", "net", "shortbow", "longbow", "blowgun", "crossbow-light", "crossbow-hand", "crossbow-heavy",
  "light-crossbow", "hand-crossbow", "heavy-crossbow", "unarmed", "unarmed-strike"]);
export const forged = (id?: string | null) => !!id && !unforged.has(id);

// Класс Доспеха в карточках SRD 5.1. Камень, природная броня и обломки доспехов не считаются надетыми латами.
const armored = new Set([
  "erinyes", "duergar", "drow", "fire-giant", "storm-giant", // с. 276, 305, 307, 312, 313
  "deep-gnome-svirfneblin", "half-red-dragon-veteran", "hobgoblin", "oni", // с. 315, 321, 322, 336
  "guard", "knight", "noble", "priest", "veteran", // с. 399–401, 403
]);
export const metalOf = (id?: string) => id !== undefined && armored.has(id);

// PHB 250 (раскалить металлическое оружие) и 275 (дубинка и посох деревянные). Таблица PHB 149
// материала не называет: у прочего оружия ближнего боя и дротиков металлом считается боевая часть.
const bladed = new Set(["dagger", "handaxe", "javelin", "light-hammer", "mace", "sickle", "spear", "dart", "battleaxe", "flail", "glaive",
  "greataxe", "greatsword", "halberd", "lance", "longsword", "maul", "morningstar", "pike", "rapier", "scimitar", "shortsword", "trident", "war-pick", "warhammer"]);
const wooden = new Set(["club", "greatclub", "quarterstaff"]);
export const madeOf = (id: string): "metal" | "wood" | undefined => bladed.has(id) ? "metal" : wooden.has(id) ? "wood" : undefined;
