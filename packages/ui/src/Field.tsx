import { createContext, useContext, useId, type ComponentPropsWithRef, type CSSProperties } from "react";
import { Art } from "./Art.js";
import { IconButton } from "./Button.js";
import { damageColor } from "./damage.js";
import { useLabels } from "./labels.js";
import type { AreaShape, PatchView, RouteView, Spot, ThingView } from "./play.js";
import { SystemSymbol } from "./SystemSymbol.js";

const CELL = 52.75;
const CellContext = createContext(CELL);
/** Points in a cell of the nearest field. */
export const useCell = () => useContext(CellContext);

/** The map area. Children are placed in cells, the page moves and scales the whole field.
 * Tokens, things and lists of cells name the top left cell, everything else is a point of the map. */
export function Field({ cols, rows, cell = CELL, className = "", style, children, ...props }: ComponentPropsWithRef<"div"> & {
  cols: number; rows: number; /** points in a cell, 52.75 by default */ cell?: number;
}) {
  return <CellContext.Provider value={cell}>
    <div {...props} className={("ui-field " + className).trim()} style={{ width: cols * cell, height: rows * cell, ...style }}>{children}</div>
  </CellContext.Provider>;
}

const round = (n: number) => Math.round(n * 100) / 100;
/** One path for any number of cells: a large area costs as much as a small one. */
const squares = (cells: readonly Spot[], cell: number, inset = 0) => cells.map(({ x, y }) => {
  const side = round(cell - inset * 2);
  return `M${round(x * cell + inset)} ${round(y * cell + inset)}h${side}v${side}h${-side}z`;
}).join("");

/** Only the sides that do not touch another cell of the same list. */
function border(cells: readonly Spot[], cell: number) {
  const own = new Set(cells.map(({ x, y }) => x + "," + y)), side = round(cell);
  return cells.map(({ x, y }) => {
    const left = round(x * cell), top = round(y * cell), right = round((x + 1) * cell), bottom = round((y + 1) * cell);
    return (own.has(x + "," + (y - 1)) ? "" : `M${left} ${top}h${side}`) + (own.has(x + "," + (y + 1)) ? "" : `M${left} ${bottom}h${side}`)
      + (own.has(x - 1 + "," + y) ? "" : `M${left} ${top}v${side}`) + (own.has(x + 1 + "," + y) ? "" : `M${right} ${top}v${side}`);
  }).join("");
}

export type CellLook = "move" | "risk" | "jump" | "entry" | "cover" | "call" | "hazard";
/** A small sign in the corner repeats the meaning of the colour. Lines from point to point, in hundredths of a cell. */
const signs: Record<CellLook, readonly (readonly [number, number][])[]> = {
  move: [],
  risk: [[[10, 28], [28, 10]]],
  jump: [[[10, 24], [19, 12], [28, 24]]],
  entry: [[[10, 28], [10, 10], [28, 10]]],
  cover: [[[10, 10], [28, 10], [28, 19], [19, 29], [10, 19], [10, 10]]],
  call: [[[19, 9], [19, 29]], [[9, 19], [29, 19]]],
  hazard: [[[10, 10], [28, 28]], [[28, 10], [10, 28]]],
};
export function CellMarks({ cells, look }: { cells: readonly Spot[]; look: CellLook }) {
  const cell = useCell();
  if (!cells.length) return null;
  const sign = cells.flatMap(({ x, y }) => signs[look].map(line =>
    "M" + line.map(([dx, dy]) => round((x + dx / 100) * cell) + " " + round((y + dy / 100) * cell)).join("L"))).join("");
  return <svg className="ui-layer ui-cells" data-look={look} aria-hidden="true">
    <path className="ui-cells-body" d={squares(cells, cell, .75)}/>
    {sign && <path className="ui-cells-sign" d={sign}/>}
  </svg>;
}

/** About a cell and a half long whatever the size, with an arrow at both ends. */
function turnArc(from: Spot, to: Spot, cell: number) {
  const radius = Math.hypot(to.x - from.x, to.y - from.y) + .45, middle = Math.atan2(to.y - from.y, to.x - from.x), half = Math.min(.6, .85 / radius);
  const at = (angle: number, r = radius) => round((from.x + Math.cos(angle) * r) * cell) + " " + round((from.y + Math.sin(angle) * r) * cell);
  const tip = (way: 1 | -1) => { const end = middle + half * way, back = end - .3 / radius * way; return "M" + at(back, radius - .24) + "L" + at(end) + "L" + at(back, radius + .24); };
  return "M" + at(middle - half) + "A" + round(radius * cell) + " " + round(radius * cell) + " 0 0 1 " + at(middle + half) + tip(1) + tip(-1);
}

