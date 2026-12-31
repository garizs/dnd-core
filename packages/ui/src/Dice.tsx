import { formatMod } from "@garizs/dnd-core/notation";
import { dieArt } from "./drawings.js";
import { Art } from "./Art.js";
import { russian, useLabels, type UiLabels } from "./labels.js";
import type { Calculation as Calc } from "./model.js";

/** A check's signed modifier is distinct from a base score or a target number. */
export function Modifier({value, signed=true, className}: {value:number; signed?:boolean; className?:string}) {
  return <b data-mechanic="modifier" data-signed={signed} className={className}>{signed ? formatMod(value) : value}</b>;
}

/** Dice inside a formula in the words of the reader: «2d6 + 3» of the data is «2к6 + 3» on the screen.
 * The only place that does it: whoever shows a formula passes it as it is. */
export const diceText = (formula:string, say:UiLabels = russian) =>
  formula.replace(/(\d*)[dк](\d+)/gi, (_, count:string, sides:string) => count + say.die(Number(sides)));

/** A die named in an expression. It has no result, random behaviour or tap action. */
export function Die({die,text,size=18}: {die:number; text?:string; size?:number}) {
  const say = useLabels(), art = dieArt(die);
  return <span data-fact="die" data-die={die} className="mechanic-die">
    {art && <Art art={art} size={size}/>}{text ?? say.die(die)}
  </span>;
}

export function AttackBonus({bonus,dice}: {bonus:number; dice?:string}) {
  const say = useLabels();
  return <span className="mechanic-attack" data-fact="attack">
    <Art art="die:D20" size={20}/><span className="mechanic-voice">{say.die(20)} </span><Modifier value={bonus}/>{dice && <b data-mechanic="modifier">{diceText(dice,say)}</b>}
  </span>;
}

export function SaveDC({ability,dc,full,brief}: {ability:string; dc:number; full?:boolean; brief?:boolean}) {
  const say = useLabels();
  const label = (ability ? say.save + " " + ability + " " : "") + say.difficulty + " " + dc;
  return <span data-fact="save" className="mechanic-save" data-save-ability={ability} data-dc={dc}>
    {full ? label : <>
      <span aria-hidden="true">{ability}{!ability ? say.difficultyShort + " " : brief ? " · " + say.difficultyShort + " " : " "}{dc}</span>
      <span className="mechanic-voice">{label}</span>
    </>}
  </span>;
}

type Shown = { calc:Calc; signed?:boolean };

/** Use the supplied terms without inferring a base score from their labels. */
export function CalcParts({calc,signed=false,layout="rows"}:Shown & {layout?:"rows"|"inline"|"paragraphs"}) {
  if (layout==="inline") return <>{calc.parts.map(p=>p.label+" "+(signed?formatMod(p.value):p.value)).join(" · ")}</>;
  return <>{calc.parts.map((p,i)=>{
    const value=<Modifier value={p.value} signed={signed || i>0}/>;
    return layout==="paragraphs" ? <p key={i}>{p.label} {value}</p> : <div className="ln" key={i}><span>{p.label}</span>{value}</div>;
  })}</>;
}

export function CalcEquation({calc,signed=false}:Shown) {
  const terms=calc.parts.map(({value},i)=>!i ? String(value) : (value<0 ? " − " : " + ")+Math.abs(value));
  return <>
    <strong>{terms.length ? terms.join("")+" = " : ""}<Modifier value={calc.value} signed={signed}/></strong>
    {terms.length>0 && <small>{calc.parts.map(p=>p.label).join(" · ")}</small>}
  </>;
}

/** Show the parts supplied by the rules, including overrides and negative contributions. */
export function Breakdown({calc,totalLabel,signed=false}: Shown & {totalLabel?:string}) {
  const say = useLabels();
  return <div className="breakdown" data-mechanic="breakdown">
    <CalcParts calc={calc} signed={signed}/>
    <div className="ln sum"><span>{totalLabel ?? say.total}</span><Modifier value={calc.value} signed={signed}/></div>
  </div>;
}
