import { Button } from "./Button.js";
import { useId } from "react";
import { HelpTrigger } from "./Help.js";
import { Art } from "./Art.js";
import { useLabels } from "./labels.js";
import { Facts, type FactList } from "./Mechanics.js";

/** Compact alternatives to one decision, such as the three Open Hand techniques. */
interface ChoiceTileProps {
  art?:string; title:string; selected:boolean; disabled?:boolean; reason?:string;
  detail?:FactList; onTap:()=>void; onInfo?:()=>void;
}
export function ChoiceTile({art,title,selected,disabled,reason,detail,onTap,onInfo}:ChoiceTileProps) {
  const id = useId(), say = useLabels();
  const run = disabled ? onInfo : onTap;
  return <div className="roll-technique" data-mechanic="choice-tile" data-muted={disabled || undefined}>
    <Button type="button" pressed={selected} className={"rider" + (selected ? " on" : "")}
      onClick={run} onLongPress={onInfo} aria-disabled={disabled} disabled={disabled && !onInfo}
      aria-describedby={reason ? id : undefined}>
      {art && <Art art={art} size={36}/>}{title}<Facts items={detail}/>
    </Button>
    {onInfo && <HelpTrigger variant="ghost" className="technique-help" label={say.descriptionOf(title)}
      size={17} onInfo={onInfo}/>}
    {reason && <span id={id} className="mechanic-blocked">{reason}</span>}
  </div>;
}
