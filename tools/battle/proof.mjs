import assert from "node:assert/strict";
import { blockedPrice, auditPrice, auditSecrets, auditTerm } from "./audit.mjs";
import { attackCount, copy, forecast, kit, load, openWorld, redact, ref, Run } from "./core.mjs";
import { compareRolls } from "./numbers.mjs";

const { attackFace, hitChance } = await load("dice");
// Независимо от planChance усредняем обычный шанс к20 при каждом
// возможном значении прибавки. Проверяем и штраф, и случай разных костей.
function chanceWithDice(terms, t, mode, attack, critFrom) {
  let weights = new Map([[t.bonus, 1]]);
  for (const { d, negative, min = 1 } of terms) {
    const sums = new Map();
    for (const [prior, p] of weights) for (let i = 1; i <= d; ++i) {
      const n = prior + Math.max(i, min) * (negative ? -1 : 1);
      sums.set(n, (sums.get(n) ?? 0) + p / d);
    }
    weights = sums;
  }
  let success = 0;
  for (const [bonus, p] of weights) success += p * hitChance(bonus, t.dc, mode, attack, critFrom);
  return success;
}
function verifyChecks(preview, result, cmd) {
  let checked = 0;
  const { notices, trace } = result;
  const parts = trace.filter(t => t.kind === "part");
  // Прогноз даётся до реакции. Когда трата совершена после вмешательства,
  // повтор с запретом реакции проверяет красную черту отдельно.
  if (parts.length !== 1 || trace.some(t => t.kind === "event")) return checked;
  const used = new Set();
  for (const t of preview.targets) {
    if (t.chance === null) continue;
    // Мастер уже при наложении ответил, что цель слов не понимает: броска не было.
    if (notices.some(n => n.kind === "tell" && n.to === t.id && n.name === "Цель не подходит")) continue;
    // Проверку характеристики бросает исполнитель, в том числе при помощи
    // другому участнику. Получатель помощи остаётся целью прогноза.
    const checker = parts[0].record.check?.check === "ability" ? cmd.by ?? cmd.actor : undefined;
    const c = notices.find(n => !used.has(n) && n.to === (checker ?? t.id) &&
      (!checker || n.actor === checker && n.kind === "check") &&
      (n.kind === "hit" || n.kind === "miss" || n.kind === "save" || n.kind === "check"));
    assert.ok(c, "Нет исхода из прогноза для " + t.id);
    used.add(c);
    const save = c.kind === "save";
    const attack = c.kind === "hit" || c.kind === "miss";
    if (!c.faces?.length) {
      assert.equal(t.chance, Number(save ? !c.pass : c.pass), "Автоматический исход");
    } else {
      const q = result.path.find(q => !used.has(q) && q.kind === "roll" && q.who === c.actor &&
        q.purpose === (attack ? "attack" : c.kind) && q.plan);
      assert.ok(q, "Нет вопроса о броске для " + t.id);
      used.add(q);
      assert.deepEqual(result.answers[q.key], c.faces, "Грани проверки");
      const mode = t.adv ? "advantage" : t.dis ? "disadvantage" : "normal";
      assert.equal(q.plan.mode, mode, "Преимущество в прогнозе");
      const base = c.faces.slice(0, q.count);
      const die = mode === "advantage" ? Math.max(...base) : Math.min(...base);
      const terms = q.plan.groups.flatMap(g => g.dice).slice(q.count);
      const extra = terms.reduce((sum, term, i) =>
        sum + Math.max(term.min ?? 1, c.faces[q.count + i]) * (term.negative ? -1 : 1), 0);
      assert.equal(c.total, die + t.bonus + extra, "Прибавка в прогнозе");
      const expected = attack ? attackFace(die, c.total, t.dc, q.plan.critFrom).hit : c.total >= t.dc;
      assert.equal(c.pass, expected, "Исход проверки");
      const chance = chanceWithDice(terms, t, mode, attack, q.plan.critFrom);
      assert.ok(Math.abs(t.chance - (save ? 1 - chance : chance)) < 1e-10, "Вероятность");
    }
    ++checked;
  }
  return checked;
}
function terms(result) {
  let n = 0;
  const { before, after, trace } = result;
  for (const a of after.active) {
    if (a.kind === "spell" || before.active.some(e => e.key === a.key)) continue;
    const steps = trace.filter(t => t.kind === "step" && t.record.what?.kind && ref(t.record.what) === a.ref);
    if (steps.length !== 1) continue;
    const d = steps[0].record.lasts;
    if (d?.t === "turn") {
      const owner = d.of === kit.me ? (steps[0].record.source || a.origin?.startsWith("being:") ? steps[0].actor : a.source) : d.of === kit.target && !steps[0].record.to ? a.bearer : undefined;
      auditTerm(a, { edge: d.edge, fromTurn: a.created + d.skip, ...(owner ? { owner } : {}) });
      ++n;
    }
    if (d?.t === "rest" || d?.t === "dawn") {
      auditTerm(a, { rest: d.kind ?? d.t });
      ++n;
    }
  }
  return n;
}

