// Числа отдыха, общие для листа и стола. PHB RU, с. 186: короткий от часа, долгий от восьми, долгий раз в сутки.
// Кости бросают лист и стол, здесь только счёт и пределы.
import { recoveryRule, sleepTraits } from "./data/restActs.js";
import { calmed, recharged, type CreatureSpent } from "./creatureTurn.js";
import { afterRest, type Counter, type Rest } from "./resources.js";

export const restMinutes: Record<Rest, number> = { short: 60, long: 480 };
export const dayMinutes = 24 * 60;
// PHB RU, с. 189. Часы стола идут раундами, часы листа — секундами.
const roundSeconds = 6;

export function restSchedule(traits: readonly { id: string }[], kind: Rest): { minutes: number; sleep: number } {
  if (kind === "short") return { minutes: restMinutes.short, sleep: 0 };
  let result = { minutes: restMinutes.long, sleep: 6 * 60 }; // PHB, с. 186
  for (const { id } of traits) {
    const rule = Object.hasOwn(sleepTraits, id) ? sleepTraits[id] : undefined;
    if (rule && (rule.minutes < result.minutes || (rule.minutes === result.minutes && rule.sleep < result.sleep))) result = { ...rule };
  }
  return result;
}

export const longRestWaitSeconds = (last: number | undefined, now: number, minutes: number) =>
  last === undefined ? 0 : Math.max(0, last + (dayMinutes - minutes) * 60 - now);

/** PHB, с. 68, 115. Предел зависит от уровня именно того класса, который даёт восстановление. */
export const recoveredSlot = 5;
export const slotsCost = (slots: readonly number[]) => slots.reduce((sum, n, i) => sum + n * (i + 1), 0);
export const recoveryLimit = (level: number) => Math.ceil(level / 2);
export function recoveryFor(id: string, classes: readonly { classId: string; level: number }[]): number | undefined {
  const from = recoveryRule(id)?.slotsOf;
  return from ? recoveryLimit(classes.find(c => c.classId === from)?.level ?? 0) : undefined;
}

/** The roll and the actual HP change differ at zero and at the body's HP cap.
 * An ally's Song of Rest adds healing after applying the Hit Die minimum. */
export function hitDieRoll(face: number, con: number, song = 0): { raw: number; total: number; healing: number } {
  const raw = face + con;
  return { raw, total: raw + song, healing: Math.max(0, raw) + song };
}

/** Минуты до нового долгого отдыха, 0 — можно. last — раунд, в котором закончился прошлый, now — нынешний.
 *  Считается от конца прошлого до конца нового: в сутки попадает один. */
export function longRestWait(last: number | undefined, now: number): number {
  if (last === undefined) return 0;
  return Math.ceil(longRestWaitSeconds(last * roundSeconds, now * roundSeconds, restMinutes.long) / 60);
}

export interface RestBody {
  level: number;
  hp: { current: number; max: number; temp: number };
  slots: { max: number[]; used: number[] };
  pact: { max: number; used: number } | null;
  resources: readonly (Counter & { id: string; reset: Rest; recovery?: number })[];
  exhaustion: number;
}
type Row = RestBody["resources"][number];

/** Сколько потраченного запаса возвращает короткий отдых сверх обычного. */
function shortReturn({ id, max, used, unlimited }: Row, level: number): number {
  const rule = recoveryRule(id)?.partial;
  if (!rule || unlimited || (rule.full && (max < rule.full || level < rule.full)) || (rule.empty && used < max)) return 0;
  return Math.min(used, rule.short);
}

/** Уточнения к обычному сбросу. На столе долгий отдых завершает игровой день.
 * Дома игрок подтверждает смену дня отдельно. Если уточнения нет, остаётся итог afterRest. */
