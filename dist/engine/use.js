import { action, acts, always, auto, blows, bonus, reaction, roles } from "../skills/kit/index.js";
import { ref, same } from "./book.js";
import { testAll } from "./conditions.js";
import { continuation, fire, triggers, via } from "./events.js";
import { sharePool } from "./shares.js";
import { objectPoint, strikePoint } from "./strike-point.js";
import { ability, frame, noticeTarget } from "./frame.js";
import { canRelease, hold, release, suspend } from "./ready.js";
import { lacksComponent, materials } from "./items.js";
import { bind, dropFocus, elapse, expireAction, span, sustain } from "./life.js";
import { amount, threshold } from "./numbers.js";
import { beforeInitiative, isTime, mark, outsideOnly, pay, pickPrice, prices } from "./price.js";
import { requireThat } from "./runtime.js";
import { apart, banned, inside, mods, sources } from "./sources.js";
import { renew } from "./turns.js";
import { equip, issuedWeapons } from "./gearBlow.js";
import { perform } from "./steps.js";
import { assertInRange, choose, resolveAt } from "./targets.js";
export function hands(u, unarmed = false, r, follow) {
    // PHB 147. У кинжала одна запись вещи и два способа атаки. Сила или
    // Ловкость остаётся той же. Метание не превращает кинжал в лук.
    const held = u.items.flatMap(i => i.weapon && i.held && i.count > 0 ? [i.weapon] : []);
    if (r)
        held.push(...issuedWeapons(r, u, follow));
    const list = held.flatMap(w => {
        if (!w.thrown || w.mode !== "melee")
            return [w];
        const thrown = { ...w, mode: "ranged", range: w.thrown.normal, long: w.thrown.long ?? undefined,
            tags: [...w.tags, "hurled"] };
        return [w, thrown];
    });
    // PHB 2014 с. 195, с исправлениями. Обычный безоружный удар не требует предмета.
    // У героя без листа характеристик нет: такой удар он бросает сам.
    if (!u.npc && !u.object && !u.manualSaves && (unarmed || !list.some(w => w.mode === "melee")) && !list.some(w => w.tags.includes("unarmed")))
        list.push({ id: acts.unarmedStrike.id, name: acts.unarmedStrike.name, mode: "melee", tags: ["unarmed"], props: [],
            range: 5, ability: "str", dice: [0, 1], flat: 1, damage: "bludgeoning", proficient: true });
    return list;
}
export function weaponBlow(w) {
    return { weapon: w, mode: w.mode, range: w.range, props: w.props, ability: ability(w.ability),
        tags: [...w.tags, "weapon", w.mode, w.tags.includes("hurled") ? "meleeWeapon" : w.mode + "Weapon",
            ...(w.mode === "ranged" && w.props.includes("thrown") ? ["thrown"] : []), ...(w.tags.includes("unarmed") ? [] : ["armed"])] };
}
function companion(f) {
    return f.r.state.active.find(a => a.kind === "being" && a.bearer === f.by);
}
export const handAttack = (p) => p.check?.check === "attack" && p.check.with === "weapon" &&
    p.at?.a === "creature" && p.at.range === "weapon";
