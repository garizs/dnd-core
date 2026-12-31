import { SystemSymbol } from "./SystemSymbol.js";
import { Button } from "./Button.js";
import { useLabels } from "./labels.js";

interface Props {
  mode:"prepare"|"choose"; title:string; selected:boolean; reason?:string|null; onTap:()=>void;
}
/** The independent trailing target changes the selection, never opens the row. */
export function RowChoice({mode,title,selected,reason,onTap}:Props) {
  const prep=mode==="prepare", say=useLabels();
  return <Button type="button" className="ui-check" data-mechanic="row-choice" data-mode={mode}
    role={prep?"checkbox":undefined} aria-checked={prep?selected:undefined}
    aria-label={(prep?say.prepared:selected?say.unpick:say.pick)(title)}
    pressed={prep?undefined:selected} aria-disabled={!!reason||undefined} title={reason??undefined} onClick={onTap}>
    <i>{selected ? <SystemSymbol id="system:check" size={prep?18:17} stroke={prep?3:2}/> : !prep && <SystemSymbol id="system:plus" size={17}/>}</i>
  </Button>;
}
