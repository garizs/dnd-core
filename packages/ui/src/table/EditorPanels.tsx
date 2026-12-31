import { useEffect, useRef, useState, type ComponentPropsWithRef, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode, type Ref, type SyntheticEvent } from "react";
import { Button, Segmented } from "../Button.js";
import { FileField, SelectField } from "../Fields.js";
import { useLabels } from "../labels.js";
import type { Extra } from "./base.js";
import { Pick, Slider, Stepper, Swatches, Switch, ToolButton, TwoStep } from "./controls.js";
import { useTableLabels } from "./labels.js";
import { Sign, type SignId } from "./Sign.js";

const classes = (...parts: (string | false | undefined)[]) => parts.filter(Boolean).join(" ");
const halt = (event: SyntheticEvent) => event.stopPropagation();
const pressKeys = new Set(["Enter", " ", "ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End", "PageUp", "PageDown"]);

/** What lies over the map keeps its presses to itself. Typing belongs to the field, a
 * button takes only the keys that press it: hotkeys go on working after a tool was chosen. */
export const quiet = {
  onPointerDown: halt, onDoubleClick: halt, onContextMenu: halt,
  onKeyDown(event: KeyboardEvent) {
    const typing = event.target instanceof Element && event.target.matches("input:not([type=range],[type=file]), textarea, select");
    if (typing || pressKeys.has(event.key)) event.stopPropagation();
  },
};

/** The map listens to the wheel without React, so it has to be stopped without React too. */
export function useQuietWheel<T extends HTMLElement>(outer?: Ref<T>) {
  const own = useRef<T>(null);
  useEffect(() => {
    const node = own.current!, stop = (event: WheelEvent) => event.stopPropagation();
    node.addEventListener("wheel", stop, { passive: true });
    return () => node.removeEventListener("wheel", stop);
  }, []);
  // A stable function: a new one would detach and attach the caller's ref on every render.
  const latest = useRef(outer);
  latest.current = outer;
  return useRef((node: T | null) => {
    own.current = node;
    const to = latest.current;
    if (typeof to === "function") to(node);
    else if (to) to.current = node;
  }).current;
}

/** Arrows, Home and End walk along a row of buttons. In a row of tabs they choose as well. */
export function walkRow(event: KeyboardEvent<HTMLElement>) {
  if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  const row = [...event.currentTarget.querySelectorAll<HTMLElement>("button:enabled")], from = row.indexOf(event.target as HTMLElement);
  const moves: Readonly<Record<string, number>> = { ArrowLeft: from - 1, ArrowRight: from + 1, Home: 0, End: row.length - 1 };
  if (from < 0 || !Object.hasOwn(moves, event.key)) return;
  event.preventDefault();
  event.stopPropagation();
  const next = row[(moves[event.key] + row.length) % row.length];
  next.focus();
  if (next.role === "tab") next.click();
}

/** The right column of the editor. Its middle scrolls, the footer is always in sight. */
export function SidePanel({ title, onClose, footer, className, children, ref, ...props }: Omit<ComponentPropsWithRef<"aside">, "title"> & { title: string; onClose?(): void; footer?: ReactNode }) {
  const { close } = useLabels();
  return <aside aria-label={title} {...quiet} {...props} ref={useQuietWheel(ref)} className={classes("tb-side", className)}>
    <header className="tb-side-head"><h2>{title}</h2>{onClose && <ToolButton data-part="close" sign="close" hint={close} onClick={onClose}/>}</header>
    <div className="tb-side-body">{children}</div>
    {footer && <footer className="tb-side-foot">{footer}</footer>}
  </aside>;
}

/** The parts of such a column, for the panels a screen puts together by itself. */
export const Part = ({ title, children, ...props }: { title: string; children: ReactNode } & Extra) => <section {...props} className="tb-side-part" aria-label={title}><h3>{title}</h3>{children}</section>;
export const Tip = ({ children }: { children: ReactNode }) => <p className="tb-tip">{children}</p>;

export function Tools<Id extends string>({ label, tools, value, onPick }: { label: string; tools: readonly { id: Id; name: string; sign: SignId; hint?: string }[]; value: Id | undefined; onPick(id: Id): void }) {
  return <div className="tb-tools" role="group" aria-label={label}>
    {tools.map(({ id, name, sign, hint }) => <ToolButton key={id} data-id={id} sign={sign} hint={hint ?? name} pressed={id === value} onClick={() => onPick(id)}><span>{name}</span></ToolButton>)}
  </div>;
}

