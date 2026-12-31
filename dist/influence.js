// Что наложенные эффекты меняют прямо сейчас: броски, КД, скорость, запреты, защиты.
// Лист и стол передают список наложений и известные им факты, каждое слагаемое возвращается с источником.
// Неизвестный факт не равен нулю: он возвращается вопросом в unknown.
import { sharedLuck } from "./data/rollAid.js";
import { skills } from "./data/skills.js";
import { parseDice } from "./dice.js";
import { formatDice } from "./notation.js";
import { sizeRank, sizes } from "./geometry/grid.js";
import { DAMAGE_TYPES } from "./damageTypes.js";
import { damageTypes } from "./items.js";
import { incapable, isExhaustion, stateOf, unseenAttacker, wholeState } from "./data/states.js";
import { creatureTypeNames } from "./data/creatureTypes.js";
/** PHB RU, с. 222, 248, XGE RU, с. 157. При перенаправлении способ удара
 * остаётся исходным. Дальность ответа считают от фактического получателя. */
export function answersHit(one, close, distance) {
    return one.at === "attackKnown" && one.to === "other" && (!one.if?.blow || one.if.blow === (close ? "melee" : "ranged"))
        && (one.within === undefined || distance <= one.within);
}
// ── Какие наложения действуют ──
const within = (u, since) => "minutes" in u ? since + u.minutes * 10 : "rounds" in u ? since + u.rounds : "edge" in u ? since + 1 + u.skip : Infinity;
/** Раунд, к которому эффект точно кончится сам. Без срока — Infinity. */
export const lastRound = (e) => Math.min(Infinity, ...e.until.map(u => within(u, e.since.round)));
/** Из одинаковых действует сильнейший, при равенстве тот, что кончится позже, затем более ранний (PHB RU, с. 205; DMG RU, с. 252). */
const stronger = (a, b) => b.power - a.power || (lastRound(b) === lastRound(a) ? a.since.n - b.since.n || (a.uid < b.uid ? -1 : 1) : lastRound(b) - lastRound(a));
const ownMods = (who, facts) => [...facts?.own?.(who) ?? [], ...facts?.auras?.(who)?.modifiers ?? []].map(({ mod, label }) => ({ mod, why: { label } }));
const why = (e, label = e.name) => ({ label, uid: e.uid, ...(e.from ? { source: e.from } : {}) });
const stateMods = (e, conditions) => conditions.flatMap(c => {
    const outer = stateOf(c)?.name ?? c;
    return wholeState(c).flatMap(id => stateOf(id)?.mods ?? []).map(mod => ({ mod, why: why(e, outer), effect: e }));
});
/** PHB RU, с. 273, 275. Неизвестный источник не считаем существом указанного вида. */
export const causedBy = (facts, source, by) => !by || source !== undefined && facts?.fits?.(source, { type: by }) === true;
/** Иммунитет к состояниям: свой и от наложений. */
export function conditionImmunity(effects, who, facts, source) {
    const out = new Map();
    const all = [...ownMods(who, facts), ...effects.filter(e => e.on === who).flatMap(e => [...e.mods.map(mod => ({ mod, why: why(e) })), ...stateMods(e, e.conditions)])];
    for (const { mod, why } of all)
        if ("conditionImmune" in mod && causedBy(facts, source, mod.by))
            for (const c of mod.conditionImmune)
                if (!out.has(c))
                    out.set(c, why);
    return out;
}
/** PHB RU с. 68, 79. После удара спасбросок только от состояний, к которым цель невосприимчива.
 * Любой иной исход, цена для источника или отдельное последствие сохраняют бросок. */
export function onlyImmuneConditions(effects, who, outcome, facts, source) {
    if (!outcome.fail?.length || Object.entries(outcome).some(([key, list]) => key !== "fail" && list?.length))
        return false;
    const immune = conditionImmunity(effects, who, facts, source);
    return outcome.fail.every(one => {
        if (one.kind !== "apply" || one.to || one.rolls || one.rolled)
            return false;
        const { conditions, mods, until } = one.effect;
        return conditions.length > 0 && conditions.every(c => immune.has(c)) && !mods.length &&
            !until.some(u => "concentration" in u) && Object.keys(one.effect).every(key => ["key", "name", "art", "conditions", "mods", "until", "retry"].includes(key));
    });
}
/** 7.13. Один бросок на всех. Союзники тоже участвуют, невосприимчивые не тратят запас.
 * Хиты облика сообщает вызывающий. При равенстве сохраняется порядок целей. */
export function poolRecipients(pool, total, targets, effects, facts, only, source) {
    const ordered = targets.flatMap(id => {
        const hp = facts.hp?.(id);
        if (hp === undefined || (only && facts.fits?.(id, only) === false) || (pool.skip && facts.fits?.(id, pool.skip)))
            return [];
        const immune = conditionImmunity(effects, id, facts, source);
        if ((pool.immune && immune.has(pool.immune)) || pool.effect.conditions.some(c => immune.has(c)))
            return [];
        return [{ id, hp }];
    }).sort((a, b) => a.hp - b.hp);
    const affected = [];
    for (const { id, hp } of ordered) {
        if (hp > total)
            break;
        affected.push(id);
        total -= hp;
    }
    return affected;
}
/** PHB RU, с. 274. Чужая магия не опутает, не парализует и не замедлит. Наложение остаётся: кончится «Свобода перемещения», и оно подействует. */
const bonds = ["restrained", "paralyzed"];
const slipping = (effects, who) => effects.some(e => e.on === who && e.mods.some(mod => "ignores" in mod && mod.ignores.includes("restrained")));
const byMagic = (e) => !!e.magical || e.art.startsWith("spell:");
export function standing(effects, who, facts) {
    const out = { acting: [], waiting: [], suspended: [] }, immune = conditionImmunity(effects, who, facts);
    const best = new Map(), live = [], slips = slipping(effects, who);
    for (const e of effects) {
        if (e.on !== who)
            continue;
        if (e.within !== undefined && e.from && (facts?.feet?.(e.from, who) ?? 0) > e.within) {
            out.suspended.push(e);
            continue;
        }
        if (e.conditions.length && e.conditions.every(c => immune.has(c) || slips && byMagic(e) && bonds.includes(c))) {
            out.suspended.push(e);
            continue;
        }
        live.push(e);
        const now = best.get(e.key);
        if (!now || stronger(now, e) > 0)
            best.set(e.key, e);
    }
    for (const e of live)
        (best.get(e.key) === e ? out.acting : out.waiting).push(e);
    return out;
}
/** PHB RU, с. 249. Свечение временно лишает преимуществ невидимости, но не снимает её. */
function suppressed(acting, effects, who, facts) {
    const immune = conditionImmunity(effects, who, facts), light = acting.find(e => e.mods.some(mod => "seen" in mod));
    if (light)
        immune.set("invisible", why(light));
    return immune;
}
/** Состояния и все их причины. Состояние держится, пока жива последняя. */
export function conditionsOf(effects, who, facts) {
    const { acting, waiting } = standing(effects, who, facts), immune = suppressed(acting, effects, who, facts), out = new Map();
    for (const e of [...acting, ...waiting])
        for (const outer of e.conditions)
            if (!immune.has(outer))
                for (const c of wholeState(outer)) {
                    const causes = out.get(c) ?? [];
                    if (!causes.includes(e))
                        out.set(c, [...causes, e]);
                }
    return out;
}
export const incapacitated = (effects, who, facts) => conditionsOf(effects, who, facts).has(incapable);
function live(effects, who, facts) {
    const { acting, waiting } = standing(effects, who, facts), immune = suppressed(acting, effects, who, facts);
    const slips = slipping(effects, who), slows = (e, mod) => slips && "stat" in mod && mod.stat === "speed" && ((mod.times ?? 1) < 1 || (mod.flat ?? 0) < 0) && byMagic(e);
    return [...ownMods(who, facts), ...acting.flatMap((e) => e.mods.filter(mod => !slows(e, mod)).map(mod => ({ mod, why: why(e, mod.label), effect: e }))),
        // Состояния не вытесняют друг друга: у испуга от двух врагов два источника.
        ...[...acting, ...waiting].flatMap(e => stateMods(e, e.conditions.filter(c => !immune.has(c))))];
}
/** Не смешиваем дальность слабого света с кругом более сильного. PHB RU, с. 275. */
export const carriedLights = (effects, who) => live(effects, who).flatMap(({ mod, effect }) => "light" in mod ? [{ power: effect?.rule && byMagic(effect) ? effect.power : 0, bright: mod.light.bright, dim: mod.light.bright + mod.light.dim }] : []);
/** Дальность зрения и света в футах от носителя. Свет нескольких источников не суммируется. */
export function visionWith(effects, who, darkvision = 0) {
    let bright = 0, dim = 0;
    for (const { mod } of live(effects, who)) {
        // PHB RU, с. 185. Слепое и истинное зрение в темноте видят не хуже тёмного.
        if ("sense" in mod && ["darkvision", "blindsight", "truesight"].includes(mod.sense))
            darkvision = Math.max(darkvision, mod.feet);
        if ("light" in mod) {
            bright = Math.max(bright, mod.light.bright);
            dim = Math.max(dim, mod.light.bright + mod.light.dim);
        }
    }
    return { darkvision, ...(dim ? { light: { bright, dim } } : {}) };
}
/** На сколько футов носитель видит невидимое: «Третий глаз», PHB RU, с. 119, «Истинное зрение», с. 238. */
export const seesInvisible = (effects, who) => effects.some(e => e.on === who && e.mods.some(mod => "sense" in mod))
    ? live(effects, who).reduce((feet, { mod }) => "sense" in mod && (mod.sense === "invisible" || mod.sense === "truesight") ? Math.max(feet, mod.feet) : feet, 0) : 0;
