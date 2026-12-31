import { SystemSymbol } from "./SystemSymbol.js";
import { Button, type ButtonProps } from "./Button.js";
import type { ComponentProps, ReactElement, ReactNode } from "react";
import { useId } from "react";
import { AttackBonus, SaveDC, Die } from "./Dice.js";
import { Art } from "./Art.js";
import { RowHelp } from "./Help.js";
import { Sheet } from "./Sheet.js";
import { DamageType } from "./DamageType.js";
import { Balance, ResourcePrice, SlotPrice } from "./Cost.js";
import { EffectsPreview } from "./EffectsPreview.js";
import { useLabels } from "./labels.js";
import { markedText, titleText } from "./TitleText.js";
import { visibleFacts, type CardMode, type EffectPart, type Fact, type FactList, type MechanicKind, type Price, type TextRanges } from "./model.js";

export type * from "./model.js";
export { EffectsPreview } from "./EffectsPreview.js";

import { EconomyMark } from "./Economy.js";
export { EconomyMark } from "./Economy.js";
import { SignMark } from "./Signs.js";

export { AttackBonus, SaveDC, Die };

function PriceContent({v}: {v:Price}) {
  const say = useLabels();
  if (typeof v !== "object") return <>{v}</>;
  switch(v.kind) {
    case "all": return <>{v.prices.map((p,i)=><MechanicPrice key={i} value={p}/>)}</>;
    case "attack": return <AttackBonus bonus={v.bonus} dice={v.dice}/>;
    case "die": return <Die {...v}/>;
    case "resource": { const {kind,...pool} = v; return <ResourcePrice {...pool}/>; }
    case "slot": return <SlotPrice slot={v.payment ?? {source:v.source === "pact" ? "pact" : "spell", level:v.level, created:v.created}}
      mode="cost" compact={v.compact ?? true} minimum={v.minimum}/>;
    case "stock": { const {kind,...pool} = v; return <Balance {...pool}/>; }
    case "bonus": case "action": case "reaction": return <>
      <span aria-hidden={v.text ? true : undefined}><EconomyMark kind={v.kind}/></span>{v.text}
    </>;
    case "time": return <><SystemSymbol id="system:clock" size={16}/>{v.text}</>;
    case "next": return <>{v.text}<SystemSymbol id="system:chevron-right" size={18}/></>;
    case "choose": return <>{v.text ?? say.choose}<SystemSymbol id="system:arrow-right" size={16}/></>;
    case "selected": return <><SystemSymbol id="system:check" size={19}/>{v.text || <span className="mechanic-voice">{say.chosen}</span>}</>;
    case "free": return <>{v.text ?? say.free}</>;
    default: return <>{v.text}</>;
  }
}
type MaybePrice = Price | false | null | undefined;
const priced = (v:MaybePrice): v is Price => v != null && v !== false && v !== "" &&
  (typeof v !== "object" || v.kind !== "all" || v.prices.some(priced));
export function MechanicPrice({value,id}: {value:MaybePrice;id?:string}) {
  if (!priced(value)) return null;
  const kind = typeof value === "object" ? value.kind : "label";
  return <span id={id} data-mechanic="price" data-price={kind} className="mechanic-price">
    <PriceContent v={value}/>
  </span>;
}

const outlines = { circle: "M8 2a6 6 0 1 0 0 12A6 6 0 0 0 8 2ZM8 8h6", square: "M2.5 2.5h11v11h-11Z", cone: "M8 14 2.5 3.5c3.4-1.6 7.6-1.6 11 0Z", line: "M1.5 8h13M4 5.5 1.5 8 4 10.5M12 5.5 14.5 8 12 10.5" } as const;
/** What an area looks like on the map, before its size. */
const Outline = ({shape}: {shape:keyof typeof outlines}) => <svg className="ui-shape" data-line="" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d={outlines[shape]}/></svg>;