/** The radius goes out, the width in cells is shown. */
function Widths({ radius, max, onRadius }: { radius: number; max: number; onRadius(radius: number): void }) {
  const say = useTableLabels().prep;
  return <Part title={say.width} data-part="width"><div className="tb-widths">
    {Array.from({ length: Math.max(0, max) + 1 }, (_, r) => <Pick key={r} on={r === radius} hint={say.widthOf(2 * r + 1)} onClick={() => onRadius(r)}>{2 * r + 1}</Pick>)}
  </div></Part>;
}

function Finish({ points, needs, onFinish }: { points: number; needs: number; onFinish(): void }) {
  const say = useTableLabels().prep;
  return <ToolButton data-part="finish" variant="secondary" sign="check" hint={say.finish(points)} blocked={points < needs ? say.finishNeeds(needs) : null} onClick={onFinish}>{say.finish(points)}</ToolButton>;
}

export type BrushShape = "brush" | "rect" | "polygon";

/** Ground, fog, the entrance and cover: one panel with different words and colour. */
export function BrushPanel({ title, hint, tone, adding, addName, cutName, onAdding, shape, shapes, onShape, radius, maxRadius, onRadius, all, draft, className, ...props }: {
  title: string; hint?: string; tone: "rough" | "fog" | "zone" | "cover"; adding: boolean; addName: string; cutName: string; onAdding(on: boolean): void;
  shape: BrushShape; shapes: readonly BrushShape[]; onShape(shape: BrushShape): void; radius: number; maxRadius: number; onRadius(radius: number): void;
  /** Open everything, close everything. */
  all?: readonly { id: string; name: string; onPick(): void }[];
  /** Fog during a fight is a draft until it is applied. */
  draft?: { count: string; changed: boolean; warning?: string; instant: boolean; onInstant(on: boolean): void; onApply(): void; onReset(): void };
} & Extra) {
  const say = useTableLabels().prep, still = draft && !draft.changed ? say.noChanges : null;
  return <SidePanel {...props} className={classes("tb-brush", className)} title={title} data-tone={tone} footer={draft && <>
    {draft.warning && <p className="tb-warning" role="status" data-part="warning"><Sign id="alert" size={18}/><span>{draft.warning}</span></p>}
    <div className="tb-side-line"><b data-part="count">{say.opened} {draft.count}</b><Switch data-part="instant" on={draft.instant} onChange={draft.onInstant}>{say.instant}</Switch></div>
    <div className="tb-side-buttons">
      <ToolButton data-part="reset" variant="secondary" hint={say.dropChanges} blocked={still} onClick={draft.onReset}>{say.dropChanges}</ToolButton>
      <ToolButton data-part="apply" variant="primary" hint={say.applyHint} blocked={still} onClick={draft.onApply}>{say.apply}</ToolButton>
    </div>
  </>}>
    {hint && <Tip>{hint}</Tip>}
    <Segmented className="tb-two" layout="separate" data-part="mode" label={say.mode} value={adding ? "add" : "cut"} onChange={value => onAdding(value === "add")}
      options={[{ value: "add", label: <><Sign id="brush" size={18}/>{addName}</> }, { value: "cut", label: <><Sign id="erase" size={18}/>{cutName}</> }]}/>
    {shapes.length > 1 && <Tools label={say.shape} value={shape} onPick={onShape} tools={shapes.map(id => ({ id, name: say.shapes[id], sign: id }))}/>}
    {shape === "brush" && <Widths radius={radius} max={maxRadius} onRadius={onRadius}/>}
    {!!all?.length && <div className="tb-side-buttons" data-part="all">{all.map(({ id, name, onPick }) => <Button key={id} data-id={id} variant="secondary" onClick={onPick}>{name}</Button>)}</div>}
  </SidePanel>;
}

/** One eraser for everything that is drawn: the screen says what it takes and what it leaves. */
export function ErasePanel({ hint, radius, maxRadius, onRadius, children, ...props }: { hint: string; radius: number; maxRadius: number; onRadius(radius: number): void; children?: ReactNode } & Extra) {
  const say = useTableLabels().prep;
  return <SidePanel {...props} title={say.eraser}><Tip>{hint}</Tip><Widths radius={radius} max={maxRadius} onRadius={onRadius}/>{children}</SidePanel>;
}