/** Бонусное действие доступно до конца хода. Замена одной атаки доступна и первой атакой. */
function afterAction(f) {
    const { r, part: p, by } = f;
    if (!p?.on)
        return true;
    if (!continuation(p))
        return false;
    const { turn, marks } = r.state.clock;
    const matches = (e) => [p.on].flat().some(h => triggers({ ...f, signal: e, blow: e.blow }, h, e));
    if (p.cost?.some(c => c.c === "attack") && matches({ at: "used", key: "", actor: by, victim: by, via: acts.attack }))
        return true;
    return marks.some(m => {
        if (m.turn !== turn || m.kind !== "use" || m.part === undefined || !m.ref || !r.has(m.by))
            return false;
        const src = r.book.action(m.ref);
        if (!src)
            return false;
        const weapon = m.weapon && hands(r.actor(m.by), true, r).find(w => w.id === m.weapon);
        // PHB 195. Другое лёгкое оружие нужно лишь второй руке, а не всякому бонусному удару.
        if (weapon && f.blow?.weapon && f.entry && "act" in f.entry && same(f.entry.act, acts.offhand) && (weapon.id === f.blow.weapon.id || !f.blow.weapon.props.includes("light")))
            return false;
        return matches({ key: "", at: "used", actor: m.by, victim: m.to ?? m.by, ref: m.ref,
            via: "act" in src ? src.act : undefined, how: r.book.partsFor(src, r.actor(m.by).species)[m.part]?.how,
            ...(weapon && { blow: weaponBlow(weapon) }) });
    });
}
export const helping = (f) => f.by !== f.bearer &&
    (f.part?.helpers !== undefined || same(f.part?.by, roles.helper));
/** Помощник платит и бросает сам. Смена исполнителя допустима лишь
 * у явно отмеченной части и без вмешательства в действия носителя. */
export function canHelp(f, id) {
    const { part, r, bearer } = f;
    if (!part || (part.helpers === undefined && !same(part.by, roles.helper)) ||
        !r.has(id) || id === bearer || !r.has(bearer) || r.actor(id).object || r.actor(id).dead)
        return false;
    return part.helpers === undefined || (apart(r, id, bearer) <= part.helpers &&
        r.map.cover(r.actor(id).position, r.actor(bearer).position) !== "total");
}
export function allows(f) {
    const { r, part, by } = f;
    if (!part || !r.has(by))
        return false;
    if (same(part.by, roles.helper) && by === f.bearer)
        return false;
    if (helping(f) && !canHelp(f, by))
        return false;
    const unit = r.actor(by);
    if (!isTime(part.how, auto) && (unit.dead || unit.object))
        return false;
    // PHB 244, 266. В облике зверя и облаком вещами не пользуются: ни зельем, ни жезлом.
    if (!isTime(part.how, auto) && (f.item && unit.items.some(i => i.id === f.item) || f.entry && "act" in f.entry && same(f.entry.act, acts.useObject)) &&
        banned(r, by, "useItems", f.signal))
        return false;
    if (f.entry && "use" in f.entry && f.entry.use !== "fight")
        return f.entry.use === "card" && !f.signal && !f.before;
    if (outsideOnly(f.entry, part))
        return !f.signal;
    if (part.ready === "release")
        return canRelease(f);
    if (part.ready === "cue")
        return !f.signal && !f.before && !beforeInitiative(r) && !banned(r, by, "reaction");
    if (f.signal?.at === "leavesReach" && f.entry && "act" in f.entry && same(f.entry.act, acts.opportunity)) {
        if (banned(r, by, "opportunity", f.signal, f.signal.actor) || !attacks(r, by, "melee", f.signal.actor).length)
            return false;
    }
    // Разрешён только названный список действий. Бонусные и бесплатные он не трогает, как и собственную кнопку наложения: «вернуть облик» (PHB 288).
    if (!f.signal && !f.before && isTime(part.how, action)) {
        const done = [f.entry && ref(f.entry), f.entry && "act" in f.entry && f.entry.act && ref(f.entry.act),
            ...(f.blow || part.check?.check === "attack" ? ["act:strike", part.check?.check === "attack" && part.check.mode === "ranged" ? "act:ranged-strike" : "act:melee-strike"] : [])];
        if (mods(r, by, "only").some(({ mod, f: held }) => (!f.live || held.live?.key !== f.live.key) && !mod.acts.some(a => done.includes(ref(a)))))
            return false;
    }
    if (!f.signal && !f.before) {
        // Номер части сохраняется при входе и выходе. На расстоянии создатель
        // управляет местом, но не получает действия для оказавшихся внутри.
        if (f.live?.kind === "zone" && (same(part.by, roles.source)
            ? f.bearer !== f.source : !inside(r, f.live, f.bearer)))
            return false;
        const a = companion(f);
        if (a?.kind === "being" && a.idle && !unit.turn.ordered && r.has(a.source) && !banned(r, a.source, "action"))
            return false;
        if (!afterAction(f) || isTime(part.how, auto) || isTime(part.how, always) || isTime(part.how, reaction))
            return false;
        if (beforeInitiative(r)) {
            if (part.ready || part.check?.check === "attack" || part.cost?.some(c => c.c === "attack"))
                return false;
        }
        else if (by !== r.state.clock.current)
            return false;
        if (banned(r, by, "action") && !f.live && !isTime(part.how, bonus))
            return false;
    }
    return true;
}
/** У выданного заклинания своя цена на карточке. Прицел, условие, момент
 * реакции, спасбросок и результат принадлежат самому заклинанию. */
