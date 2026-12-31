import { free, reaction } from "../skills/kit/index.js";
import { ref } from "./book.js";
import { frame, role } from "./frame.js";
import { fits, triggers, via } from "./events.js";
import { isTime, partKey } from "./price.js";
import { center, sources } from "./sources.js";
import { requireThat } from "./runtime.js";
/** Поправки, которые меняют уже объявляемую цену или выбор цели.
 * Срабатывания после броска остаются ответами на событие этого броска. */
export function beforeCast(part) {
    return (isTime(part.how, free) || isTime(part.how, reaction) && part.do?.some(s => s.do === "spell" && s.fromPlace)) && part.on && [part.on].flat().some(h => h.at === "cast") &&
        part.do?.find((s) => s.do === "spell" && (!!part.metamagic || !!s.time || !!s.targets || !!s.fromPlace || !!s.levelUp || !!s.free || !!s.noConcentration));
}
/** Клетка, откуда исходит заклинание: место, призванный или названный участник. */
function placeOf(f, what) {
    const { r } = f;
    if (what.kind === "role") {
        const id = role(f, what);
        return r.has(id) ? { ...r.actor(id).position } : undefined;
    }
    const a = r.state.active.find(v => v.ref === ref(what) && v.source === f.source);
    if (!a)
        return;
    return a.kind === "zone" ? { ...center(r, a) } : r.has(a.bearer) ? { ...r.actor(a.bearer).position } : undefined;
}
/** Карта действия и её варианты берутся из тех же источников. Проверка
 * конкретного круга и стоимости остаётся в плане, как у прочих ответов. */
export function preparations(f) {
    const { r, by, spell } = f;
    if (!spell || f.noMetamagic)
        return [f];
    const casting = f.casting ?? { by, spell, slot: f.slot, spare: [], tweaks: [] };
    const e = { ...via(f), key: "", at: "cast", actor: by, victim: f.target, casting };
    const variants = [f];
    for (const src of sources(r, r.actor(by), e, true))
        src.parts.forEach((part, i) => {
            const tweak = beforeCast(part);
            if (!tweak)
                return;
            const change = frame(r, src, part, i, e);
            if (change.by !== by && !tweak.fromPlace || r.guard.has(partKey(change)))
                return;
            // Источник, которым заклинание уже оплачено, второй раз той же ценой не предлагают.
            if (src.entry && casting.magic?.via === ref(src.entry))
                return;
            const origin = tweak.fromPlace && placeOf(change, tweak.fromPlace);
            if (tweak.fromPlace && !origin)
                return;
            variants.push({ ...f, aim: { ...f.aim, prepare: partKey(change) }, change,
                casting: { ...casting, ...(origin && { origin }), tweaks: [...casting.tweaks, tweak] } });
        });
    return variants;
}
/** Сервер не доверяет номеру доплаты из команды. */
export function prepared(f, id) {
    if (id === undefined)
        return f;
    const choice = preparations(f).find(v => v.change && partKey(v.change) === id);
    requireThat(choice, "Неизвестная поправка заклинания");
    return choice;
}
export function priceChange(f, p) {
    const { change } = f;
    if (!change)
        return [p];
    const raw = change.signal;
    const e = { ...raw, slot: p.slot, casting: { ...raw.casting, slot: p.slot } };
    const option = { ...change, signal: e, slot: p.slot };
    return f.r.probe(() => {
        if (![option.part.on].flat().some(h => triggers(option, h, e)))
            return [];
        return fits(option).map(extra => ({ ...p, extra, costs: [...p.costs, ...extra.costs] }));
    });
}
