import { formatDice } from "../notation.js";
import { atMost, blowMod, blows, of, stats } from "../skills/kit/index.js";
import { itemRules } from "../skills/items.js";
import { ref } from "./book.js";
import { ITEM_EFFECTS } from "../skills/itemLabels.js";
import { weaponData } from "./heroData.js";
import { check } from "./checks.js";
import { seed } from "./frame.js";
import { amount } from "./numbers.js";
import { attackCount } from "./price.js";
import { hands, weaponBlow } from "./use.js";
import { numeric, FixedRead } from "./value.js";
import { Run } from "./runtime.js";
/** Показ оружия вне боя. Проверка выполняется в режиме просмотра, без грани и без цены.
 * Состав оружия, способ держать его и владение уже определены при сборке тела. */
export function armRows(run, u) {
    // Вне боя число атак в строке относится к собственному ходу героя (PHB 72).
    const turn = run.state.clock.current === u.id ? run : new FixedRead({ ...run,
        state: { ...run.state, clock: { ...run.state.clock, current: u.id } } });
    const f = seed(turn, u.id);
    let attacksPerAction = attackCount(f, u.id);
    // Опись v1 хранит дальность броска рядом с досягаемостью того же предмета.
    const held = hands(u, true, turn).filter((w, _, all) => w.mode !== "ranged" || !all.some(other => other.id === w.id && other.mode === "melee"));
    const attacks = held.map((original) => {
        const item = u.items.find(x => x.id === original.id);
        const second = !!item?.tags?.includes(blows.offhand.id), blow = weaponBlow(original);
        if (second)
            blow.tags = [...blow.tags, blows.offhand.id];
        const frame = { ...f, blow };
        const result = check(frame, { check: "attack", mode: original.mode, with: "weapon" });
        const w = frame.blow.weapon ?? original;
        const e = { key: "", at: "damageRolled", victim: u.id, actor: u.id, blow: frame.blow };
        attacksPerAction = Math.max(attacksPerAction, attackCount({ ...frame, signal: e }, u.id));
        const [n, d] = w.dice;
        const weapon = amount(frame, of("weaponDie"), { purpose: "damage", max: true });
        const flat = weapon - n * d + amount(frame, second ? atMost(blowMod, 0) : blowMod) + numeric(run, stats.damage, u.id, e);
        const damage = { dice: [...n ? [{ n, d }] : [], ...w.extra?.filter(x => x.own).map(x => ({ n: x.dice[0], d: x.dice[1] })) ?? []], flat };
        const extraDamage = (w.extra ?? []).filter(x => !x.own).map(part => ({ type: part.type, dice: formatDice({
                dice: part.dice[0] ? [{ n: part.dice[0], d: part.dice[1] }] : [], flat: part.flat ?? 0
            }).replaceAll("к", "d") }));
        const extra = extraDamage.map(x => ({ ...x, dice: x.dice.replaceAll("d", "к") }));
        if (item?.skill && item.magicId)
            for (const mod of ITEM_EFFECTS[item.magicId]?.mods ?? []) {
                if (mod.k !== "weaponExtra")
                    continue;
                const previous = itemRules[item.magicId]?.previous;
                if (previous && (item.enchantments?.includes(ref(previous.effect)) ||
                    run.state.active.some(a => a.item === item.id && a.bearer === u.id && a.ref === ref(previous.effect))))
                    extraDamage.push({ dice: mod.dice, type: mod.type });
                extra.push({ dice: mod.dice.replace("d", "к"), type: mod.type, when: mod.when });
            }
        const unarmed = w.tags.includes("unarmed");
        const melee = w.mode === "melee";
        const thrown = melee && item?.baseId && weaponData[item.baseId]?.thrown;
        return {
            uid: w.id, name: w.name, base: item?.baseId, melee, ...(unarmed && { unarmed: true }),
            ability: (frame.blow.ability?.id ?? w.ability), proficient: w.proficient, props: w.props,
            toHit: { value: result.bonus, parts: [{ label: w.name, value: result.bonus }] },
            critFrom: result.critFrom ?? 20, magical: frame.blow.tags.includes("magical"),
            damage, damageParts: [formatDice(damage)], damageType: w.damage, ...(extraDamage.length && { extraDamage }), extra, notes: [],
            range: [w.range, w.long].filter(Boolean).join(" / ") + " фт",
            ...melee ? { reach: w.range, ...(thrown && { ranged: { normal: thrown.normal, long: thrown.long ?? undefined } }) } : { ranged: { normal: w.range, long: w.long } },
        };
    });
    return { attacksPerAction, attacks, critFrom: Math.min(20, ...attacks.map(a => a.critFrom)) };
}
/** PHB 192. При правке персонажа после начала Атаки не возвращаются
 * сделанные удары. Увеличившийся предел ждёт следующей Атаки. */
export function carryAttacks(w, next) {
    const old = w.state.actors[next.id];
    if (!old)
        return;
    // Остаток хода включает самые поздние добавленные действия. Чужой
    // подарок или прибавку из другого источника правка листа не снимает.
    const clock = w.state.clock;
    let left = old.turn.action, lost = 0;
    if (clock.current === next.id && left)
        for (const m of clock.marks.slice().reverse()) {
            if (m.kind !== "extraAction" || m.by !== next.id || m.turn !== clock.turn)
                continue;
            const n = Math.min(left, m.n ?? 1);
            if (m.to === next.id && m.ref && old.known.includes(m.ref) && !next.known.includes(m.ref))
                lost += n;
            left -= n;
            if (!left)
                break;
        }
    if (lost)
        next.turn = { ...next.turn, action: Math.max(0, next.turn.action - lost) };
    if (!old.turn.attacks)
        return;
    const count = (world) => attackCount(seed(new Run(world), next.id), next.id);
    const after = { ...w, state: { ...w.state, actors: { ...w.state.actors, [next.id]: next } } };
    const spent = count(w) - old.turn.attacks;
    next.turn = { ...next.turn, attacks: Math.max(0, Math.min(old.turn.attacks, count(after) - spent)) };
}
/** XGE 167. При ударе этим оружием важно реальное освещение жертвы
 * до того, как зрение наблюдателя сделает тусклый свет ярким. */
export function showStrikeLight(book, u, effects) {
    return !!u && effects.some(a => !a.hidden && a.bearer === u.id && a.item &&
        u.items.some(i => i.id === a.item && i.held && i.weapon) &&
        book.of("effect", a.ref)?.mods?.some(m => m.m === "adv" && m.if?.some(c => c.if === "light")));
}
