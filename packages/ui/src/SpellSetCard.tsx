import { Art } from "./Art.js";
import { Button, IconButton } from "./Button.js";
import { Balance } from "./Cost.js";
import { useLabels } from "./labels.js";
import type { SpellSetView } from "./play.js";
import { SystemSymbol } from "./SystemSymbol.js";

/** A ready list of prepared spells. What does not fit now stays in the set and is shown grey. */
export function SpellSetCard({ set, use, onTap, onEdit }: {
  set: SpellSetView;
  /** At a rest a tap prepares the set, otherwise it opens it. */
  use: "prepare" | "open"; onTap(): void; onEdit?(): void;
}) {
  const say = useLabels(), { name, goal, on, limit, spells } = set;
  const count = (state: SpellSetView["spells"][number]["state"]) => spells.filter(s => s.state === state).length;
  const ready = count("ready"), over = count("over"), missing = count("missing");
  const lacks = [over > 0 && say.overLimit(over), missing > 0 && say.lostSpells(missing)].filter(Boolean).join(" · ");
  return <article className="ui-set" data-set={set.key} data-on={on || undefined}>
    <Button className="ui-set-main" pressed={use === "prepare" ? !!on : undefined} aria-label={use === "prepare" ? say.prepareSet(name) : say.openSet(name)}
      aria-description={[on && say.chosen, goal, ready + "/" + limit, lacks, spells.map(s => s.name).join(", ")].filter(Boolean).join(". ")} onClick={onTap}>
      <span className="ui-set-name"><b>{name}</b>{on && <SystemSymbol id="system:check" size={18}/>}<Balance left={ready} max={limit}/></span>
      {goal && <small>{goal}</small>}
      <span className="ui-set-arts">{spells.map((spell, i) => <span key={i} data-state={spell.state} title={spell.name}><Art art={spell.art} size={32}/></span>)}</span>
      {lacks && <em>{lacks}</em>}
    </Button>
    {onEdit && <IconButton className="ui-set-edit" label={say.editSet(name)} onClick={onEdit}><SystemSymbol id="system:edit" size={18}/></IconButton>}
  </article>;
}
