import { EffectsPreview } from "./EffectsPreview.js";
import { useLabels } from "./labels.js";
import type { EffectPart } from "./model.js";

/** The range and the parts come from one calculation of an ordinary hit. */
export function DamagePreview({ low, high, parts, name, small }: {
  low: number; high: number; parts: readonly EffectPart[]; name?: string; small?: boolean;
}) {
  const say = useLabels();
  return <div className="item-preview" data-compact={small || undefined}>
    <div className="item-range">
      <strong>{low}{low !== high && `–${high}`}</strong>
      <div><b>{small || !name ? say.heroDamage : say.damageOf(name)}</b>
        <small>{say.ordinaryHit}</small></div>
    </div>
    <div className="item-dice-list"><EffectsPreview mode="card" parts={parts} /></div>
  </div>;
}
