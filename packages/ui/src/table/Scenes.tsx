import { useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Button } from "../Button.js";
import { TextField } from "../Fields.js";
import { Face, type Extra } from "./base.js";
import { ToolButton, TwoStep } from "./controls.js";
import { quiet, walkRow } from "./EditorPanels.js";
import { useTableLabels } from "./labels.js";
import type { FaceView } from "./model.js";
import { Sign, type SignId } from "./Sign.js";

const classes = (...parts: (string | false | undefined)[]) => parts.filter(Boolean).join(" ");
const percent = (share: number) => Math.round(share * 1e4) / 100 + "%";
const within = (share: number) => Math.max(0, Math.min(1, share));

/** Pages of the preparation. Arrows, Home and End walk along them and choose. */
export function PageTabs<Id extends string>({ label, tabs, value, onChange, className, ...props }: {
  label: string; tabs: readonly { id: Id; name: string; sign: SignId; count?: number }[]; value: Id; onChange(id: NoInfer<Id>): void;
} & Extra) {
  return <div {...props} className={classes("tb-pages", className)} role="tablist" aria-label={label} onKeyDown={walkRow}>
    {tabs.map(({ id, name, sign, count }) => <Button key={id} data-id={id} role="tab" aria-selected={id === value} tabIndex={id === value ? 0 : -1} onClick={() => { if (id !== value) onChange(id); }}>
      <Sign id={sign} size={20}/>{name}{count !== undefined && <> <b>{count}</b></>}
    </Button>)}
  </div>;
}

/** Everything is ready: the word, the level of the colour, shares of the bar 0…1. */
export interface DifficultyView { level: 0 | 1 | 2 | 3 | 4; name: string; share: number; marks: readonly number[]; about: string }

function Meter({ value: { level, name, share, marks, about }, wave }: { value: DifficultyView; wave?: string }) {
  const say = useTableLabels().prep;
  return <span className="tb-diff-row" data-level={level} data-hint={about || undefined} role="img" aria-label={(wave ? wave + ". " : "") + say.difficulty(name, about)}>
    {wave && <small>{wave}</small>}<b>{name}</b>
    <span className="tb-diff-bar"><i style={{ width: percent(within(share)) }}/>{marks.map((mark, i) => <s key={i} style={{ left: percent(within(mark)) }}/>)}</span>
  </span>;
}

export function DifficultyMeter({ value, waves, className, ...props }: { value?: DifficultyView; /** Waves are counted apart. */ waves?: readonly { name: string; value: DifficultyView }[] } & Extra) {
  const say = useTableLabels().prep;
  return <span {...props} className={classes("tb-diff", className)}>
    {value ? <Meter value={value}/> : <span className="tb-diff-none">{say.noFoes}</span>}
    {waves?.map(({ name, value }, i) => <Meter key={i} wave={name} value={value}/>)}
  </span>;
}

export interface MiniView {
  cols: number; rows: number;
  /** The picture of the map and its place in cells. */
  image?: { src: string; x: number; y: number; w: number; h: number };
  /** A field drawn by the screen itself, under the figures. */
  ground?: ReactNode;
  dots: readonly { id: string; color: string; x: number; y: number; span: number }[];
}

/** A small map. Draws what it was given: hidden figures are the business of the screen. */
export function SceneMini({ map: { image, ground, dots, ...map }, children, className, ...props }: { map: MiniView; children?: ReactNode } & Extra) {
  const cols = Math.max(1, map.cols), rows = Math.max(1, map.rows);
  return <span {...props} className={classes("tb-mini", className)} data-bare={!image && !ground || undefined} style={{ "--tb-cols": cols, "--tb-rows": rows } as CSSProperties}>
    {image && <img alt="" src={image.src} draggable={false} style={{ left: percent(image.x / cols), top: percent(image.y / rows), width: percent(image.w / cols), height: percent(image.h / rows) }}/>}
    {!image && ground}
    {dots.map(({ id, color, x, y, span }) => <i key={id} style={{ "--c": color, left: percent((x + span / 2) / cols), top: percent((y + span / 2) / rows), width: percent(span / cols) } as CSSProperties}/>)}
    {children}
  </span>;
}

