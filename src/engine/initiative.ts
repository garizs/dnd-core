import { planD20, resolveRoll } from "../plan.js";
import { insertByScore, sortInitiative } from "../order.js";
import { abilities, stats } from "../skills/kit/index.js";
import { edges, roll } from "./checks.js";
import { emit, fire } from "./events.js";
import { seed, type Signal } from "./frame.js";
import { requireThat, type Run } from "./runtime.js";
import { numeric } from "./value.js";
import { own, type Companion, type Id, type State } from "./world.js";

export type InitiativeRoll = {
  total: number; bonus?: number; faces?: number[]; mode?: "normal" | "advantage" | "disadvantage";
};

/** PHB 189. Инициатива — проверка Ловкости. Показываем режим и прибавку до
 * броска, а при сборе очереди слушатели получают уже выпавшие грани. */
function initial(r: Run, who: Id) {
  const check = roll("ability", stats.initiative, who, 0, { ability: abilities.dex });
  const event: Signal = { key: "", at: "initiative", actor: who, victim: who, check };
  // Карточку призванного ещё заполняет мастер: Ловкость неизвестна, считаем 10, как при равенстве в очереди.
  check.bonus = r.actor(who).scores.dex === undefined ? 0 : numeric(r, check.stat, who, event);
  edges(seed(r, who), event, check);
  const plan = planD20({ kind: "initiative", label: stats.initiative.name, bonus: check.bonus,
    advantage: check.adv, disadvantage: check.dis });
  return { check, event, plan };
}
export function initiativePlan(r: Run, who: Id) {
  const { check, plan } = initial(r, who);
  return { bonus: check.bonus, mode: plan.mode, ...(check.why?.length && { why: check.why }) };
}

/** Как призванный ходит в бою, решает давшая его запись: сам по броску, сразу за хозяином (TCE RU, с. 17, 108) или без своего хода. */
const callOf = (state: State, id: Id) => state.active.find((a): a is Companion => a.kind === "being" && a.bearer === id);
export function turnOf(state: State, id: Id): "own" | "afterMe" | "none" {
  const order = callOf(state, id)?.order;
  // PHB RU, с. 93. Зверь следопыта ходит на инициативе хозяина: отдельного места у него нет, стоит следом.
  return order === "myTurn" ? "afterMe" : order ?? "own";
}
/** Очередь, где каждый спутник стоит по своей записи. Остальные мест не меняют. */
export function besideMasters(state: State, order: readonly Id[]): Id[] {
  const master = (id: Id) => callOf(state, id)?.source;
  const after = (id: Id) => turnOf(state, id) === "afterMe" && order.includes(master(id) ?? "");
  const list = order.filter(id => turnOf(state, id) !== "none" && !after(id));
  // С конца: несколько спутников одного хозяина сохраняют порядок между собой.
  for (const id of order.filter(after).reverse()) list.splice(list.indexOf(master(id)!) + 1, 0, id);
  return list;
}
function settle(r: Run) {
  const c = r.state.clock, order = c.order.filter(id => r.has(id));
  c.order = besideMasters(r.state, order);
  for (const id of c.order) if (turnOf(r.state, id) === "afterMe") {
    const by = callOf(r.state, id)!.source;
    if (r.has(by)) r.actor(id).initiative = r.actor(by).initiative;
  }
}

/** Для ручной очереди без бросков мастер уже задал порядок. Значение без
 * известной кости не даёт повода перебросить натуральную единицу. */
export function openInitiative(r: Run, start: Id, rolls?: Record<Id, InitiativeRoll>): Id {
  const clock = r.state.clock;
  if (!rolls) {
    for (const id of clock.order.slice()) if (r.has(id)) fire(r, "initiative", id);
    settle(r);
    return start;
  }
  const ids = clock.order.slice();
  applyInitiative(r, ids, rolls);
  clock.order = sortInitiative(ids.filter(id => r.has(id)), totals(r, ids), id => tie(r, id));
  settle(r);
  return clock.order[0] ?? start;
}
function tie(r: Run, id: Id) {
  const u = r.actor(id);
  return { dex: u.scores.dex ?? 10, hero: !u.npc };
}
const totals = (r: Run, ids: Id[]) => Object.fromEntries(ids.filter(id => r.has(id)).map(id => [id, r.actor(id).initiative]));
export function enroll(r: Run, rolls: Record<Id, InitiativeRoll>, scores?: Record<Id, number>) {
  const c = r.state.clock;
  const ids = Object.keys(rolls);
  requireThat(ids.length && !ids.includes(c.current) && ids.every(id => r.has(id)), "Неверные участники очереди");
  applyInitiative(r, ids, rolls);
  const newcomers = ids.filter(id => r.has(id));
  const state = { order: c.order.filter(id => r.has(id)), round: c.round, scores: scores ?? totals(r, c.order) };
  c.order = insertByScore(state, newcomers, totals(r, newcomers), id => tie(r, id)).order;
  settle(r);
}
/** PHB 264. Призванные бросают один раз на всю группу и ходят своим ходом. */
export function joinInitiative(r: Run, ids: Id[]) {
  const who = ids.find(id => r.has(id));
  if (!who || r.preview) return;
  const { plan } = initial(r, who);
  const rolled = r.toss(who, plan.mode === "normal" ? 1 : 2, 20, "check", plan.label, undefined, undefined, plan);
  const given = { total: rolled.total, mode: plan.mode, ...(rolled.faces && { faces: [...rolled.faces] }) };
  enroll(r, Object.fromEntries(ids.filter(id => r.has(id)).map(id => [id, given])));
}
function applyInitiative(r: Run, ids: Id[], rolls: Record<Id, InitiativeRoll>) {
  const rows = ids.map(id => {
    const u = r.actor(id), given = own(rolls, id);
    const row = { id, total: given?.total ?? u.initiative };
    requireThat(Number.isSafeInteger(row.total), "Неверная инициатива");
    return { row, given, ...initial(r, id) };
  });
  for (const { row, given, check, event, plan } of rows) {
    if (!r.has(row.id)) continue;
    check.total = row.total;
    if (given?.bonus !== undefined) {
      requireThat(Number.isSafeInteger(given.bonus), "Неверная прибавка инициативы");
      check.bonus = given.bonus;
    }
    if (given?.faces?.length) {
      const mode = given.mode ?? (given.faces.length === 1 ? "normal" : plan.mode);
      const answer = resolveRoll(planD20({ kind: "initiative", label: plan.label, bonus: check.bonus, mode }),
        { by: "table", faces: given.faces });
      requireThat(answer.ok && answer.result.natural, "Неверные кости инициативы");
      check.faces = given.faces.slice();
      check.die = answer.result.natural;
      check.bonus = row.total - check.die;
    } else if (given?.bonus !== undefined && row.total - check.bonus >= 1 && row.total - check.bonus <= 20) {
      check.die = row.total - check.bonus;
    } else check.bonus = row.total;
    event.key = r.event();
    emit(r, event);
    // PHB 189. При известном результате это также проверка Ловкости.
    // Вручную выставленный порядок без броска не проходит эту ветку.
    fire(r,"checkRolled",row.id,row.id,{ check });
    row.total = check.die || check.fixed ? check.total : check.bonus;
    if (r.has(row.id)) r.actor(row.id).initiative = row.total;
  }
}
