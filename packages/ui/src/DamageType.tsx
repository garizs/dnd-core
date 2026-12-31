import { Art } from "./Art.js";
import { damageColor, damageId } from "./damage.js";
import { russian, useLabels, type UiLabels } from "./labels.js";

/** Healing travels in the same field as a damage type, but it is not one. */
export const damageLabel = (type: string, say: UiLabels = russian) => type === "healing" ? say.healing : say.damage(type);

export function typeCaption(type:string, detail?:string, say:UiLabels=russian) {
  const name = damageLabel(type,say);
  const id = damageId(type);
  return !detail ? name : !id || damageId(detail) === id ? detail : detail + " · " + name;
}

/** An embedded label inherits the colour and damage ID of its effect.
 * The parent keeps a single machine-readable type for each damage amount. */
export function DamageType({ type, detail, mode = "badge" }: {
  type: string; detail?: string; mode?: "badge" | "row" | "compact" | "part";
}) {
  const say = useLabels();
  const id = damageId(type);
  const label = typeCaption(type,detail,say);
  const badge = mode === "badge";
  const row = mode === "row" || mode === "compact";
  const text = mode === "compact" && id && label === damageLabel(id,say) ? say.damageShort[id] ?? label : label;
  return <span data-mechanic={id || badge ? "damage-type" : "effect-label"} data-mode={mode}
    className={badge ? "ui-type-badge" : "item-dice-type"}
    data-damage-type={badge ? id : undefined} style={badge ? {color:damageColor(type)} : undefined}
    aria-label={mode === "part" ? label : undefined}>
    {id && <Art art={"damage:"+id} size={badge ? 17 : row ? 16 : 18}/>}
    {row ? <span className="play-type-label" aria-label={label}>{text}</span> : label}
  </span>;
}