function FactContent({value,onTell}: {value:Fact;onTell?(say:string):void}) {
  const say = useLabels();
  if (typeof value !== "object") return <span>{value}</span>;
  switch (value.kind) {
    case "attack": return <AttackBonus bonus={value.bonus} dice={value.dice}/>;
    case "save": return <SaveDC {...value}/>;
    case "match": return <span data-fact="match">{markedText(value.text,value.matches)}</span>;
    case "condition": return <span className="mechanic-fact" data-fact="condition">
      <Art art={"condition:"+value.id} size={23}/>{value.text}
    </span>;
    case "sign": return <SignMark sign={value.sign} onTell={onTell}/>;
    case "die": return <Die {...value}/>;
    case "effects": return <EffectsPreview parts={value.parts}/>;
    case "damageType": return <DamageType type={value.type} detail={value.text}/>;
    case "price": return <MechanicPrice value={value.price}/>;
    case "rarity": return <span className="item-rarity" data-fact="rarity" data-rarity={value.rarity}>{value.text}</span>;
    default: {
      const iconId = value.kind === "range" ? (value.text === say.touch ? "system:hand-stop" : "system:arrows-horizontal")
        : value.kind === "duration" || value.kind === "time" ? "system:clock"
        : value.kind === "weight" ? "system:scale" : value.kind === "grip" ? "system:hand-stop"
        : value.kind === "armor" ? "system:shield" : value.kind === "proficiency" ? "system:shield-check"
        : value.kind === "speed" ? "system:wind" : value.kind === "target" ? "system:focus-2" : null;
      return value.text ? <span data-fact={value.kind} className="mechanic-fact">
        {iconId && <SystemSymbol id={iconId} size={15}/>}
        {value.kind === "area" && value.shape && <Outline shape={value.shape}/>}
        {value.kind === "concentration" && <Art art="condition:concentration" size={16}/>}
        {value.kind === "uses" && value.art && <Art art={value.art} size={18}/>}
        {value.text}
      </span> : null;
    }
  }
}
/** onTell: a tap on a sign of an effect reads its phrase, see SignMark. */
export function Facts({items,onTell}: {items:FactList;onTell?(say:string):void}) {
  const facts = visibleFacts(items);
  return facts.length ? <span className="mechanic-facts" data-mechanic="facts">
    {facts.map((value,i)=><FactContent key={i} value={value} onTell={onTell}/>)}
  </span> : null;
}

interface Summary {
  effects?: readonly EffectPart[];
  detail?: FactList;
  price?: MaybePrice;
  source?: string;
  reason?: string | null;
}
export interface MechanicRowProps extends Summary {
  kind: MechanicKind;
  placement?: "status";
  art: string;
  title: string;
  titleMatches?: TextRanges;
  meta?: FactList;
  onTap?: () => void;
  onInfo?: () => void;
  /** A blocked preview can show all sources but never itself pays the cost. */
  whenUnavailable?: "read" | "preview";
  muted?: boolean;
  disabled?: boolean;
  label?: string;
  infoLabel?: string;
  /** A separate native control, never a replacement for the price. */
  control?: ReactElement | false | null;
  hideInfo?: boolean;
  className?: string;
  mainClassName?: string;
  selected?: boolean;
  expanded?: boolean;
  size?: number;
}
export { RowHelp };

/** One tap target, plus an independent control or help button. Rows accept
 * gameplay data only. Their visual slots cannot be replaced by arbitrary JSX. */