/** Стоит ли этот в том же месте, от которого наложение. */
const shareZone = (effects, { zone }, who) => effects.some(e => e.on === who && e.zone === zone);
/** Тот ли это удар: оружием, вблизи или издали. */
const blowFits = ({ blow } = {}, { weapon, melee }) => !blow || (blow === "melee" ? !!melee : !!weapon && (blow === "weapon" || melee === false));
/** undefined — не хватает факта, need говорит какого. */
export function holds(when, s) {
    if (!when)
        return { ok: true };
    const { facts, bearer, other } = s, source = s.effect?.from;
    const answers = [];
    if (when.source)
        answers.push([source === undefined ? undefined : when.source === "visible" ? facts?.sees?.(bearer, source) : facts?.near?.(bearer, source), "source"]);
    if (when.attacker) {
        const near = other === undefined ? undefined : when.attacker === "visible" ? facts?.sees?.(bearer, other) : facts?.near?.(other, bearer);
        answers.push([when.attacker === "beyond5" && near !== undefined ? !near : near, "attacker"]);
    }
    if (when.visible)
        answers.push([other === undefined ? undefined : facts?.sees?.(other, bearer), "target"]);
    if (when.later) {
        const now = facts?.now?.(), since = s.effect?.since;
        answers.push([!now || !since || now.turn === source && !(now.turn === since.turn && now.round === since.round), "source"]);
    }
    if (when.fooled)
        answers.push([other === undefined ? undefined : facts?.fooled?.(other, bearer) ?? facts?.sees?.(other, bearer), "target"]);
    if (when.besideSource !== undefined) {
        const feet = source === undefined || other === undefined ? undefined : facts?.feet?.(source, other);
        answers.push([feet === undefined ? undefined : feet <= when.besideSource && facts?.sees?.(source, other) !== false, "other"]);
    }
    if (when.unseen)
        answers.push([!(other !== undefined && facts?.sees?.(other, bearer)), "target"]);
    if (when.ally)
        answers.push([source === undefined || other === undefined ? undefined : other !== source && facts?.ally?.(source, other), "other"]);
    if (when.pack)
        answers.push([other === undefined ? undefined : facts?.pack?.(bearer, other), "pack"]);
    if (when.outside)
        answers.push([other === undefined || s.effect?.zone === undefined ? undefined : !shareZone(s.effects, s.effect, other), "other"]);
    if (when.kin !== undefined)
        answers.push([!s.effect || source === undefined ? undefined : facts?.kin?.(bearer, s.effect.key, source, when.kin), "other"]);
    if (when.chase)
        answers.push([!!s.chase, "other"]);
    if (when.hit)
        answers.push([s.hit, "other"]);
    if (when.strike) {
        const { mode, type } = when.strike;
        answers.push([s.strike && (!mode || mode === s.strike.mode) && (!type || type.some(t => s.strike.types.includes(t))), "other"]);
    }
    if (when.capable)
        answers.push([!incapacitated(s.effects, bearer, facts), "other"]);
    if (when.able)
        answers.push([able(s.effects, bearer, facts), "other"]);
    if (when.elsewhere)
        answers.push([other === undefined || source === undefined ? undefined : other !== source, "other"]);
    if (when.atSource)
        answers.push([other === undefined || source === undefined ? undefined : other === source, "other"]);
    if (when.other)
        answers.push([other === undefined ? undefined : facts?.fits?.(other, when.other, bearer), "other"]);
    if (when.target)
        answers.push([other === undefined ? undefined : facts?.fits?.(other, when.target, bearer), "target"]);
    if (when.hp) {
        const hp = facts?.hp?.(bearer);
        answers.push([hp === undefined ? undefined : (hp > 0) === (when.hp === "positive"), "other"]);
    }
    if (when.tookDamage || when.notTookDamage) {
        const took = facts?.took?.(bearer), of = (types) => took && took.some(t => !types.length || types.includes(t));
        if (when.tookDamage)
            answers.push([of(when.tookDamage), "other"]);
        if (when.notTookDamage) {
            const hurt = of(when.notTookDamage);
            answers.push([hurt === undefined ? undefined : !hurt, "other"]);
        }
    }
    if (when.notIn) {
        const inside = facts?.inside?.(bearer);
        answers.push([inside && !inside.some(place => when.notIn.includes(place)), "other"]);
    }
    if (when.hurt)
        answers.push([undefined, "other"]);
    if (when.magic)
        answers.push([s.magic, "magic"]);
    if (when.focused)
        answers.push([facts?.focused?.(bearer) ?? s.effects.some(e => e.from === bearer && e.until.some(u => "concentration" in u)), "other"]);
    if (answers.some(([ok]) => ok === false))
        return { ok: false };
    const missing = answers.find(([ok]) => ok === undefined);
    return missing ? { ok: undefined, need: missing[1] } : { ok: true };
}
/** Дееспособен, и скорость не обнулена: иначе «Уклонение» теряется (PHB RU, с. 193). */
const able = (effects, who, facts) => !incapacitated(effects, who, facts)
    && !live(effects, who, facts).some(({ mod }) => "stat" in mod && mod.stat === "speed" && mod.times === 0);
// ── Броски ──
const skillsOf = (skill, chosen) => "choose" in skill ? [chosen?.[skill.choose] ?? ""] : skill;
const sameTurn = (a, b) => !!b && a.round === b.round && a.turn === b.turn;
/** Чьё проклятие открывает носителя этой атаке. «Путь к могиле», XGE RU, с. 34: бьёт сам источник или его союзник. */
/** Что лечащее заклинание этого существа даёт сверх себя: кость или число, кому и от какого эффекта. */
export const afterHealOf = (effects, who, facts) => live(effects, who, facts).flatMap(({ mod, why, effect }) => "afterHeal" in mod ? [{ dice: mod.afterHeal, ...(mod.recipients && { recipients: mod.recipients }), ...(mod.within !== undefined && { within: mod.within }), name: why.label, ...(effect?.key && { key: effect.key }) }] : []);
export const exposedTo = (effects, target, attacker, facts) => live(effects, target, facts)
    .find(({ mod, effect }) => "exposed" in mod && !!effect?.from && (effect.from === attacker || facts?.ally?.(effect.from, attacker)))?.why;
const wider = { initiative: "check", death: "save", concentration: "save" };
const abilityOf = { initiative: "dex", concentration: "con" };
/** Инициатива — проверка Ловкости, спасбросок от смерти и концентрация — спасброски (PHB RU, с. 189, 197, 203). */
const covers = (to, kind) => to.includes(kind) || (wider[kind] !== undefined && to.includes(wider[kind]));
const once = (list, r) => { if (!list.some(x => x.label === r.label && x.source === r.source))
    list.push(r); };
const planDice = (dice, e, label, sign = 1) => Array.from({ length: dice.n }, () => ({ d: dice.d,
    ...(sign < 0 ? { negative: true } : {}), source: label, ...(e ? { by: e.uid } : {}) }));
