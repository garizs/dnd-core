import { always, auto, reaction, stats } from "../skills/kit/index.js";
import { ref } from "./book.js";
import { forms } from "./bodies.js";
import { spellMatches, testAll } from "./conditions.js";
import { frame, unitSource } from "./frame.js";
import { materials } from "./items.js";
import { dropFocus } from "./life.js";
import { amount } from "./numbers.js";
import { isTime, pay, pickPrice, prices } from "./price.js";
import { Invalid, requireThat } from "./runtime.js";
import { pointDistance, widthOf } from "./sources.js";
import { area, candidates, choose } from "./targets.js";
import { activate, prepare } from "./use.js";
import { numeric } from "./value.js";
function snapshot(f, c) {
    const { r } = f, { by, spell, slot } = c;
    const e = { key: f.cast, at: "cast", actor: by, victim: f.target, casting: c };
    return { spell: ref(spell), part: c.part ?? 0, slot, ability: c.magic?.ability ?? r.actor(by).casting ?? "int",
        dc: numeric(r, stats.spellDc, by, e), hit: numeric(r, stats.spellAttack, by, e), choices: { ...c.choices } };
}
/** Входящее заклинание уже оплачено. Носитель получает его вместо обычного исхода. */
export function capture(f) {
    const e = f.signal, c = e?.casting;
    requireThat(e && c, "Нет заклинания для хранения");
    f.stored = snapshot(f, c);
    e.stopped = true;
    if (e.cast && f.r.actor(c.by).focus === e.cast)
        dropFocus(f.r, c.by);
}
function areaSteps(steps) {
    return !!steps?.some(d => d.do === "place" || d.do === "summon" ||
        d.do === "pick" && d.from.some(o => areaSteps(o.do)) ||
        d.do === "table" && d.rows.some(row => areaSteps(row.do)));
}
function eligible(f, at, filter) {
    if (at?.a === "either")
        return at.of.some(a => eligible(f, a, filter));
    if (filter.selfAllowed)
        return !at || (at.a === "role" || at.a === "creature") && candidates(f, at).includes(f.by);
    if (filter.single)
        return at?.a === "creature" && amount(f, at.count ?? 1) === 1;
    if (filter.area)
        return at?.a === "area" || at?.a === "around" || (!at || at.a === "point") &&
            (areaSteps(f.part?.do) || areaSteps(f.part?.anyway));
    return true;
}
function pickKey(d) { return "pick:" + ref(d.from[0].option); }
export function savedPick(f, d) {
    return f.release?.choices?.[pickKey(d)];
}
function parameters(f, saved, steps) {
    for (const d of steps ?? []) {
        if (d.do === "pick" && !d.by) {
            const ids = f.r.choose(f.by, f.part.name, d.from.map(o => ({ id: ref(o.option), name: o.option.name })));
            (saved.choices ??= {})[pickKey(d)] = ids;
            parameters(f, saved, d.from.find(o => ref(o.option) === ids[0]).do);
        }
        if (d.do === "form" && d.what !== "offered" && d.what.kind === "form" && d.what.from) {
            // Верхний предел зависит от ещё неизвестной цели. Проверим его при срабатывании.
            const options = forms(f, { ...d.what.from, maxCr: undefined }).map(t => ({ id: t.species, name: t.name }));
            saved.form = f.r.choose(f.by, d.what.name, options)[0];
        }
    }
}
/** Второе заклинание расходует свою ячейку и компоненты сейчас.
 * Целей и спасбросков ещё нет. Не добавляем второе действие и концентрацию. */
