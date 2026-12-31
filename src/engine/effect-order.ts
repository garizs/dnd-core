import type { Book } from "./book.js";
import type { Id, State } from "./world.js";
import type { Event } from "../skills/kit/index.js";

export interface EffectGroup { at: "turnStart" | "turnEnd"; act: "tick" | "retry" | "end"; uids: Id[] }
/** В очереди те же ключи и тот же порядок, что у живых частей. Клиент получает только видимые. */
export function effectGroups(book: Book, state: State, id: Id): EffectGroup[] {
  const result: EffectGroup[] = [];
  function add(key: Id, at: EffectGroup["at"], act: EffectGroup["act"]) {
    let group = result.find(x => x.at === at && x.act === act);
    if (!group) result.push(group = { at, act, uids: [] });
    if (!group.uids.includes(key)) group.uids.push(key);
  }
  for (const a of state.active) {
    if (a.retry && a.bearer === id) add(a.key, a.retry.edge === "end" ? "turnEnd" : "turnStart", "retry");
    for (const t of a.expiry) if (t.owner === id && t.edge && t.timer === undefined)
      add(a.key, t.edge === "start" ? "turnStart" : "turnEnd", "end");
    const effect = book.of("effect", a.ref);
    for (const part of effect?.parts ?? []) {
      const hooks: readonly Event[] = !part.on ? [] : Array.isArray(part.on) ? part.on : [part.on as Event];
      for (const hook of hooks) {
        if (hook.at !== "turnStart" && hook.at !== "turnEnd") continue;
        const owner = hook.by.id === "source" || hook.by.id === "me" ? a.source : a.bearer;
        if (owner === id) add(a.key, hook.at, "tick");
      }
    }
  }
  return result.filter(group => group.uids.length > 1);
}
