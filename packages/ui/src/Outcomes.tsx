import { SystemMessage } from "./Notice.js";
import { Disclosure, DisclosureSummary } from "./Disclosure.js";
import { useLabels } from "./labels.js";
import type { RollView } from "./model.js";
import { Modifier } from "./Dice.js";
import { Art } from "./Art.js";
import { DiceRow } from "./RolledDice.js";
import { damageId } from "./damage.js";
import { DamageBreakdown, effectName, EffectsPreview, rollEffects } from "./EffectsPreview.js";
import { Facts } from "./Mechanics.js";

export function RollOutcome({roll, animate, landed, land}: {
  roll:RollView; animate:boolean; landed:boolean; land:()=>void;
}) {
  const say = useLabels();
  const {faces,damageType,parts,total,groups} = roll;
  const isCheck=!!roll.contextKind || !!roll.followUp || !!roll.check;
  const attack=!!roll.followUp || roll.contextKind==="attack";
  const physical=!!roll.physical;
  const hasMany=(faces?.length ?? 0)>2;
  const faceTotal=faces?.reduce((sum,f)=>f.dropped ? sum : sum+(f.negative ? -f.v : f.v),0);
  // Dice of effects are shown as dice, so the number beside them is only what was added without a roll.
  const rolled=!faces?.some(f=>f.d===20) ? 0 : faces.reduce((sum,f)=>f.d===20 ? sum : sum+(f.negative ? -f.v : f.v),0);
  const bonus=isCheck && typeof parts[0]?.value==="number" ? total-parts[0].value-rolled :
    faces?.length && faceTotal!==undefined && faceTotal!==total ? total-faceTotal : null;
  const thrown=physical && isCheck ? parts[0]?.value : roll.dice;
  // Of an enemy only the sum is known: with nothing before it there is nothing to equal.
  const summed=!!faces?.length || (thrown!==undefined && thrown!=="") || bonus!==null;
  const tones=groups?.flatMap(group=>Array<string | undefined>(group.count).fill(group.type ?? damageId(group.label)));
  // The dialog already announces the name. The live region only announces the final values.
  const effects = !isCheck && landed ? rollEffects(roll) : [];
  const effect = effects.length === 1 ? effectName(effects[0],say) : undefined;
  const breakdown = effects.length > 1 ? effects.map(part =>
    [effectName(part,say),part.total].filter(value=>value!==undefined && value!=="").join(" ")) : [];
  const pair = faces?.filter(f=>f.d===20);
  const dropped = pair?.find(f=>f.dropped);
  const choice = dropped && pair?.length===2 ? say.pairRolled(pair[0].v,pair[1].v,dropped.v) : undefined;
  const resultText=[say.resultIs(total,effect),
    choice, ...breakdown, roll.verdict].filter(Boolean).join(". ");
  return <div className="box" data-mechanic="outcome" data-total={landed ? total : undefined} data-state={!landed ? "rolling" : roll.crit ? "critical" : roll.fumble ? "fumble" : physical ? "physical" : "complete"}>
    <div className={"result-board"+(hasMany?" many":"")} aria-hidden="true">
      {!!faces?.length && <DiceRow faces={faces} animate={animate} tones={tones} defaultType={roll.effectKind === "heal" || roll.effectKind === "temp" ? "healing" : damageType}
        crit={attack && roll.crit} fumble={attack && roll.fumble} onLanded={land} />}
      {!faces?.length && thrown!==undefined && thrown!=="" && <span className="result-formula">{thrown}</span>}
      {bonus!==null && <Modifier className="result-bonus" value={bonus}/>}
      <div className="result-sum">{summed && <span>=</span>}<b className={"total" + (landed ? "" : " counting")}>{landed ? total : "…"}</b></div>
    </div>
    <SystemMessage role="status" aria-atomic="true" className="sr-only">{landed && resultText}</SystemMessage>
    {landed && <>
      {attack && roll.crit && <div className="roll-critical">{say.criticalHit}</div>}
      {attack && roll.fumble && <div className="roll-fumble">{say.naturalOne}</div>}
      {physical && isCheck && <div className="faint">{roll.dice}</div>}
      {isCheck ? <div className="roll-components">
        {parts.slice(1).map((p,i)=><span key={i}>{p.label} {typeof p.value==="number" ? <Modifier value={p.value}/> : <b>{p.value}</b>}</span>)}
      </div> : <EffectsPreview parts={effects} mode="result" hasOverall/>}
      {roll.verdict && <div className="roll-verdict">{roll.verdict}</div>}
      {roll.note && <div className="roll-note">{roll.note}</div>}
      {(!isCheck || (faces?.length ?? 0)>1) && !physical && <Disclosure className="result-details">
        <DisclosureSummary>{say.rollParts}</DisclosureSummary><div>{roll.dice}</div>
        {!groups && parts.map((p,i)=><div className="result-detail" key={i}><span>{p.label}</span><b>{p.value}</b></div>)}
      </Disclosure>}
    </>}
  </div>;
}

/** History is read-only. Use the recorded cost source even after a change of
 * the current hero or a long rest. Never re-derive a past result. */
export function RollHistoryEntry({roll:r}:{roll:RollView}) {
  const say = useLabels();
  return <div className="li" data-mechanic="history" data-total={r.total}>
    {r.art && <Art art={r.art} size={32}/>}
    <div className="grow">
      {r.label}
      {r.subtitle && r.subtitle !== r.label && <div className="faint">
        <Facts items={{kind:"source",text:r.subtitle}}/>
      </div>}
      <div className="faint">{r.dice}</div>
      <DamageBreakdown roll={r} history />
      {r.forcedHit && <div className="faint">{say.hitBy(r.forcedHit)}</div>}
      {r.verdict && <div className="faint">{r.verdict}</div>}
    </div>
    <span className="val" style={{color:r.crit ? "var(--good)" : r.fumble ? "var(--bad)" : undefined}}>{r.total}</span>
  </div>;
}