export function restUsage(row: Row, level: number, kind: Rest, home?: { meditation: number }): number | undefined {
  const rule = recoveryRule(row.id);
  if (!rule || row.unlimited) return;
  if (home && (rule.perDay || (rule.meditation && home.meditation < rule.meditation))) return row.used;
  const kept = rule.partial?.long;
  if (kind === "long" && kept !== undefined) return Math.max(0, row.max - kept);
  if (kind === "short" && row.reset === "long") {
    const back = shortReturn(row, level);
    if (back) return row.used - back;
  }
}

/** Что отдых даёт сам, без выбора игрока. healed — лечение брошенных костей. */
export function baseRest(body: RestBody, kind: Rest, healed = 0): RestBody {
  const { hp, slots, pact, resources, exhaustion, level } = body, long = kind === "long";
  const next = afterRest({ used: Object.fromEntries(resources.map(r => [r.id, r.used])), hitDiceUsed: {}, slotsUsed: slots.used, pactUsed: pact?.used ?? 0, exhaustion },
    { level, resources, hitDice: [] }, kind);
  const left = (r: Row) => restUsage(r, level, kind) ?? next.used[r.id] ?? 0;
  return {
    ...body,
    // Кость хитов тратит только тот, у кого есть хотя бы один хит. Временные хиты живут до долгого отдыха (PHB RU, с. 198).
    hp: long ? { current: hp.max, max: hp.max, temp: 0 } : { ...hp, current: hp.current && Math.min(hp.max, hp.current + healed) },
    slots: { max: slots.max, used: next.slotsUsed }, pact: pact && { ...pact, used: next.pactUsed },
    resources: resources.map(r => ({ ...r, used: left(r) })), exhaustion: next.exhaustion,
  };
}

/** Чем итог лучше возможного. undefined — в пределах. healed — сколько могли дать брошенные кости.
 *  Итог хуже прежнего ошибкой не считается: игрок вправе снять предмет или не взять своё. */
export function restExcess(before: RestBody, after: RestBody, kind: Rest, healed: number): "hp" | "slots" | "resources" | "exhaustion" | undefined {
  const { hp, level } = before, long = kind === "long";
  if (after.hp.temp > hp.temp || after.hp.current > (long ? after.hp.max : hp.current && hp.current + healed)) return "hp";
  if (after.exhaustion < before.exhaustion - (long ? 1 : 0)) return "exhaustion";
  // При отдыхе нельзя выдать себе больший предел на следующий раз или стереть его.
  // У старых сохранений без предела остаётся прежняя верхняя граница по общему уровню.
  const limits = new Map(after.resources.map(r => [r.id, r.recovery]));
  if (before.resources.some(r => r.recovery !== undefined && limits.get(r.id) !== r.recovery)) return "slots";
  if (long) return;
  const back = before.slots.used.map((used, i) => Math.max(0, used - (after.slots.used[i] ?? 0)));
  const old = new Map(before.resources.map(r => [r.id, r]));
  if (back.some(Boolean)) {
    const levels = slotsCost(back), cap = recoveryLimit(level);
    const paid = after.resources.some(r => {
      const was = old.get(r.id);
      return recoveryRule(r.id)?.slotsOf && was?.used === 0 && r.used > 0 &&
        levels <= Math.min(cap, was.recovery ?? r.recovery ?? cap);
    });
    if (!paid || back.slice(recoveredSlot).some(Boolean)) return "slots";
  }
  for (const r of after.resources) {
    const was = old.get(r.id);
    if (was && was.reset === "long" && !was.unlimited && r.used < was.used - shortReturn(was, level)) return "resources";
  }
  return;
}

/** Перезарядка возвращается после любого отдыха, «в день» — после долгого, начатая мультиатака кончилась. SRD 5.1, Limited Usage.
 *  undefined — у моба снова всё. */
export function creatureRest(spent: CreatureSpent | undefined, kind: Rest): CreatureSpent | undefined {
  const { perDay, ...rest } = calmed(recharged(spent, spent?.recharging ?? []));
  const left: CreatureSpent = kind === "long" || !perDay ? rest : { ...rest, perDay };
  return Object.keys(left).length ? left : undefined;
}
