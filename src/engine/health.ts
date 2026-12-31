// Предварительный показ ручной правки в редакторе. Число уже прошло
// защиту, контекст боя и ответы на урон получает только сервер.
import { arena } from "./arena.js";
import { resolve } from "./battle.js";
import { Book } from "./book.js";
import { applyChanges } from "./changes.js";
import { actor } from "./world.js";

export function healthPreview(hp: { current: number; temp: number; max: number }, kind: "temp" | "heal" | "damage", n: number) {
  const me = actor("self", { hp: hp.current, maxHp: hp.max, temp: hp.temp });
  const w = arena(new Book([]), [me]);
  const result = resolve(w, { type: "manual", actor: me.id, change: { op: kind, n } });
  if (result.kind !== "done") return;
  const next = applyChanges(w.state, result.changes).actors[me.id]!;
  return { current: next.hp, max: next.maxHp, temp: next.temp };
}