/** The label is a name for a screen reader, nothing is written on the map. */
export function AreaMark({ shape, cells, type, good, label, draft, turn }: {
  shape: AreaShape; cells?: readonly Spot[]; /** damage type */ type?: string; /** It is for friends. */ good?: boolean; label?: string; draft?: boolean;
  /** A finger turns it: about what, and its far end. */ turn?: { from: Spot; to: Spot };
}) {
  const cell = useCell(), way = turn && turnArc(turn.from, turn.to, cell);
  const outline = (className: string) => "circle" in shape
    ? <circle className={className} cx={round(shape.circle.x * cell)} cy={round(shape.circle.y * cell)} r={round(shape.radius * cell)}/>
    : <polygon className={className} points={shape.polygon.map(p => round(p.x * cell) + "," + round(p.y * cell)).join(" ")}/>;
  return <svg className="ui-layer ui-area" data-part="area" data-draft={draft || undefined} data-good={good || undefined} style={type ? { color: damageColor(type) } : undefined}
    role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
    {!!cells?.length && <path className="ui-area-cells" d={squares(cells, cell, .75)}/>}
    {outline("ui-area-under")}
    {outline("ui-area-line")}
    {way && <><path className="ui-area-turn" data-under="" d={way}/><path className="ui-area-turn" d={way}/></>}
  </svg>;
}

/** How far a chosen action reaches. */
export function ReachRing({ at, radius }: { at: Spot; radius: number }) {
  const cell = useCell(), circle = { cx: round(at.x * cell), cy: round(at.y * cell), r: round(radius * cell) };
  return <svg className="ui-layer ui-reach" aria-hidden="true"><circle className="ui-reach-under" {...circle}/><circle {...circle}/></svg>;
}

/** A solid line is safe, a dotted one goes under a blow. All the points are middles, including those of hits and hazards. */
export function RouteLayer({ route }: { route: RouteView }) {
  const cell = useCell(), px = (p: Spot) => ({ x: round(p.x * cell), y: round(p.y * cell) });
  // A step in place has no direction for the arrow.
  const path = route.path.map(px).filter((p, i, all) => !i || p.x !== all[i - 1].x || p.y !== all[i - 1].y);
  const end = path.at(-1), before = path.at(-2);
  let line = "", arrow = "";
  if (end && before) {
    const length = Math.hypot(end.x - before.x, end.y - before.y), dx = (end.x - before.x) / length, dy = (end.y - before.y) / length;
    const size = cell * .3, back = { x: end.x - dx * size, y: end.y - dy * size }, half = size * .55;
    line = "M" + [...path.slice(0, -1), back].map(p => round(p.x) + " " + round(p.y)).join("L");
    arrow = `M${end.x} ${end.y}L${round(back.x - dy * half)} ${round(back.y + dx * half)}L${round(back.x + dy * half)} ${round(back.y - dx * half)}z`;
  }
  const hits = (route.hits ?? []).map(hit => ({ from: px(hit.from), at: px(hit.at) })), sign = round(cell * .13);
  const strikes = hits.map(({ from, at }) => `M${from.x} ${from.y}L${at.x} ${at.y}`).join("");
  return <>
    <svg className="ui-layer ui-route" data-tone={route.tone} aria-hidden="true">
      {line && <><path className="ui-route-under" d={line}/><path className="ui-route-line" d={line}/><path className="ui-route-end" d={arrow}/></>}
      {strikes && <><path className="ui-route-under" d={strikes}/><path className="ui-route-hit" d={strikes}/>
        <path className="ui-route-blow" d={hits.map(({ at }) => `M${at.x} ${round(at.y - sign)}l${sign} ${sign}l${-sign} ${sign}l${-sign} ${-sign}z`).join("")}/></>}
    </svg>
    {route.hazards?.map(({ at, art }, i) => <span key={i} className="ui-route-hazard" aria-hidden="true" style={{ left: at.x * cell, top: at.y * cell }}>
      <Art art={art} size={round(cell * .5)}/><i><SystemSymbol id="system:alert-triangle" size={round(cell * .27)} stroke={2.4}/></i>
    </span>)}
  </>;
}

