import { SystemMessage } from "./Notice.js";
import { useId } from "react";
import { useLabels } from "./labels.js";
import type { DieFace, RollMode } from "./model.js";
import { Button } from "./Button.js";
import { TextField } from "./Fields.js";
import { symbolText } from "./symbols.js";
import { Die } from "./Dice.js";
import { ApplyButton } from "./Mechanics.js";

type ModeProps = { mode: RollMode; special?: "inspiration" | {face:number} };
const signs = {normal:"", advantage:symbolText("system:advantage")+" ", disadvantage:symbolText("system:disadvantage")+" "};
const modes = Object.keys(signs) as RollMode[];

export function RollModeButton({mode,special,physical,onOpen}:ModeProps & {physical:boolean;onOpen:()=>void}) {
  const say = useLabels();
  const label = special === "inspiration" ? say.inspired : special ? say.foretold(special.face) : signs[mode] + say.modeShort[mode];
  return <Button className={"small mode-btn " + mode} data-mechanic="roll-mode"
    aria-label={physical ? say.byHand + " · " + label : label} aria-haspopup="dialog" onClick={onOpen}>
    {physical ? say.byHand : label}
  </Button>;
}

/** Selecting even the current mode dismisses the choice and cancels a pending special source. */
export function RollModePicker({mode,special,onSelect}: ModeProps & {onSelect:(mode:RollMode)=>void}) {
  const say = useLabels();
  return <div role="group" aria-label={say.nextD20} className="mode-selection" data-mechanic="roll-modes">
    {modes.map(item=><Button key={item} pressed={!special && mode===item} onClick={()=>onSelect(item)}>
      {say.mode[item]}
    </Button>)}
  </div>;
}

const trayDice = [4,6,8,10,12,20,100] as const;
type QuickDie = (typeof trayDice)[number];
type RollHandler = (formula:string)=>void;

export function RollDieButton({die,count=1,onRoll}: {die:QuickDie; count?:number; onRoll:RollHandler}) {
  const label = useLabels().dice(count,die);
  return <Button data-mechanic="roll-die" data-sides={die} aria-label={label}
    onClick={()=>onRoll(count+"d"+die)}>
    <Die die={die} text={label} size={18}/>
  </Button>;
}

export function DiePicker({onRoll}:{onRoll:RollHandler}) {
  const say = useLabels();
  return <div className="grid4" role="group" aria-label={say.quickRoll} data-mechanic="die-picker">
    {trayDice.map(d=><RollDieButton key={d} die={d} onRoll={onRoll}/>)}
    <RollDieButton die={6} count={4} onRoll={onRoll}/>
  </div>;
}

/** The owner parses the expression and performs the roll through its normal pipeline. */
export function FormulaRoll({value,error,onChange,onRoll}:{
  value:string; error:string|null; onChange:(text:string)=>void; onRoll:RollHandler;
}) {
  const errorId=useId(), say=useLabels();
  return <>
    <div className="row dice-formula" data-mechanic="formula-roll">
      <TextField value={value} aria-label={say.formula} aria-invalid={!!error} aria-describedby={error?errorId:undefined}
        placeholder={say.formulaExample} onValueChange={onChange}
        onKeyDown={e=>{
          if (e.key!=="Enter" || e.nativeEvent.isComposing) return;
          e.preventDefault();
          if (!e.repeat) onRoll(value);
        }}/>
      <ApplyButton onClick={()=>onRoll(value)}>{say.roll}</ApplyButton>
    </div>
    {error && <SystemMessage id={errorId} className="bad-box" role="alert" style={{marginTop:8}}>{error}</SystemMessage>}
  </>;
}

/** A stored face is chosen by index and is never rerolled by this button. */
export function FaceButton({face,index,selected,spent,disabled,compact,onTap}:{
  face:DieFace; index:number; selected:boolean; spent?:boolean; disabled?:boolean; compact?:boolean; onTap:()=>void;
}) {
  const say = useLabels();
  const state = spent ? " · " + say.spentMark : selected ? " · " + say.chosenMark : "";
  const props = {"data-face":face.v,"data-die":face.d,"aria-pressed":selected,disabled:!!spent || disabled,onClick:onTap};
  return compact ? <Button {...props} aria-label={say.dieAt(index+1,face.d,face.v)}>{face.v}</Button>
    : <ApplyButton intent="secondary" {...props}>№{index+1} · {face.v}{state}</ApplyButton>;
}

/** Identify dice by position, so two identical faces can be selected independently. */
export function FacePicker({faces,selected,limit,onChange}:{
  faces:DieFace[]; selected:number[]; limit:number; onChange:(next:number[])=>void;
}) {
  const say = useLabels();
  return <div className="die-face-picker" data-mechanic="face-picker" role="group" aria-label={say.rerollDice}>
    {faces.map((face,index)=>{
      const chosen=selected.includes(index);
      return <FaceButton key={index} compact face={face} index={index} selected={chosen} disabled={!chosen && selected.length >= limit}
        onTap={()=>onChange(chosen?selected.filter(i=>i!==index):[...selected,index])}/>;
    })}
  </div>;
}
