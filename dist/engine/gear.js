import { fileMarks } from "../skills/heroes/grants.js";
import { fileSuit } from "../skills/heroes/artificer.js";
import { ref, same } from "./book.js";
import { madeOf } from "../data/armor.js";
import { bindableWeapon } from "../weapons.js";
import { parseDice } from "../dice.js";
import { armors, tools, weapons } from "../skills/kit/gear.js";
import { componentsById, implementsById, itemRules, weaponGold } from "../skills/items.js";
import { weaponData } from "./heroData.js";
import { own } from "./world.js";
// PHB 146–150. Совместимость по типу, расход из конкретной пачки.
export const ammoType = {
    longbow: "arrow", shortbow: "arrow", blowgun: "blowgun-needle", sling: "sling-bullet",
    "crossbow-light": "crossbow-bolt", "crossbow-heavy": "crossbow-bolt", "crossbow-hand": "crossbow-bolt",
};
const ammoNames = { arrow: "Стрела", "crossbow-bolt": "Арбалетный болт", "sling-bullet": "Снаряд для пращи", "blowgun-needle": "Игла для трубки" };
export function ammoFor(u, w) {
    if (!u.inventoryKnown || !w.props.includes("ammunition"))
        return;
    const base = u.items.find(i => i.id === w.id)?.baseId;
    const which = base && own(ammoType, base);
    if (!which)
        return;
    return u.items.filter(i => i.baseId === which && i.count > 0).map(i => ({
        id: i.id, ref: i.ref, name: i.name, magic: i.magic, bonus: i.magicId ? own(itemRules, i.magicId)?.ammo ?? 0 : 0,
    }));
}
const armor = new Map(Object.values(armors).map(a => [a.id, a]));
const instruments = new Map(Object.values(tools).map(t => [t.id, t.name]));
const names = new Map(Object.values(weapons).map(w => [w.id, w.name]));
const fixed = (i) => (i.magicId ? own(itemRules, i.magicId)?.base?.id : undefined) ?? i.baseId ?? "";
const aliases = { "crossbow-hand": "hand-crossbows", "crossbow-light": "light-crossbows", "crossbow-heavy": "heavy-crossbows" };
export function weaponDice(expr) {
    const { dice, flat } = parseDice(expr ?? "0");
    const [roll] = dice;
    return { dice: roll ? [roll.n, roll.d] : [0, 0], flat };
}
const restDice = (expr, type) => parseDice(expr ?? "0").dice.slice(1).map(x => ({ type, dice: [x.n, x.d], own: true }));
// PHB 2014 с. 144–149. Щит занимает одну руку. Получив несколько старых пометок «надето»,
// оставляем все вещи в описи, но в руках лишь совместимые с уже занятыми руками.
export function gearOf(raw, owner, scores, trained, holder) {
    const h = holder?.c;
    const blade = h?.profiles?.powers?.blade;
    const art = h?.profiles?.artificer;
    const divine = h?.profiles?.divine;
    // Вид инфузии мастер выбрал при росте уровня, выбор записан под номером запаса, который её ограничивает.
    const infusion = (id) => {
        const e = holder?.book.of("effect", "effect:" + id);
        return e?.limit && h?.choices[e.limit.id]?.includes(id) ? e : undefined;
    };
    const infusions = art?.infusions?.filter(i => infusion(i.id));
    const items = raw.map(i => {
        if (art?.holders?.[i.uid] || divine?.ground?.includes(i.uid) || h?.vitals?.form?.merged?.includes(i.uid))
            return { ...i, equipped: false, attuned: false };
        const bound = infusions?.filter(x => x.uid === i.uid);
        if (!bound?.length)
            return i;
        const magicId = bound.map(b => replica(b.id)).find(id => !!id);
        return { ...i, magicId: magicId ?? i.magicId, attuned: bound.some(b => b.linked), stats: { ...i.stats, magical: true } };
    });
    const shield = items.find(i => i.equipped && armor.get(fixed(i))?.armor.cat === "shield");
    let free = shield ? 1 : 2;
    const result = items.map(i => {
        const rule = i.magicId ? own(itemRules, i.magicId) : undefined;
        const k = fixed(i), a = armor.get(k), w = own(weaponData, k);
        const active = !rule?.attune || !!rule.always || i.attuned, s = active ? i.stats : undefined;
        const implement = own(implementsById, k);
        const name = i.own?.name ?? i.stats?.name ?? i.custom?.name ?? rule?.name ?? a?.name ?? names.get(k) ?? instruments.get(k) ?? implement?.name ?? own(ammoNames, k) ?? i.magicId ?? k;
        const row = { id: i.uid, count: i.qty, owner, name, baseId: k || undefined, magicId: i.magicId ?? undefined,
            kind: a ? "armor" : w ? "weapon" : "item", ref: a ? "armor:" + k : w ? "weapon:" + k : undefined, attuned: i.attuned,
            magic: s?.magical ?? !!i.magicId, active: i.equipped, weight: i.own?.weight ?? i.stats?.weight ?? i.custom?.weight ?? a?.weight ?? w?.weight };
        if (implement)
            row.ref = ref(implement.as);
        const supply = own(componentsById, k);
        const price = own(weaponGold, k) ?? supply?.gold;
        if (price !== undefined)
            row.gold = price;
        if (supply)
            row.materials = [...supply.spells];
        if (!k && i.custom && s?.component) {
            row.materials = [s.component];
            row.gold = s.gold ?? 0;
        }
        // У обычной вещи из описи номер свой: комплект целителя узнают по нему же.
        if (k)
            row.ref ??= "item:" + k;
        if (own(ammoNames, k)) {
            row.kind = "ammo";
            row.ref = "item:" + k;
        }
        if (s?.acBonus || s?.abilityBonuses)
            row.stats = { acBonus: s.acBonus, abilityBonuses: s.abilityBonuses };
        if (a) {
            row.worn = a.armor.cat === "shield" ? i === shield : i.equipped;
            row.held = i === shield;
            row.armor = { ...a.armor, base: s?.ac ?? a.armor.base };
            if (rule?.trained)
                row.tags = ["trained"];
            if (rule?.flexible) {
                row.armor.str = 0;
                row.armor.stealth = false;
            }
        }
        else if (w) {
            const props = w.props.map(p => p === "two-handed" ? "twoHanded" : p);
            if (active && rule?.finesse)
                props.push("finesse");
            const two = props.includes("twoHanded") || !!(i.twoHanded && w.twoHanded);
            const hands = two ? 2 : 1;
            row.held = i.equipped && free >= hands;
            if (row.held)
                free -= hands;
            row.handed = hands;
            const tags = [k, w.cat, w.range + "Weapon", "weapon", "armed", two ? "twoHanded" : "oneHanded"];
            const material = madeOf(k);
            if (material)
                tags.push(material);
            if (blade === i.uid && bindableWeapon(i))
                tags.push(fileMarks.blade.id);
            // DMG 136. Без нужной настройки вещь даёт только немагическую пользу.
            if (row.magic && active)
                tags.push("magical");
            // Выбор руки нужен показу. Вторым удар делает действие, а не вещь: PHB 195.
            if (i.offHand)
                row.tags = ["offhand"];
            if (w.range === "melee" && ((w.cat === "simple" && !props.includes("heavy") && !props.includes("twoHanded")) || k === "shortsword"))
                tags.push("monk");
            const dex = props.includes("finesse") ? (scores.dex ?? 0) > (scores.str ?? 0) : w.range === "ranged" && !w.thrown;
            // PHB 2014, с. 194. Запись экземпляра заменяет соответствующую книжную прибавку, в том числе нулём.
            const adjustment = (n) => n === undefined ? undefined : n - (active && row.held ? rule?.weapon ?? 0 : 0);
            const roll = (two ? s?.twoHanded ?? w.twoHanded : null) ?? s?.dice ?? w.dice;
            const damage = s?.damageType ?? (active ? rule?.damage?.id : undefined) ?? w.type ?? "";
            const extra = [...restDice(roll, damage), ...s?.extraDamage?.flatMap(x => [{ type: x.type, ...weaponDice(x.dice) }, ...restDice(x.dice, x.type).map(({ own: _, ...k }) => k)]) ?? []];
            row.weapon = { id: i.uid, name, tags, props, mode: w.range, // PHB 147. Длинное оружие достаёт на 5 футов дальше.
                range: w.range === "melee" && props.includes("reach") ? 10 : w.normal, long: w.long ?? undefined,
                ...(w.thrown && { thrown: w.thrown }),
                ability: s?.ability ?? (dex ? "dex" : "str"), damage,
                ...weaponDice(roll), hit: adjustment(s?.attackBonus), plus: adjustment(s?.damageBonus),
                ...(extra.length && { extra }),
                proficient: trained.some(p => p === k || p === k + "s" || p === own(aliases, k) || p === w.cat + "-weapons") };
        }
        else if (rule?.place === "hand" || instruments.has(k)) {
            if (instruments.has(k)) {
                row.kind = "tool";
                row.ref = "tool:" + k;
            }
            row.held = i.equipped && free > 0;
            row.handed = 1;
            if (row.held)
                free--;
        }
        else
            row.worn = i.equipped;
        if (rule?.skill && active && (rule.place === "carry" || (rule.place === "hand" ? row.held : row.worn))) {
            row.skill = "skill:" + rule.skill.id;
        }
        if (holder && (row.held || row.worn)) {
            const spells = [];
            if (rule?.previous && row.skill && h && h.used[rule.previous.prefix + i.uid])
                spells.push(ref(rule.previous.effect));
            for (const b of infusions ?? []) {
                if (b.uid !== row.id)
                    continue;
                const e = infusion(b.id);
                if (e && (!e.attune || b.linked))
                    spells.push(ref(e));
            }
            // XGE 33. Привязка к носимому доспеху или оружию, до смерти кузнеца.
            if (row.id === divine?.forge && !row.magic && (h?.deathSaves?.fail ?? 0) < 3 &&
                (row.weapon || row.armor && row.armor.cat !== "shield")) {
                spells.push(ref(fileMarks.forge[row.weapon ? "weapon" : "armor"]));
            }
            // TCE 18–19. Магический доспех и его модель остаются на вещи, пока она на мастере.
            const model = own(fileSuit.models, art?.model ?? "");
            if (model && row.id === art?.armor && row.worn && row.armor && row.armor.cat !== "shield" &&
                h?.classes.some(k => k.subclassId === fileSuit.from.sub.id && k.level >= fileSuit.from.level))
                spells.push(ref(fileSuit.base), ref(model));
            if (spells.length) {
                row.magic = true;
                if (row.weapon && !row.weapon.tags.includes("magical"))
                    row.weapon.tags.push("magical");
                row.enchantments = spells;
            }
        }
        return row;
    });
    return result;
}
const giftsOf = (e, species) => !e ? [] :
    "variants" in e ? e.variants.flatMap(v => v.of.some(c => ref(c) === species) ? v.gives ?? [] : []) : "gives" in e ? e.gives ?? [] : [];
