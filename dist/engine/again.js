import { acts, always, auto, reaction, roles } from "../skills/kit/index.js";
import { ref, same } from "./book.js";
import { spellMatches, testAll } from "./conditions.js";
import { frame, picks, role, selected, unitSource } from "./frame.js";
import { lacksComponent } from "./items.js";
import { triggers } from "./events.js";
import { amount } from "./numbers.js";
import { isTime, outsideOnly, pickPrice, prices, seriesLeft } from "./price.js";
import { unleash } from "./stored.js";
import { manual } from "./turns-manual.js";
import { Invalid, requireThat } from "./runtime.js";
import { banned, sources } from "./sources.js";
import { candidates, choose, hasTarget, resolveAt } from "./targets.js";
import { activate, attacks, throwCaught, givenSpell, handAttack, hands, prepare } from "./use.js";
// У автоматического удара нет отдельной формулы урона. Сравниваем те же
// слагаемые, подставляя среднее каждой кости, при равенстве берём первый.
export function strongest(list) {
    const score = (a) => a.part?.do?.reduce((n, d) => n + (d.do === "damage" ? amount(a, d.n, { purpose: "damage", mean: true }) : 0), 0) ?? 0;
    const main = (a) => !a.blow?.tags.includes("offhand");
    let best = list.findIndex(main);
    if (best < 0)
        best = 0;
    for (let i = best + 1; i < list.length; i++)
        if (main(list[i]) && score(list[i]) > score(list[best]))
            best = i;
    return String(best);
}
function selectedSpells(f, filter, who) {
    const { r } = f, u = r.actor(who);
    const known = new Set(r.records(u));
    const book = u.build?.spellbook ?? [];
    return r.book.entries.filter((entry) => {
        if (entry.kind !== "spell" || !u.npc && entry.level > 6)
            return false;
        if (filter.inBook && !book.some(k => k === entry.id || k === ref(entry)))
            return false;
        if (filter.same && !same(entry, f.signal?.casting?.spell ?? f.spell))
            return false;
        if ((filter.stored || filter.held) && ref(entry) !== f.itemSpell)
            return false;
        if (!(filter.cls || filter.one || filter.inBook || filter.classList || filter.picked || filter.stored || filter.held || filter.same) &&
            !known.has(ref(entry)))
            return false;
        if (filter.own && !known.has(ref(entry)))
            return false;
        return spellMatches(f, entry, filter);
    });
}
function chooseSpell(f, w) {
    if (f.itemSpell && (w.spells || w.inBook)) {
        const spell = f.r.book.of("spell", f.itemSpell);
        requireThat(spell && spellMatches(f, spell, w.spells ?? w.inBook), "Заклинание недоступно");
        return [spell];
    }
    if (!picks(f, w).length)
        choose(f, w);
    return picks(f, w).flatMap(id => {
        const a = f.r.book.action(id) ?? f.r.book.action("spell:" + id);
        return a && (a.kind === "spell" || a.kind === "skill") ? [a] : [];
    });
}
const options = (f, d, who, ids) => f.r.lend({ who, at: ids ?? [], f, mods: d.also ?? [] }, () => offersOf(f, d, who, ids));
function offersOf(f, d, who, ids) {
    const { r } = f, unit = r.actor(who), offers = [], seen = new Set();
    const inventory = sources(r, unit);
    function add(s, grant = false) {
        if (!s.entry || s.entry === f.entry || seen.has(s.key))
            return;
        for (let v = f; v; v = v.before)
            if (s.entry === v.entry && v.before)
                return;
        seen.add(s.key);
        const entry = s.entry;
        s.parts.forEach((part, index) => {
            if (part.on || isTime(part.how, reaction)) {
                // Унаследованная реакция. Внешняя часть уже платит реакцию, само
                // заклинание сверяет то же событие, включая роли и видимость.
                const event = f.signal;
                if (!grant || entry.kind !== "spell" || !event || !part.on || !isTime(part.how, reaction))
                    return;
                const opt = frame(r, s, part, index, event, { targets: ids });
                if ([part.on].flat().some(h => h.at === event.at && triggers(opt, h, event)))
                    offers.push(opt);
                return;
            }
            if (isTime(part.how, always) || isTime(part.how, auto) || d.mode && part.check?.check === "attack" && part.check.mode !== d.mode)
                return;
            const weapons = handAttack(part) ? hands(unit, false, r).filter(w => part.check?.check === "attack" && part.check.mode === w.mode) : [undefined];
            for (const w of weapons) {
                // Фиксированная цель повторного заклинания задаёт и центр его области.
                const center = d.at?.a === "role" && ids?.length === 1 && (part.at?.a === "point" || part.at?.a === "area");
                const aim = center ? { point: r.actor(ids[0]).position } : { targets: ids, weapon: w?.id };
                const opt = grant && entry.kind === "spell" ? frame(r, s, part, index, undefined, aim) : prepare(r, s, index, aim);
                offers.push(opt);
            }
        });
    }
    function fromCard(fits) {
        const before = offers.length;
        for (const s of inventory)
            if (!s.entry)
                s.parts.forEach((part, index) => {
                    if (part.on || isTime(part.how, reaction))
                        return;
                    const offer = givenSpell(frame(r, s, part, index, undefined, { targets: ids }));
                    if (offer.spell && !outsideOnly(offer.spell, offer.part) && fits(offer.spell))
                        offers.push(offer);
                });
        return offers.length > before;
    }
    for (const w of d.what) {
        if (!("kind" in w) || w.kind === "choice") {
            // Заклинания из карточки существа доступны ему с той же ценой, что и в свой ход.
            if (!("kind" in w) && !w.held && !w.stored)
                fromCard(s => spellMatches(f, s, w) &&
                    (!w.same || same(s, f.signal?.casting?.spell ?? f.spell)));
            const list = !("kind" in w) ? selectedSpells(f, w, who) : chooseSpell(f, w);
            for (const a of list)
                add(unitSource(r, unit, a), !!d.free);
        }
        else if (same(w, acts.opportunity) && banned(r, who, "opportunity", f.signal, ids?.[0] ?? who)) {
            continue;
        }
        else if (same(w, acts.opportunity) || same(w, acts.meleeStrike) || same(w, acts.rangedStrike) || same(w, acts.attack) || same(w, acts.strike) || same(w, acts.unarmedStrike)) {
            for (const mode of ["melee", "ranged"]) {
                if (d.mode && d.mode !== mode || (same(w, acts.meleeStrike) || same(w, acts.opportunity)) && mode !== "melee" || same(w, acts.rangedStrike) && mode !== "ranged")
                    continue;
                const unarmed = same(w, acts.unarmedStrike);
                if (unarmed && mode !== "melee")
                    continue;
                const last = f.blow?.weapon ?? f.signal?.blow?.weapon ?? f.signal?.prior?.blow?.weapon;
                if (d.arm === "same" && mode === "ranged" && last && !hands(unit, false, r).some(h => h.id === last.id)) {
                    offers.push(...throwCaught(r, who, last, ids?.[0]));
                    continue;
                }
                const weapon = d.withThis ? f.item : d.arm === "same" || d.arm === "sameHand" ? last?.id : unarmed ? acts.unarmedStrike.id : undefined;
                const follow = d.arm && typeof d.arm !== "string" ? d.arm.map(x => x.id) : undefined;
                for (const a of attacks(r, who, mode, ids?.[0], weapon, follow)) {
                    const b = a.blow;
                    // Повторяют тот же самый удар: то же оружие в руке либо то же действие существа.
                    const missed = d.repeatAttack && f.signal;
                    if (missed && (b?.mode !== missed.blow?.mode || (missed.blow?.weapon ? b?.weapon?.id !== missed.blow.weapon.id : !a.entry || ref(a.entry) !== missed.ref)))
                        continue;
                    if (d.arm && typeof d.arm !== "string" && !d.arm.some(x => x.id === b?.weapon?.id || b?.tags.includes(x.id) || b?.props.includes(x.id)))
                        continue;
                    offers.push(a);
                }
            }
        }
        else {
            const action = r.book.action(ref(w));
            // Заклинание в серии существа берётся из его же карточки: со своей ценой и своим счётом.
            if (w.kind === "spell" && !d.free && !f.entry && fromCard(s => same(s, w)))
                continue;
            if (action)
                add(unitSource(r, unit, action), true);
            else
                for (const s of inventory)
                    if (s.entry && "act" in s.entry && same(s.entry.act, w))
                        add(s);
        }
    }
    const usable = offers.filter(a => {
        a.before = f;
        if (d.differentTarget)
            a.except = f.struck;
        if (a.blow && (f.signal?.at === "leavesReach" || d.what.some(w => "kind" in w && same(w, acts.opportunity))))
            a.blow.tags.push("opportunity");
        if (a.spell) {
            const key = d.ability?.kind === "choice" ? selected(f, d.ability)?.id : d.ability?.id;
            const ability = key ?? r.actor(d.abilityFrom ? role(f, d.abilityFrom) : who).casting;
            if (key || d.abilityFrom || d.spellDc !== undefined || d.spellHit !== undefined)
                a.casting = { spell: a.spell, by: who, slot: a.spell.level, tweaks: [], spare: [],
                    magic: { id: f.key, ability: ability ?? "int", dc: d.spellDc, hit: d.spellHit } };
            a.noMaterials ||= d.noMaterials || d.noComponents || d.verbalOnly;
            a.noComponents ||= d.noComponents;
            a.noMetamagic ||= d.noMetamagic;
            a.noConcentration ||= d.noConcentration;
            // Случайная цель уже определена по дальности и кругу участников исходного действия.
            if (d.at?.a === "creature" && d.at.random && ids?.length === 1 && a.part?.at?.a === "creature") {
                a.target = ids[0];
                a.part = { ...a.part, at: { a: "role", who: roles.target } };
            }
            if (lacksComponent(a))
                return false;
            for (const choice of [...a.spell.choose ?? [], ...a.part?.choose ?? []]) {
                const set = d.picks?.filter(p => choice.from.some(o => same(o, p)));
                if (set?.length)
                    a.picks[ref(choice)] = set.map(ref);
            }
        }
        if (d.onHit && a.part?.check?.check === "attack")
            a.part = { ...a.part, do: [...a.part.do ?? [], ...d.onHit] };
        try {
            return r.probe(() => testAll(a, a.part?.needs) && prices(a, { noTime: true, free: d.free })
                .some(p => hasTarget({ ...a, slot: p.slot })));
        }
        catch (e) {
            if (!(e instanceof Invalid))
                throw e;
            return false;
        }
    });
    return usable;
}
// Повторить проверку навыка можно без предварительной карточки и без Сл.
// Как и при запросе мастера, в журнал попадёт итог без навязанного успеха.
function checks(d) {
    return d.what.length === 1 && "kind" in d.what[0] && same(d.what[0], acts.check)
        ? d.picks?.filter(s => s.kind === "skill" && "ability" in s) : undefined;
}
/** Перед предложением проверить обязательную врезку. Если цель уже
 * выбирается самой наружной частью, проверка повторится при исполнении. */