const words = { attack: "атакам", save: "спасброскам", check: "проверкам характеристик", damage: "урону" };
const short = { str: "СИЛ", dex: "ЛОВ", con: "ТЕЛ", int: "ИНТ", wis: "МДР", cha: "ХАР" };
/** Одна подпись помехи и преимущества для листа и стола. Что действует только на этот бросок, называет себя одним именем: «Дикий инстинкт». */
const modeText = (label, mode, to, ability) => {
    const what = to.flatMap(k => words[k] ?? []).join(" и ");
    return what ? `${label}: ${mode === "advantage" ? "преимущество" : "помеха"} ${what}${ability ? " " + short[ability] : ""}` : label;
};
const perilWord = { poison: "яда", charmed: "очарования", frightened: "испуга", paralyzed: "паралича" };
/** Вопрос к игроку или ГМу, когда факта нет. */
export const hintText = ({ label, need, mod }) => need === "sight" ? label + ": провал, если нужно зрение" : need === "hearing" ? label + ": провал, если нужен слух"
    : need === "ability" ? label + ": уточните характеристику" : need === "source" && "to" in mod ? `${label}: ${mod.mode === "advantage" ? "преимущество" : "помеха"}, пока виден источник`
        : need === "magic" ? label + ": преимущество против магии" : need === "pack" ? label + ": преимущество, если рядом с целью союзник"
            : need === "threat" && "to" in mod && mod.versus?.includes("alone") ? `${label}: +${mod.flat ?? 0}, если нацелено на него одного`
                : need === "threat" && "to" in mod ? label + ": преимущество против " + (mod.versus ?? []).flatMap(c => perilWord[c] ?? []).join(" и ")
                    : need === "social" ? label + ": преимущество, если это общение" : need === "attacker" ? label + ": зависит от расстояния до атакующего" : label + ": решает мастер";
/** Что эффекты добавляют к одному броску: свои и, для атаки, висящие на цели. */
export function rollMods(effects, q, facts) {
    const out = { advantage: [], disadvantage: [], dice: [], parts: [], offers: [], uses: [], unknown: [] };
    const ability = q.ability ?? abilityOf[q.kind], check = q.kind === "check" || q.kind === "initiative";
    const saves = q.kind === "save" || q.kind === "concentration";
    const source = q.kind === "save" ? q.saveFrom : q.kind === "check" ? q.escapeFrom : undefined;
    const defense = source && facts?.preyDefense?.(q.who, source);
    if (defense)
        out.dice.push(defense);
    for (const { mod, why, effect } of live(effects, q.who, facts)) {
        const ask = (need) => out.unknown.push({ ...why, need, mod });
        if ("autoFail" in mod && saves && ability && mod.autoFail.includes(ability))
            out.autoFail ??= why;
        if ("failCheck" in mod && check) {
            if (q.needs === undefined)
                ask(mod.failCheck[0]);
            else if (q.needs !== "none" && mod.failCheck.includes(q.needs))
                out.autoFail ??= why;
        }
        if (!("to" in mod) || !covers(mod.to, q.kind))
            continue;
        if (q.alertTarget && mod.when?.unseen && mod.mode === "advantage")
            continue;
        if (!blowFits(mod.when, q))
            continue;
        if (mod.skill && !skillsOf(mod.skill, effect?.chosen).some(id => id === q.skill))
            continue;
        if (mod.needs && mod.needs !== q.needs)
            continue;
        if (mod.versus && q.threat && !mod.versus.some(c => q.threat.includes(c)))
            continue;
        if (mod.turn && effect?.used && sameTurn(effect.used, facts?.now?.()))
            continue;
        if (mod.arms !== undefined && !takesArms(effect, mod.arms, q.arms))
            continue;
        if (mod.ability) {
            const chosen = typeof mod.ability === "string" ? mod.ability : effect?.chosen?.[mod.ability.choose];
            if (chosen === undefined) {
                ask("ability");
                continue;
            }
            if (chosen !== ability)
                continue;
        }
        // Чем грозит провал, знает тот, кто заставил: дома лист только напоминает о своём.
        if (mod.versus && !q.threat) {
            if (!effect && q.kind === "save")
                ask("threat");
            continue;
        }
        const { ok, need } = holds(mod.when, { effects, bearer: q.who, effect, other: q.target, magic: q.kind === "concentration" || q.kind === "death" ? false : q.magic, facts });
        if (ok === false)
            continue;
        // Кость по выбору предложит стол, листу дома спрашивать о ней нечего.
        if (ok === undefined) {
            if (!mod.ask)
                ask(need);
            continue;
        }
        if (mod.least)
            out.min = Math.max(out.min ?? 0, mod.least);
        if (mod.reroll) {
            const faces = !effect && sharedLuck(effects, q.who) ? mod.reroll.filter(n => n !== 1) : mod.reroll;
            if (faces.length)
                out.reroll = [...new Set([...out.reroll ?? [], ...faces])];
        }
        if (mod.mode)
            once(out[mod.mode], { ...why, text: modeText(why.label, mod.mode, mod.to, mod.ability && ability) });
        if (mod.dice) {
            const dice = planDice(mod.dice, effect, why.label, mod.sign);
            if (mod.ask)
                out.offers.push(...dice.map(die => ({ uid: effect?.uid ?? "", label: why.label, die })));
            else
                out.dice.push(...dice);
        }
        const learned = mod.mastery && (saves && ability ? facts?.mastery?.(q.who, { save: ability }) : q.skill !== undefined ? facts?.mastery?.(q.who, { skill: q.skill }) : 0);
        if (learned)
            out.parts.push({ label: why.label, ...(why.source ? { source: why.source } : {}), value: learned });
        if (mod.flat)
            out.parts.push({ label: why.label, ...(why.source ? { source: why.source } : {}), value: mod.flat * (mod.sign ?? 1) });
        if (!mod.ask && effect?.until.some(u => "uses" in u) && !out.uses.includes(effect.uid))
            out.uses.push(effect.uid);
    }
    if (q.target !== undefined && (q.kind === "attack" || check))
        for (const { mod, why, effect } of live(effects, q.target, facts)) {
            const ask = (need) => out.unknown.push({ ...why, need, mod });
            if ("crit" in mod && q.kind === "attack") {
                const near = facts?.near?.(q.who, q.target);
                if (near === undefined)
                    ask("attacker");
                else if (near)
                    out.criticalOnHit ??= why;
            }
            if ("critFrom" in mod && q.kind === "attack" && effect?.from === q.who)
                out.critFrom = Math.min(out.critFrom ?? 20, mod.critFrom);
            if (!("against" in mod) || mod.by === "source" && effect?.from !== q.who)
                continue;
            if (mod.against === "social") {
                if (!check || effect?.from !== q.who || q.social === false)
                    continue;
                if (q.social === undefined)
                    ask("social");
                else
                    once(out[mod.mode], why);
            }
            else if (q.kind === "attack") {
                if (q.alertTarget && mod === unseenAttacker || !blowFits(mod.when, q))
                    continue;
                const { ok, need } = holds(mod.when, { effects, bearer: q.target, effect, other: q.who, chase: q.chase, facts });
                if (ok === undefined)
                    ask(need);
                else if (ok) {
                    once(out[mod.mode], why);
                    if (effect?.until.some(u => "uses" in u) && !out.uses.includes(effect.uid))
                        out.uses.push(effect.uid);
                }
            }
        }
    return out;
}
/** КД, скорость, максимум хитов поверх обычного расчёта. Сначала прибавки, затем умножение вниз, затем нижняя граница.
 *  only — часть расчёта: приложение само ставит прибавку до истощения, а полёт и плавание только умножает. */
export function statWith(effects, who, stat, base, facts, only, /** Против кого, если это важно. */ other) {
    const parts = [], mods = live(effects, who, facts).filter(({ mod, effect }) => "stat" in mod && mod.stat === stat && (!mod.when || holds(mod.when, { effects, bearer: who, effect, other, facts }).ok));
    let value = base;
    const set = (next, { label, source }) => {
        if (next !== value)
            parts.push({ label, ...(source ? { source } : {}), value: next - value });
        value = next;
    };
    if (only !== "times")
        for (const { mod, why } of mods)
            if (mod.flat)
                set(value + mod.flat, why);
    if (only !== "flat")
        for (const { mod, why } of mods)
            if (mod.times !== undefined)
                set(Math.floor(value * mod.times), why);
    if (!only)
        for (const { mod, why } of mods)
            if (mod.min !== undefined && value < mod.min)
                set(mod.min, why);
    return { value, parts };
}
/** Другая основа КД без доспеха: «Доспехи мага». */
export const acBases = (effects, who, facts) => live(effects, who, facts)
    .flatMap(({ mod, why }) => "acBase" in mod ? [{ ...why, base: mod.acBase, plus: mod.plus }] : []);
/** Способы движения, которых у существа не было: «Полёт». */
export const extraSpeeds = (effects, who, facts) => live(effects, who, facts)
    .flatMap(({ mod, why }) => "gives" in mod ? [{ ...why, mode: mod.gives, feet: mod.feet }] : []);