export type WallKind = "wall" | "polyline" | "door" | "window";
const wallSigns: readonly ["select" | WallKind, SignId][] = [["select", "pointer"], ["wall", "wall"], ["polyline", "route"], ["door", "door"], ["window", "window"]];

export function WallPanel({ tool, onTool, snap, onSnap, count, selected, onStep, onKind, onDoor, onRemove, secret, onSecret, points, onFinish, reset, ...props }: {
  tool: "select" | WallKind; onTool(tool: "select" | WallKind): void; snap: boolean; onSnap(on: boolean): void; count: number;
  selected?: { name: string; place: string; kind: Exclude<WallKind, "polyline">; closed?: boolean };
  onStep(by: -1 | 1): void; onKind(kind: Exclude<WallKind, "polyline">): void; onDoor(): void; onRemove(): void;
  /** A door the players take for a wall: the one that is chosen, or the next one to be drawn. */
  secret?: boolean; onSecret?(on: boolean): void;
  points?: number; onFinish?(): void; reset?: { name: string; ask: string; onReset(): void };
} & Extra) {
  const say = useTableLabels().prep, none = count ? null : say.noWalls, door = selected?.kind === "door";
  const hiding = onSecret && <><Switch data-part="secret" on={!!secret} onChange={onSecret}>{say.secretDoor}</Switch><Tip>{say.secretHint}</Tip></>;
  return <SidePanel {...props} title={say.walls} footer={reset && <TwoStep data-part="reset" variant="secondary" sign="refresh" hint={reset.name} ask={reset.ask} onConfirm={reset.onReset}>{reset.name}</TwoStep>}>
    <span className="tb-tip" data-part="count">{say.wallCount(count)}</span>
    <Tools label={say.tool} value={tool} onPick={onTool} tools={wallSigns.map(([id, sign]) => ({ id, sign, name: say.wallTools[id] }))}/>
    {tool !== "select" ? <>
      <Switch data-part="snap" on={snap} onChange={onSnap}>{say.snap}</Switch>
      <Tip>{say.wallHints[tool]}</Tip>
      {tool === "door" && hiding}
      {tool === "polyline" && onFinish && <Finish points={points ?? 0} needs={2} onFinish={onFinish}/>}
    </> : <>
      <div className="tb-segment">
        <ToolButton data-part="previous" sign="back" hint={say.previous} blocked={none} onClick={() => onStep(-1)}/>
        <span role="status">{selected ? say.segment(selected.name, selected.place, door ? !!selected.closed : undefined) : none ?? say.wallHints.select}</span>
        <ToolButton data-part="next" sign="forward" hint={say.following} blocked={none} onClick={() => onStep(1)}/>
      </div>
      {selected && <>
        <Segmented className="tb-two" layout="separate" data-part="kind" label={say.segmentKind} value={selected.kind} onChange={onKind}
          options={(["wall", "door", "window"] as const).map(value => ({ value, label: say.wallTools[value] }))}/>
        <div className="tb-side-buttons">
          {door && <ToolButton data-part="door" variant="secondary" sign="door" hint={selected.closed ? say.openDoor : say.closeDoor} onClick={onDoor}>{selected.closed ? say.openDoor : say.closeDoor}</ToolButton>}
          <ToolButton data-part="remove" variant="danger" sign="trash" hint={say.removeWall} hotkey="Del" onClick={onRemove}>{say.remove}</ToolButton>
        </div>
        {door && hiding}
      </>}
    </>}
  </SidePanel>;
}

export type HeightTool = "brush" | "polygon" | "rect" | "fill" | "erase" | "sample" | "edge";
type EdgeLook = "ledge" | "steep" | "gentle" | "stairs" | "pass" | "clear";
const heightSigns: readonly [Exclude<HeightTool, "sample">, SignId][] = [["brush", "brush"], ["polygon", "polygon"], ["rect", "rect"], ["fill", "fill"], ["erase", "erase"], ["edge", "stairs"]];

/** The same line as on the map. The strokes of a ledge look down the slope. */
function EdgeLine({ look }: { look: EdgeLook }) {
  return <svg className="tb-edge-line" data-look={look} width="54" height="26" viewBox="0 0 54 26" aria-hidden="true" focusable="false">
    {look === "pass" ? <path d="M4 13H18M36 13H50M27 4v18M23 8l4-4 4 4M23 18l4 4 4-4"/> : <path d="M4 13H50"/>}
    {look === "ledge" && <path className="tb-edge-ticks" d="M14 13v9M27 13v9M40 13v9"/>}
    {look === "clear" && <path className="tb-edge-ticks" d="M21 7l12 12M33 7 21 19"/>}
  </svg>;
}

