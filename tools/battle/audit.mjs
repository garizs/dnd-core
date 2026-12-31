// Свидетельства проверяются независимо от генератора и обработчиков цены.
import assert from "node:assert/strict";
import { applyChanges, copy, kit, resolve, rollDice, Run, validAnswer, value } from "./core.mjs";

export function invariant(state, w) {
  const { actors, active, clock } = state;
  const preview = w && new Run({ ...w, state }, {}, true);
  assert.equal(clock.order.length, new Set(clock.order).size, "Повтор участника в очереди");
  // Когда выбыли все или бой окончен, ходить некому.
  for (const id of [...clock.current ? [clock.current] : [], ...clock.order]) assert.ok(actors[id], "Нет участника очереди " + id);
  assert.equal(new Set(active.map(a => a.key)).size, active.length, "Повтор ключа наложения");
  for (const a of active) {
    assert.ok(actors[a.source], "Нет источника " + a.ref);
    assert.ok(actors[a.bearer] || Object.values(actors).some(u => u.items.some(i => i.id === a.bearer)), "Нет носителя " + a.ref);
    if (a.focus) assert.equal(actors[a.source].focus, a.focus, "Разорванная концентрация " + a.ref);
  }
  for (const u of Object.values(actors)) {
    const max = preview ? value(preview, kit.stats.maxHp, u.id).value : u.maxHp;
    assert.ok(max != null && u.hp >= 0 && u.hp <= max && u.temp >= 0, "Хиты " + u.id);
    for (const n of [u.failed, u.success]) assert.ok(Number.isInteger(n) && n >= 0 && n <= 3, "Спасброски от смерти " + u.id);
    // Созданная ячейка может превышать обычный максимум до отдыха.
    if (u.pact) assert.ok(Number.isSafeInteger(u.pact.left) && u.pact.left >= 0 && u.pact.left <= u.pact.max, "Ячейки договора");
    for (const [key, n] of Object.entries(u.slots)) assert.ok(Number.isSafeInteger(n) && n >= 0, "Ячейки " + key);
    for (const [key, v] of Object.entries(u.stock)) assert.ok(v.used >= 0 && v.used <= v.max, "Запас " + key);
    for (const n of [u.turn.action, u.turn.bonus, u.turn.reaction, u.turn.moved, u.turn.attacks, u.turn.legendary])
      assert.ok(Number.isSafeInteger(n) && n >= 0, "Цена хода " + u.id);
    for (const item of u.items) assert.ok(Number.isFinite(item.count) && item.count > 0, "Количество предметов " + item.id);
    if (u.summonedBy) assert.ok(actors[u.summonedBy], "Нет хозяина " + u.id);
  }
}

export function auditUndo(before, result, after) {
  assert.deepEqual(applyChanges(after, copy(result.changes), true), before, "Отмена изменила снимок");
}
export function auditTerm(binding, expected) {
  assert.ok(binding && binding.expiry.some(e => Object.entries(expected).every(([k, v]) => e[k] === v)), "Срок наложения");
}
// Объединяем записи одного плательщика. Например, списание ячейки за приём и
// самостоятельная реакция оплачиваются разными участниками одного действия.
export function auditPrice(before, after, expected) {
  const ledger = new Map();
  for (const debit of expected) {
    const { kind, payer, key, level } = debit;
    const id = JSON.stringify([payer, kind, key ?? debit.ref, level, !!debit.pact]);
    const row = ledger.get(id) ?? { ...debit, count: 0 };
    row.count += debit.count;
    ledger.set(id, row);
  }
  for (const d of ledger.values()) {
    const a = before.actors[d.payer], b = after.actors[d.payer];
    const amount = d.count;
    assert.ok(a && b, "Нет плательщика");
    let diff;
    switch (d.kind) {
      case "action": case "bonus": case "reaction": case "legendary":
        diff = a.turn[d.kind] - b.turn[d.kind]; break;
      case "interaction": diff = Number(!!b.turn.interaction) - Number(!!a.turn.interaction); break;
      case "attack":
        if (a.turn.attacks) diff = a.turn.attacks - b.turn.attacks;
        else {
          assert.equal(a.turn.action - b.turn.action, 1, "Цена начала серии атак");
          diff = (d.attacks ?? 1) - b.turn.attacks;
        }
        break;
      case "slot": diff = d.pact ? a.pact.left - b.pact.left : a.slots[d.level] - b.slots[d.level]; break;
      case "pool": diff = (b.stock[d.key]?.used ?? 0) - (a.stock[d.key]?.used ?? d.resource?.used ?? 0); break;
      case "item": diff = (a.items.find(i => i.id === d.key)?.count ?? 0) - (b.items.find(i => i.id === d.key)?.count ?? 0); break;
      case "hp": diff = a.hp - b.hp; break;
      case "feet": diff = b.turn.moved - a.turn.moved; break;
      case "hitDice": diff = a.diceLeft - b.diceLeft; break;
      case "exhaustion": diff = (b.exhaustion ?? 0) - (a.exhaustion ?? 0); break;
      case "effect": diff = +(!after.active.some(e => e.key === d.key) && before.active.some(e => e.key === d.key)); break;
      default: assert.fail("Цена неизвестного вида " + d.kind);
    }
    assert.equal(diff, amount, "Цена " + d.kind + " " + (d.key ?? "") + " у " + d.payer);
  }
}
export function auditSecrets(preview, enemy) {
  for (const k of Object.keys(preview))
    assert.ok(["targets", "legal", "reason", "costs", "dis", "why", "extra"].includes(k), "Раскрыто " + k);
  for (const t of preview.targets ?? []) {
    if (!enemy.includes(t.id)) continue;
    // Знак на своей к20 и его причину игрок видит: они посчитаны по открытому ему миру.
    for (const k of Object.keys(t)) if (!["id", "adv", "dis", "why"].includes(k)) assert.ok(t[k] == null, "Раскрыто " + k);
  }
  for (const cost of preview.costs ?? []) {
    for (const k of Object.keys(cost))
      assert.ok(["kind", "count", "ref", "name", "level", "payer", "pact"].includes(k), "Раскрыто " + k);
    if (enemy.includes(cost.payer)) assert.ok(!cost.ref && !cost.name, "Чужой запас");
  }
}