const named = ({ name, secret }: { name: string; secret?: string }) => secret ? name + ", " + secret : name;

/** A thing made by a spell: no ring and no health. In a cell of a creature it moves to the upper corner, on a disc of its own:
 * a drawing of thin light lines is lost over a figure and on a television. */
export function SpellThing({ thing, onRemove, removeLabel }: { thing: ThingView; onRemove?(): void; removeLabel?: string }) {
  const say = useLabels(), cell = useCell(), side = round(cell * (thing.width ?? 1));
  return <div className="ui-thing" data-thing={thing.id} data-shared={thing.shared || undefined} data-ghost={thing.ghost || undefined}
    data-secret={thing.secret ? "" : undefined} data-picked={thing.picked || undefined}
    style={{ left: thing.at.x * cell, top: thing.at.y * cell, width: side, height: side, "--c": thing.color } as CSSProperties}>
    <span className="ui-thing-body" role="img" aria-label={named(thing)}><Art art={thing.art} size={round(thing.shared ? cell * .42 * Math.sqrt(thing.width ?? 1) : side * .83)}/></span>
    {thing.secret && <small className="ui-secret" aria-hidden="true" style={{ left: "50%", top: "100%" }}>{thing.secret}</small>}
    {onRemove && <IconButton className="ui-thing-remove" label={removeLabel ?? say.unpick(thing.name)} onClick={onRemove}>
      <i><SystemSymbol id="system:x" size={13} stroke={3}/></i>
    </IconButton>}
  </div>;
}

const apart = (a: Spot, b: Spot) => Math.hypot(a.x - b.x, a.y - b.y);
/** The cell under the drawing of a patch: the middle, or the nearest one of its own when the patch is a ring.
 * taken: the drawings of the patches under it, so that both can be seen. */
export function patchSpot(cells: readonly Spot[], taken: readonly Spot[] = []): Spot {
  const middle = { x: cells.reduce((n, c) => n + c.x, 0) / cells.length, y: cells.reduce((n, c) => n + c.y, 0) / cells.length };
  const nearest = (list: readonly Spot[]) => list.reduce((a, b) => apart(b, middle) < apart(a, middle) ? b : a);
  const at = cells.some(c => Math.abs(c.x - middle.x) <= .5 && Math.abs(c.y - middle.y) <= .5) ? middle : nearest(cells);
  const free = (c: Spot) => taken.every(other => apart(c, other) >= .9);
  if (free(at)) return at;
  const rest = cells.filter(free);
  return rest.length ? nearest(rest) : { x: at.x + .3, y: at.y + .3 };
}

/** A part of the map covered by a spell. */
export function SpellPatch({ patch }: { patch: PatchView }) {
  const cell = useCell(), net = "net" + useId().replace(/[^a-z0-9]/gi, ""), { cells, secret } = patch;
  if (!cells.length) return null;
  const at = patch.spot ?? patchSpot(cells), left = round((at.x + .5) * cell), body = squares(cells, cell), edge = border(cells, cell);
  return <div className="ui-patch" data-patch={patch.id} data-heavy={patch.heavy || undefined} data-dark={patch.dark || undefined} data-secret={secret ? "" : undefined} data-picked={patch.picked || undefined}
    role="img" aria-label={named(patch)} style={{ "--c": patch.color } as CSSProperties}>
    <svg className="ui-layer" aria-hidden="true">
      <defs><pattern id={net} patternUnits="userSpaceOnUse" width="13" height="13"><path className="ui-patch-net" d="M0 0L13 13M13 0L0 13"/></pattern></defs>
      <path className="ui-patch-body" d={body}/>
      <path fill={`url(#${net})`} d={body}/>
      <path className="ui-patch-under" d={edge}/>
      <path className="ui-patch-edge" d={edge}/>
    </svg>
    <span className="ui-patch-art" style={{ left, top: round((at.y + .5) * cell) }}><Art art={patch.art} size={round(cell * .87)}/></span>
    {secret && <small className="ui-secret" aria-hidden="true" style={{ left, top: round((at.y + 1) * cell) }}>{secret}</small>}
  </div>;
}
