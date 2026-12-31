import { useId } from "react";
import { Button } from "./Button.js";
import { useLabels } from "./labels.js";
import { MechanicPrice } from "./Mechanics.js";
import type { Price } from "./model.js";
import { SystemSymbol } from "./SystemSymbol.js";

/** A tap on the price takes the next slot, where there is one. */
export function AimPrice({ value, onUpcast }: { value: Price; onUpcast?(): void }) {
  const say = useLabels(), id = useId() + "-price", cost = <MechanicPrice id={id} value={value}/>;
  return onUpcast ? <Button className="play-key" data-upcast="" aria-label={say.upcast} aria-describedby={id} onClick={onUpcast}>
    {cost}<SystemSymbol id="system:chevron-up" size={18}/></Button> : cost;
}