function serializable(v, path = "") {
  if (typeof v === "number") assert.ok(Number.isFinite(v), "Неконечное число " + path);
  else if (v && typeof v === "object")
    for (const [k, sub] of Object.entries(v)) serializable(sub, path + "." + k);
}

// Никогда не принимаем вопрос второй раз. Отвергнутый ввод проверяется на том же
// состоянии с его фактическим префиксом, затем подаётся правильный ответ.
export function play(w, command, decide, { replay = true, badInput = false, limit = 96, trace:collect = true } = {}) {
  const before = copy(w.state), answers = {}, path = [], trace = [];
  const world = !collect ? w : { ...w, trace(kind, record, actor) { trace.push({ kind, record, actor }); } };
  for (let n = 0; n <= limit; ++n) {
    trace.length = 0;
    const result = resolve(world, command, answers);
    assert.deepEqual(w.state, before, "Неявное изменение состояния");
    if (replay) {
      const retry = resolve({ ...w, state: copy(before) }, copy(command), copy(answers));
      assert.deepEqual(retry, result, "Изменился ответ после загрузки");
    }
    if (result.kind === "invalid") return { ...result, path, answers, before, command, trace: [] };
    if (result.kind === "done") {
      serializable(result);
      const after = applyChanges(before, result.changes);
      auditUndo(before, result, after);
      invariant(after, w);
      return { ...result, before, after, path, answers, trace, command };
    }
    assert.ok(result.questions.length, "Пустая пауза");
    for (const q of result.questions) {
      assert.ok(!Object.hasOwn(answers, q.key), "Повтор вопроса " + q.key);
      if (q.kind === "roll") assert.ok(q.count > 0 && q.sides > 1, "Неверная кость");
      if (q.options) assert.ok(q.options.length && (q.repeat || q.options.length >= q.min), "Пустой выбор");
      const answer = decide(q, path, result.questions);
      assert.ok(validAnswer(q, answer), "Ответ генератора " + q.kind);
      if (badInput && q.kind === "reaction" && answer.length) {
        // Та же команда и та же предыстория, но игрок отказался от реакции.
        const no = resolve(w, command, { ...answers, [q.key]: [] });
        assert.ok(no.kind === "done" || no.kind === "ask", "Отказ от реакции отклонён");
        assert.deepEqual(w.state, before, "Списано при отказе от реакции");
      }
      if (badInput && path.length === 0) {
        const bad = q.kind === "roll" ? rollDice(q).map(({ d }) => d + 1) : q.kind === "number" ? q.max + 1 : ["#bad"];
        const fail = resolve(w, command, { [q.key]: bad });
        assert.equal(fail.kind, "invalid", "Запрещённый ответ");
        assert.deepEqual(w.state, before, "Плата за отклонённый ответ");
      }
      answers[q.key] = answer;
      path.push(q);
    }
  }
  assert.fail("Нет завершения за " + limit + " пауз");
}

// Исключаем доступное время на снимке. Для действия с такой фиксированной
// ценой должен прийти отказ ещё до вопросов, без изменения мира.
export function blockedPrice(w, command, costs) {
  const exhausted = copy(w.state);
  let tested = false;
  for (const c of costs) {
    if (!c.count || !["action","attack","bonus","reaction","slot","item"].includes(c.kind)) continue;
    const u = exhausted.actors[c.payer];
    if (!u) continue;
    if (c.kind === "slot") {
      if (command.slot === undefined) continue;
      u.slots[command.slot] = 0;
      if (u.pact?.level === command.slot) u.pact.left = 0;
    } else if (c.kind === "item") {
      if (!command.item) continue;
      u.items = u.items.filter(i => i.id !== command.item);
    } else if (c.kind === "attack") u.turn.action = u.turn.attacks = 0;
    else u.turn[c.kind] = 0;
    tested = true;
  }
  if (!tested) return false;
  const snapshot = copy(exhausted);
  const refused = resolve({ ...w, state: exhausted }, command);
  assert.deepEqual(exhausted, snapshot, "Состояние изменилось при исчерпанной цене");
  assert.notEqual(refused.kind, "done", "Команда выполнена при исчерпанной цене");
  return refused.kind === "invalid";
}

export function refusal(w, command) {
  // Несуществующий действующий проверяет границу даже для бесплатных частей.
  const state = copy(w.state);
  const result = resolve(w, { ...command, actor: "#absent" });
  assert.equal(result.kind, "invalid", "Разрешён отсутствующий участник");
  assert.deepEqual(w.state, state, "Плата за отказ");
}