const ways = (s) => s.parts.flatMap((p, i) => !p.on && !isTime(p.how, always) && !isTime(p.how, auto) ? [i] : []);
/** Номера действий выданного заклинания, если их больше одного. */
export function grantedWays(f) {
    const all = f.grant && f.spell ? ways(f.spell) : [];
    return all.length > 1 ? all : [];
}
export function givenSpell(f) {
    const { r, part, by } = f;
    if (f.entry || !part || part.check || part.at || part.do?.length !== 1 || part.anyway || part.orElse)
        return f;
    const grant = part.do[0];
    if (grant.do !== "again" || !grant.free || grant.optional || grant.what.length !== 1 || grant.at || grant.count || grant.who)
        return f;
    const w = grant.what[0];
    if (!("kind" in w) || w.kind !== "spell")
        return f;
    const spell = r.book.of("spell", ref(w));
    if (!spell?.parts.length)
        return f;
    const { way = 0 } = f.aim, effect = spell.parts[way];
    requireThat(effect && (!way || ways(spell).includes(way)), "У заклинания нет такого действия");
    const actor = r.actor(by), species = actor.species && r.book.creatures.get(actor.species);
    const group = species ? species.card?.spells?.find(g => g.parts.includes(part)) : undefined;
    const slot = grant.level === undefined ? spell.level : amount({ ...f, slot: f.aim.slot ?? spell.level }, grant.level);
    const magic = { id: f.key, ability: grant.ability?.kind === "ability" ? grant.ability.id : group?.ability.id ?? actor.casting ?? "int",
        dc: grant.spellDc ?? group?.dc, hit: grant.spellHit ?? group?.hit };
    return { ...f, grant: part, entry: spell, action: spell, spell, part: effect, slot,
        casting: { spell, slot, by, tweaks: [], spare: [], magic },
        noComponents: grant.noComponents, noMaterials: grant.noComponents || grant.noMaterials || grant.verbalOnly,
        noConcentration: grant.noConcentration };
}
export function prepare(r, s, index, aim = {}, operator, follow) {
    const part = s.parts[index];
    requireThat(part, "У действия нет такой части");
    const f = givenSpell(frame(r, s, part, index, undefined, aim));
    if (operator && operator !== f.by) {
        requireThat(canHelp(f, operator), "Нельзя помочь");
        f.by = operator;
    }
    if (f.spell && !f.grant) {
        const options = r.actor(f.by).magic?.[ref(f.spell)];
        const magic = aim.magic === undefined ? options?.find(m => m.prepared !== false) : options?.find(m => m.id === aim.magic && m.prepared !== false);
        requireThat(magic || !(options?.length || aim.magic), "Нет такого источника заклинания");
        f.casting = { spell: f.spell, slot: f.spell.level, by: f.by, tweaks: [], spare: [], magic };
    }
    const check = f.part?.check;
    if (handAttack(f.part)) {
        const w = hands(r.actor(f.by), true, r, follow).find(w => w.id === aim.weapon && check?.check === "attack" && check.mode === w.mode);
        requireThat(w && check?.check === "attack" && check.mode === w.mode, "Нет такого оружия в руках");
        f.blow = weaponBlow(w);
        if (f.entry && "act" in f.entry && same(f.entry.act, acts.offhand))
            f.blow.tags = [...f.blow.tags, blows.offhand.id];
    }
    if (f.aim.targets?.length && r.has(f.aim.targets[0]))
        f.target = f.aim.targets[0];
    if (f.blow?.weapon)
        equip(f);
    return f;
}
export function attacks(r, id, mode, target, weaponId, follow) {
    const unit = r.actor(id), list = [];
    for (const src of sources(r, unit))
        src.parts.forEach((p, i) => {
            if (p.on || p.check?.check !== "attack" || p.check.mode !== mode || p.at?.a !== "creature")
                return;
            const { at } = p;
            const simple = src.entry && "act" in src.entry && same(src.entry.act, acts.attack);
            if (!simple && (weaponId || !(src.entry && "variants" in src.entry || src.live?.kind === "being")))
                return;
            const weapons = simple ? hands(unit, weaponId === acts.unarmedStrike.id, r, follow).filter(w => (!weaponId || w.id === weaponId) && w.mode === mode) : [undefined];
            for (const weapon of weapons) {
                const f = prepare(r, src, i, { weapon: weapon?.id, targets: target ? [target] : undefined }, undefined, follow);
                if (target && apart(r, id, target) > (weapon?.range ?? (typeof p.at.range === "number" ? p.at.range : 5)))
                    continue;
                if (r.probe(() => testAll(f, p.needs) && (!target || !at.if || testAll({ ...f, target }, at.if))))
                    list.push(f);
            }
        });
    return list;
}
/** PHB 78. Пойманный снаряд летит обратно без лука: бросок рукой, и чары
 * самого стрелявшего оружия на него уже не действуют. */