/** Вещи, которые есть у владельца с самого умения. Если в записи описано изготовление, готовая вещь
 * получает те же свойства, что и сделанная в игре. Повторный вызов второй вещи не даёт. */
export function giveItems(owner, entries, book, kin = owner.species) {
    for (const e of entries)
        for (const { what, held, worn, when } of giftsOf(e, kin)) {
            if (when && !owner.build?.choices?.[ref(when)]?.length)
                continue;
            const key = ref(what), id = owner.id + "/" + key;
            if (owner.items.some(i => i.id === id || i.ref === key && i.maker === owner.id))
                continue;
            const step = e && "parts" in e ? e.parts?.flatMap(p => p.do ?? []).find(s => s.do === "item" && s.how === "make" &&
                typeof s.what === "object" && same(s.what, what)) : undefined;
            const effect = step?.do === "item" && book?.product(step);
            owner.items.push({ id, ref: key, maker: owner.id, owner: owner.id, name: what.name, count: 1, kind: "item",
                ...(held && { held: true, handed: 0 }), ...(worn && { worn: true }),
                ...(effect && { magic: true, active: true, enchantments: [ref(effect)] }) });
        }
}
export const ownItems = (owner, book) => giveItems(owner, book.ownedBy(owner).map(id => book.action(id)), book);
export const replica = (id) => id.startsWith("infusion-replicate-") ?
    id.slice("infusion-replicate-".length).replace("belt-of-hill-giant-strength", "belt-of-giant-strength-hill")
        .replace("quiver-of-ehlonna", "efficient-quiver") : undefined;
/** TCE 20–24. Устройство с собственным запасом использует его книжный максимум. */
export function infusionCharges(book, id) {
    const e = book.of("effect", "effect:" + id);
    if (!e?.limit)
        return 0;
    for (const p of e.parts)
        for (const cost of p.cost ?? []) {
            if (cost.c === "spend" && cost.from.id === id && typeof cost.from.max === "number")
                return cost.from.max;
            if (cost.c === "uses" && cost.renew === "dawn" && typeof cost.n === "number")
                return cost.n;
        }
    return 0;
}
