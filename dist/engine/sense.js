/** Есть ли смысл спрашивать. Книга позволяет сорвать заклинание друга или прикрыть врага, но за столом
 * такой вопрос только останавливает ход. Молчим, лишь когда каждый шаг ответа явно вредит своим или
 * помогает чужим. Всё, чего правило не понимает, спрашиваем. */
import { acts, sides, skills } from "../skills/kit/index.js";
import { matches } from "./frame.js";
import { canSee, mods } from "./sources.js";
/** На чьей стороне: +1 свой, -1 враг, 0 ничей или тот, кем управляет другой. */
function side(f, id) {
    if (!f.r.has(id) || id !== f.by && mods(f.r, id, "control", f.signal).length)
        return 0;
    // Хозяин и его творение свои, даже когда мастер водит их за разные стороны.
    if (id !== f.by && (f.r.has(f.by) && f.r.actor(f.by).summonedBy === id || f.r.actor(id).summonedBy === f.by))
        return 1;
    const from = { ...f, owner: f.by };
    return id === f.by || matches(from, sides.friends, id) ? 1 : matches(from, sides.foe, id) ? -1 : 0;
}
/** Кому шаг помогает: +1 тому, кто действует, -1 тому, на кого действуют. undefined: не понять. */
function favours(d, e) {
    if (d.do === "stop")
        return d.what === "attack" || d.what === "damage" || d.what === "spell" ? -1 : undefined;
    if (d.do === "roll") {
        if (d.sub !== undefined || d.addAc !== undefined || d.mode === "disadvantage")
            return -1;
        if (d.becomes)
            return d.becomes === "miss" || d.becomes === "failure" || d.becomes === "notCrit" ? -1 : 1;
        if (d.reroll)
            return e.at === "hit" || e.at === "saveMade" ? -1 : e.at === "miss" || e.at === "saveFailed" ? 1 : undefined;
        return d.mode === "advantage" || d.add !== undefined || d.dice !== undefined ? 1 : undefined;
    }
    // Прибавка к лечению помогает тому, кого лечат.
    if (d.do === "harm" && (e.at === "beforeHeal" || e.at === "healRolled"))
        return d.less !== undefined ? 1 : d.add !== undefined || d.healMore !== undefined || d.most ? -1 : undefined;
    if (d.do === "harm")
        return d.less !== undefined || d.none || d.half || d.resist ? -1 : d.add !== undefined || d.twice || d.most ? 1 : undefined;
}
const alone = (e) => e.at === "initiative" || e.at === "cast" || e.at === "save" || e.at === "saveRolled" || e.at === "saveMade" || e.at === "saveFailed" || e.at === "check" || e.at === "checkRolled" || e.at === "checkFailed";
/** Оглядеться не своим ходом стоит, лишь пока кто-то прячется. */
const looksAround = (d) => d.do === "again" && d.what.length === 1 && d.what[0] === acts.check && !!d.picks?.length && d.picks.every(x => x === skills.perception);
const everybodySeen = (f) => f.r.actors().every(a => a.dead || a.object || side(f, a.id) !== -1 || !a.hiddenFrom?.includes(f.by) && canSee(f.r, f.by, a.id));
/** false: ответ понятен целиком и на пользу только противнику. */
export function worthAsking(f) {
    const e = f.signal, part = f.part;
    if (!e || !part?.do?.length || part.check)
        return true;
    if (part.do.every(looksAround) && everybodySeen(f))
        return false;
    const actor = side(f, e.actor), victim = side(f, e.victim);
    const bad = (d) => {
        if (d.do === "when")
            return [...d.then, ...d.otherwise ?? []].every(bad);
        if (d.do === "try")
            return [...d.then, ...d.otherwise ?? [], ...d.anyway ?? []].every(bad);
        const way = favours(d, e);
        if (!way)
            return false;
        // В броске без противника решает сторона бросающего, в ударе и уроне — сторона того, кому достанется.
        return alone(e) ? actor === -way : victim === way;
    };
    return !part.do.every(bad);
}
