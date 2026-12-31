import type { Economy } from "@garizs/dnd-core/notation";
import { useLabels } from "./labels.js";
import type { TurnCost } from "./model.js";
import { economyShape, Shape } from "./Shape.js";

/** For names and prose. On the screen the same signs are drawn, see Shape. */
export const ECO_ICON: Readonly<Record<Economy, string>> = {
  action: "●", bonus: "▲", reaction: "◆", free: "✦", none: "✦", passive: "◌",
};

export function EconomyMark({ kind, spent = false }: { kind: TurnCost; spent?: boolean }) {
  const say = useLabels();
  const name = kind === "bonus" ? say.bonusAction : say.economy[kind];
  const label = !spent ? name : name + " " + (kind === "reaction" ? say.spentReaction : say.spentAction);
  return <span className="mechanic-economy" data-economy={kind} data-spent={spent || undefined}
    role="img" aria-label={label}><Shape id={economyShape[kind]}/></span>;
}

/** Passive and free effects have no spent state. */
export function EcoBadge({ economy, small }: { economy: Economy; small?: boolean }) {
  const say = useLabels();
  if (economy === "action" || economy === "bonus" || economy === "reaction")
    return <EconomyMark kind={economy}/>;
  return <span className={`eco ${economy}${small ? " small" : ""}`} data-economy={economy}
    role="img" title={say.economy[economy]} aria-label={say.economy[economy]}><Shape id={economyShape[economy]}/></span>;
}