/** КД со всеми наложениями: сначала лучшая основа, затем прибавки и нижняя граница. Смена основы видна в parts под именем эффекта. */
export function armorClass(effects, who, { ac, bare, mods }, facts, /** Кто бьёт. */ other) {
    let value = ac, parts = [];
    if (bare !== undefined)
        for (const { label, source, base, plus } of acBases(effects, who, facts)) {
            const option = plus.reduce((n, a) => n + (mods?.[a] ?? 0), base + bare);
            if (option > value) {
                value = option;
                parts = [{ label, ...(source ? { source } : {}), value: option - ac }];
            }
        }
    const rest = statWith(effects, who, "ac", value, facts, undefined, other);
    return { value: rest.value, parts: [...parts, ...rest.parts] };
}
/** Все скорости с наложениями. Прибавка идёт только ходьбе, данный эффектом способ движения берётся, если он быстрее своего.
 *  Затем множители всем видам, каждый с округлением вниз, истощение первым. Нельзя двигаться — везде 0. Чего у существа нет, того нет и в ответе. */
export function speedsWith(effects, who, own, facts) {
    const out = { ...own, walk: statWith(effects, who, "speed", own.walk, facts, "flat").value };
    for (const { mode, feet } of extraSpeeds(effects, who, facts))
        out[mode] = Math.max(out[mode] ?? 0, feet === "walk" ? out.walk : feet);
    // PHB RU, с. 219. «Единственный способ перемещения цели — скорость полёта».
    const sole = live(effects, who, facts).flatMap(({ mod }) => "gives" in mod && mod.only ? [mod] : [])[0];
    if (sole)
        for (const mode of Object.keys(out))
            out[mode] = mode !== sole.gives ? 0 : sole.feet === "walk" ? out.walk : sole.feet;
    if (out.fly && live(effects, who, facts).some(({ mod }) => "grounded" in mod))
        out.fly = 0;
    const times = live(effects, who, facts).flatMap(({ mod, effect }) => "stat" in mod && mod.stat === "speed" && mod.times !== undefined ? [{ by: mod.times, first: !!effect && isExhaustion(effect) }] : [])
        .sort((a, b) => Number(b.first) - Number(a.first));
    const still = !!forbidden(effects, who, "move", facts) || !!liftOf(effects, who, facts);
    return Object.fromEntries(Object.entries(out).filter(([, feet]) => feet !== undefined)
        .map(([mode, feet]) => [mode, still ? 0 : times.reduce((n, { by }) => Math.floor(n * by), feet)]));
}
export function turnLimits(effects, who, facts) {
    const limits = {};
    if (!effects.some(e => e.on === who && e.mods.some(m => "limit" in m)))
        return limits;
    for (const { mod, why } of live(effects, who, facts))
        if ("limit" in mod) {
            const previous = limits[mod.limit];
            if (!previous || previous.n > mod.n)
                limits[mod.limit] = { n: mod.n, why };
        }
    return limits;
}
/** Новая атака, уже оплаченное продолжение серии либо цена начала действия. */
export function turnLimit(limits, t, cost) {
    if (cost === "attack") {
        if (limits?.attacks && (t.attacks ?? 0) >= limits.attacks.n)
            return limits.attacks.why.label + " · атак нет";
        return;
    }
    if (cost !== "action" && cost !== "bonus")
        return;
    const cap = limits?.oneOf;
    if (cap && Number(!!t.action) + Number(!!t.bonus) + Number(!!t.limited) >= cap.n)
        return cap.why.label + " · что-то одно";
}
/** Действие уже обещано заклинанию не ниже этого круга. */
export const owesSpell = (effects, who) => live(effects, who).flatMap(({ mod }) => "casting" in mod ? [mod.casting] : [])[0];
/** На сколько футов поднят над землёй заклинанием: «Левитация», PHB RU, с. 234. */
export const liftOf = (effects, who, facts) => live(effects, who, facts).reduce((n, { mod }) => "lifted" in mod ? Math.max(n, mod.lifted) : n, 0);
/** Причина отказа: «Парализованный». ГМ может провести действие принудительно, это решает стол.
 *  Что запрещает действия, запрещает и бонусные (PHB RU, с. 189). */
export const forbidden = (effects, who, what, facts) => live(effects, who, facts).find(({ mod }) => "forbid" in mod && (mod.forbid.includes(what) || (what === "bonus" && mod.forbid.includes("action"))))?.why;
/** PHB RU, с. 104. Когда другие не слышат героя (89–90), речь остаётся
 * возможной. Спрошенная способность должна требовать именно слышимости. */
export function inaudible(effects, who, deafened, listener) {
    if (deafened || forbidden(effects, who, "audible"))
        return true;
    // PHB RU, с. 232. Речь не проходит через границу, по одну сторону слышно как обычно.
    if (!listener)
        return false;
    const outside = (from, id, other, to) => from.some(e => e.on === id && e.zone !== undefined
        && e.mods.some(mod => "blocks" in mod && mod.blocks === "sound:border") && !shareZone(other, e, to));
    const heard = listener.effects ?? [];
    return outside(effects, who, heard, listener.id) || outside(heard, listener.id, effects, who);
}
/** Нельзя атаковать очаровавшего и приближаться к тому, кто напугал. */
export const forbiddenToward = (effects, who, other, what, facts) => live(effects, who, facts).find(({ mod, effect }) => effect?.from === other && "forbid" in mod && mod.forbid.includes(what))?.why;
/** Почему этот не бьёт вслед идущему, хотя реакция есть: «Щегольство» и «Эфирный шаг», XGE RU, с. 49, 54. */
export const spared = (effects, guard, mover, facts) => live(effects, guard, facts).find(({ mod, effect }) => "chases" in mod && effect?.from !== mover)?.why ?? live(effects, mover, facts).find(({ mod }) => "slips" in mod)?.why;
/** Лишняя атака в действии «Атака»: чьё это наложение и что она добавляет. */
export function extraStrike(effects, who, facts) {
    if (!effects.some(e => e.on === who && e.mods.some(mod => "extraStrike" in mod)))
        return;
    for (const { mod, why, effect } of live(effects, who, facts))
        if ("extraStrike" in mod && effect)
            return { uid: effect.uid, label: why.label, dice: mod.extraStrike };
}
/** Сколько ударов оружием в действии «Атака» с тем, что сейчас на герое. */
export const strikesWith = (effects, who, perAction) => Math.max(perAction, giftedStrikes(effects, who)) + (extraStrike(effects, who) ? 1 : 0);
/** Сколько ударов в действии «Атака» даёт заклинание само: «Трансформация Тензера», XGE RU, с. 167. */
export const giftedStrikes = (effects, who) => live(effects, who).reduce((n, { mod }) => "attacks" in mod ? Math.max(n, mod.attacks) : n, 0);
/** Труднопроходимая местность не задерживает. */
export const unhindered = (effects, who) => effects.some(e => e.on === who && e.mods.some(mod => "ignores" in mod && mod.ignores.includes("difficult")));
/** Каким оружием бьют под этим наложением. Пока оружие не названо, подходит любое: первое, которым ударят, и станет выбранным, см. boundArms. */
const takesArms = (effect, key, arms) => arms !== undefined && [arms, undefined].includes(effect?.chosen?.[key]);
const suitsArms = ({ fist: bare, only, plain, shot }, { base, magical, fist, ranged }) => !!fist === !!bare && (!only || !!base && only.includes(base)) && !(plain && magical) && !(shot && !ranged);
/** Наложения на оружие, которым бьют: какое подходит, то и действует. Остальные на этот удар не влияют. */
export const armsEffects = (effects, who, arms) => effects.filter(e => e.on !== who || e.mods.every(mod => !("weapon" in mod)
    || (mod.weapon.arms === undefined ? suitsArms(mod.weapon, arms) : e.chosen?.[mod.weapon.arms] === arms.id || e.chosen?.[mod.weapon.arms] === undefined && suitsArms(mod.weapon, arms))));
/** Первый удар закрепляет наложение за этим оружием. */
export const boundArms = (effects, who, arms) => bindings(armsEffects(effects, who, arms), who);
const bindings = (effects, who) => live(effects, who)
    .flatMap(({ mod, effect }) => "weapon" in mod && effect && mod.weapon.arms !== undefined && effect.chosen?.[mod.weapon.arms] === undefined ? [{ uid: effect.uid, key: mod.weapon.arms }] : []);
