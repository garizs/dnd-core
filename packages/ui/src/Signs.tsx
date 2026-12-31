import type { Sign } from "@garizs/dnd-core/influence";
import { Art } from "./Art.js";
import { Button } from "./Button.js";
import { EffectsPreview } from "./EffectsPreview.js";
import { EconomyMark } from "./Economy.js";
import { SystemSymbol, type SystemSymbolId } from "./SystemSymbol.js";

export type { Sign } from "@garizs/dnd-core/influence";

const plain: Record<"armor" | "hits" | "sight" | "light", SystemSymbolId> = { armor: "system:shield", hits: "system:heart", sight: "system:eye", light: "system:sun" };
const share = { resist: "½", immune: "0", weak: "×2" } as const;

function Picture({ sign }: { sign: Sign }) {
  switch (sign.kind) {
    case "roll": return <><Art art="die:D20" size={22}/>{sign.mode && <SystemSymbol id={sign.mode === "advantage" ? "system:advantage" : "system:disadvantage"} size={14}/>}{sign.add && <b>{sign.add}</b>}</>;
    case "damage": return sign.type ? <EffectsPreview parts={[{ kind: "damage", formula: sign.add, type: sign.type }]}/> : <b>{sign.add}</b>;
    case "temp": return <><SystemSymbol id="system:heart" size={17}/><b>+{sign.add.replace(/^\+/, "")}</b></>;
    case "move": return <><SystemSymbol id={sign.way === "walk" ? "system:walk" : "system:wind"} size={18}/>{sign.add && <b>{sign.add}</b>}</>;
    case "ward": return <><SystemSymbol id="system:shield" size={17}/><b>{share[sign.how]}</b>{sign.types.map(type => <Art key={type} art={"damage:" + type} size={19}/>)}</>;
    case "state": return <span className="ui-mark-state" data-off={sign.off}><Art art={"condition:" + sign.id} size={22}/></span>;
    case "turn": return <span className="ui-mark-state" data-off={sign.off}>{!sign.off && <b>+</b>}<EconomyMark kind={sign.of}/></span>;
    case "word": return null;
    default: return <><SystemSymbol id={plain[sign.kind]} size={17}/><b>{sign.add}</b></>;
  }
}

/** One thing an effect does: a drawing and a number, a word only where the drawing is not enough. The whole phrase is its name.
 * onTell: a tap reads the phrase out below. Never inside another button. */
export function SignMark({ sign, onTell }: { sign: Sign; onTell?(say: string): void }) {
  const word = sign.word ?? (sign.kind === "word" ? sign.say : undefined);
  const inside = <><Picture sign={sign}/>{word && <span className="ui-mark-word">{word}</span>}</>;
  const own = { className: "ui-mark", "data-sign": sign.kind, "data-mode": sign.kind === "roll" ? sign.mode : undefined, "data-how": sign.kind === "ward" ? sign.how : undefined, title: sign.say, "aria-label": sign.say };
  return onTell ? <Button {...own} onClick={() => onTell(sign.say)}>{inside}</Button> : <span {...own} role="img">{inside}</span>;
}

export function Signs({ items, onTell }: { items: readonly Sign[]; onTell?(say: string): void }) {
  return items.length ? <span className="ui-marks" data-mechanic="signs">{items.map((sign, i) => <SignMark key={i} sign={sign} onTell={onTell}/>)}</span> : null;
}

/** In a window of details: every drawing beside its phrase, so this is where the drawings are learned. */
export function SignLines({ items }: { items: readonly Sign[] }) {
  return items.length ? <ul className="ui-mark-lines">{items.map((sign, i) => <li key={i} data-sign={sign.kind} data-mode={sign.kind === "roll" ? sign.mode : undefined}>
    <span aria-hidden="true"><Picture sign={sign}/></span>{sign.say}</li>)}</ul> : null;
}