export function HeightPanel({ tool, onTool, level, onLevel, levels, radius, onRadius, edge, edges, onEdge, ways, perimeter, onPerimeter, onAllEdges, points, onFinish, onTv, onTvChange, footer, children, ...props }: {
  /** undefined: the map belongs to something among the children. */
  tool: HeightTool | undefined; onTool(tool: HeightTool): void; level: number; onLevel(feet: number): void; levels: readonly number[]; radius: number; onRadius(radius: number): void;
  edge: string; edges: readonly { id: string; name: string; about: string; look: EdgeLook }[]; onEdge(id: string): void;
  ways?: { value: string; options: readonly { id: string; name: string }[]; onChange(id: string): void };
  perimeter: boolean; onPerimeter(on: boolean): void; onAllEdges?(): void; points?: number; onFinish?(): void; onTv: boolean; onTvChange(on: boolean): void; /** A question before something is lost. */ footer?: ReactNode; children?: ReactNode;
} & Extra) {
  const say = useTableLabels().prep;
  return <SidePanel {...props} title={say.height} footer={footer}>
    <Tools label={say.tool} value={tool} onPick={onTool} tools={heightSigns.map(([id, sign]) => ({ id, sign, name: say.heightTools[id] }))}/>
    {tool && <Tip>{say.heightHints[tool]}</Tip>}
    {tool === "polygon" && onFinish && <Finish points={points ?? 0} needs={3} onFinish={onFinish}/>}
    <div className="tb-side-line">
      <Stepper data-part="level" label={say.height} value={level} by={5} min={-100_000} max={100_000} show={say.feet(level)} onChange={onLevel}/>
      <ToolButton data-part="sample" sign="sample" hint={say.heightTools.sample} hotkey="Alt" pressed={tool === "sample"} onClick={() => onTool("sample")}/>
    </div>
    {!!levels.length && <div className="tb-levels" role="group" aria-label={say.drawnLevels} data-part="levels">
      {levels.map(feet => <Pick key={feet} on={feet === level} hint={say.feet(feet)} onClick={() => onLevel(feet)}>{say.feet(feet)}</Pick>)}
    </div>}
    {(tool === "brush" || tool === "erase") && <Widths radius={radius} max={6} onRadius={onRadius}/>}
    <Part title={say.edge} data-part="edges">
      <div className="tb-edges">{edges.map(({ id, name, about, look }) => <Button key={id} data-id={id} pressed={id === edge} onClick={() => onEdge(id)}>
        <EdgeLine look={look}/><span>{name}<small>{about}</small></span>
      </Button>)}</div>
      {ways && <SelectField data-part="ways" label={say.ways} value={ways.value} onValueChange={ways.onChange}>{ways.options.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}</SelectField>}
      <Switch data-part="perimeter" on={perimeter} onChange={onPerimeter}>{say.perimeter}</Switch>
      <Tip>{say.edgeHint}</Tip>
      {onAllEdges && <Button data-part="all-edges" variant="secondary" onClick={onAllEdges}>{say.allEdges}</Button>}
    </Part>
    <Switch data-part="on-tv" on={onTv} onChange={onTvChange}>{say.onTv}</Switch>
    {children}
  </SidePanel>;
}

/** The field covers the whole tile, so a file can be chosen, dropped on it or taken by keyboard. */
function MapFile({ accept, onFile }: { accept: string; onFile(file: File): void }) {
  const say = useTableLabels().prep, [over, setOver] = useState(false);
  return <div className="tb-upload" data-part="file" data-over={over || undefined} onDragEnter={() => setOver(true)} onDragLeave={() => setOver(false)} onDrop={() => setOver(false)}>
    <Sign id="photo" size={24}/><b>{say.ownMap}</b><small>{say.dropMap}</small>
    <FileField aria-label={say.ownMap} accept={accept} onChange={event => {
      const field = event.currentTarget, file = field.files?.[0];
      // The same file may be chosen once more after a mistake.
      field.value = "";
      if (file) onFile(file);
    }}/>
  </div>;
}