export function throwCaught(r, id, shot, target) {
    const { hit, plus, extra, ...rest } = shot;
    const weapon = { ...rest, mode: "ranged", ability: "dex", tags: shot.tags.filter(t => t !== "twoHanded" && t !== "magical"),
        props: shot.props.filter(p => p === "finesse" || p === "light") };
    for (const src of sources(r, r.actor(id))) {
        const i = src.entry && "act" in src.entry && same(src.entry.act, acts.attack) ?
            src.parts.findIndex(p => p.check?.check === "attack" && p.check.mode === "ranged") : -1;
        if (i < 0)
            continue;
        const f = frame(r, src, src.parts[i], i, undefined, { targets: target ? [target] : undefined, weapon: weapon.id });
        f.blow = weaponBlow(weapon);
        if (target)
            f.target = target;
        equip(f);
        return [f];
    }
    return [];
}
import { prepared } from "./metamagic.js";
/** PHB 201–202. Обряд длится время накладывания и ещё десять минут: они проходят раньше, чем заклинание подействует. */
function passRite(f) {
    if (!f.casting?.magic?.ritual || !beforeInitiative(f.r))
        return;
    const how = f.part?.how, own = how?.kind === "long" ? span(f, how.lasts)[0]?.rounds ?? 0 : 0;
    elapse(f.r, own + 100);
}
export function request(r, c) {
    const u = r.actor(c.actor);
    if (c.type === "attack") {
        requireThat(c.shares === undefined, "Не нужно делить");
        const w = hands(u, true, r).find(a => a.id === c.weapon);
        requireThat(w, "Нужно оружие в руке");
        const attack = attacks(r, c.actor, w.mode, undefined, c.weapon)[0];
        requireThat(attack, "Не может ударить");
        return strikePoint({ ...attack, aim: c });
    }
    const s = sources(r, u).find(src => (src.entry ? ref(src.entry) : src.key) === c.skill && src.live?.key === c.active && src.item === c.item);
    requireThat(s, "Нет такого умения");
    const f = prepare(r, s, c.part ?? 0, c, c.by);
    requireThat(!!c.outside === outsideOnly(f.entry, f.part), "Это действие вне боя");
    requireThat(!c.by || c.by === f.by, "Действует другой участник");
    requireThat(c.shares === undefined || c.targets?.length && sharePool(f.part?.do) !== undefined, "Не нужно делить");
    return objectPoint(prepared(strikePoint(f), c.prepare));
}
export function begin(r, command) {
    const f = request(r, command);
    requireThat(allows(f), "Сейчас так нельзя");
    // Раньше любых вопросов: иначе игрок ответил бы зря, а стол остался бы ждать ответа, которого не примет.
    const bare = lacksComponent(f);
    requireThat(!bare, bare ?? "");
    for (const u of r.actors())
        renew(u, ["action"]);
    const plans = prices(f), at = f.part?.at;
    // У заведомо далёкой цели не спрашиваем количество единиц расхода.
    // Заклинание может изменить дальность при выборе метамагии.
    if (!f.spell && plans.length > 1 && at?.a === "creature" && !at.random && f.part?.cost?.some(c => c.c === "spend" && c.upTo !== undefined))
        for (const id of f.aim.targets ?? [])
            if (r.has(id))
                assertInRange(f, at, id);
    activate(f, pickPrice(f, plans));
}
/** Прибавка действует лишь на текущий выстрел. Состояние оружия не меняется. */
export function loadShot(f, plan) {
    const w = f.blow?.weapon, s = plan.shot;
    if (!w || !s || !f.blow)
        return;
    f.blow = { ...f.blow, tags: s.magic ? [...f.blow.tags, "magical"] : f.blow.tags,
        weapon: { ...w, hit: (w.hit ?? 0) + s.bonus, plus: (w.plus ?? 0) + s.bonus } };
}
/** PHB 268. Со старшей ячейкой срок бывает уже без концентрации. */
function unfocused(f, node) {
    if ("t" in node && node.t === "concentration")
        return false;
    if ("t" in node && node.t === "bySlot" && "steps" in node) {
        const lasts = threshold(node.steps, f.slot);
        return !!lasts && lasts.t !== "concentration";
    }
    return Object.values(node).some(child => child && typeof child === "object" && !("kind" in child) && unfocused(f, child));
}
/** SCAG 142–143. Удар тем же клинком, которым оплатили компонент. При внешнем
 * учёте цены остаётся выбрать оружие в руке. Бросок и прогноз берут его одинаково. */
