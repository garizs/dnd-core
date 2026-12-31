import { useState, type ComponentPropsWithRef, type CSSProperties } from "react";
import { Art } from "./Art.js";
import { Button, type ButtonProps } from "./Button.js";
import { useLabels, type UiLabels } from "./labels.js";
import type { Fate, Health, Mark, Side } from "./play.js";
import { Shape } from "./Shape.js";


/** The user's own picture, or the drawing while there is none or it does not open. */
function Picture({ name, art, image, room }: { name: string; art?: string; image?: string; room: number }) {
  const [failed, setFailed] = useState("");
  return image && failed !== image ? <img alt="" src={image} draggable={false} onError={() => setFailed(image)}/>
    : art ? <Art art={art} size={room}/> : <b>{[...name][0]?.toUpperCase()}</b>;
}

/** A portrait on the map, in a list or on a card. Every small sign is a share of the size. */
export function Face({ name, art, image, color, size, tag, fate = "alive", side, named, className, style, ...props }:
  ComponentPropsWithRef<"span"> & {
    name: string; art?: string; color: string; size: number; tag?: string; fate?: Fate; side?: Side;
    /** Address of the user's own picture, wins over art. */
    image?: string;
    /** Read the name out. Otherwise the face is a decoration beside the name. */
    named?: boolean;
  }) {
  const say = useLabels();
  const label = [tag ? name + " " + tag : name, side && say.side[side], fate !== "alive" && say.figure[fate]].filter(Boolean).join(", ");
  return <span {...props} className={"ui-face" + (className ? " " + className : "")} data-fate={fate} data-side={side}
    role={named ? "img" : undefined} aria-label={named ? label : undefined} aria-hidden={named ? undefined : true}
    style={{ "--c": color, "--size": size + "px", ...style } as CSSProperties}>
    <span className="ui-face-disc"><Picture {...{ name, art, image }} room={Math.round(size * .84)}/></span>
    {side && <Shape id={side} className="ui-face-side"/>}
    {fate !== "alive" && <span className="ui-face-fate">{fate === "down" ? "✚" : <Shape id={fate === "stable" ? "yes" : "no"}/>}</span>}
    {tag && <span className="ui-face-tag">{tag}</span>}
  </span>;
}

const share = (part: number, whole: number) => whole > 0 ? Math.min(1, Math.max(0, part / whole)) : 0;

/** Temporary hits lengthen the line, so they never hide lost ordinary ones. */
function measure(health: Health) {
  if (health.kind === "words") return { hp: 0, temp: 0, low: false };
  if (health.kind === "share") { const hp = share(health.share, 1); return { hp, temp: 0, low: hp < .5 }; }
  const extra = Math.max(0, health.temp ?? 0), whole = Math.max(health.max, health.current + extra);
  return { hp: share(health.current, whole), temp: share(extra, whole), low: share(health.current, health.max) < .5 };
}
const healthText = (health: Health, say: UiLabels) => health.kind === "words" ? health.text
  : health.kind === "share" ? say.hitsAbout(Math.round(share(health.share, 1) * 100))
  : say.hitsOf(health.current, health.max, health.temp ?? 0);
const tempOf = (health: Health) => health.kind === "exact" && health.temp && health.temp > 0 ? health.temp : 0;

/** Numbers appear only when the viewer has them. The thin line leaves them to its name. */
export function HpBar({ health, size = "panel", label }: { health: Health; size?: "thin" | "panel" | "tv"; label?: string }) {
  const say = useLabels(), { hp, temp, low } = measure(health), extra = tempOf(health);
  const text = healthText(health, say);
  return <span className="ui-hp" data-size={size} data-health={health.kind} data-low={low || undefined}
    role="img" aria-label={label ? label + ", " + text : text}>
    {health.kind === "words" ? health.text : <span className="ui-hp-line">
      <i style={{ width: hp * 100 + "%" }}/>{temp > 0 && <i className="ui-hp-temp" style={{ width: temp * 100 + "%" }}/>}
    </span>}
    {health.kind === "exact" && size !== "thin" && <b>{health.current}/{health.max}</b>}
    {extra > 0 && <b className="ui-hp-extra">+{extra}</b>}
  </span>;
}

/** Without a picture the name gives its first letter, as on the map. */
export function HpRing({ health, name = "", art, image, color, size }: { health: Health; name?: string; art?: string; image?: string; color?: string; size: number }) {
  const say = useLabels(), { hp, temp, low } = measure(health);
  return <span className="ui-ring" data-health={health.kind} data-low={low || undefined} role="img" aria-label={healthText(health, say)}
    style={{ "--c": color, "--size": size + "px", "--fill": hp * 360 + "deg", "--extra": (hp + temp) * 360 + "deg" } as CSSProperties}>
    <Picture {...{ name, art, image }} room={Math.round(size * .84)}/>
  </span>;
}

/** Top left corner: portrait in the ring, hits, temporary hits, own concentration. */
export function HeroBadge({ name, art, image, health, ac, concentration, className, ...props }: Omit<ButtonProps, "children"> & {
  name: string; art?: string; image?: string; health: Health; ac?: number; concentration?: Mark;
}) {
  const say = useLabels(), extra = tempOf(health);
  const label = [name, healthText(health, say), ac !== undefined && say.armorClass + " " + ac, concentration?.title].filter(Boolean).join(", ");
  return <Button aria-label={label} {...props} className={"play-hero" + (className ? " " + className : "")}>
    <HpRing {...{ health, name, art, image }} size={50}/>
    {health.kind !== "share" && <span className="play-hero-hits">
      <b data-words={health.kind === "words" || undefined}>{health.kind === "words" ? health.text : health.current}</b>
      {extra > 0 && <b className="ui-hp-extra">+{extra}</b>}
    </span>}
    {concentration && <span className="play-hero-mark"><Art art={concentration.art} size={26}/></span>}
  </Button>;
}