export const inHand = (effects, who, arms, blow) => replacement(armsEffects(effects, who, arms), who, blow);
function replacement(effects, who, blow) {
    for (const { mod, why } of live(effects, who))
        if ("weapon" in mod) {
            const { die, shot, mod: skill, type: kind } = mod.weapon;
            if (shot)
                return { toHit: blow.toHit, damage: formatDice({ dice: [{ n: shot.dice.n, d: shot.dice.d }], flat: shot.dice.plus ?? 0 }), type: shot.type, label: why.label };
            if (!die && skill === undefined)
                continue;
            const more = blow.own === undefined ? 0 : Math.max(0, (skill ?? blow.own) - blow.own), { dice, flat } = parseDice(blow.damage);
            // PHB RU, с. 195, 277. У кулака кости нет, там 1. Своя кость больше — остаётся своя.
            if (die && !dice.length)
                return { toHit: blow.toHit + more, damage: formatDice({ dice: [{ n: 1, d: die }], flat: flat - 1 + more }), ...(kind && { kind }), label: why.label };
            return { ...(kind && { kind }), toHit: blow.toHit + more, damage: formatDice({ dice: dice.map((one, i) => i || !die ? one : { ...one, d: Math.max(one.d, die) }), flat: flat + more }), label: why.label };
        }
}
/** PHB RU, с. 147, 224, 240, 277. Базовый удар до к20. Только стол подтвердит выбор оружия и расход.
 * У метательного оружия с двумя дистанциями выстрел может заменить весь урон только при броске. */
export function prepareWeapon(all, who, weapon, { ranged, own, thrown }) {
    const { id, base = id, magical, unarmed, damage, toHit } = weapon;
    const arms = { id, base, magical, fist: unarmed || id === "unarmed", ranged };
    const effects = armsEffects(all, who, arms), blow = { damage, toHit, own }, held = replacement(effects, who, blow);
    const attack = held ? { ...weapon, damage: held.damage, toHit: held.toHit } : weapon;
    if (held?.type) {
        attack.damageType = held.type;
        delete attack.extraDamage;
    }
    else if (held?.kind)
        attack.damageType = held.kind;
    if (held && held.toHit !== toHit)
        delete attack.ability;
    const far = thrown && !ranged && all.some(e => e.on === who && e.mods.some(mod => "weapon" in mod && mod.weapon.shot))
        ? inHand(all, who, { ...arms, ranged: true }, blow) : undefined;
    return { attack, effects, arms, held, bound: bindings(effects, who),
        shot: far?.type && { type: far.type, formula: far.damage },
        uses: ranged ? effects.filter(e => e.on === who && e.mods.some(mod => "onHit" in mod && mod.onHit.shot || "weapon" in mod && mod.weapon.shot)).map(e => e.uid) : [] };
}
/** Урон оружием от этой характеристики вдвое меньше: «Луч слабости», PHB RU, с. 236. */
/** XGE RU, с. 147. Потоки в одной клетке не делят одно падение несколько раз. */
export const halvesFall = (effects, who, facts) => live(effects, who, facts).some(({ mod }) => "halfFall" in mod);
export const halvesDamage = (effects, who, ability, facts) => ability && live(effects, who, facts).find(({ mod }) => "halves" in mod && mod.halves === ability)?.why;
/** Кто нападает на носителя, сначала спасается: «Убежище», PHB RU, с. 284. */
export const guardOf = (effects, who, facts) => { for (const { mod, why } of live(effects, who, facts))
    if ("guard" in mod)
        return { check: mod.guard, why }; };
/** Двойники: сколько их осталось, говорит запас применений. PHB RU, с. 252. */
export const imagesOf = (effects, who, facts) => {
    for (const { mod, effect, why } of live(effects, who, facts))
        if ("images" in mod && effect)
            return { uid: effect.uid, label: why.label, left: effect.until.reduce((n, u) => "uses" in u ? u.uses : n, mod.images) };
};
/** PHB RU, с. 252. С такой грани к20 удар достаётся двойнику, и такой у него КД. */
export const imageFrom = (left) => left >= 3 ? 6 : left === 2 ? 8 : 11;
export const imageArmor = (dex) => 10 + dex;
/** Кому достаётся тот же урон: «Охраняющая связь», PHB RU, с. 252. */
export const sharedWith = (effects, who, facts) => live(effects, who, facts)
    .flatMap(({ mod, effect, why }) => "shares" in mod && effect?.from && effect.from !== who ? [{ from: effect.from, why }] : []);
/** Оружие в руке стало магическим: «Священное оружие», PHB RU, с. 86. */
export const hallowed = (effects, who, arms) => live(effects, who)
    .some(({ mod, effect }) => "weapon" in mod && !!mod.weapon.magical && mod.weapon.arms !== undefined && takesArms(effect, mod.weapon.arms, arms));
/** На цели метка этого героя: «Скрытая атака» не ждёт преимущества. XGE RU, с. 51. */
export const openedBy = (effects, target, who, facts) => live(effects, target, facts).some(({ mod, effect }) => "opens" in mod && effect?.from === who);
/** Дополнительные действия с ограничением: «Ускорение». */
export const granted = (effects, who, facts) => live(effects, who, facts)
    .flatMap(({ mod, why }) => "grant" in mod ? [{ ...why, only: mod.only }] : []);
/** Эффект целиком гасит это правило: «Щит» против «Волшебной стрелы». */
export const blocks = (effects, who, rule, facts) => live(effects, who, facts).find(({ mod }) => "blocks" in mod && mod.blocks === rule)?.why;
/** Заклинание наложено снаружи и до этого существа не доходит. level — круг самого заклинания. */
export const shutOut = (effects, who, caster, level, facts, school) => live(effects, who, facts)
    .find(({ mod, effect }) => ("blocks" in mod && school !== undefined && mod.blocks === "school:" + school) ||
    "blocksUpTo" in mod && (mod.blocksUpTo === "all" || level <= mod.blocksUpTo) && !(effect && shareZone(effects, effect, caster)))?.why;
/** PHB RU, с. 243. Магический датчик видит клетку, но не защищённое существо. */
export const veiled = (effects, who) => effects.some(e => e.mods.some(mod => "blocks" in mod && mod.blocks === "magic:sensor")) && !!blocks(effects, who, "magic:sensor");
/** Почему максимум хитов этого существа не уменьшить. */
export const keepsMax = (effects, who, facts) => live(effects, who, facts).find(({ mod }) => "keeps" in mod)?.why;
export const crawling = (effects, who, facts) => live(effects, who, facts).some(({ mod }) => "move" in mod && mod.move === "crawl");
/** PHB RU, с. 234 и 237. Запрет сильнее наибольшего лечения. На временные хиты не действует. */
export function healingRule(effects, who, facts) {
    const rules = live(effects, who, facts).flatMap(({ mod }) => "heals" in mod ? [mod.heals] : []);
    return rules.includes("none") ? "none" : rules[0];
}
export function protectionFrom(effects, who, type, facts, magical, weapon) {
    const out = { reasons: [] };
    for (const { mod, why, effect } of live(effects, who, facts)) {
        if ("chosenDamage" in mod && mod.how === "resist" && effect?.chosen?.[mod.chosenDamage] === type) {
            out.resistant = true;
            once(out.reasons, why);
        }
        if (!("damage" in mod) || !(mod.damage === "all" || mod.damage.includes(type)) || (magical && mod.from === "nonmagical") || (!weapon && mod.from === "weapon")
            || (weapon && magical && mod.from === "exceptMagicWeapon"))
            continue;
        out[mod.how === "resist" ? "resistant" : mod.how === "immune" ? "immune" : "vulnerable"] = true;
        once(out.reasons, why);
    }
    if (out.resistant && resistLost(effects, who, type, facts))
        delete out.resistant;
    return out;
}
/** Успех спасброска, который оставил бы половину урона, не оставляет ничего: «Круг силы», PHB RU, с. 233. */
export const shrugsOff = (effects, who, magic, facts) => live(effects, who, facts).find(({ mod, effect }) => "evasion" in mod && holds(mod.when, { effects, bearer: who, effect, magic, facts }).ok)?.why;
/** Чем в счётчиках хода отмечена доплата «раз в свой ход». */
export const riderKey = (e) => "hit:" + e.key;
/** Доплата к попаданию attacker по target: метка на цели или усиление на самом атакующем. weapon — вид урона оружия, которым ударили:
 *  без него доплата к удару оружием не действует. */
