// Виды существ по-русски, строчными. PHB RU, с. 5 и далее в описаниях заклинаний, порядок по английскому имени.
import type { CreatureType } from "../mechanic.js";

export const creatureTypeNames: Readonly<Record<CreatureType, string>> = { aberration: "аберрация", beast: "зверь", celestial: "небожитель", construct: "конструкт", dragon: "дракон", elemental: "элементаль", fey: "фея",
  fiend: "исчадие", giant: "великан", humanoid: "гуманоид", monstrosity: "чудовище", ooze: "слизь", plant: "растение", undead: "нежить" };