export function MechanicRow({
  kind,placement,title,titleMatches,art,size,effects,detail,price,meta,source,reason,
  muted,disabled,selected,expanded,control,hideInfo,label,infoLabel,className,mainClassName,onTap,onInfo,whenUnavailable,
}:MechanicRowProps) {
  const say = useLabels();
  const info = visibleFacts([
    source && {kind:"source",text:source}, ...visibleFacts(meta), reason && {kind:"reason",text:reason}
  ]);
  const dim = muted || !!reason || disabled;
  const run = (dim && onInfo && whenUnavailable!=="preview" ? onInfo : onTap) ?? onInfo;
  const uid = useId();
  const hasDetail = Boolean(effects?.length || visibleFacts(detail).length);
  // A concise action label replaces the native name. Keep the facts and
  // payment available as a description, in their normal reading order.
  const describe = label && run ? [
    hasDetail && uid+"-detail", info.length>0 && uid+"-meta", priced(price) && uid+"-price"
  ].filter(Boolean).join(" ") || undefined : undefined;
  const mainClass = ["game-row-main",mainClassName].filter(Boolean).join(" ");
  const content = <>
    {art && <Art art={art} size={size}/>}
    <span className="game-row-copy">
      <span className="game-row-title">{titleText(title,titleMatches)}</span>
      {hasDetail &&
        <span id={describe && uid+"-detail"} className="game-row-detail"><span className="mechanic-line">
          {!!effects?.length && <EffectsPreview parts={effects}/>}<Facts items={detail}/>
        </span></span>}
      {!!info.length && <span id={describe && uid+"-meta"} className="game-row-meta"><Facts items={info}/></span>}
    </span>
    {priced(price) && <span id={describe && uid+"-price"} className="game-row-price"><MechanicPrice value={price}/></span>}
  </>;
  return <div className={["game-row",className].filter(Boolean).join(" ")} data-muted={dim || undefined}
    data-mechanic="row" data-kind={kind} data-placement={placement} data-without-art={!art || undefined}>
    {run ? <Button type="button" className={mainClass} aria-label={label} aria-describedby={describe} pressed={selected}
      expanded={expanded} disabled={disabled} onClick={run} onLongPress={onInfo}>{content}</Button>
      : <div className={mainClass}>{content}</div>}
    {control ? <div className="game-row-control">{control}</div> :
      !hideInfo && onInfo && <RowHelp label={infoLabel ?? say.descriptionOf(title)} onInfo={onInfo}/>}
  </div>;
}

export function MechanicSummary({effects,detail,price,source,reason}:Summary) {
  if (!effects?.length && !visibleFacts(detail).length && !priced(price) && !source && !reason) return null;
  return <div className="mechanic-summary" data-mechanic="summary">
    {priced(price) && <MechanicPrice value={price}/>}
    {!!effects?.length && <EffectsPreview parts={effects} mode="card"/>}
    <Facts items={detail}/>
    <Facts items={[source && {kind:"source",text:source}, reason && {kind:"reason",text:reason}]}/>
  </div>;
}
export type MechanicCardProps = Omit<ComponentProps<typeof Sheet>,"presentation"|"children"> & Summary & {
  mode:CardMode; kind:MechanicKind; children?: ReactNode;
};
export function MechanicCard({kind,mode,effects,detail,price,source,reason,children,...sheet}:MechanicCardProps) {
  return <Sheet {...sheet} presentation={{kind,mode}}>
    <MechanicSummary {...{effects,detail,price,source,reason}}/>
    {children}
  </Sheet>;
}
export type ApplyButtonProps = Omit<ButtonProps, "variant"> & {
  price?: MaybePrice; intent?:"primary"|"secondary"|"danger";
};
/** Busy is controlled by the same intent that authorises payment. A reason is
 * visible even when the action itself cannot take focus. */
export function ApplyButton({children,price,intent="primary",...props}:ApplyButtonProps) {
  const uid = useId();
  const priceId = priced(price) && (props["aria-label"] || props["aria-labelledby"]) ? uid+"-price" : undefined;
  const context = [props["aria-describedby"],priceId].filter(Boolean).join(" ");
  return <Button {...props} variant={intent} data-mechanic="apply" aria-describedby={context || undefined}>
    {children}{priced(price) && <MechanicPrice value={price} id={priceId}/>}
  </Button>;
}

export type ConfirmButtonsProps = Omit<ApplyButtonProps, "children" | "onCancel" | "type" | "onClick"> & {
  children: ReactNode;
  onCancel: () => void;
  confirmFirst?: boolean;
  cancelClassName?: string;
} & ({ type?: "button"; onConfirm: () => void } | { type: "submit"; onConfirm?: never });

/** The form is the sole submit handler. Cancelling never submits or pays. */
export function ConfirmButtons({
  onCancel, onConfirm, type = "button", cancelClassName, confirmFirst, ...action
}: ConfirmButtonsProps) {
  const say = useLabels();
  const cancel = <Button type="button" variant="secondary" className={cancelClassName}
    data-decision="cancel" onClick={onCancel}>{say.cancel}</Button>;
  const confirm = <ApplyButton {...action} type={type} data-decision="confirm" onClick={onConfirm}/>;
  return confirmFirst ? <>{confirm}{cancel}</> : <>{cancel}{confirm}</>;
}