function verifyPrice(w, result, expected) {
  const { before, after, trace, notices } = result;
  const payments = trace.filter(t => t.kind === "debit").map(t => t.record);
  // Компоненты оплачиваются при выборе предмета до общей цены. Сверяем
  // отдельную запись с исчезнувшим количеством из описи плательщика.
  const spent = new Map();
  const charged = notices.filter(n => {
    if (n.kind !== "cost") return false;
    const a = before.actors[n.actor], b = after.actors[n.actor];
    const materials = a?.items.filter(i => i.name === n.name && i.materials?.length);
    if (!materials?.length) return true;
    const key = JSON.stringify([n.actor,n.name]);
    const total = spent.get(key) ?? { amount:0, delta:0 };
    if (!spent.has(key)) for (const item of materials)
      total.delta += item.count - (b?.items.find(i => i.id === item.id)?.count ?? 0);
    total.amount += n.amount;
    spent.set(key,total);
    return false;
  });
  for (const { amount, delta } of spent.values()) assert.equal(delta,amount,"Материальный компонент");
  assert.equal(charged.length, payments.length, "Количество списаний");
  payments.forEach((d, i) => {
    assert.equal(charged[i].actor, d.payer, "Плательщик");
    assert.equal(charged[i].amount, d.count, "Количество");
  });
  const tally = trace.filter(t => t.kind === "part");
  if (expected && tally.length === 1) {
    const compact = rows => rows.map(({kind, count, level, payer, pact, ref}) => [kind, count, level, payer, !!pact, ref]);
    assert.deepEqual(compact(payments), compact(expected), "Цена в прогнозе");
  }
  const steps = trace.filter(t => ["gain","lose"].includes(t.kind));
  const fixed = payments.filter(d => {
    if (!before.actors[d.payer] || !after.actors[d.payer]) return false;
    // Две атаки одной командой: счётчик одной атаки успевает и потратиться, и вернуться.
    if (d.kind === "pool" && ["attack", "action"].includes(d.resource?.renew)) return false;
    // Ход мог смениться и от гибели того, кто ходил.
    if (before.clock.turn !== after.clock.turn && d.kind === "pool" && ["turn", "round"].includes(d.resource?.renew)) return false;
    // Ответ внутри серии платит её же ударами: серия началась и кончилась одной командой.
    if (d.kind === "attack" && result.path.some(q => q.kind === "reaction" && result.answers[q.key]?.length)) return false;
    if (result.command.type === "next" && (d.payer === after.clock.current ||
      d.kind === "pool" && ["turn", "attack", "action", "round"].includes(d.resource?.renew))) return false;
    return !steps.some(t => t.actor === d.payer &&
      (t.record.what?.kind === "pool" ? ref(t.record.what.sharedWith ?? t.record.what) === (d.key ?? d.ref) : t.record.what === d.kind));
  });
  auditPrice(before, after, fixed.map(d => d.kind === "attack" ? { ...d,
    attacks: attackCount({ r:new Run(w) }, d.payer) } : d));
  return fixed.length;
}