export const hitExtras = (effects, attacker, target, facts, weapon, melee = false, { arms, keen, blow } = {}) => [
    ...live(effects, target, facts).filter(({ mod, effect }) => "onHit" in mod && mod.by === "source" && effect?.from === attacker),
    ...live(effects, attacker, facts).filter(({ mod }) => "onHit" in mod && mod.by === "bearer"),
].flatMap(({ mod, why, effect }) => {
    if (!("onHit" in mod) || (mod.onHit.weapon && !weapon) || (mod.onHit.melee && !melee) || (mod.onHit.arms !== undefined && !takesArms(effect, mod.onHit.arms, arms))
        || (mod.onHit.ranged && melee) || (mod.onHit.within !== undefined && !((facts?.feet?.(attacker, target) ?? Infinity) <= mod.onHit.within)))
        return [];
    const damage = mod.onHit.type;
    const type = damage === "weapon" ? weapon : damage === "blow" ? blow ?? weapon : typeof damage === "string" ? damage : damageTypes.find(t => t === effect?.chosen?.[damage.choose]);
    if (type === undefined)
        return [];
    const spends = !!effect && (!!effect.afterHit || effect.until.some(u => "uses" in u));
    const part = { ...why, ...(mod.by === "source" && { fromTarget: true }), ...(spends && { spends: effect.uid }), dice: keen && mod.onHit.keen || mod.onHit.dice, type, ...(mod.onHit.apart && { apart: true }), ...(mod.onHit.turn && effect && { turn: riderKey(effect) }), ...(mod.onHit.whole && { whole: true }) };
    return [part];
});
/** Прибавка источника к любому его урону по носителю, не только к попаданию: «Проклятие Ведьмовского клинка», XGE RU, с. 36. */
export const harmExtras = (effects, source, target, facts) => live(effects, target, facts)
    .flatMap(({ mod, why, effect }) => "onHit" in mod && mod.onHit.any && mod.by === "source" && effect?.from === source ? [{ ...why, dice: mod.onHit.dice, ...(typeof mod.onHit.type === "string" && mod.onHit.type !== "blow" && mod.onHit.type !== "weapon" && { type: mod.onHit.type }) }] : []);
const pickedType = (e, key) => damageTypes.find(t => t === e.chosen?.[key]);
/** Добавка к любому урону этих видов по носителю, не чаще раза в ход: когда сработала, стол отмечает у наложения. */
export const woundExtras = (effects, who, types, facts) => live(effects, who, facts).flatMap(({ mod, why, effect }) => {
    const type = "wound" in mod && effect ? pickedType(effect, mod.type.choose) : undefined;
    return type && effect && "wound" in mod && types.includes(type) && !(effect.used && sameTurn(effect.used, facts?.now?.())) ? [{ ...why, dice: mod.wound, type, uid: effect.uid }] : [];
});
/** Сопротивление этому виду урона пропало: «Проклятье стихий», XGE RU, с. 162. */
export const resistLost = (effects, who, type, facts) => live(effects, who, facts).some(({ mod, effect }) => "chosenDamage" in mod && mod.how === "lost" && !!effect && pickedType(effect, mod.chosenDamage) === type);
/** Почему цель удара выбирает случай, а не сам бьющий. */
export const astray = (effects, who, facts) => live(effects, who, facts).find(({ mod }) => "astray" in mod)?.why;
/** Наложения носителя, по которым who всегда знает, где он. */
export const trackedBy = (effects, bearer, who) => effects.some(e => e.on === bearer && e.from === who && e.mods.some(mod => "tracked" in mod));
/** Размер с наложенным: сначала рост до названного размера, затем на размер больше или меньше. */
export const grownSize = (own, effects) => {
    const mods = effects.flatMap(e => e.mods), grown = mods.reduce((size, mod) => "grows" in mod && sizeRank(mod.grows) > sizeRank(size) ? mod.grows : size, own);
    const step = mods.reduce((n, mod) => "sized" in mod ? n + mod.sized : n, 0);
    return step ? sizes[Math.min(sizes.length - 1, Math.max(0, sizes.indexOf(grown) + Math.sign(step)))] : grown;
};
// ── Словами ──
const sizeWord = { tiny: "крошечный", small: "маленький", medium: "средний", large: "большой", huge: "огромный", gargantuan: "громадный" };
const signed = (n) => (n < 0 ? "−" : "+") + Math.abs(n);
const modes = { fly: "полёт", swim: "плавание", climb: "лазание", burrow: "копание" }, stats = { ac: "КД", speed: "скорость", hpMax: "максимум хитов" };
const wards = { resist: "сопротивление", immune: "не действует", weak: "уязвимость" };
const bySense = (needs) => needs === "sight" ? " зрением" : needs === "hearing" ? " слухом" : "";
/** PHB RU, с. 92. Порядок видов задан записью и ничего не говорит о порядке существ на карте. */
export function presentKinds(rule, creatures, favored = false) {
    const limit = favored && rule.favored !== undefined ? rule.favored : rule.feet;
    return rule.presence.filter(kind => creatures.some(t => t.kind === kind && t.feet <= limit)).map(kind => creatureTypeNames[kind]);
}
function modLine(mod, chosen, left) {
    if ("to" in mod) {
        const where = mod.to.map(k => words[k] ?? { death: "спасброскам от смерти", initiative: "инициативе", concentration: "концентрации" }[k]).filter(Boolean).join(" и "), id = typeof mod.ability === "object" ? chosen?.[mod.ability.choose] : mod.ability;
        const what = mod.least ? "на к20 не меньше " + mod.least + " в" : mod.mode ? mod.mode === "advantage" ? "преимущество" : "помеха" : mod.mastery ? "владение" : [mod.dice && `${(mod.sign ?? 1) < 0 ? "−" : "+"}${mod.dice.n}к${mod.dice.d}`, mod.flat && signed(mod.flat * (mod.sign ?? 1))].filter(Boolean).join(" ");
        const skill = mod.skill && skillsOf(mod.skill, chosen).map(id => skills[id]?.name).filter(Boolean).join(", ");
        return `${mod.turn ? "раз в ход " : mod.ask ? "один раз " : ""}${what} ${where}${mod.when?.blow ? { weapon: " оружием", melee: " вблизи", ranged: " оружием издали" }[mod.when.blow] : ""}${mod.when?.outside ? " через край" : ""}${id ? " " + (short[id] ?? id) : ""}${skill ? " (" + skill + bySense(mod.needs) + ")" : ""}${mod.when?.magic ? " от магии" : ""}${mod.versus ? ": " + mod.versus.map(c => stateOf(c)?.name.toLowerCase() ?? c).join(", ") : ""}`;
    }
    if ("stat" in mod)
        return mod.flat ? mod.stat === "speed" ? signed(mod.flat) + " фт" : `${signed(mod.flat)} к ${mod.stat === "ac" ? "КД" : "максимуму хитов"}`
            : mod.min !== undefined ? `${stats[mod.stat]} не меньше ${mod.min}` : mod.times === 0 ? `${stats[mod.stat]} 0` : mod.times === 0.5 ? `${stats[mod.stat]} вдвое меньше` : `${stats[mod.stat]} ×${mod.times}`;
    if ("acBase" in mod)
        return [String(mod.acBase), ...mod.plus.map(a => short[a])].join(" + ");
    if ("gives" in mod)
        return modes[mod.gives] + (mod.feet === "walk" ? " как ходьба" : ` ${mod.feet} фт`);
    if ("grounded" in mod)
        return "полёт 0";
    if ("away" in mod)
        return "нет на поле";
    if ("leaps" in mod)
        return `прыжок ×${mod.leaps}`;
    if ("images" in mod)
        return `двойников: ${left ?? 0}`;
    if ("guard" in mod)
        return "нападающий сначала спасается";
    if ("shares" in mod)
        return "хозяин получает тот же урон";
    if ("halves" in mod)
        return `урон оружием от ${short[mod.halves]} вдвое меньше`;
    if ("damage" in mod)
        return mod.from === "weapon" ? "сопротивление ударам оружием"
            : mod.damage === "all" ? { resist: "сопротивление всему урону", immune: "урон не действует", weak: "уязвимость ко всему урону" }[mod.how]
                : wards[mod.how] + ": " + mod.damage.map(type => DAMAGE_TYPES[type]).join(", ") + (mod.from === "nonmagical" ? " без магии" : "");
    if ("conditionImmune" in mod)
        return "не действует: " + mod.conditionImmune.map(id => stateOf(id)?.name ?? id).join(", ");
    if ("weapon" in mod)
        return [mod.weapon.die && (mod.weapon.fist ? "безоружный удар 1к" : "оружие к") + mod.weapon.die, mod.weapon.magical && !mod.weapon.fist && "оружие магическое"].filter(Boolean).join(", ");
    if ("onHit" in mod) {
        const { dice, weapon, melee } = mod.onHit;
        return `+${dice.n ? dice.n + "к" + dice.d : dice.plus ?? 0} ${mod.onHit.any ? "к урону источника" : "урона при попадании"}${melee ? " вблизи" : mod.onHit.ranged ? " издали" : mod.onHit.within ? ` в ${mod.onHit.within} фт` : ""}${weapon ? " оружием" : ""}`;
    }
    if ("forbid" in mod)
        return mod.forbid.includes("action") ? "нет действий" : mod.forbid.includes("reaction") ? "нет реакций" : mod.forbid.includes("cast") ? "нет заклинаний" : undefined;
    if ("grant" in mod)
        return "ещё одно действие";
    if ("lifted" in mod)
        return `в воздухе, ${mod.lifted} фт`;
    if ("limit" in mod)
        return mod.limit === "attacks" ? mod.n ? `атак за ход: ${mod.n}` : "нет атак" : "действие или бонусное";
    if ("sense" in mod && mod.sense === "truesight")
        return "истинное зрение " + mod.feet + " фт";
    if ("sense" in mod && mod.sense === "darkvision")
        return "тёмное зрение " + mod.feet + " фт";
    if ("sense" in mod && mod.sense === "ethereal")
        return "Эфирный взгляд" + (mod.feet < 1000 ? ` в ${mod.feet} фт` : "");
    if ("sense" in mod && mod.sense === "invisible")
        return "видит невидимое" + (mod.feet < 1000 ? ` в ${mod.feet} фт` : "");
    if ("light" in mod)
        return [mod.light.bright && "яркий свет " + mod.light.bright + " фт", mod.light.dim && "тусклый свет " + mod.light.dim + " фт"].filter(Boolean).join(", ");
    if ("evasion" in mod)
        return "успех спасброска вместо половины урона — ничего";
    if ("heals" in mod)
        return mod.heals === "max" ? "лечение по максимуму" : "нельзя восстанавливать хиты";
    if ("seen" in mod)
        return "невидимость не помогает";
    if ("attacks" in mod)
        return `атак за действие: ${mod.attacks}`;
    if ("ignores" in mod)
        return mod.ignores.includes("restrained") ? "не опутать и не замедлить магией" : undefined;
    if ("extraStrike" in mod)
        return `ещё атака и +${mod.extraStrike.n}к${mod.extraStrike.d} к её урону`;
    if ("critFrom" in mod)
        return `крит с ${mod.critFrom}`;
    if ("chases" in mod)
        return "удары вслед только по источнику";
    if ("slips" in mod)
        return "вслед не бьют";
    if ("ethereal" in mod)
        return "Эфирный план";
    if ("casting" in mod)
        return "дальше заклинание";
    if ("strides" in mod)
        return "может пройти реакцией";
    if ("presence" in mod)
        return chosen?.presence;
    if ("senses" in mod)
        return "чувствует в " + mod.feet + " фт: " + mod.senses.map(type => creatureTypeNames[type]).join(", ");
    if ("opens" in mod)
        return "открыт для «Скрытой атаки»";
    if ("shelters" in mod)
        return mod.shelters === "source" ? "у источника укрытие ½" : "укрытие ½";
    if ("exposed" in mod)
        return "уязвим к урону следующего попадания";
    if ("afterHeal" in mod)
        return "его лечащие заклинания лечат ещё и рядом";
    if ("blocksUpTo" in mod)
        return mod.blocksUpTo === "all" ? "чужие заклинания не действуют" : `заклинания снаружи до ${mod.blocksUpTo} круга не действуют`;
    if ("keeps" in mod)
        return "максимум хитов не уменьшить";
    if ("leash" in mod)
        return `не отходит дальше ${mod.leash} фт`;
    if ("jump" in mod)
        return `прыжок${mod.vertical ? " вверх" : ""} +${mod.jump} фт`;
    if ("halfFall" in mod)
        return "падение ×½";
    if ("carry" in mod)
        return `груз ×${mod.carry}`;
    if ("grows" in mod)
        return "размер: " + sizeWord[mod.grows];
    if ("sized" in mod)
        return mod.sized > 0 ? "на размер больше" : "на размер меньше";
    if ("wound" in mod)
        return `+${mod.wound.n}к${mod.wound.d} к урону${chosen?.[mod.type.choose] ? ": " + DAMAGE_TYPES[chosen[mod.type.choose]] : ""}, раз в ход`;
    if ("tracked" in mod)
        return "не спрятаться от наложившего";
    if ("astray" in mod)
        return "цель удара — случайная";
    if ("against" in mod && mod.against === "attack")
        return (mod.mode === "advantage" ? "преимущество" : "помеха") + (mod.when?.blow === "ranged" ? " выстрелам" : " атакам") + " по цели" + (mod.when?.visible ? ", если её видно" : mod.when?.outside ? " через край" : "");
}
/** Что делает наложение, короткими строками: одна подпись для листа, телефона и ГМа. */
const dealtLines = (outcome, when) => outcome.flatMap(one => one.kind === "damage" ? one.parts.flatMap(({ dice, type }) => { const text = saysAmount(dice); return text && typeof type === "string" ? [`${when} ${text}: ${DAMAGE_TYPES[type]}`] : []; })
    : one.kind === "temp" ? [saysAmount(one.dice)].filter(Boolean).map(text => `${when} временные хиты: ${text}`) : []);
