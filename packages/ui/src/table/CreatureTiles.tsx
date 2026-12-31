import { Art } from "../Art.js";
import { Button } from "../Button.js";
import { Face, type Extra } from "./base.js";
import { Slider, ToolButton } from "./controls.js";
import { useTableLabels } from "./labels.js";
import type { FaceView } from "./model.js";
import { Sign } from "./Sign.js";

export interface PlaceView { id: string; name: string; count: number; live?: boolean; /** The scene keeps an earlier version. */ stale?: boolean }
export interface CreatureView extends FaceView {
  /** "3", "≈ 2" */
  cr: string;
  ac: number;
  hp: number;
  own: boolean;
  /** Name of the template. */
  from?: string;
  places?: readonly PlaceView[];
}

const classes = (...parts: (string | undefined)[]) => parts.filter(Boolean).join(" ");
const shownPlaces = 3;

function Place({ place: { name, count, live } }: { place: PlaceView }) {
  const say = useTableLabels().mob;
  return <><span className="tb-mob-place-name">{name}</span>{count > 1 && <b>×{count}</b>}{live && <em><Sign id="swords" size={13}/>{say.live}</em>}</>;
}

/** The first press selects, a double one or Enter on the selected opens. The copy is a button of its own, where a copy can be made. */
export function CreatureTile({ mob, selected, onSelect, onOpen, onCopy, className, ...props }: {
  mob: CreatureView; selected: boolean; onSelect(): void; onOpen(): void; onCopy?(): void;
} & Extra) {
  const say = useTableLabels().mob;
  const { name, cr, ac, hp, own } = mob, from = own ? mob.from : undefined, copy = own ? say.duplicate : say.derive;
  // A fight that is going on must not hide behind "+2".
  const places = own && mob.places ? [...mob.places].sort((a, b) => Number(!!b.live) - Number(!!a.live)) : undefined;
  const more = places ? places.length - shownPlaces : 0;
  const about = [own && say.own, from && say.from(from), places && !places.length && say.nowhere,
    ...(places ?? []).slice(0, shownPlaces).map(place => place.name + (place.count > 1 ? " ×" + place.count : "") + (place.live ? ", " + say.live : "")), more > 0 && "+" + more];
  return <article data-id={mob.id} {...props} className={classes("tb-mob-tile", className)} data-own={own || undefined} data-selected={selected || undefined}>
    <Button className="tb-mob-main" pressed={selected} aria-label={say.tile(name, cr, ac, hp)} aria-description={about.filter(Boolean).join(". ") || undefined} data-hint={name}
      onClick={onSelect} onDoubleClick={onOpen}
      onKeyDown={event => {
        if (event.key !== "Enter" || !selected) return;
        event.preventDefault();
        if (!event.repeat) onOpen();
      }}>
      <span className="tb-mob-face"><Face unit={mob} size={56}/>{own && <span className="tb-mob-own"><Sign id="user" size={13} stroke={2.4}/></span>}</span>
      <span className="tb-mob-name">{name}</span>
      <span className="tb-mob-cr">{cr}</span>
      <span className="tb-mob-facts"><span><Sign id="shield" size={14}/>{ac}</span><span><Sign id="heart" size={14}/>{hp}</span></span>
      {(from || places) && <span className="tb-mob-more">
        {from && <span data-part="from"><Sign id="copy" size={13}/><span className="tb-mob-place-name">{from}</span></span>}
        {places?.slice(0, shownPlaces).map(place => <span key={place.id} data-part="place" data-live={place.live || undefined}><Sign id="map" size={13}/><Place place={place}/></span>)}
        {more > 0 && <span data-part="more">+{more}</span>}
        {places && !places.length && <span data-part="nowhere"><Sign id="map" size={13}/>{say.nowhere}</span>}
      </span>}
    </Button>
    {onCopy && <ToolButton className="tb-mob-copy" data-part="copy" sign={own ? "copy" : "wand"} signSize={18} hint={copy} label={say.about(copy, name)} onClick={onCopy}/>}
  </article>;
}

export function TypeFilter({ types, value, onChange, className, ...props }: {
  types: readonly { id: string; name: string; art: string }[]; value: string | null; onChange(id: string | null): void;
} & Extra) {
  const say = useTableLabels().mob;
  return <div {...props} className={classes("tb-mob-types", className)} role="group" aria-label={say.type}>
    <Button className="tb-mob-type" pressed={value === null} aria-label={say.anyType} data-hint={say.anyType} onClick={() => onChange(null)}>∗</Button>
    {types.map(({ id, name, art }) => <Button key={id} className="tb-mob-type" data-id={id} pressed={value === id} aria-label={name} data-hint={name}
      onClick={() => onChange(value === id ? null : id)}><Art art={art} size={30}/></Button>)}
  </div>;
}

export function CrFilter({ steps, value, onChange, ...props }: { steps: readonly string[]; value: number; onChange(index: number): void } & Extra) {
  const say = useTableLabels().mob;
  if (!steps.length) return null;
  const at = Math.max(0, Math.min(steps.length - 1, value));
  return <Slider {...props} label={say.upTo} value={at} min={0} max={steps.length - 1} show={say.notAbove(steps[at])} onChange={onChange}/>;
}

export function PlaceList({ places, onOpen, onRefresh, className, ...props }: {
  places: readonly PlaceView[]; onOpen(id: string): void; onRefresh(id: string): void;
} & Extra) {
  const say = useTableLabels().mob;
  return <div {...props} className={classes("tb-mob-places", className)} role="group" aria-label={say.places}>
    {!places.length && <p><Sign id="map" size={18}/>{say.nowhere}</p>}
    {places.map(place => <div key={place.id} data-id={place.id} data-live={place.live || undefined}>
      <Button className="tb-mob-place" aria-label={say.openPlace(place.name) + (place.live ? ", " + say.live : "")} data-hint={place.name} onClick={() => onOpen(place.id)}>
        <Sign id="map" size={19}/><Place place={place}/>
      </Button>
      {place.stale && <ToolButton data-part="refresh" sign="refresh" signSize={18} hint={say.stalePlace} label={say.about(say.stalePlace, place.name)} onClick={() => onRefresh(place.id)}/>}
    </div>)}
  </div>;
}