export function inspect(w, result, entry) {
  const { command, before, notices, path } = result;
  const world = { ...w, state: copy(before) };
  const by = command.by ?? command.actor, own = [by];
  const visible = Object.keys(before.actors), others = visible.filter(id => id !== by);
  let checks = 0, refusal = 0, expected;
  if (command.type === "attack" || command.type === "use") {
    // Исключённые существа и непосредственные цели выбираются раздельно.
    const selected = path.filter(q => q.kind === "target" && q.who === by);
    const spared = selected.find(q => q.min === 0);
    const targeted = selected.find(q => q.min > 0);
    const cmd = { ...command,
      ...(spared && !command.spare ? { spare:result.answers[spared.key] } : {}),
      ...(targeted && !command.targets ? { targets:result.answers[targeted.key] } : {}) };
    const known = forecast(world, cmd);
    assert.ok(known.legal, "Законное действие отклонено прогнозом " + known.reason);
    if (!path.some(q => q.kind === "choose" && q.options.some(o => o.costs))) {
      refusal = Number(blockedPrice(world, cmd, known.costs));
    }
    const open = forecast(openWorld(world, own, visible), cmd);
    auditSecrets(open, others);
    checks = verifyChecks(known, result, cmd);
    const picked = path.find(q => q.kind === "choose" && q.options.every(o => o.costs));
    const preparation = result.trace.some(t=>t.kind==="part" && t.record.ready==="prepare");
    if (preparation) {
      // В списке подготовленных ударов указана их обычная цена. Заранее
      // оплачивают действие подготовки и ячейку выбранного заклинания.
      const held = result.after.active.find(a=>a.ready && a.bearer===by && !before.active.some(b=>b.key===a.key));
      assert.ok(held, "Нет подготовленного действия");
      const spell = forecast(world,held.ready.command);
      expected = [...known.costs,...spell.costs.filter(t=>t.kind==="slot")];
    } else expected = picked ? picked.options.find(o => o.id === result.answers[picked.key][0])?.costs : known.costs;
  }
  for (const n of redact(notices, own, visible)) {
    assert.ok(!n.gm, "Закрытая подсказка");
    if (own.includes(n.actor)) {
      if (n.kind === "roll") {
        const issued = path.some(q => q.kind === "roll" && q.who === n.actor &&
          q.title === n.name && JSON.stringify(q.plan) === JSON.stringify(n.plan));
        assert.ok(issued, "Чужой план у своего броска");
      }
      if (n.kind === "apply" || n.kind === "remove") {
        // Одинаковые наложения бывают от разных фигур: один сбит с ног и сам, и ударом.
        const bound = [...before.active, ...result.after.active].filter(e => e.ref === n.source && e.bearer === n.to);
        // Навешенное и снятое в пределах одной команды не видно ни до неё, ни после.
        const brief = ["apply", "remove"].every(kind => notices.some(x => x.kind === kind && x.source === n.source && x.to === n.to && x.actor === n.actor));
        if (bound.length && !brief) assert.ok(bound.some(e => own.includes(e.source)), "Закрытое наложение");
      }
      if (["damage", "heal"].includes(n.kind) && others.includes(n.to)) assert.ok(n.amount == null, "Чужая величина");
    } else {
      assert.ok(!n.faces && n.total == null && !n.source && !n.name, "Чужой бросок или наложение");
      if (!own.includes(n.to)) assert.ok(n.amount == null, "Чужое количество");
    }
  }
  const prices = verifyPrice(world, result, expected);
  assert.deepEqual(world.state, before, "Прогноз изменил мир");
  return { prices, refusal, checks, terms: terms(result), rolls: compareRolls(result, entry) };
}