const saysAmount = (dice) => "fixed" in dice ? String(dice.fixed) : "n" in dice ? dice.n ? formatDice({ dice: [{ n: dice.n, d: dice.d }], flat: dice.plus ?? 0 }) : String(dice.plus ?? 0) : "";
const replyWords = { attackKnown: "напавшему вблизи", moves: "если пойдёт" };
export const effectLines = (e) => [...new Set([...(e.signs ?? []).map(sign => sign.say), ...dealtLines(e.tick?.outcome ?? [], "каждый ход"), ...(e.reacts ?? []).flatMap(({ at, outcome }) => replyWords[at] ? dealtLines(outcome, replyWords[at]) : []),
        ...e.mods.map(m => modLine(m, e.chosen, e.until?.find(u => "uses" in u)?.uses)).filter(x => x !== undefined), ...e.conditions.map(c => stateOf(c)?.name ?? c)])];
const rollWord = { save: "спасброски", check: "проверки", initiative: "инициатива", death: "спас от смерти", concentration: "концентрация" };
const isType = (type) => typeof type === "string" && type in DAMAGE_TYPES;
/** Чему нет понятного знака, тому два-три слова. */
function rareWord(mod) {
    if ("guard" in mod)
        return "сперва спасбросок";
    if ("shares" in mod)
        return "урон и хозяину";
    if ("halves" in mod)
        return `удары ${short[mod.halves]} ½`;
    if ("evasion" in mod)
        return "спасся — без урона";
    if ("heals" in mod)
        return mod.heals === "max" ? "макс. лечение" : "не лечится";
    if ("seen" in mod)
        return "виден всегда";
    if ("tracked" in mod)
        return "не спрятаться";
    if ("ignores" in mod)
        return "не опутать";
    if ("chases" in mod)
        return "вслед только ему";
    if ("strides" in mod)
        return "пройти реакцией";
    if ("opens" in mod)
        return "открыт";
    if ("shelters" in mod)
        return mod.shelters === "source" ? "у источника укрытие ½" : "укрытие ½";
    if ("exposed" in mod)
        return "уязвим к удару";
    if ("afterHeal" in mod)
        return "лечит и рядом";
    if ("blocksUpTo" in mod)
        return mod.blocksUpTo === "all" ? "магия не действует" : `магия до ${mod.blocksUpTo} круга не действует`;
    if ("keeps" in mod)
        return "максимум хитов цел";
    if ("leash" in mod)
        return `не дальше ${mod.leash} фт`;
    if ("extraStrike" in mod)
        return `ещё удар +${mod.extraStrike.n}к${mod.extraStrike.d}`;
}
function modSigns(mod, chosen, left, self) {
    if ("chosenDamage" in mod && mod.how === "resist") {
        const own = chosen?.[mod.chosenDamage];
        return [isType(own) ? { kind: "ward", how: "resist", types: [own], say: `${wards.resist}: ${DAMAGE_TYPES[own]}` } : { kind: "ward", how: "resist", types: [], word: "урон", say: "сопротивление выбранному урону" }];
    }
    const line = modLine(mod, chosen, left);
    if (!line)
        return [];
    // «Удар Зефира»: наложение тратится одним броском.
    const once = left === 1 && ("to" in mod || "onHit" in mod) ? "один раз " : "", say = once + (self ? line.replace(" по цели", " по вам") : line);
    if ("to" in mod) {
        const id = typeof mod.ability === "object" ? chosen?.[mod.ability.choose] : mod.ability, named = id && (short[id] ?? id);
        const skill = mod.skill && skillsOf(mod.skill, chosen).map(one => skills[one]?.name).filter(Boolean).join(", ");
        const what = mod.to.flatMap(k => k === "damage" ? [] : k === "attack" ? ["удар"] : k === "check" && skill ? [skill + bySense(mod.needs)] : named && k === "save" ? ["спас " + named] : named && k === "check" ? ["проверки " + named] : [rollWord[k]]);
        const add = [mod.dice && `${(mod.sign ?? 1) < 0 ? "−" : "+"}${mod.dice.n}к${mod.dice.d}`, mod.flat && signed(mod.flat * (mod.sign ?? 1))].filter(Boolean).join(" ");
        if (mod.least || mod.mastery || !mod.mode && !add)
            return [{ kind: "word", say }];
        const word = what.length === 1 && mod.to.includes("attack") ? undefined : what.join(", ");
        return [...(what.length ? [{ kind: "roll", say, ...(word && { word }), ...(mod.mode && { mode: mod.mode }), ...(add && { add }) }] : []),
            ...(mod.to.includes("damage") && add ? [{ kind: "damage", say, add, word: "урон" }] : [])];
    }
    if ("against" in mod && mod.against === "attack")
        return [{ kind: "roll", say, mode: mod.mode, word: self ? "по вам" : "по цели" }];
    if ("stat" in mod) {
        const add = mod.flat ? signed(mod.flat) + (mod.stat === "speed" ? " фт" : "") : mod.min !== undefined ? "от " + mod.min : mod.times === 0 ? "0" : mod.times === 0.5 ? "½" : "×" + mod.times;
        return [mod.stat === "speed" ? { kind: "move", way: "walk", say: mod.flat ? "скорость " + add : say, add } : { kind: mod.stat === "ac" ? "armor" : "hits", say, add }];
    }
    if ("acBase" in mod)
        return [{ kind: "armor", say: "КД без доспеха " + say, add: say }];
    if ("gives" in mod)
        return [{ kind: "move", way: mod.gives, say, word: modes[mod.gives], add: mod.feet === "walk" ? "" : mod.feet + " фт" }];
    if ("grounded" in mod)
        return [{ kind: "move", way: "fly", say, word: modes.fly, add: "0" }];
    if ("damage" in mod)
        return [{ kind: "ward", say, how: mod.how, types: mod.damage === "all" ? [] : [...mod.damage], ...(mod.from === "nonmagical" ? { word: "без магии" } : !mod.from && mod.damage === "all" ? { word: "урон" } : {}) }];
    if ("conditionImmune" in mod)
        return mod.conditionImmune.map(id => ({ kind: "state", id, off: true, say: "не действует: " + (stateOf(id)?.name ?? id), word: stateOf(id)?.name ?? id }));
    if ("onHit" in mod) {
        const { dice, type, melee, ranged, within } = mod.onHit, own = typeof type === "object" ? chosen?.[type.choose] : type, far = melee ? "вблизи" : ranged ? "издали" : within ? `в ${within} фт` : undefined;
        const word = [!isType(own) && "урон", far].filter(Boolean).join(" ");
        return [{ kind: "damage", say: isType(own) ? `${say}: ${DAMAGE_TYPES[own]}` : say, add: "+" + (dice.n ? dice.n + "к" + dice.d : dice.plus ?? 0), ...(isType(own) && { type: own }), ...(word && { word }) }];
    }
    if ("wound" in mod) {
        const own = chosen?.[mod.type.choose];
        return [{ kind: "damage", say, add: `+${mod.wound.n}к${mod.wound.d}`, ...(isType(own) && { type: own }), word: "раз в ход" }];
    }
    if ("sense" in mod && mod.sense === "darkvision")
        return [{ kind: "sight", say, add: mod.feet + " фт" }];
    if ("light" in mod && mod.light.bright)
        return [{ kind: "light", say, add: mod.light.bright + " фт" }];
    if ("grant" in mod)
        return [{ kind: "turn", say, of: "action" }];
    if ("forbid" in mod)
        return [{ kind: "turn", say, of: mod.forbid.includes("action") ? "action" : "reaction", off: true }];
    const word = rareWord(mod);
    return [{ kind: "word", say, ...(word && { word }) }];
}
const dealtSigns = (outcome, when) => outcome.flatMap((one) => one.kind === "damage" ? one.parts.flatMap(({ dice, type }) => { const add = saysAmount(dice); return add && isType(type) ? [{ kind: "damage", add, type, word: when, say: `${when} ${add}: ${DAMAGE_TYPES[type]}` }] : []; })
    : one.kind === "temp" ? [saysAmount(one.dice)].filter(Boolean).map(add => ({ kind: "temp", add, word: when, say: `${when} временные хиты: ${add}` })) : []);
