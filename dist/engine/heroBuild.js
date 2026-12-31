import { fileStone, oldElements, savedVariant, additionalTraining, defenses, maneuverList, previous, fileAnswers, teachers, withExpertise } from "../skills/heroes/grants.js";
import { z } from "zod";
import { AASIMAR, REVELATION, aasimarBonuses, revelationChoice } from "../ancestry.js";
import { arena } from "./arena.js";
import { spellMatches } from "./conditions.js";
import { seed } from "./frame.js";
import { amount } from "./numbers.js";
import { Run } from "./runtime.js";
import { ABILITIES } from "../catalog.js";
import { classFeatures, totalLevel } from "../progression.js";
import { ref } from "./book.js";
import { backgrounds, classes, feats, features, races, subclasses, subraces, traits } from "./heroData.js";
import { actor, own } from "./world.js";
const key = z.string().min(1).max(200);
const ability = z.enum(ABILITIES);
const keys = z.array(key).max(256);
const numeric = z.partialRecord(ability, z.int().min(0).max(30));
const source = z.object({
    id: key, raceId: key.optional(), subraceId: key.nullish(), backgroundId: key.nullish(),
    hpMethod: z.enum(["average", "rolled"]).default("average"), hp: z.object({ maxOverride: z.int().min(1).nullish().transform(n => n ?? null) }).default({ maxOverride: null }),
    exhaustion: z.int().min(0).max(6).default(0), base: numeric, skills: keys.default([]), expertise: keys.default([]), extraProfs: keys.default([]),
    used: z.record(key, z.number()).default({}).catch({}),
    profiles: z.object({
        warrior: z.object({ terrain: key.optional() }).optional(),
        arcana: z.object({ stone: key.optional(), stoneHeld: z.boolean().optional() }).optional(),
        powers: z.object({ blade: key.optional() }).optional(),
        divine: z.object({ forge: key.optional(), ground: keys.optional() }).optional(),
        artificer: z.object({
            holders: z.record(key, z.string()).optional(),
            armor: key.optional(), model: key.optional(),
            infusions: z.array(z.object({ uid: key, id: key, linked: z.boolean().optional() })).max(8).optional(),
        }).optional(),
    }).optional().catch(undefined),
    vitals: z.object({ form: z.object({ merged: keys.optional() }).optional() }).optional().catch(undefined),
    deathSaves: z.object({ fail: z.int().min(0).max(3) }).optional().catch(undefined),
    inventory: z.array(z.object({ uid: key, baseId: key.nullish() })).default([]),
    languages: keys.default([]), raceBonusChoice: z.array(ability).max(6).default([]),
    classes: z.array(z.object({ classId: key, level: z.int().min(1).max(20), subclassId: key.nullish().transform(s => s ?? null),
        hpRolls: z.array(z.int().min(1).max(12).nullable()).max(20).default([]) })).min(1).max(13),
    choices: z.record(key, keys).default({}),
    asi: z.record(key, z.discriminatedUnion("kind", [
        z.object({ kind: z.literal("feat"), featId: key }), z.object({ kind: z.literal("asi"), abilities: numeric })
    ])).default({}),
    spells: z.array(z.object({ id: key, classId: key, prepared: z.boolean(), always: z.boolean().optional() })).default([]),
    hitDiceUsed: z.record(key, z.int().min(0).max(20)).default({}),
});
/** Отпечаток build прежнего профиля не является личной копией. */
export function readGrowth(character, id, level) {
    const data = source.safeParse(character);
    if (!data.success || data.data.id !== id || totalLevel(data.data) !== level)
        return;
    if (ABILITIES.some(a => data.data.base[a] === undefined))
        return;
    const seen = new Set();
    for (const c of data.data.classes) {
        if (seen.has(c.classId) || !own(classes, c.classId) || c.subclassId && own(subclasses, c.subclassId)?.cls !== c.classId)
            return;
        seen.add(c.classId);
    }
    return data.data;
}
function kept(book, build, c) {
    const picked = {};
    const owner = actor("self", { level: totalLevel(c), build });
    const frame = seed(new Run(arena(book, [owner]), {}, true), owner.id);
    frame.picks = picked;
    const owned = book.owned(build);
    const terrain = c.profiles?.warrior?.terrain;
    const option = savedVariant.choice.from.find(x => x.id === terrain);
    if (option && owned.includes(ref(savedVariant.skill)))
        picked[ref(savedVariant.choice)] = [ref(option)];
    const gift = c.profiles?.arcana?.stone;
    if (gift && c.profiles?.arcana?.stoneHeld && owned.includes(ref(fileStone.skill))) {
        const kind = fileStone.type.from.find(x => x.id === gift);
        const quality = kind ? fileStone.resist : own(fileStone.named, gift);
        if (quality)
            picked[ref(fileStone.gift)] = [ref(quality)];
        if (kind)
            picked[ref(fileStone.type)] = [ref(kind)];
    }
    for (const id of owned) {
        const entry = book.action(id);
        if (!entry || !("choose" in entry))
            continue;
        for (const choice of entry.choose ?? []) {
            if (choice.kept !== "level")
                continue;
            const values = own(c.choices, ref(choice)) ?? own(c.choices, choice.id) ?? own(c.choices, own(previous, choice.id) ?? "");
            if (!values)
                continue;
            const rows = values.flatMap(v => {
                const code = own(fileAnswers, choice.id)?.(v, uid => c.inventory.find(i => i.uid === uid)?.baseId) ?? own(oldElements, v) ?? v;
                const option = choice.from.find(x => x.id === code || ref(x) === code);
                if (option)
                    return [ref(option)];
                const spell = choice.spells && book.of("spell", code.startsWith("spell:") ? code : "spell:" + code);
                return spell && choice.spells && spell.level <= 6 && spellMatches(frame, spell, choice.spells) ? [ref(spell)] : [];
            });
            const excluded = new Set(choice.except?.flatMap(x => picked[ref(x)] ?? []));
            if (rows.length && !rows.some(x => excluded.has(x)) && new Set(rows).size === rows.length && rows.length === amount(frame, choice.count ?? 1))
                picked[ref(choice)] = rows;
        }
    }
    return picked;
}
/** PHB 271. Новое тело приносит свои черты расы, прежние уходят вместе со старым. */
export function reborn(build, race, branch) {
    const traitsOf = (id, sub) => [...(own(races, id ?? "")?.traits ?? []).filter(k => !own(subraces, sub ?? "")?.removeTraits?.includes(k)), ...own(subraces, sub ?? "")?.traits ?? []];
    const lost = new Set(traitsOf(build.race, build.ancestry?.[0]));
    return { build: { ...build, race, ancestry: branch ? [branch] : [], selected: [...(build.selected ?? []).filter(k => !lost.has(k)), ...traitsOf(race, branch)] },
        speed: own(subraces, branch ?? "")?.speed ?? own(races, race)?.speed };
}
/** PHB 11–15, 163–165. Источники владений и исходные значения до предметов и временных влияний. */
export function growth(book, c) {
    const levels = Object.fromEntries(c.classes.map(s => [s.classId, s.level]));
    const build = { classes: levels, subclasses: c.classes.flatMap(s => s.subclassId ?? []),
        race: c.raceId, ancestry: c.subraceId ? [c.subraceId] : [], spellbook: c.spells.filter(s => s.classId === "wizard").map(s => "spell:" + s.id) };
    const { features: actual, has } = classFeatures(c, { classes, subclasses, features });
    const selected = new Set(actual.map(row => row.feature.id));
    const excluded = new Set();
    let defense = false;
    for (const item of actual)
        if (defenses.includes(item.feature.id)) {
            if (defense)
                excluded.add(item.feature.id);
            defense = true;
        }
    for (const s of c.classes) {
        const list = [classes[s.classId], ...(s.subclassId ? [subclasses[s.subclassId]] : [])];
        for (const rows of list)
            for (const l of rows.levels)
                if (l.level <= s.level) {
                    for (const k of l.features)
                        if (!has(k))
                            excluded.add(k);
                }
    }
    const race = own(races, c.raceId ?? ""), sub = own(subraces, c.subraceId ?? "");
    const variant = c.raceId !== AASIMAR && sub?.race === c.raceId ? sub : undefined;
    const bonuses = aasimarBonuses({ raceId: c.raceId ?? "", raceBonusChoice: c.raceBonusChoice });
    const ancestry = new Set([...(race?.traits ?? []).filter(k => !variant?.removeTraits?.includes(k)), ...variant?.traits ?? []]);
    for (const id of ancestry) {
        const entry = own(traits, id);
        if (id === REVELATION) {
            if (totalLevel(c) < 3) {
                ancestry.delete(id);
                continue;
            }
            selected.add(id);
            const form = revelationChoice(c, entry?.options ?? null);
            if (form)
                ancestry.add(form);
            continue;
        }
        for (const opt of own(c.choices, id) ?? [])
            if (entry?.options?.includes(opt))
                ancestry.add(opt);
        selected.add(id);
    }
    const trained = new Set([...c.skills, ...c.extraProfs]), expertise = new Set(c.expertise);
    const add = (id) => trained.add(id.replace(/^skill-/, "").replace(/^saving-throw-/, "save:"));
    c.classes.forEach((entry, i) => {
        const cls = classes[entry.classId];
        (i ? cls.multiProfs : cls.profs).forEach(add);
        if (!i)
            cls.saves.forEach(a => add("save:" + a));
    });
    const scores = {};
    for (const a of ABILITIES) {
        if (c.base?.[a] === undefined)
            continue;
        const base = variant?.replaceBonuses ? 0 : race?.bonuses?.[a] ?? 0;
        const bonus = c.raceBonusChoice.includes(a) && race?.bonusChoice?.from.includes(a) ? race.bonusChoice.bonus : 0;
        scores[a] = c.base[a] + base + bonus + (variant?.bonuses?.[a] ?? 0) + (bonuses[a] ?? 0);
    }
    const improve = (a, n, max = 20) => {
        const value = own(scores, a);
        if (value !== undefined)
            scores[a] = value + Math.max(0, Math.min(n, max - value));
    };
    const owners = new Map([
        ...actual.map(({ feature }) => [feature.id, feature]),
        ...[...ancestry].map(id => [id, own(traits, id)]),
        [c.backgroundId ?? "", own(backgrounds, c.backgroundId ?? "")],
        [c.raceId ?? "", race], [c.subraceId ?? "", variant],
    ]);
    const featIds = new Set(), known = new Set();
    function feat(id) {
        const definition = own(feats, id);
        if (!definition || featIds.has(id))
            return;
        featIds.add(id);
        owners.set("feat:" + id, definition);
    }
    for (const [key, choice] of Object.entries(c.asi)) {
        const [cls, level] = key.split(":");
        if (!cls || !Number.isInteger(+level) || +level < 1 || (own(levels, cls) ?? 0) < +level)
            continue;
        if (choice.kind === "feat")
            feat(choice.featId);
        else
            for (const [a, n] of Object.entries(choice.abilities))
                improve(a, n);
    }
    for (const [id, owner] of owners) {
        owner?.profs?.forEach(add);
        if (owner?.profChoice)
            (own(c.choices, id) ?? []).filter(p => owner.profChoice.from.includes(p)).slice(0, owner.profChoice.n).forEach(add);
        owner?.effects?.forEach((e, i) => {
            if (!e)
                return;
            const picked = own(c.choices, id + "#" + i) ?? [];
            if (e.k === "prof")
                e.ids.forEach(add);
            if (e.k === "saveProf")
                e.abilities.forEach(a => add("save:" + a));
            if (e.k === "ability")
                improve(e.ability, e.value, e.max);
            if (e.k === "featChoice")
                picked.slice(0, e.n).forEach(feat);
            if (e.k === "skillChoice" || e.k === "toolChoice" || e.k === "expertiseChoice" || e.k === "abilityChoice") {
                for (const v of picked.filter(v => !e.from || e.from.some(k => k === v)).slice(0, e.n)) {
                    if (e.k === "abilityChoice") {
                        improve(v, e.value, e.max);
                        if (e.saveProf)
                            add("save:" + v);
                    }
                    else if (e.k === "expertiseChoice")
                        expertise.add(v);
                    else {
                        add(v);
                        if (withExpertise.has(id))
                            expertise.add(v);
                    }
                }
            }
            if (e.k === "featureChoice")
                for (const k of picked.slice(0, e.n))
                    if (own(features, e.from)?.choice?.options?.includes(k) && book.of("skill", "skill:" + k))
                        known.add("skill:" + k);
        });
    }
    const maneuvers = features[maneuverList]?.choice?.options ?? [];
    for (const { source, feat, n } of teachers) {
        if (feat ? !featIds.has(feat) : !source || !has(source))
            continue;
        const key = source ?? "feat:" + feat + "#0";
        for (const k of (own(c.choices, key) ?? []).slice(0, n)) {
            if (maneuvers.includes(k) && book.of("skill", "skill:" + k))
                known.add("skill:" + k);
        }
    }
    for (const row of additionalTraining) {
        if (!has(row.source.id) || row.sub && !build.subclasses?.includes(row.sub))
            continue;
        row.trained.forEach(add);
        row.expertise.forEach(k => expertise.add(k));
    }
    build.feats = [...featIds];
    build.selected = [...selected];
    build.excluded = [...excluded];
    build.choices = kept(book, build, c);
    const blade = c.profiles?.powers?.blade;
    const languages = new Set([...(race?.languages ?? []), ...(variant?.languages ?? []), ...c.languages]);
    return { build, blade, scores, languages: [...languages], trained: [...trained], expertise: [...expertise], known: [...known], speed: variant?.speed ?? race?.speed };
}