export interface SceneView {
  id: string; name: string; status: "draft" | "live" | "done"; /** On the screens of the party right now. */ shown?: boolean;
  map: MiniView; /** undefined while nobody knows. */ foes?: readonly (FaceView & { count: number })[]; difficulty?: DifficultyView; /** The hardest of the waves. */ waveLevels?: readonly { name: string; value: DifficultyView }[]; waves?: number; music?: string; note?: string;
}
const manyFoes = 6;

/** nameMax: the most letters the table takes. */
interface Naming { name: string; onName(name: string): void; nameMax?: number }
/** Writes the name down on Enter or when the field is left. An empty one brings the old name back. */
function NameField({ name, onName, nameMax = 60, onEnd, className }: Naming & { /** The field has been left. */ onEnd?(): void; className: string }) {
  const say = useTableLabels().prep;
  const [draft, setDraft] = useState<string>(), dropped = useRef(false);
  return <TextField data-part="name" className={className} aria-label={say.sceneName} data-hint={draft === undefined && !onEnd ? name : undefined} data-esc="" autoComplete="off" maxLength={nameMax} value={draft ?? name}
    autoFocus={!!onEnd} onFocus={event => { if (onEnd) event.currentTarget.select(); }}
    onValueChange={setDraft}
    onKeyDown={event => {
      if (event.key !== "Enter" && event.key !== "Escape") return;
      event.preventDefault();
      event.stopPropagation();
      dropped.current = event.key === "Escape";
      event.currentTarget.blur();
    }}
    onBlur={() => {
      const next = draft?.trim();
      setDraft(undefined);
      if (next && next !== name && !dropped.current) onName(next);
      dropped.current = false;
      onEnd?.();
    }}/>;
}

export function SceneCard({ scene, onOpen, onStart, onShow, showBlocked, onName, nameMax, onCopy, onDelete, kept, onMove, end, blocked, className, ...props }: {
  scene: SceneView; onOpen(): void; onStart(): void; /** The map for the party without a fight. */ onShow?(): void; showBlocked?: string;
  onName?(name: string): void; nameMax?: number; onCopy(): void; onDelete(): void; /** Why it cannot be removed now. */ kept?: string;
  onMove?(by: -1 | 1): void; /** Nowhere to move it further. */ end?: "first" | "last" | "only"; blocked?: string;
} & Extra) {
  const say = useTableLabels().prep;
  const { name, status, shown, map, foes, difficulty, waveLevels, waves, music, note } = scene;
  const [naming, setNaming] = useState(false);
  const state = say[status], more = (foes?.length ?? 0) - manyFoes;
  return <article data-id={scene.id} {...props} className={classes("tb-scene", className)} data-status={status} aria-label={name}>
    <Button className="tb-scene-open" data-part="open" aria-label={say.open(name, state)} onClick={onOpen}>
      <span className="tb-scene-map"><SceneMini map={map}/></span>
      <em>{status === "live" && <Sign id="swords" size={14}/>}{state}</em>
      {!naming && <strong data-hint={name}>{name}</strong>}
    </Button>
    {naming && onName && <span className="tb-scene-rename"><NameField className="tb-scene-name" name={name} onName={onName} nameMax={nameMax} onEnd={() => setNaming(false)}/><small>{say.nameNote}</small></span>}
    <div className="tb-scene-facts">
      {!!foes?.length && <span className="tb-scene-foes" role="group" aria-label={say.foes}>
        {foes.slice(0, manyFoes).map(({ count, ...foe }) => <Face key={foe.id} data-hint={foe.name} unit={{ ...foe, tag: "×" + count }} size={34} named/>)}
        {more > 0 && <b data-hint={say.foesMore(more)}>+{more}</b>}
      </span>}
      {/* Without a verdict of the server the foes are not called absent. */}
      {(difficulty || waveLevels?.length || foes && !foes.length) && <DifficultyMeter value={difficulty} waves={waveLevels}/>}
    </div>
    {(!!waves || music || note) && <div className="tb-scene-notes">
      {!!waves && <span><Sign id="wave" size={16}/>{say.waveCount(waves)}</span>}
      {music && <span data-hint={music}><Sign id="music" size={16}/><i>{music}</i></span>}
      {note && <span data-hint={note}><Sign id="note" size={16}/><i>{note}</i></span>}
    </div>}
    <footer>
      <ToolButton data-part="start" className="tb-scene-start" variant="primary" sign="play" signSize={18} hint={say.start[status]} blocked={blocked} onClick={onStart}>{say.start[status]}</ToolButton>
      {shown ? <span className="tb-scene-shown" data-part="shown"><Sign id="tv" size={18}/>{say.shown}</span>
        : onShow && <ToolButton data-part="show" variant="secondary" sign="tv" signSize={18} hint={say.showParty} label={say.showParty} blocked={showBlocked} onClick={onShow}>{say.show}</ToolButton>}
      <span className="tb-scene-tools">
        {onMove && <><ToolButton data-part="earlier" sign="back" signSize={18} hint={say.earlier} blocked={end === "first" || end === "only" ? say.first : null} onClick={() => onMove(-1)}/><ToolButton data-part="later" sign="forward" signSize={18} hint={say.later} blocked={end === "last" || end === "only" ? say.last : null} onClick={() => onMove(1)}/></>}
        {onName && <ToolButton data-part="rename" sign="edit" signSize={18} hint={say.rename} onClick={() => setNaming(true)}/>}
        <ToolButton data-part="copy" sign="copy" signSize={18} hint={say.copy} onClick={onCopy}/>
        <TwoStep data-part="delete" sign="trash" signSize={18} hint={say.remove} ask={say.removeSure} blocked={kept} onConfirm={onDelete}/>
      </span>
    </footer>
  </article>;
}