export interface MapChoice { id: string; name: string; /** Not there while the picture is still coming. */ src?: string; /** The ground drawn by the screen. */ ground?: ReactNode }

/** Where a map comes from: another scene, no map at all, a file. */
export function MapPicker({ maps, map, onMap, onFile, accept, busy, blocked, className, ...props }: {
  maps?: readonly MapChoice[]; map?: string; onMap?(id: string): void; onFile(file: File): void; accept: string;
  /** Without percent nobody knows how long it takes. */
  busy?: { name: string; percent?: number; state?: string; onCancel(): void };
  /** The answer is awaited: nothing else can be chosen. */
  blocked?: boolean;
} & Extra) {
  const say = useTableLabels().prep, done = busy?.percent === undefined ? undefined : Math.round(Math.max(0, Math.min(100, busy.percent)));
  return <div {...props} className={classes("tb-map-picker", className)}>
    {busy ? <div className="tb-busy" data-part="busy">
      <span>{busy.name}</span><b>{done === undefined ? busy.state : done + " %"}</b><ToolButton data-part="cancel" sign="close" hint={say.stopLoading} onClick={busy.onCancel}/>
      <span className="tb-busy-bar" role="progressbar" aria-label={busy.name} aria-valuetext={busy.state} aria-valuemin={0} aria-valuemax={100} aria-valuenow={done}><i style={{ width: (done ?? 100) + "%" }}/></span>
    </div> : !blocked && <MapFile accept={accept} onFile={onFile}/>}
    {!!maps?.length && <div className="tb-maps" role="group" aria-label={say.maps}>{maps.map(({ id, name, src, ground }) => <Button key={id} data-id={id} data-hint={name} pressed={id === map} disabled={blocked || !!busy} onClick={() => onMap?.(id)}>
      {src ? <img alt="" src={src} draggable={false}/> : <i className="tb-map-ground" aria-hidden="true">{ground}</i>}<span>{name}</span>
    </Button>)}</div>}
  </div>;
}