/** Последствие такого заклинания рассказывает мастер: в серии атак оно только объявляется (MM 58, глабрезу). */
const told = (d) => {
    const spells = d.what.flatMap(w => "kind" in w && w.kind === "spell" && w.use === "card" ? [w] : []);
    return spells.length === d.what.length ? spells : [];
};
export function canFollow(f) {
    const part = f.part;
    if (!part?.do?.length || part.at || part.check || part.choose?.length || part.anyway?.length)
        return true;
    // Если вопрос открывает единственную обязательную ветвь без
    // собственной цели, у вложенной части также должен быть адресат.
    const left = seriesLeft(f);
    let steps = left ? part.do.filter((_, i) => left[i]) : part.do;
    while (f.signal && steps.length === 1 && steps[0].do === "when") {
        const branch = steps[0];
        const side = testAll(f, branch.if) ? branch.then : branch.otherwise;
        if (!side?.length)
            return true;
        steps = side;
    }
    return steps.some(d => {
        if (f.signal && (d.do === "each" || d.do === "try") && d.at)
            return hasTarget(f, d.at);
        if (d.do !== "again" || d.what.some(w => "kind" in w && w.kind === "choice"))
            return true;
        const who = d.who ? role(f, d.who) : f.by;
        if (!f.r.has(who) || d.at && !hasTarget(f, d.at))
            return false;
        const ids = d.at?.a === "role" ? candidates(f, d.at) : undefined;
        if (d.what.some(w => "stored" in w && w.stored))
            return !!f.live?.stored;
        return !!checks(d)?.length || !!told(d).length || !!options(f, d, who, ids).length;
    });
}
/** Серия существа. Удар, до которого не дотянуться или который отложили, остаётся за существом до конца хода:
 * между ударами одного действия можно пройти (PHB, с. 190). */