export function reserve(f, d) {
    const { r, by } = f, u = r.actor(by);
    const options = [];
    for (const key of new Set(r.records(u))) {
        const spell = r.book.of("spell", key);
        if (!spell || spell === f.spell || spell.use !== "fight")
            continue;
        const src = unitSource(r, u, spell);
        for (const [index, part] of spell.parts.entries()) {
            if (part.on || isTime(part.how, auto) || isTime(part.how, always) || isTime(part.how, reaction))
                continue;
            try {
                const a = prepare(r, src, index);
                const plans = r.probe(() => prices(a, { noTime: true }).filter(p => d.what.some(w => !("kind" in w) &&
                    spellMatches(f, spell, { ...w, single: undefined, area: undefined }, p.slot) &&
                    eligible({ ...a, slot: p.slot }, part.at, w))));
                if (plans.length)
                    options.push({ id: key + "/" + index,
                        name: spell.name + (spell.parts.length > 1 ? " · " + part.name : ""), action: a, plans });
            }
            catch (e) {
                if (!(e instanceof Invalid))
                    throw e;
            }
        }
    }
    requireThat(options.length, "Нет доступного заклинания для хранения");
    const [id] = r.choose(by, "Заклинание", options.map(({ id, name }) => ({ id, name })));
    const { action: a, plans } = options.find(v => v.id === id);
    const plan = pickPrice(a, plans);
    a.slot = plan.slot;
    for (const c of [...a.spell.choose ?? [], ...a.part.choose ?? []])
        choose(a, c);
    requireThat(testAll(a, a.part.needs), "Условие заклинания не выполнено");
    materials(a, [by]);
    pay(a, plan);
    r.observe("part", a.part, by);
    f.stored = snapshot(a, { ...a.casting, slot: plan.slot, part: a.index, choices: a.picks });
    parameters(a, f.stored, a.part.do);
}
// Клетку нарушителя занять нельзя. Длинной стороне препятствия тоже
// требуется свободное пространство. Ближние точки перебираются одинаково
// при первом исполнении, повторе и возвращении после паузы.
function vacant(a, p, place) {
    const { r, by } = a, geom = area(a, place.what.shape);
    const blocks = place.what.blocks?.includes("move");
    for (const n of [1, 2])
        for (let dy = -n; dy <= n; dy++)
            for (let dx = -n; dx <= n; dx++) {
                if (Math.max(Math.abs(dx), Math.abs(dy)) !== n)
                    continue;
                const q = { ...p, x: p.x + dx, y: p.y + dy };
                if (!r.map.walkable(q, by) || r.map.cover(p, q) === "total")
                    continue;
                if (!r.actors().some(u => !u.object && (pointDistance(r, u, q) < 5 ||
                    blocks && r.map.contains(geom, q, u.position, widthOf(u.size)))))
                    return q;
            }
}
/** При выпуске обращаемся к выбранной части той же книги. У знака центр
 * вложенного заклинания — нарушитель, у заклинания носителя цель выбирается заново. */
export function unleash(f, who, ids, d) {
    const { r } = f, saved = f.live.stored;
    const spell = r.book.of("spell", saved.spell), part = spell?.parts[saved.part];
    requireThat(spell && part, "Нет сохранённого заклинания");
    const a = frame(r, unitSource(r, r.actor(who), spell), part, saved.part);
    const id = ids?.[0], point = id ? r.actor(id).position : undefined;
    a.before = f;
    a.release = saved;
    a.noMaterials = a.noComponents = true;
    a.noConcentration = d.noConcentration;
    a.slot = saved.slot;
    a.aim.form = saved.form;
    a.picks = { ...saved.choices };
    a.casting = { spell, by: who, slot: a.slot, tweaks: [], spare: [], origin: point,
        magic: { id: f.key, ability: saved.ability, dc: saved.dc, hit: saved.hit } };
    if (id && point) {
        a.target = id;
        const at = part.at;
        if (at?.a === "creature" || at?.a === "either") {
            if (!candidates(a, at).includes(id))
                return;
            a.aim.targets = [id];
        }
        else if (at?.a === "point" && at.free) {
            const place = part.do?.find(d => d.do === "place");
            if (place) {
                const spot = vacant(a, point, place);
                if (!spot) {
                    r.notices.push({ kind: "tell", actor: id, gm: true, name: spell.name });
                    return;
                }
                a.aim.point = spot;
            }
            else {
                // Отдельные клетки призванной группы проверяет summon.
                a.part = { ...part, at: { ...at, free: undefined } };
                a.aim.point = point;
            }
        }
        else
            a.aim.point = point;
    }
    activate(a, { slot: saved.slot, spent: 0, costs: [] }, true);
}