export function GridPanel({ maps, map, onMap, onFile, accept, busy, blocked, warning, cell, x, y, limits, onGrid, feet, lines, fitting, onFitting, onAuto, size, imported, draft, ...props }: {
  maps?: readonly MapChoice[]; map?: string; onMap?(id: string): void; onFile(file: File): void; accept: string;
  busy?: { name: string; percent?: number; state?: string; onCancel(): void }; blocked?: boolean; warning?: string;
  cell: number; x: number; y: number; limits: { cell: [number, number]; shift: [number, number] }; onGrid(change: { cell?: number; x?: number; y?: number }): void;
  /** options: the scales maps are usually drawn in, one press each. */
  feet?: { value: number; options?: readonly number[]; onChange(feet: number): void };
  /** Opacity 0…1, thickness in points of the screen. */
  lines?: { shown: boolean; opacity: number; thickness: number; onChange(change: { shown?: boolean; opacity?: number; thickness?: number; color?: string }): void;
    color?: { value: string; options: readonly { value: string; name: string }[] } };
  fitting: boolean; onFitting(on: boolean): void; onAuto?(): void; size: string; /** The grid came with the file and cannot be moved. */ imported?: string;
  /** The grid is only tried on: the map still has the former one. blocked: why this one cannot be taken. */
  draft?: { blocked?: string; onApply(): void; onReset(): void };
} & Extra) {
  const say = useTableLabels().prep, locked = !!imported;
  // The panel may be scrolled away from it, and on a narrow screen the maps alone fill it.
  // The scale comes into sight with the words where both fit, otherwise the words do. It is there only once the map is read.
  const told = useRef<HTMLParagraphElement>(null), scale = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!warning) return;
    scale.current?.scrollIntoView({ block: "nearest" });
    told.current?.scrollIntoView({ block: "nearest" });
  }, [warning, !feet]);
  const [minCell, maxCell] = limits.cell, [minShift, maxShift] = limits.shift;
  return <SidePanel {...props} title={say.map} footer={draft && <>
    {draft.blocked && <p className="tb-warning" role="status" data-part="grid-blocked"><Sign id="alert" size={18}/><span>{draft.blocked}</span></p>}
    <div className="tb-side-buttons">
      <ToolButton data-part="grid-reset" variant="secondary" hint={say.gridBack} onClick={draft.onReset}>{say.gridBack}</ToolButton>
      <ToolButton data-part="grid-apply" variant="primary" hint={say.gridApply} blocked={draft.blocked ?? null} onClick={draft.onApply}>{say.gridApply}</ToolButton>
    </div>
  </>}>
    <MapPicker maps={maps} map={map} onMap={onMap} onFile={onFile} accept={accept} busy={busy} blocked={blocked}/>
    {warning && <p ref={told} className="tb-warning tb-grid-told" role="status" data-part="warning"><Sign id="alert" size={18}/><span>{warning}</span></p>}
    <Part title={say.grid} data-part="grid">
      {feet && <div ref={scale} className="tb-grid-set tb-grid-scale"><span>{say.feetPerCell}</span><Stepper data-part="feet" label={say.feetPerCell} value={feet.value} min={1} max={1000} onChange={feet.onChange}/></div>}
      {feet?.options && <Segmented className="tb-two" layout="separate" data-part="feet-options" label={say.feetPerCell} value={feet.value} options={feet.options.map(value => ({ value, label: value }))} onChange={feet.onChange}/>}
      {imported && <p className="tb-tip" data-part="imported"><Sign id="link" size={16}/> {imported}</p>}
      {!locked && <>
        <Button data-part="fit" variant="secondary" pressed={fitting} onClick={() => onFitting(!fitting)}><Sign id={fitting ? "check" : "fit"} size={18}/>{fitting ? say.fitDone : say.fit}</Button>
        {onAuto && <Button data-part="auto" variant="secondary" onClick={onAuto}><Sign id="wand" size={18}/>{say.auto}</Button>}
        <Tip>{say.fitHint}</Tip>
      </>}
      <div className="tb-grid-set">
        <span>{say.cell}</span><Stepper data-part="cell" label={say.cell} value={cell} by={.5} min={minCell} max={maxCell} show={say.decimal(cell)} disabled={locked} onChange={cell => onGrid({ cell })}/>
        <span>{say.shiftX}</span><Stepper data-part="x" label={say.shiftX} value={x} min={minShift} max={maxShift} show={say.decimal(x)} disabled={locked} onChange={x => onGrid({ x })}/>
        <span>{say.shiftY}</span><Stepper data-part="y" label={say.shiftY} value={y} min={minShift} max={maxShift} show={say.decimal(y)} disabled={locked} onChange={y => onGrid({ y })}/>
      </div>
      <Tip>{size}</Tip>
    </Part>
    {lines && <Part title={say.lines} data-part="lines">
      <Switch data-part="lines-shown" on={lines.shown} onChange={shown => lines.onChange({ shown })}>{say.showLines}</Switch>
      <div className="tb-lines">
        <span>{say.opacity}</span><Slider data-part="opacity" label={say.opacity} value={Math.round(lines.opacity * 100)} min={0} max={100} by={5} show={say.percent(lines.opacity)} disabled={!lines.shown} onChange={value => lines.onChange({ opacity: value / 100 })}/>
        <span>{say.thickness}</span><Slider data-part="thickness" label={say.thickness} value={lines.thickness} min={.5} max={5} by={.5} show={say.decimal(lines.thickness)} disabled={!lines.shown} onChange={thickness => lines.onChange({ thickness })}/>
      </div>
      {lines.color && <div className="tb-side-line"><span>{say.lineColor}</span><Swatches data-part="line-color" label={say.lineColor} colors={lines.color.options} value={lines.color.value} onChange={color => lines.onChange({ color })}/></div>}
    </Part>}
  </SidePanel>;
}

/** A frame of 3 × 3 cells over the map. The screen drags it and counts, the steps of the panel do the same by keyboard. */
export function FitFrame({ cell, x, y, onMoveStart, onSizeStart, className, ...props }: { cell: number; x: number; y: number; onMoveStart(e: PointerEvent): void; onSizeStart(e: PointerEvent): void } & Extra) {
  const say = useTableLabels().prep;
  return <div {...props} className={classes("tb-fit", className)} style={{ left: x, top: y, width: 3 * cell, height: 3 * cell } as CSSProperties} onPointerDown={onMoveStart}>
    {Array.from({ length: 9 }, (_, i) => <i key={i}/>)}
    <strong>{say.frame}<small>{say.frameHint}</small></strong>
    {/* The corner lies inside the frame: without this both gestures would start. */}
    <span className="tb-fit-size" data-part="size" onPointerDown={event => { event.stopPropagation(); onSizeStart(event); }}><Sign id="corner" size={24}/></span>
  </div>;
}