export function EditorBar({ name, onName, nameMax, status = "draft", onBack, backName, onUndo, undoName, onRedo, eyes, onEyes, onShow, showBlocked, onStart, blocked, children, className, ...props }: Naming & {
  status?: SceneView["status"]; onBack(): void; /** Where it leads, when that is not the list of scenes. */ backName?: string; onUndo?(): void; /** What will be undone. */ undoName?: string; onRedo?(): void;
  eyes: boolean; onEyes(on: boolean): void; onShow?(): void; showBlocked?: string; onStart(): void; blocked?: string; children?: ReactNode;
} & Extra) {
  const say = useTableLabels().prep;
  return <header {...quiet} {...props} className={classes("tb-editor", className)}>
    <ToolButton data-part="back" className="tb-editor-back" sign="back" hint={backName ?? say.backHint} onClick={onBack}>{backName ?? say.back}</ToolButton>
    <span className="tb-editor-title"><NameField className="tb-editor-name" name={name} onName={onName} nameMax={nameMax}/><small>{say.nameNote}</small></span>
    <span className="tb-editor-history">
      <ToolButton data-part="undo" sign="undo" hint={say.undo(undoName)} hotkey="Ctrl + Z" blocked={onUndo ? null : say.nothingToUndo} onClick={onUndo}/>
      <ToolButton data-part="redo" sign="redo" hint={say.redo} blocked={onRedo ? null : say.nothingToRedo} onClick={onRedo}/>
    </span>
    <span className="tb-editor-about">{children}</span>
    <ToolButton data-part="eyes" className="tb-editor-eyes" variant="secondary" sign="eye" hint={say.eyesHint} hotkey="G" pressed={eyes} onClick={() => onEyes(!eyes)}>{say.eyes} · G</ToolButton>
    {onShow && <ToolButton data-part="show" variant="secondary" sign="tv" hint={say.showParty} label={say.showParty} blocked={showBlocked} onClick={onShow}>{say.show}</ToolButton>}
    <ToolButton data-part="start" variant="primary" sign="play" hint={status === "live" ? say.start.live : say.startHint} blocked={blocked} onClick={onStart}>{say.start[status]}</ToolButton>
  </header>;
}