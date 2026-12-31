import { skills } from "./data/skills.js";
import type { DiceExpr } from "./dice.js";
import type { Check } from "./mechanic.js";

/** "2к6 + 3", "1к20 − 1", "5" */
export function formatDice(expr: DiceExpr): string {
  const parts: string[] = [];
  for (const t of expr.dice) {
    const abs = Math.abs(t.n);
    const term = `${abs}к${t.d}`;
    if (parts.length === 0) parts.push(t.n < 0 ? `−${term}` : term);
    else parts.push(t.n < 0 ? `− ${term}` : `+ ${term}`);
  }
  if (expr.flat !== 0 || parts.length === 0) {
    const abs = Math.abs(expr.flat);
    if (parts.length === 0) parts.push(expr.flat < 0 ? `−${abs}` : `${abs}`);
    else parts.push(expr.flat < 0 ? `− ${abs}` : `+ ${abs}`);
  }
  return parts.join(" ");
}

export function formatMod(v: number): string {
  return v >= 0 ? `+${v}` : `−${Math.abs(v)}`;
}

/** What a card costs, in the words of the sheet. */
export type Economy = "action" | "bonus" | "reaction" | "free" | "none" | "passive";
export const ECONOMY_RU: Record<Economy, string> = {
  action: "Действие",
  bonus: "Бонусное",
  reaction: "Реакция",
  free: "Свободно",
  none: "Без действия",
  passive: "Пассивное",
};

/** Чем спасаются: «СИЛ», а на выбор цели «СИЛ/ЛОВ». */
export const saveWord = <A extends string>({ ability, or }: { ability: A; or?: A }, name: (ability: A) => string): string => name(ability) + (or ? "/" + name(or) : "");
/** Состязание двумя словами: «Убеждение · Проницательность». undefined — проверка другого вида. */
export const contestWord = (check: Check | undefined): string | undefined => check?.kind !== "contest" || typeof check.actor === "object" && "bonus" in check.actor || check.actor === "casting" ? undefined
  : [[check.actor].flat(), check.target].map(side => side.map(id => skills[id].name).join("/")).join(" · ");

/** Род умения, по которому карточки не различают: их и так читают по второму слову. */
const groups = /^(?:Божественный канал|Боевой стиль|Таинственное воззвание|Метамагия|Мультиатака|Добыча охотника|Оборонительная тактика|Улучшенная защита охотника|Искусный исследователь):\s*/i;
/** Имя карточки без того, что видно по цене и месту: рода умения впереди и числа использований в скобках. */
export const cardTitle = (name: string) => name.replace(groups, "").replace(/\s*\([^()]*использовани[^()]*\)$/i, "");