export function series(f, steps, left) {
    const { r } = f, u = r.actor(f.by);
    delete u.turn.series;
    let done = false, later = false;
    for (const [i, d] of steps.entries())
        if (d.do === "again") {
            while (left[i] > 0 && r.has(f.by) && !later) {
                const out = again(f, { ...d, count: 1, ifAvailable: true }, done);
                if (out === "done") {
                    r.observe("step", d, f.by);
                    left[i]--;
                    done = true;
                }
                else {
                    later = out === "later";
                    // От необязательного шага отказались или бить им некого: серия идёт дальше без него.
                    if (d.optional || d.ifAvailable)
                        left[i] = 0;
                    break;
                }
            }
        }
    requireThat(done, "Нет доступного продолжения");
    if (r.has(f.by) && left.some(n => n > 0) && r.state.clock.current === f.by)
        r.actor(f.by).turn.series = { key: f.key, part: f.index, left };
}
export function again(f, d, wait = false) {
    const { r } = f, who = d.who ? role(f, d.who) : f.by;
    const count = amount(f, d.count ?? 1);
    for (let i = 0; i < count && r.has(who); i++) {
        const ids = d.at && resolveAt(f, d.at);
        if (ids && (!ids.length || ids.some(id => !r.has(id) || r.actor(id).dead)))
            return "none";
        if (f.live?.stored && d.what.some(w => "stored" in w && w.stored)) {
            unleash(f, who, ids, d);
            return "done";
        }
        const skills = checks(d);
        if (skills?.length) {
            const [skill] = r.choose(who, acts.check.name, skills.map(s => ({ id: s.id, name: s.name })), { min: d.optional ? 0 : 1 });
            if (skill)
                manual(r, who, { op: "check", skill, targets: ids ?? [who] });
            continue;
        }
        const spoken = told(d);
        if (spoken.length) {
            for (const s of spoken)
                r.notices.push({ kind: "use", actor: who, name: s.name, source: ref(s) });
            continue;
        }
        const list = options(f, d, who, ids);
        if (!list.length && (d.ifAvailable || d.optional || f.signal || i))
            return "none";
        requireThat(list.length, "Нет доступного продолжения");
        const named = list.map(opt => opt.blow?.weapon?.name ?? opt.spell?.name ?? opt.part.name);
        // Кинжалом бьют и вблизи, и издали: одинаковые названия различаем дальностью.
        const choices = named.map((name, i) => {
            const c = list[i].part?.check;
            return { id: String(i),
                name: c?.check === "attack" && named.indexOf(name) !== named.lastIndexOf(name) ? name + (c.mode === "ranged" ? " издали" : " вблизи") : name };
        });
        const select = f.signal?.automatic && f.signal.at === "leavesReach" && f.entry && "act" in f.entry && same(f.entry.act, acts.opportunity);
        const [selected] = select ? [strongest(list)] : r.choose(who, f.part?.name ?? "Выбор действия", choices, { min: d.optional ? 0 : 1, ...(who === f.by && { source: f.entry && ref(f.entry) }) });
        if (selected === undefined)
            return "none";
        const action = list[Number(selected)];
        const level = d.level === undefined ? undefined : amount(f, d.level);
        if (wait && action.part?.check?.check === "attack")
            action.wait = true;
        // Цена считается уже с одолженным: снятый на этот удар запрет не должен мешать оплате.
        r.lend({ who, at: ids ?? [], f, mods: d.also ?? [] }, () => activate(action, pickPrice(action, prices(action, { noTime: true, free: d.free, slot: level }), level)));
        if (action.part?.check?.check === "attack")
            (f.struck ??= []).push(...action.chosen ?? []);
        if (action.wait && !action.chosen?.length)
            return "later";
    }
    return "done";
}