/** Что делает наложение, знаками. self — читает тот, на ком оно. */
export const effectSigns = (e, self = false) => {
    const list = [...e.signs ?? [], ...dealtSigns(e.tick?.outcome ?? [], "каждый ход"), ...(e.reacts ?? []).flatMap(({ at, outcome }) => replyWords[at] ? dealtSigns(outcome, replyWords[at]) : []),
        ...e.mods.flatMap(m => modSigns(m, e.chosen, e.until?.find(u => "uses" in u)?.uses, self)), ...e.conditions.map((id) => ({ kind: "state", id, say: stateOf(id)?.name ?? id, word: stateOf(id)?.name ?? id }))];
    return [...new Map(list.map(one => [JSON.stringify(one), one])).values()];
};
const works = ({ check, outcome }) => (check?.kind === "save" ? outcome.fail : check?.kind === "attack" ? outcome.hit : outcome.always) ?? [];
/** Наложения исхода словами, вместе с тем, во что они перейдут по счёту провалов. */
export const resultLines = (act) => {
    const list = (effects) => effects.flatMap(e => e.kind === "if" ? list(e.then) : e.kind === "apply" ? [...effectLines({ ...e.effect, chosen: undefined }), ...list(e.effect.count?.then ?? [])] : []);
    return [...new Set(list(works(act)))];
};
/** То же, что resultLines, знаками. */
export const resultSigns = (act, self = false) => {
    const list = (effects) => effects.flatMap(e => e.kind === "if" ? list(e.then) : e.kind === "apply" ? [...effectSigns({ ...e.effect, chosen: undefined }, self),
        // Выпавшее прибавится к КД: «Подмена», «Активное уклонение». У прыжка кость считает футы.
        ...(e.rolls && !e.effect.mods.some(mod => "hop" in mod) ? [{ kind: "armor", say: "КД +" + saysAmount(e.rolls), add: "+" + saysAmount(e.rolls) }] : []), ...list(e.effect.count?.then ?? [])]
        // Что область делает с тем, кто в ней: «Зловонное облако» отнимает действие, PHB RU, с. 228.
        : e.kind === "place" ? [e.what.inside?.appear, e.what.inside?.enter, e.what.inside?.turnStart].flatMap(one => one ? list(works(one)) : []) : []);
    return [...new Map(list(works(act)).map(one => [JSON.stringify(one), one])).values()];
};
/** Чем грозит провал: состояниями из исхода и ядом, если он ранит. По этому «Дварфская устойчивость» и «Храбрый» узнают свой спасбросок. */
export function perilOf(act) {
    const venom = (list) => list.some(e => e.kind === "damage" ? e.parts.some(p => p.type === "poison")
        : e.kind === "if" ? venom(e.then) : e.kind === "check" ? venom(works(e))
            : e.kind === "place" && [e.what.inside?.appear, e.what.inside?.enter, e.what.inside?.turnStart].some(one => !!one && venom(works(one))));
    return [...resultsOf(act).states, ...(venom(works(act)) ? ["poison"] : [])];
}
const leaves = (e) => e.kind === "apply" && e.effect.mods.some(mod => "away" in mod);
/** Чем кончится действие, если сработает: состояния, размер, истощение. Игрок видит это на плашке до подтверждения.
 *  Из одного исхода больше трёх состояний разом не бывает: там бросают, какое выпадет, и заранее его не знают. */
export function resultsOf(act) {
    const states = new Set(), out = {};
    const list = (effects) => {
        for (const e of effects) {
            if (e.kind === "if")
                list(e.then);
            else if (e.kind === "exhaust")
                out.tires = true;
            else if (e.kind === "check")
                list(works(e));
            else if (e.kind === "apply") {
                for (const id of e.effect.conditions)
                    states.add(id);
                if (leaves(e))
                    out.away = true;
                for (const roll of e.effect.tick?.outcome ?? [])
                    if (roll.kind === "table") {
                        const n = roll.rows.findIndex(row => row.effects.some(leaves));
                        if (n >= 0)
                            out.away = (roll.rows[n - 1]?.upTo ?? 0) + 1;
                    }
                for (const mod of e.effect.mods)
                    if ("grows" in mod)
                        out.grows = sizeWord[mod.grows].replace(/^./, c => c.toUpperCase());
                    else if ("sized" in mod)
                        out.grows = mod.sized > 0 ? "На размер больше" : "На размер меньше";
                if (e.effect.onEnd?.some(one => one.kind === "exhaust"))
                    out.tires = true;
                list(e.effect.count?.then ?? []);
            }
            else if (e.kind === "place")
                for (const one of [e.what.inside?.appear, e.what.inside?.enter, e.what.inside?.turnStart])
                    if (one)
                        list(works(one));
        }
    };
    list(works(act));
    return { states: states.size > 3 ? [] : [...states], ...out };
}