export function drawBlade(f) {
    const { r, part, by } = f;
    if (part?.check?.check !== "attack" || !part.check.withComponent)
        return;
    const { mode } = part.check;
    const held = hands(r.actor(by), false, r).filter(w => w.mode === mode && !w.tags.includes("unarmed") &&
        (!f.component || w.id === f.component));
    requireThat(held.length, "Нет оружия в руках");
    const uid = r.choose(by, part.name, held.map(w => ({ id: w.id, name: w.name })))[0];
    f.blow = weaponBlow(held.find(w => w.id === uid));
    equip(f);
}
export function activate(f, plan, released = false) {
    const { r, part, by, entry, spell } = f;
    requireThat(part && r.has(by), "Нет действия");
    if (part.ready === "release") {
        requireThat(f.live?.kind === "effect" && canRelease(f), "Действие не подготовлено");
        return release(r, f.live);
    }
    const u = r.actor(by), key = entry ? ref(entry) : f.key;
    f.cast ||= r.serial("act");
    f.slot = plan.slot;
    f.spent = plan.spent;
    f.die = plan.die;
    if (spell)
        f.casting = { spell, slot: f.slot, by, spare: [], tweaks: [], magic: f.casting?.magic,
            part: f.index, choices: f.picks, origin: f.casting?.origin,
            menu: !f.before && !released && (!f.signal || !!u.magic?.[ref(spell)]), noMetamagic: f.noMetamagic, ...(f.noComponents && { mute: true }) };
    if (f.change && f.casting && plan.extra) {
        // У способа и заклинания одна общая цена. Выбор стихии или цели
        // принадлежит чародею и делается до объявления встречных ответов.
        const event = { ...f.change.signal, ...via(f), slot: f.slot, casting: f.casting };
        activate({ ...f.change, signal: event }, { ...plan.extra, costs: [] });
        f.slot = f.casting.slot;
    }
    if (entry && "use" in entry && entry.use === "card") {
        // Вне боя социальные и бытовые последствия разыгрывают словами. Сохраняем только цену и концентрацию.
        requireThat(testAll(f, part.needs), "Условие действия не выполнено");
        if (!f.noMaterials)
            materials(f, [by]);
        pay(f, plan);
        passRite(f);
        r.observe("part", f.grant ?? part, by);
        if (f.grant)
            r.observe("spellPart", part, by);
        r.notices.push({ kind: "use", actor: by, name: entry.name, source: key });
        if (spell && fire(r, "cast", by, by, via(f)).stopped)
            return;
        if (entry.concentration) {
            dropFocus(r, by);
            f.focus = u.focus = f.cast;
            const b = bind(f, entry, by, entry.concentration === true ? undefined : entry.concentration);
            r.state.active.push({ ...b, kind: "spell" });
        }
        return;
    }
    if (entry && "choose" in entry)
        for (const c of entry.choose ?? [])
            choose(f, c);
    for (const c of part.choose ?? [])
        choose(f, c, f.signal?.at !== "applied");
    // Автоматический ответ может зависеть от факта, которого стол не знает.
    // Если игрок его отрицает, исходное действие всё равно продолжается.
    if (!testAll(f, part.needs)) {
        if (f.signal)
            return;
        requireThat(false, "Условие действия не выполнено");
    }
    const held = part.ready === "prepare" ? hold(f) : undefined;
    const ids = resolveAt(f, part.at);
    f.chosen = ids;
    if (ids.length)
        f.target = ids[0];
    if ((part.at?.a === "role" || f.wait) && !ids.length)
        return;
    if (part.cost?.some(c => c.c === "actionOf" || c.c === "bonusOf" || c.c === "reactionOf")) {
        const settled = prices(f, { noTime: !!f.before }).find(p => p.slot === plan.slot && p.spent === plan.spent);
        requireThat(settled, "Цели нечем заплатить");
        plan = settled;
    }
    loadShot(f, plan);
    if (f.item)
        f.itemSpell = u.items.find(i => i.id === f.item)?.spell;
    if (!f.noMaterials)
        materials(f, ids);
    drawBlade(f);
    pay(f, plan);
    if (!released)
        passRite(f);
    r.observe("part", f.grant ?? part, by);
    if (f.grant)
        r.observe("spellPart", part, by);
    const label = helping(f) ? { name: part.name }
        : { source: key, name: f.signal?.intercept?.weapon || (handAttack(part) && f.blow?.weapon?.name) || entry?.name || part.name };
    r.notices.push({ kind: "use", actor: by, ...label, ...(ids.length === 1 ? noticeTarget(f) : {}) });
    const { turn, round, marks } = r.state.clock;
    marks.push({ kind: "use", by, ...(r.marker?.id !== f.target && { to: f.target }), ref: key, turn, round, part: f.index, ...(plan.costs.some(c => c.kind === "action" && c.payer === by) && { action: true }), ...(f.blow?.weapon && { weapon: f.blow.weapon.id }) });
    // Ограничение отмечается лишь при применении, а не при показе ответа.
    const hooks = part.on ? [part.on].flat().filter(h => h.at === f.signal?.at) : [];
    for (const rule of [...part.needs ?? [], ...hooks.flatMap(h => h.if ?? [])])
        if (rule.if === "firstTime") {
            if (rule.per === "effect") {
                if (f.live)
                    (f.live.activeWhile ??= []).push(f.index);
            }
            else {
                const subject = rule.per === "cast" ? f.signal?.cast ?? f.cast : f.live?.kind === "zone" ? f.bearer : undefined;
                mark(r, "part", f.owner, subject, f.key + "/" + f.index);
            }
        }
    for (const d of plan.costs)
        if (d.ref)
            fire(r, "spent", d.payer, d.payer, via(f, { ref: d.ref, n: d.count }));
    if (spell) {
        if (!released && !beforeInitiative(r) && !outsideOnly(entry, part))
            u.turn.spells.push({ ref: key, level: spell.level, bonus: isTime(part.how, bonus) || plan.costs.some(c => c.kind === "bonus") });
        if (spell.concentration && !f.noConcentration && !f.casting?.tweaks.some(t => t.noConcentration) && !unfocused(f, part)) {
            dropFocus(r, by);
            f.focus = u.focus = f.cast;
        }
    }
    if (!f.signal && fire(r, "declare", by, f.target, via(f)).stopped)
        return;
    if (spell && !released && fire(r, "cast", by, f.target, via(f)).stopped) {
        if (f.focus)
            dropFocus(r, by);
        return;
    }
    if (f.casting)
        f.slot = f.casting.slot;
    if (f.casting?.tweaks.some(t => t.delay))
        return suspend(f);
    const decoys = new Map();
    const aimed = new Map();
    const chosen = ids.flatMap(to => {
        if (!r.has(to))
            return [];
        // Отдельные атаки (в том числе лучи по одной цели) выбирают цель
        // перед каждым броском, когда уже известны свойства этой атаки.
        if (!part.at || !spell || part.check?.check === "attack")
            return [to];
        // Несколько одновременных снарядов на одну цель дают один повод
        // защититься. При перенаправлении сохраняем их полное количество.
        const previous = aimed.get(to);
        if (previous)
            return previous;
        const e = fire(r, "targeted", by, to, via(f));
        if (e.decoy?.saveAs && part.check?.check === "save") {
            decoys.set(to, e.decoy);
            return [to];
        }
        const outcome = e.stopped ? [] : [e.redirect ?? to, ...(f.casting?.also?.splice(0) ?? [])];
        aimed.set(to, outcome);
        return outcome;
    });
    if (part.ready !== "prepare" || held) {
        const steps = plan.adds ? { ...part, do: [...part.do ?? [], ...plan.adds] } : part;
        // Несколько точек — одно и то же на каждой по очереди.
        const spots = part.at?.a === "point" && part.at.count !== undefined ? f.aim.cells : undefined;
        if (spots?.length)
            for (const p of spots)
                perform({ ...f, aim: { ...f.aim, point: { ...p }, cells: undefined } }, chosen.filter(id => r.has(id)), steps, decoys);
        else
            perform(f, chosen, steps, decoys);
    }
    if (held) {
        const attached = r.state.active.find(a => a.kind === "effect" && a.cast === f.cast && a.bearer === by && a.origin === key);
        if (attached?.kind === "effect")
            attached.ready = held;
    }
    if (spell && r.has(by))
        fire(r, "casted", by, f.target, via(f));
    if (r.has(by)) {
        if (entry && "act" in entry && entry.act)
            mark(r, "use", by, f.target, ref(entry.act));
        fire(r, "used", by, f.target, via(f));
        if (plan.costs.some(c => c.kind === "action" || c.kind === "bonus" || c.kind === "attack"))
            fire(r, "acted", by, f.target, via(f));
        if (part.audible !== undefined)
            r.notices.push({ kind: "tell", actor: by, amount: amount(f, part.audible), name: "Слышно", gm: true });
    }
    // Держать нечего: все устояли, и от заклинания ничего не осталось.
    if (f.focus && r.has(by) && r.actor(by).focus === f.focus && !r.state.active.some(a => a.focus === f.focus))
        delete r.actor(by).focus;
    if (!f.live)
        expireAction(r, f.cast);
    sustain(r);
}
