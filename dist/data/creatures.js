// Создано tools/creatures.mjs. Руками не править.
// This work includes material taken from the System Reference Document 5.1 (“SRD 5.1”) by Wizards of the Coast LLC and available at https://dnd.wizards.com/resources/systems-reference-document. The SRD 5.1 is licensed under the Creative Commons Attribution 4.0 International License available at https://creativecommons.org/licenses/by/4.0/legalcode.
// Changes: selected monster blocks, translation into Russian, actions rewritten as structured data.
// Реакции, легендарные действия и регенерация лежат в acts: их запускает событие (when). Логова у существ SRD нет.
// ask — часть последствия, которую решает мастер, manual — всё действие. Двойники после двоеточия: метнуть, другой облик, половина стаи.
import { condition } from "../mob-words.js";
import { parseDice } from "../dice.js";
import { creatureSpell, spellAct } from "../mob-spells.js";
const act = { economy: "action" }, self = { kind: "self" }, hold = [{ manual: true }], magical = ["magical"], byMaster = { reason: "Решает мастер по описанию." };
const min = (minutes) => [{ minutes }], sourceTurn = [{ edge: { of: "source", at: "turnEnd" }, skip: 1 }], endOfTurn = { of: "target", at: "turnEnd" }, startOfTurn = { of: "target", at: "turnStart" }, startOfSource = { of: "source", at: "turnStart" };
const pack = { to: ["attack"], mode: "advantage", when: { pack: true }, label: "Тактика стаи" };
const afterTurn = { kind: "event", trigger: "otherTurnEnd", ask: true }, reaction = [{ economy: "reaction" }];
const trait = (id, name, more = {}) => ({ id, name, ...more });
/** «2d6+3», «1». */
const roll = (text) => { const { dice: [die], flat } = parseDice(text); return { ...die, ...(flat ? { plus: flat } : {}) }; };
const part = (text) => { const [dice, type] = text.split(" "); return { dice: dice.includes("d") ? roll(dice) : { fixed: Number(dice) }, type: type }; };
const hurt = (...parts) => ({ kind: "damage", parts: parts.map(part) });
const ask = (text) => ({ kind: "ask", text });
const saves = (ability, dc, half) => ({ kind: "save", ability, dc: { fixed: dc }, ...(half ? { half } : {}) });
const save = (ability, dc, fail, half) => ({ kind: "check", check: saves(ability, dc, half), outcome: { fail } });
const again = (ability, dc) => ({ at: endOfTurn, check: saves(ability, dc) });
const escape = (dc, bare) => ({ cost: [act], check: { kind: "ability", ability: "str", ...(bare ? {} : { skill: ["athletics", "acrobatics"] }), dc: { fixed: dc } } });
const state = (what, until, more = {}) => { const conditions = [what].flat(); return { kind: "apply", effect: { ...condition(conditions[0], until), conditions, ...more } }; };
const immune = (id) => ({ kind: "apply", effect: { key: "immune:" + id, name: "Больше не действует", art: "condition:charmed", conditions: [], mods: [{ immuneTo: id, until: min(1440) }], until: min(1440), hide: "gm" } });
/** Заклинание из общего каталога с числами этого существа. */
const cast = (id, by, limit) => creatureSpell(spellAct(id), by, limit);
const one = (reach, more = {}) => ({ kind: "creature", count: 1, reach, who: "enemy", sight: false, ...more });
const area = (shape, size, more = {}) => ({ kind: "area", shape, size, reach: 0, from: "self", ...more });
const attack = (mode) => (id, name, bonus, reach, damage, after = [], more = {}) => ({ id, name, cost: [act],
    target: typeof reach === "number" ? one(reach) : one(reach[0], { long: reach[1] }), check: { kind: "attack", mode, bonus: { fixed: bonus } }, outcome: { hit: [hurt(...damage.split(", ")), ...after] }, ...more });
const strike = attack("melee"), shot = attack("ranged");
function mob(id, page, name, kind, ac, hits, own, [str, dex, con, int, wis, cha], speeds, passive, cr, mastery, more, acts, ...multi) {
    const [size, type] = kind.split(" "), source = { book: "SRD 5.1", page };
    return { id, name, type, size, ac, hp: { dice: roll(hits), ...(own === null ? {} : { own }) }, scores: { str, dex, con, int, wis, cha }, saves: {}, skills: {}, speeds, senses: {}, passive, cr, mastery, mods: [], onZero: "dies", ...more,
        acts: acts.map(a => ({ when: { kind: "turn" }, ...a, source })), ...(multi.length ? { multi: multi.map(set => set.split(", ").map(v => { const [act, n] = v.split(" "); return { id: act, n: Number(n) }; })) } : {}) };
}
const list = [
    mob("aboleth", 261, "Аболет", "large aberration", 17, "18d10+36", null, [21, 9, 15, 18, 15, 18], { walk: 10, swim: 40 }, 20, "10", 4, { saves: { con: 6, int: 8, wis: 6 }, skills: { history: 12, perception: 10 }, senses: { darkvision: 120 }, languages: "Глубинная речь, телепатия 120 фт", legendary: 3, traits: [trait("amphibious", "Амфибия"), trait("mucous-cloud", "Слизистое облако"), trait("probing-telepathy", "Зондирующая телепатия")] }, [
        strike("tentacle", "Щупальце", 9, 10, "2d6+5 bludgeoning", [save("con", 14, [ask("Цель заболела. Через минуту кожа становится слизистой: вне воды хиты не восстанавливаются, а каждые 10 минут без влаги — 1к12 урона кислотой")])]),
        strike("tail", "Хвост", 9, 10, "3d6+5 bludgeoning"),
        { id: "enslave", name: "Порабощение", cost: [act, { perDay: 3 }], target: one(30, { sight: true }), check: saves("wis", 14), outcome: { fail: [state("charmed", hold, { mods: [{ forbid: ["reaction"] }] }), ask("Цель под контролем аболета. Получив урон, она повторяет спасбросок, успех снимает очарование")] }, tags: magical },
        { id: "legend-detect", name: "Обнаружение", cost: [{ legendary: 1 }], target: self, outcome: { always: [{ kind: "use", mechanic: "base:search" }] }, when: afterTurn },
        { id: "legend-tail-swipe", name: "Взмах хвостом", cost: [{ legendary: 1 }], target: self, outcome: { always: [{ kind: "use", mechanic: "tail" }] }, when: afterTurn },
        { id: "legend-psychic-drain", name: "Психический слив", cost: [{ legendary: 2 }], target: one(1000, { only: { condition: ["charmed"] } }), outcome: { always: [hurt("3d6 psychic"), { kind: "heal", dice: { of: "dealt", type: "psychic" }, to: "actor" }] }, when: afterTurn }
    ], "tentacle 3"),
    mob("deva", 261, "Дэва", "medium celestial", 17, "16d8+64", null, [18, 18, 18, 17, 20, 20], { walk: 30, fly: 90 }, 19, "10", 4, { saves: { wis: 9, cha: 9 }, skills: { insight: 9, perception: 9 }, senses: { darkvision: 120 }, mods: [{ damage: ["radiant"], how: "resist" }, { conditionImmune: ["charmed", "frightened"] }], languages: "все, телепатия 120 фт", wards: [{ how: "resist", damage: ["bludgeoning", "piercing", "slashing"], from: "nonmagical" }], magic: { ability: "cha", dc: 17 }, exhaustionImmune: true, traits: [trait("angelic-weapons", "Ангельское оружие", { weapons: "magical", counted: true }), trait("innate-spellcasting", "Врождённое колдовство", { counted: true }), trait("magic-resistance", "Сопротивление магии", { saves: "magic" })] }, [
        strike("mace", "Булава", 8, 5, "1d6+4 bludgeoning, 4d8 radiant"),
        { id: "healing-touch", name: "Целительное касание", cost: [act, { perDay: 3 }], target: one(5, { who: "ally" }), outcome: { always: [{ kind: "heal", dice: { n: 4, d: 8, plus: 2 } }, { kind: "end", what: "condition", id: "poisoned" }, { kind: "end", what: "condition", id: "blinded" }, { kind: "end", what: "condition", id: "deafened" }] }, tags: magical },
        { id: "change-shape", name: "Изменение облика", cost: [act], target: self, outcome: {}, tags: magical, manual: byMaster },
        cast("detect-evil-and-good", { dc: 17, mod: 5 }, "will"),
        cast("commune", { dc: 17, mod: 5 }, { perDay: 1 }),
        cast("raise-dead", { dc: 17, mod: 5 }, { perDay: 1 })
    ], "mace 2"),
    mob("planetar", 262, "Планетар", "large celestial", 19, "16d10+112", null, [24, 20, 24, 19, 22, 25], { walk: 40, fly: 120 }, 21, "16", 5, { saves: { con: 12, wis: 11, cha: 12 }, skills: { perception: 11 }, senses: { truesight: 120 }, mods: [{ damage: ["radiant"], how: "resist" }, { conditionImmune: ["charmed", "frightened"] }], languages: "все, телепатия 120 фт", wards: [{ how: "resist", damage: ["bludgeoning", "piercing", "slashing"], from: "nonmagical" }], magic: { ability: "cha", dc: 20 }, exhaustionImmune: true, traits: [trait("angelic-weapons", "Ангельское оружие", { weapons: "magical", counted: true }), trait("divine-awareness", "Божественная осведомлённость"), trait("innate-spellcasting", "Врождённое колдовство", { counted: true }), trait("magic-resistance", "Сопротивление магии", { saves: "magic" })] }, [
        strike("greatsword", "Двуручный меч", 12, 5, "4d6+7 slashing, 5d8 radiant"),
        { id: "healing-touch", name: "Целительное касание", cost: [act, { perDay: 4 }], target: one(5, { who: "ally" }), outcome: { always: [{ kind: "heal", dice: { n: 6, d: 8, plus: 3 } }, { kind: "end", what: "condition", id: "poisoned" }, { kind: "end", what: "condition", id: "blinded" }, { kind: "end", what: "condition", id: "deafened" }] }, tags: magical },
        cast("detect-evil-and-good", { dc: 20, mod: 7 }, "will"),
        cast("invisibility", { dc: 20, mod: 7 }, "will"),
        cast("blade-barrier", { dc: 20, mod: 7 }, { perDay: 3 }),
        cast("dispel-evil-and-good", { dc: 20, mod: 7 }, { perDay: 3 }),
        cast("flame-strike", { dc: 20, mod: 7 }, { perDay: 3 }),
        cast("raise-dead", { dc: 20, mod: 7 }, { perDay: 3 }),
        cast("commune", { dc: 20, mod: 7 }, { perDay: 1 }),
        cast("control-weather", { dc: 20, mod: 7 }, { perDay: 1 }),
        cast("insect-plague", { dc: 20, mod: 7 }, { perDay: 1 })
    ], "greatsword 2"),
    mob("solar", 262, "Солар", "large celestial", 21, "18d10+144", null, [26, 22, 26, 25, 25, 30], { walk: 50, fly: 150 }, 24, "21", 7, { saves: { int: 14, wis: 14, cha: 17 }, skills: { perception: 14 }, senses: { truesight: 120 }, mods: [{ damage: ["necrotic", "poison"], how: "immune" }, { damage: ["radiant"], how: "resist" }, { conditionImmune: ["charmed", "frightened", "poisoned"] }], languages: "все, телепатия 120 фт", wards: [{ how: "resist", damage: ["bludgeoning", "piercing", "slashing"], from: "nonmagical" }], magic: { ability: "cha", dc: 25 }, legendary: 3, exhaustionImmune: true, traits: [trait("angelic-weapons", "Ангельское оружие", { weapons: "magical", counted: true }), trait("divine-awareness", "Божественная осведомлённость"), trait("innate-spellcasting", "Врождённое колдовство", { counted: true }), trait("magic-resistance", "Сопротивление магии", { saves: "magic" })] }, [
        strike("greatsword", "Двуручный меч", 15, 5, "4d6+8 slashing, 6d8 radiant"),
        shot("slaying-longbow", "Смертоносный длинный лук", 13, [150, 600], "2d8+6 piercing, 6d8 radiant", [ask("Если у цели 100 хитов или меньше: спасбросок Телосложения Сл 15, при провале она умирает")]),
        { id: "flying-sword", name: "Летающий меч", cost: [act], target: self, outcome: {}, tags: magical, manual: byMaster },
        { id: "healing-touch", name: "Целительное касание", cost: [act, { perDay: 4 }], target: one(5, { who: "ally" }), outcome: { always: [{ kind: "heal", dice: { n: 8, d: 8, plus: 4 } }, { kind: "end", what: "condition", id: "poisoned" }, { kind: "end", what: "condition", id: "blinded" }, { kind: "end", what: "condition", id: "deafened" }] }, tags: magical },
        cast("detect-evil-and-good", { dc: 25, mod: 10 }, "will"),
        cast("invisibility", { dc: 25, mod: 10 }, "will"),
        cast("blade-barrier", { dc: 25, mod: 10 }, { perDay: 3 }),
        cast("dispel-evil-and-good", { dc: 25, mod: 10 }, { perDay: 3 }),
        cast("resurrection", { dc: 25, mod: 10 }, { perDay: 3 }),
        cast("commune", { dc: 25, mod: 10 }, { perDay: 1 }),
        cast("control-weather", { dc: 25, mod: 10 }, { perDay: 1 }),
        { id: "legend-teleport", name: "Телепортация", cost: [{ legendary: 1 }], target: self, outcome: { always: [{ kind: "move", feet: { fixed: 120 }, how: "teleport" }] }, when: afterTurn, tags: magical },
        { id: "legend-searing-burst", name: "Палящая вспышка", cost: [{ legendary: 2 }], target: area("sphere", 10, { exempt: "chosen" }), check: saves("dex", 23, true), outcome: { fail: [hurt("4d6 fire", "4d6 radiant")] }, when: afterTurn, tags: magical },
        { id: "legend-blinding-gaze", name: "Ослепляющий взор", cost: [{ legendary: 3 }], target: one(30, { sight: true }), check: saves("con", 15), outcome: { fail: [state("blinded", hold)] }, when: afterTurn }
    ], "greatsword 2"),
    mob("animated-armor", 263, "Оживлённый доспех", "medium construct", 18, "6d8+6", null, [14, 11, 13, 1, 3, 1], { walk: 25 }, 6, "1", 2, { senses: { blindsight: 60 }, mods: [{ damage: ["poison", "psychic"], how: "immune" }, { conditionImmune: ["blinded", "charmed", "deafened", "frightened", "paralyzed", "petrified", "poisoned"] }], inorganic: true, exhaustionImmune: true, traits: [trait("antimagic-susceptibility", "Восприимчивость к антимагии"), trait("false-appearance", "Обманчивый облик")] }, [
        strike("slam", "Удар", 4, 5, "1d6+2 bludgeoning")
    ], "slam 2"),
    mob("flying-sword", 264, "Летающий меч", "small construct", 17, "5d6", null, [12, 15, 11, 1, 5, 1], { walk: 0, fly: 50 }, 7, "1/4", 2, { saves: { dex: 4 }, senses: { blindsight: 60 }, mods: [{ damage: ["poison", "psychic"], how: "immune" }, { conditionImmune: ["blinded", "charmed", "deafened", "frightened", "paralyzed", "petrified", "poisoned"] }], inorganic: true, traits: [trait("antimagic-susceptibility", "Восприимчивость к антимагии"), trait("false-appearance", "Обманчивый облик")] }, [
        strike("longsword", "Длинный меч", 3, 5, "1d8+1 slashing")
    ]),
    mob("rug-of-smothering", 264, "Ковёр-удавка", "large construct", 12, "6d10", null, [17, 14, 10, 1, 3, 1], { walk: 10 }, 6, "2", 2, { senses: { blindsight: 60 }, mods: [{ damage: ["poison", "psychic"], how: "immune" }, { conditionImmune: ["blinded", "charmed", "deafened", "frightened", "paralyzed", "petrified", "poisoned"] }], traits: [trait("antimagic-susceptibility", "Восприимчивость к антимагии"), trait("damage-transfer", "Перенос урона", { asks: [{ at: "damage", text: "Проверьте распределение урона между существами." }] }), trait("false-appearance", "Обманчивый облик")] }, [
        { id: "smother", name: "Удушение", cost: [act], target: one(5, { only: { maxSize: "medium" } }), check: { kind: "attack", mode: "melee", bonus: { fixed: 5 } }, outcome: { hit: [state(["grappled", "restrained", "blinded"], hold, { escape: escape(13), tick: { at: startOfTurn, outcome: [hurt("2d6+3 bludgeoning")] } }), ask("Цель не дышит, пока её душит ковёр")] } }
    ]),
    mob("ankheg", 264, "Анкхег", "large monstrosity", 14, "6d10+6", null, [17, 11, 13, 1, 13, 6], { walk: 30, burrow: 10 }, 11, "2", 2, { senses: { darkvision: 60, tremorsense: 60 } }, [
        strike("bite", "Укус", 5, 5, "2d6+3 slashing, 1d6 acid", [state("grappled", hold, { escape: escape(13) })], { manual: { reason: "Захват, Сл 13, только если цель не больше Большого размера. Пока держит, анкхег кусает только схваченного и с преимуществом. Решает мастер по описанию." } }),
        { id: "acid-spray", name: "Брызги кислоты", cost: [act, { recharge: 6 }], target: area("line", 30, { width: 5 }), check: saves("dex", 13, true), outcome: { fail: [hurt("3d6 acid")] } }
    ]),
    mob("azer", 265, "Эйзер", "medium elemental", 17, "6d8+12", null, [17, 12, 15, 12, 13, 10], { walk: 30 }, 11, "2", 2, { saves: { con: 4 }, mods: [{ damage: ["fire", "poison"], how: "immune" }, { conditionImmune: ["poisoned"] }], languages: "Игнан", traits: [trait("heated-body", "Раскалённое тело", { acts: ["heated-body:touch"] }), trait("heated-weapons", "Раскалённое оружие", { counted: true }), trait("illumination", "Свечение")] }, [
        strike("warhammer", "Боевой молот", 5, 5, "1d8+3 bludgeoning, 1d6 fire"),
        { id: "heated-body:touch", name: "Раскалённое тело", cost: [], target: one(5, { who: "any" }), outcome: { always: [hurt("1d10 fire")] }, when: { kind: "event", trigger: "attackKnown", ask: false }, if: { hit: true, strike: { mode: "melee" } } }
    ]),
    mob("basilisk", 265, "Василиск", "medium monstrosity", 15, "8d8+16", null, [16, 8, 15, 2, 8, 7], { walk: 20 }, 9, "3", 2, { senses: { darkvision: 60 }, traits: [trait("petrifying-gaze", "Окаменяющий взгляд", { acts: ["petrifying-gaze"] })] }, [
        strike("bite", "Укус", 5, 5, "2d6+3 piercing, 2d6 poison"),
        { id: "petrifying-gaze", name: "Окаменяющий взгляд", cost: [], target: one(30, { who: "any", sight: true }), check: saves("con", 12), outcome: { fail: [state("restrained", hold, { retry: again("con", 12), count: { fails: 1, then: [{ kind: "end", what: "effect" }, state("petrified", hold)] } })] }, when: { kind: "event", trigger: "turnStart", ask: true, by: "other" }, if: { capable: true }, tags: magical }
    ]),
    mob("behir", 265, "Бехир", "huge monstrosity", 17, "16d12+64", null, [23, 16, 18, 7, 14, 12], { walk: 50, climb: 40 }, 16, "11", 4, { skills: { perception: 6, stealth: 7 }, senses: { darkvision: 90 }, mods: [{ damage: ["lightning"], how: "immune" }], languages: "Драконий" }, [
        strike("bite", "Укус", 10, 10, "3d10+6 piercing"),
        { id: "constrict", name: "Сдавливание", cost: [act], target: one(5, { only: { maxSize: "large" } }), check: { kind: "attack", mode: "melee", bonus: { fixed: 10 } }, outcome: { hit: [hurt("2d10+6 bludgeoning", "2d10+6 slashing"), state(["grappled", "restrained"], hold, { escape: escape(16) })] } },
        { id: "lightning-breath", name: "Электрическое дыхание", cost: [act, { recharge: 5 }], target: area("line", 20, { width: 5 }), check: saves("dex", 16, true), outcome: { fail: [hurt("12d10 lightning")] } },
        { id: "swallow", name: "Проглатывание", cost: [act], target: one(10, { only: { maxSize: "medium", grappledByActor: true } }), check: { kind: "attack", mode: "melee", bonus: { fixed: 10 } }, outcome: { hit: [hurt("3d10+6 piercing"), { kind: "end", what: "condition", id: "grappled" }, { kind: "apply", effect: { key: "swallowed", name: "Проглочен", art: "damage:acid", mods: [], conditions: ["blinded", "restrained"], until: hold, tick: { at: startOfSource, outcome: [hurt("6d6 acid")] } } }, ask("Внутри полное укрытие от всего снаружи. Там помещается только один. За 30 урона изнутри за один ход — спасбросок Телосложения Сл 14 в конце этого хода, при провале проглоченный снаружи, ничком в 10 футах. Если моб погиб, выбраться наружу стоит 15 футов движения, ничком. Освободился — снимите «Проглочен»")] }, blow: "bite" }
    ], "bite 1, constrict 1"),
    mob("bugbear", 266, "Медвежатник", "medium humanoid", 16, "5d8+5", null, [15, 14, 13, 8, 11, 9], { walk: 30 }, 10, "1", 2, { skills: { stealth: 6, survival: 2 }, senses: { darkvision: 60 }, languages: "Общий, Гоблинский", traits: [trait("brute", "Грубая сила", { counted: true }), trait("surprise-attack", "Внезапная атака")] }, [
        strike("morningstar", "Моргенштерн", 4, 5, "2d8+2 piercing"),
        strike("javelin", "Метательное копьё", 4, 5, "2d6+2 piercing"),
        shot("javelin:thrown", "Метательное копьё", 4, [30, 120], "1d6+2 piercing")
    ]),
    mob("bulette", 266, "Булетт", "large monstrosity", 17, "9d10+45", null, [19, 11, 21, 2, 10, 5], { walk: 40, burrow: 40 }, 16, "5", 3, { skills: { perception: 6 }, senses: { darkvision: 60, tremorsense: 60 }, traits: [trait("standing-leap", "Прыжок с места")] }, [
        strike("bite", "Укус", 7, 5, "4d12+4 piercing"),
        { id: "deadly-leap", name: "Смертельный прыжок", cost: [act], target: self, outcome: {}, manual: byMaster }
    ]),
    mob("centaur", 267, "Кентавр", "large monstrosity", 12, "6d10+12", null, [18, 14, 14, 9, 13, 11], { walk: 50 }, 13, "2", 2, { skills: { athletics: 6, perception: 3, survival: 3 }, languages: "Эльфийский, Сильван", traits: [trait("charge", "Разбег")] }, [
        strike("pike", "Пика", 6, 10, "1d10+4 piercing"),
        strike("hooves", "Копыта", 6, 5, "2d6+4 bludgeoning"),
        shot("longbow", "Длинный лук", 4, [150, 600], "1d8+2 piercing")
    ], "pike 1, hooves 1", "longbow 2"),
    mob("chimera", 267, "Химера", "large monstrosity", 14, "12d10+48", null, [19, 11, 19, 3, 14, 10], { walk: 30, fly: 60 }, 18, "6", 3, { skills: { perception: 8 }, senses: { darkvision: 60 }, languages: "понимает Драконий, но не говорит" }, [
        strike("bite", "Укус", 7, 5, "2d6+4 piercing"),
        strike("horns", "Рога", 7, 5, "1d12+4 bludgeoning"),
        strike("claws", "Когти", 7, 5, "2d6+4 slashing"),
        { id: "fire-breath", name: "Огненное дыхание", cost: [act, { recharge: 5 }], target: area("cone", 15), check: saves("dex", 15, true), outcome: { fail: [hurt("7d8 fire")] } }
    ], "bite 1, horns 1, claws 1", "fire-breath 1, horns 1, claws 1", "bite 1, fire-breath 1, claws 1"),
    mob("chuul", 267, "Чууль", "large aberration", 16, "11d10+33", null, [19, 10, 16, 5, 11, 5], { walk: 30, swim: 30 }, 14, "4", 2, { skills: { perception: 4 }, senses: { darkvision: 60 }, mods: [{ damage: ["poison"], how: "immune" }, { conditionImmune: ["poisoned"] }], languages: "понимает Глубинную речь, но не говорит", traits: [trait("amphibious", "Амфибия"), trait("sense-magic", "Ощущение магии")] }, [
        strike("pincer", "Клешня", 6, 10, "2d6+4 bludgeoning", [state("grappled", hold, { escape: escape(14) })], { manual: { reason: "Захват, Сл 14, только если цель не больше Большого размера и чуул держит не больше одного другого существа. Решает мастер по описанию." } }),
        { id: "tentacles", name: "Щупальца", cost: [act], target: one(10, { only: { grappledByActor: true } }), check: saves("con", 13), outcome: { fail: [state(["poisoned", "paralyzed"], min(1), { retry: again("con", 13) })] } }
    ], "pincer 2, tentacles 1"),
    mob("cloaker", 268, "Плащевик", "large aberration", 14, "12d10+12", null, [17, 15, 12, 13, 12, 14], { walk: 10, fly: 40 }, 11, "8", 3, { skills: { stealth: 5 }, senses: { darkvision: 60 }, languages: "Глубинная речь, Подземный", traits: [trait("damage-transfer", "Перенос урона", { asks: [{ at: "damage", text: "Проверьте распределение урона между существами." }] }), trait("false-appearance", "Обманчивый облик"), trait("light-sensitivity", "Чувствительность к свету")] }, [
        strike("bite", "Укус", 6, 5, "2d6+3 piercing", [], { manual: { reason: "Плащевик прикрепляется, только если цель не больше Большого размера. При преимуществе он закрывает голову: цель ослеплена и не дышит. Оторвать: действие и проверка Силы Сл 16. Решает мастер по описанию." } }),
        strike("tail", "Хвост", 6, 10, "1d8+3 slashing"),
        { id: "moan", name: "Стон", cost: [act], target: area("sphere", 60, { only: { notType: ["aberration"] } }), check: saves("wis", 13), outcome: { fail: [state("frightened", sourceTurn)], success: [immune("moan")] } },
        { id: "phantasms", name: "Фантомы", cost: [act, { perDay: 1 }], target: self, outcome: {}, tags: magical, manual: byMaster }
    ], "bite 1, tail 1"),
    mob("cockatrice", 268, "Кокатрис", "small monstrosity", 11, "6d6+6", null, [6, 12, 12, 2, 13, 5], { walk: 20, fly: 40 }, 11, "1/2", 2, { senses: { darkvision: 60 } }, [
        strike("bite", "Укус", 3, 5, "1d4+1 piercing", [{ kind: "check", check: { kind: "save", ability: "con", dc: { fixed: 11 }, magical: true }, outcome: { fail: [state("restrained", hold, { retry: again("con", 11), count: { fails: 1, then: [{ kind: "end", what: "effect" }, state("petrified", min(1440))] } })] } }])
    ]),
    mob("couatl", 269, "Коатль", "medium celestial", 19, "13d8+39", null, [16, 20, 17, 18, 20, 18], { walk: 30, fly: 90 }, 15, "4", 2, { saves: { con: 5, wis: 7, cha: 6 }, senses: { truesight: 120 }, mods: [{ damage: ["psychic"], how: "immune" }, { damage: ["radiant"], how: "resist" }], languages: "все, телепатия 120 фт", wards: [{ how: "immune", damage: ["bludgeoning", "piercing", "slashing"], from: "nonmagical" }], magic: { ability: "cha", dc: 14 }, traits: [trait("innate-spellcasting", "Врождённое колдовство", { counted: true }), trait("magic-weapons", "Магическое оружие", { weapons: "magical" }), trait("shielded-mind", "Защищённый разум")] }, [
        strike("bite", "Укус", 8, 5, "1d6+5 piercing", [save("con", 13, [state("poisoned", min(1440)), state("unconscious", min(1440), { endsOn: ["shaken"] })])]),
        { id: "constrict", name: "Сдавливание", cost: [act], target: one(10, { only: { maxSize: "medium" } }), check: { kind: "attack", mode: "melee", bonus: { fixed: 6 } }, outcome: { hit: [hurt("2d6+3 bludgeoning"), state(["grappled", "restrained"], hold, { escape: escape(15) })] } },
        { id: "change-shape", name: "Изменение облика", cost: [act], target: self, outcome: {}, tags: magical, manual: byMaster },
        cast("detect-evil-and-good", { dc: 14, mod: 4 }, "will"),
        cast("detect-magic", { dc: 14, mod: 4 }, "will"),
        cast("detect-thoughts", { dc: 14, mod: 4 }, "will"),
        cast("bless", { dc: 14, mod: 4 }, { perDay: 3 }),
        cast("create-food-and-water", { dc: 14, mod: 4 }, { perDay: 3 }),
        cast("cure-wounds", { dc: 14, mod: 4 }, { perDay: 3 }),
        cast("lesser-restoration", { dc: 14, mod: 4 }, { perDay: 3 }),
        cast("protection-from-poison", { dc: 14, mod: 4 }, { perDay: 3 }),
        cast("sanctuary", { dc: 14, mod: 4 }, { perDay: 3 }),
        cast("shield", { dc: 14, mod: 4 }, { perDay: 3 }),
        cast("dream", { dc: 14, mod: 4 }, { perDay: 1 }),
        cast("greater-restoration", { dc: 14, mod: 4 }, { perDay: 1 }),
        cast("scrying", { dc: 14, mod: 4 }, { perDay: 1 })
    ]),
    mob("darkmantle", 269, "Тёмная мантия", "small monstrosity", 11, "5d6+5", null, [16, 12, 13, 2, 10, 5], { walk: 10, fly: 30 }, 10, "1/2", 2, { skills: { stealth: 3 }, senses: { blindsight: 60 }, traits: [trait("echolocation", "Эхолокация"), trait("false-appearance", "Обманчивый облик")] }, [
        strike("crush", "Раздавливание", 5, 5, "1d6+3 bludgeoning", [ask("Мрачный плащ прикрепился. Если цель не больше Среднего размера и у броска было преимущество, она ослеплена и не дышит. Оторвать: действие и проверка Силы Сл 13")]),
        { id: "darkness-aura", name: "Аура тьмы", cost: [act, { perDay: 1 }], target: self, outcome: {}, tags: magical, manual: byMaster }
    ]),
    mob("balor", 270, "Балор", "huge fiend", 19, "21d12+126", null, [26, 15, 22, 20, 16, 22], { walk: 40, fly: 80 }, 13, "19", 6, { saves: { str: 14, con: 12, wis: 9, cha: 12 }, senses: { truesight: 120 }, mods: [{ damage: ["fire", "poison"], how: "immune" }, { damage: ["cold", "lightning"], how: "resist" }, { conditionImmune: ["poisoned"] }], languages: "Бездны, телепатия 120 фт", wards: [{ how: "resist", damage: ["bludgeoning", "piercing", "slashing"], from: "nonmagical" }], traits: [trait("death-throes", "Предсмертная агония"), trait("fire-aura", "Огненная аура", { acts: ["fire-aura", "fire-aura:touch"] }), trait("magic-resistance", "Сопротивление магии", { saves: "magic" }), trait("magic-weapons", "Магическое оружие", { weapons: "magical" })] }, [
        { id: "longsword", name: "Длинный меч", cost: [act], target: one(10), check: { kind: "attack", mode: "melee", bonus: { fixed: 14 } }, outcome: { hit: [hurt("3d8+8 slashing", "3d8 lightning")], crit: [ask("Критическое попадание: кости урона бросаются трижды, а не дважды. Добавьте 3к8 рубящего и 3к8 электричеством")] } },
        strike("whip", "Кнут", 14, 30, "2d6+8 slashing, 3d6 fire", [save("str", 20, [{ kind: "move", feet: { fixed: 25 }, how: "pull" }])]),
        { id: "teleport", name: "Телепортация", cost: [act], target: self, outcome: { always: [{ kind: "move", feet: { fixed: 120 }, how: "teleport" }] }, tags: magical },
        { id: "fire-aura", name: "Огненная аура", cost: [], target: area("sphere", 5), outcome: { always: [hurt("3d6 fire")] }, when: { kind: "event", trigger: "turnStart", ask: false } },
        { id: "fire-aura:touch", name: "Огненная аура", cost: [], target: one(5, { who: "any" }), outcome: { always: [hurt("3d6 fire")] }, when: { kind: "event", trigger: "attackKnown", ask: false }, if: { hit: true, strike: { mode: "melee" } } }
    ], "longsword 1, whip 1"),
    mob("dretch", 270, "Дретч", "small fiend", 11, "4d6+4", null, [11, 11, 12, 5, 8, 3], { walk: 20 }, 9, "1/4", 2, { senses: { darkvision: 60 }, mods: [{ damage: ["poison"], how: "immune" }, { damage: ["cold", "fire", "lightning"], how: "resist" }, { conditionImmune: ["poisoned"] }], languages: "Бездны, телепатия 60 фт (действует только на существ, понимающих язык Бездны)" }, [
        strike("bite", "Укус", 2, 5, "1d6 piercing"),
        strike("claws", "Когти", 2, 5, "2d4 slashing"),
        { id: "fetid-cloud", name: "Зловонное облако", cost: [act, { perDay: 1 }], target: self, outcome: {}, manual: byMaster }
    ], "bite 1, claws 1"),
    mob("glabrezu", 271, "Глабрезу", "large fiend", 17, "15d10+75", null, [20, 15, 21, 19, 17, 16], { walk: 40 }, 13, "9", 4, { saves: { str: 9, con: 9, wis: 7, cha: 7 }, senses: { truesight: 120 }, mods: [{ damage: ["poison"], how: "immune" }, { damage: ["cold", "fire", "lightning"], how: "resist" }, { conditionImmune: ["poisoned"] }], languages: "Бездны, телепатия 120 фт", wards: [{ how: "resist", damage: ["bludgeoning", "piercing", "slashing"], from: "nonmagical" }], magic: { ability: "int", dc: 16 }, traits: [trait("innate-spellcasting", "Врождённое колдовство", { counted: true }), trait("magic-resistance", "Сопротивление магии", { saves: "magic" })] }, [
        strike("pincer", "Клешня", 9, 10, "2d10+5 bludgeoning", [state("grappled", hold, { escape: escape(15) })], { manual: { reason: "Последствие только для существа не больше Среднего размера. Решает мастер по описанию." } }),
        strike("fist", "Кулак", 9, 5, "2d4+2 bludgeoning"),
        cast("darkness", { dc: 16, mod: 4 }, "will"),
        cast("detect-magic", { dc: 16, mod: 4 }, "will"),
        cast("dispel-magic", { dc: 16, mod: 4 }, "will"),
        cast("confusion", { dc: 16, mod: 4 }, { perDay: 1 }),
        cast("fly", { dc: 16, mod: 4 }, { perDay: 1 }),
        cast("power-word-stun", { dc: 16, mod: 4 }, { perDay: 1 })
    ], "pincer 2, fist 2", "pincer 2, darkness 1", "pincer 2, detect-magic 1", "pincer 2, dispel-magic 1", "pincer 2, confusion 1", "pincer 2, fly 1", "pincer 2, power-word-stun 1"),
    mob("hezrou", 271, "Хезроу", "large fiend", 16, "13d10+65", null, [19, 17, 20, 5, 12, 13], { walk: 30 }, 11, "8", 3, { saves: { str: 7, con: 8, wis: 4 }, senses: { darkvision: 120 }, mods: [{ damage: ["poison"], how: "immune" }, { damage: ["cold", "fire", "lightning"], how: "resist" }, { conditionImmune: ["poisoned"] }], languages: "Бездны, телепатия 120 фт", wards: [{ how: "resist", damage: ["bludgeoning", "piercing", "slashing"], from: "nonmagical" }], traits: [trait("magic-resistance", "Сопротивление магии", { saves: "magic" }), trait("stench", "Зловоние", { acts: ["stench"] })] }, [
        strike("bite", "Укус", 7, 5, "2d10+4 piercing"),
        strike("claw", "Коготь", 7, 5, "2d6+4 slashing"),
        { id: "stench", name: "Зловоние", cost: [], target: one(10, { who: "any" }), check: saves("con", 14), outcome: { fail: [state("poisoned", [{ edge: startOfTurn, skip: 0 }])], success: [immune("stench")] }, when: { kind: "event", trigger: "turnStart", ask: false, by: "other" } }
    ], "bite 1, claw 2"),
    mob("marilith", 272, "Марилит", "large fiend", 18, "18d10+90", null, [18, 20, 20, 18, 16, 20], { walk: 40 }, 13, "16", 5, { saves: { str: 9, con: 10, wis: 8, cha: 10 }, senses: { truesight: 120 }, mods: [{ damage: ["poison"], how: "immune" }, { damage: ["cold", "fire", "lightning"], how: "resist" }, { conditionImmune: ["poisoned"] }], languages: "Бездны, телепатия 120 фт", wards: [{ how: "resist", damage: ["bludgeoning", "piercing", "slashing"], from: "nonmagical" }], traits: [trait("magic-resistance", "Сопротивление магии", { saves: "magic" }), trait("magic-weapons", "Магическое оружие", { weapons: "magical" }), trait("reactive", "Быстрая реакция", { reacts: "everyTurn" })] }, [
        strike("longsword", "Длинный меч", 9, 5, "2d8+4 slashing"),
        strike("tail", "Хвост", 9, 10, "2d10+4 bludgeoning", [state(["grappled", "restrained"], hold, { escape: escape(19) })], { manual: { reason: "Захват, Сл 19, и опутывание, только если цель не больше Среднего размера. Решает мастер по описанию." } }),
        { id: "teleport", name: "Телепортация", cost: [act], target: self, outcome: { always: [{ kind: "move", feet: { fixed: 120 }, how: "teleport" }] }, tags: magical },
        { id: "parry", name: "Парирование", cost: reaction, target: self, outcome: { always: [{ kind: "apply", effect: { key: "parry", name: "Парирование", art: "spell:shield", mods: [{ stat: "ac", flat: 5 }], conditions: [], until: [{ uses: 1 }] } }] }, when: { kind: "event", trigger: "attackKnown", ask: true }, if: { hit: true, strike: { mode: "melee" }, attacker: "visible" } }
    ], "longsword 6, tail 1"),
    mob("nalfeshnee", 272, "Нальфешни", "large fiend", 18, "16d10+96", null, [21, 10, 22, 19, 12, 15], { walk: 20, fly: 30 }, 11, "13", 5, { saves: { con: 11, int: 9, wis: 6, cha: 7 }, senses: { truesight: 120 }, mods: [{ damage: ["poison"], how: "immune" }, { damage: ["cold", "fire", "lightning"], how: "resist" }, { conditionImmune: ["poisoned"] }], languages: "Бездны, телепатия 120 фт", wards: [{ how: "resist", damage: ["bludgeoning", "piercing", "slashing"], from: "nonmagical" }], traits: [trait("magic-resistance", "Сопротивление магии", { saves: "magic" })] }, [
        strike("bite", "Укус", 10, 5, "5d10+5 piercing"),
        strike("claw", "Коготь", 10, 10, "3d6+5 slashing"),
        { id: "horror-nimbus", name: "Нимб ужаса", cost: [act, { recharge: 5 }], target: area("sphere", 15), check: saves("wis", 15), outcome: { fail: [state("frightened", min(1), { retry: again("wis", 15), onEnd: [immune("horror-nimbus")] })], success: [immune("horror-nimbus")] }, tags: magical },
        { id: "teleport", name: "Телепортация", cost: [act], target: self, outcome: { always: [{ kind: "move", feet: { fixed: 120 }, how: "teleport" }] }, tags: magical }
    ], "horror-nimbus 1, bite 1, claw 2"),
    mob("quasit", 273, "Квазит", "tiny fiend", 13, "3d4", null, [5, 17, 10, 7, 10, 10], { walk: 40 }, 10, "1", 2, { skills: { stealth: 5 }, senses: { darkvision: 120 }, mods: [{ damage: ["poison"], how: "immune" }, { damage: ["cold", "fire", "lightning"], how: "resist" }, { conditionImmune: ["poisoned"] }], languages: "Бездны, Общий", wards: [{ how: "resist", damage: ["bludgeoning", "piercing", "slashing"], from: "nonmagical" }], traits: [trait("shapechanger", "Перевёртыш"), trait("magic-resistance", "Сопротивление магии", { saves: "magic" })] }, [
        strike("claws", "Когти", 4, 5, "1d4+3 piercing", [save("con", 10, [hurt("2d4 poison"), state("poisoned", min(1), { retry: again("con", 10) })])]),
        { id: "scare", name: "Испуг", cost: [act, { perDay: 1 }], target: one(20), check: saves("wis", 10), outcome: { fail: [state("frightened", min(1), { retry: again("wis", 10) }), ask("Пока цель видит квазита, повторный спасбросок с помехой")] } },
        { id: "invisibility", name: "Невидимость", cost: [act], target: self, outcome: { always: [state("invisible", [{ concentration: true }], { endsOn: ["attacks"] })] }, lasts: [{ concentration: true }], tags: magical }
    ]),
    mob("vrock", 273, "Врок", "large fiend", 15, "11d10+44", null, [17, 15, 18, 8, 13, 8], { walk: 40, fly: 60 }, 11, "6", 3, { saves: { dex: 5, wis: 4, cha: 2 }, senses: { darkvision: 120 }, mods: [{ damage: ["poison"], how: "immune" }, { damage: ["cold", "fire", "lightning"], how: "resist" }, { conditionImmune: ["poisoned"] }], languages: "Бездны, телепатия 120 фт", wards: [{ how: "resist", damage: ["bludgeoning", "piercing", "slashing"], from: "nonmagical" }], traits: [trait("magic-resistance", "Сопротивление магии", { saves: "magic" })] }, [
        strike("beak", "Клюв", 6, 5, "2d6+3 piercing"),
        strike("talons", "Когти", 6, 5, "2d10+3 slashing"),
        { id: "spores", name: "Споры", cost: [act, { recharge: 6 }], target: area("sphere", 15), check: saves("con", 14), outcome: { fail: [state("poisoned", hold, { retry: again("con", 14), tick: { at: startOfTurn, outcome: [hurt("1d10 poison")] } })] } },
        { id: "stunning-screech", name: "Оглушающий визг", cost: [act, { perDay: 1 }], target: area("sphere", 20), check: saves("con", 14), outcome: { fail: [state("stunned", sourceTurn)] }, manual: { reason: "Не действует на демонов и на тех, кто не слышит. Остальные: спасбросок Телосложения Сл 14, при провале ошеломлены до конца следующего хода врока. Решает мастер по описанию." } }
    ], "beak 1, talons 1"),
    mob("barbed-devil", 274, "Шипастый дьявол", "medium fiend", 15, "13d8+52", null, [16, 17, 18, 12, 14, 14], { walk: 30 }, 18, "5", 3, { saves: { str: 6, con: 7, wis: 5, cha: 5 }, skills: { deception: 5, insight: 5, perception: 8 }, senses: { darkvision: 120 }, mods: [{ damage: ["fire", "poison"], how: "immune" }, { damage: ["cold"], how: "resist" }, { conditionImmune: ["poisoned"] }], languages: "Инфернальный, телепатия 120 фт", wards: [{ how: "resist", damage: ["bludgeoning", "piercing", "slashing"], from: "nonmagical", except: "silver" }], traits: [trait("barbed-hide", "Шипастая шкура", { acts: ["barbed-hide"] }), trait("devils-sight", "Зрение дьявола"), trait("magic-resistance", "Сопротивление магии", { saves: "magic" })] }, [
        strike("claw", "Коготь", 6, 5, "1d6+3 piercing"),
        strike("tail", "Хвост", 6, 5, "2d6+3 piercing"),
        shot("hurl-flame", "Метание пламени", 5, 150, "3d6 fire", [], { tags: magical }),
        { id: "barbed-hide", name: "Шипастая шкура", cost: [], target: area("sphere", 30, { only: { grapplesActor: true } }), outcome: { always: [hurt("1d10 piercing")] }, when: { kind: "event", trigger: "turnStart", ask: false } }
    ], "tail 1, claw 2", "hurl-flame 2"),
    mob("bearded-devil", 274, "Бородатый дьявол", "medium fiend", 13, "8d8+16", null, [16, 15, 15, 9, 11, 11], { walk: 30 }, 10, "3", 2, { saves: { str: 5, con: 4, wis: 2 }, senses: { darkvision: 120 }, mods: [{ damage: ["fire", "poison"], how: "immune" }, { damage: ["cold"], how: "resist" }, { conditionImmune: ["poisoned"] }], languages: "Инфернальный, телепатия 120 фт", wards: [{ how: "resist", damage: ["bludgeoning", "piercing", "slashing"], from: "nonmagical", except: "silver" }], traits: [trait("devils-sight", "Зрение дьявола"), trait("magic-resistance", "Сопротивление магии", { saves: "magic" }), trait("steadfast", "Стойкость")] }, [
        strike("beard", "Борода", 5, 5, "1d8+2 piercing", [save("con", 12, [state("poisoned", min(1), { retry: again("con", 12) }), ask("Пока цель отравлена, она не восстанавливает хиты")])]),
        strike("glaive", "Глефа", 5, 10, "1d10+3 slashing", [{ kind: "if", target: { notType: ["undead", "construct"] }, then: [save("con", 12, [{ kind: "apply", effect: { key: "infernal-wound", name: "Адская рана", art: "damage:slashing", mods: [], conditions: [], until: hold, tick: { at: startOfTurn, outcome: [{ kind: "lose", dice: { n: 1, d: 10 } }] } } }, ask("Каждое новое попадание этим ударом увеличивает потерю на 1к10: стол её не прибавляет. Рану закрывают магическое лечение или действие с проверкой Мудрости (Медицина) Сл 12. Закрыта — снимите «Адская рана»")])] }])
    ], "beard 1, glaive 1"),
    mob("bone-devil", 275, "Костяной дьявол", "large fiend", 19, "15d10+60", null, [18, 16, 18, 13, 14, 16], { walk: 40, fly: 40 }, 12, "9", 4, { saves: { int: 5, wis: 6, cha: 7 }, skills: { deception: 7, insight: 6 }, senses: { darkvision: 120 }, mods: [{ damage: ["fire", "poison"], how: "immune" }, { damage: ["cold"], how: "resist" }, { conditionImmune: ["poisoned"] }], languages: "Инфернальный, телепатия 120 фт", wards: [{ how: "resist", damage: ["bludgeoning", "piercing", "slashing"], from: "nonmagical", except: "silver" }], traits: [trait("devils-sight", "Зрение дьявола"), trait("magic-resistance", "Сопротивление магии", { saves: "magic" })] }, [
        strike("claw", "Коготь", 8, 10, "1d8+4 slashing"),
        strike("sting", "Жало", 8, 10, "2d8+4 piercing, 5d6 poison", [save("con", 14, [state("poisoned", min(1), { retry: again("con", 14) })])])
    ], "claw 2, sting 1"),
    mob("chain-devil", 275, "Цепной дьявол", "medium fiend", 16, "10d8+40", null, [18, 15, 18, 11, 12, 14], { walk: 30 }, 11, "8", 3, { saves: { con: 7, wis: 4, cha: 5 }, senses: { darkvision: 120 }, mods: [{ damage: ["fire", "poison"], how: "immune" }, { damage: ["cold"], how: "resist" }, { conditionImmune: ["poisoned"] }], languages: "Инфернальный, телепатия 120 фт", wards: [{ how: "resist", damage: ["bludgeoning", "piercing", "slashing"], from: "nonmagical", except: "silver" }], traits: [trait("devils-sight", "Зрение дьявола"), trait("magic-resistance", "Сопротивление магии", { saves: "magic" })] }, [
        strike("chain", "Цепь", 8, 10, "2d6+4 slashing", [state(["grappled", "restrained"], hold, { escape: escape(14), tick: { at: startOfTurn, outcome: [hurt("2d6 piercing")] } })]),
        { id: "animate-chains", name: "Оживление цепей", cost: [act, { perDay: 1 }], target: self, outcome: {}, tags: magical, manual: byMaster },
        { id: "unnerving-mask", name: "Пугающая маска", cost: reaction, target: one(30, { sight: true }), check: saves("wis", 14), outcome: { fail: [state("frightened", [{ edge: endOfTurn, skip: 0 }])] }, when: { kind: "event", trigger: "turnStart", ask: true, by: "other" } }
    ], "chain 2"),
    mob("erinyes", 276, "Эриния", "medium fiend", 18, "18d8+72", null, [18, 16, 18, 14, 14, 18], { walk: 30, fly: 60 }, 12, "12", 4, { saves: { dex: 7, con: 8, wis: 6, cha: 8 }, senses: { truesight: 120 }, mods: [{ damage: ["fire", "poison"], how: "immune" }, { damage: ["cold"], how: "resist" }, { conditionImmune: ["poisoned"] }], languages: "Инфернальный, телепатия 120 фт", wards: [{ how: "resist", damage: ["bludgeoning", "piercing", "slashing"], from: "nonmagical", except: "silver" }], traits: [trait("hellish-weapons", "Адское оружие", { weapons: "magical", counted: true }), trait("magic-resistance", "Сопротивление магии", { saves: "magic" })] }, [
        strike("longsword", "Длинный меч", 8, 5, "1d8+4 slashing, 3d8 poison"),
        shot("longbow", "Длинный лук", 7, [150, 600], "1d8+3 piercing, 3d8 poison", [save("con", 14, [state("poisoned", hold)])]),
        { id: "parry", name: "Парирование", cost: reaction, target: self, outcome: { always: [{ kind: "apply", effect: { key: "parry", name: "Парирование", art: "spell:shield", mods: [{ stat: "ac", flat: 4 }], conditions: [], until: [{ uses: 1 }] } }] }, when: { kind: "event", trigger: "attackKnown", ask: true }, if: { hit: true, strike: { mode: "melee" }, attacker: "visible" } }
    ], "longsword 3", "longbow 3", "longsword 2, longbow 1", "longsword 1, longbow 2"),
    mob("horned-devil", 276, "Рогатый дьявол", "large fiend", 18, "17d10+85", null, [22, 17, 21, 12, 16, 17], { walk: 20, fly: 60 }, 13, "11", 4, { saves: { str: 10, dex: 7, wis: 7, cha: 7 }, senses: { darkvision: 120 }, mods: [{ damage: ["fire", "poison"], how: "immune" }, { damage: ["cold"], how: "resist" }, { conditionImmune: ["poisoned"] }], languages: "Инфернальный, телепатия 120 фт", wards: [{ how: "resist", damage: ["bludgeoning", "piercing", "slashing"], from: "nonmagical", except: "silver" }], traits: [trait("devils-sight", "Зрение дьявола"), trait("magic-resistance", "Сопротивление магии", { saves: "magic" })] }, [
        strike("fork", "Вилы", 10, 10, "2d8+6 piercing"),
        strike("tail", "Хвост", 10, 10, "1d8+6 piercing", [{ kind: "if", target: { notType: ["undead", "construct"] }, then: [save("con", 17, [{ kind: "apply", effect: { key: "infernal-wound", name: "Адская рана", art: "damage:slashing", mods: [], conditions: [], until: hold, tick: { at: startOfTurn, outcome: [{ kind: "lose", dice: { n: 3, d: 6 } }] } } }, ask("Каждое новое попадание этим ударом увеличивает потерю на 3к6: стол её не прибавляет. Рану закрывают магическое лечение или действие с проверкой Мудрости (Медицина) Сл 12. Закрыта — снимите «Адская рана»")])] }]),
        shot("hurl-flame", "Метание пламени", 7, 150, "4d6 fire", [], { tags: magical })
    ], "fork 2, tail 1", "fork 1, tail 1, hurl-flame 1", "fork 2, hurl-flame 1", "fork 1, hurl-flame 2", "tail 1, hurl-flame 2", "hurl-flame 3"),
    mob("ice-devil", 277, "Ледяной дьявол", "large fiend", 18, "19d10+76", null, [21, 14, 18, 18, 15, 18], { walk: 40 }, 12, "14", 5, { saves: { dex: 7, con: 9, wis: 7, cha: 9 }, senses: { blindsight: 60, darkvision: 120 }, mods: [{ damage: ["cold", "fire", "poison"], how: "immune" }, { conditionImmune: ["poisoned"] }], languages: "Инфернальный, телепатия 120 фт", wards: [{ how: "resist", damage: ["bludgeoning", "piercing", "slashing"], from: "nonmagical", except: "silver" }], traits: [trait("devils-sight", "Зрение дьявола"), trait("magic-resistance", "Сопротивление магии", { saves: "magic" })] }, [
        strike("bite", "Укус", 10, 5, "2d6+5 piercing, 3d6 cold"),
        strike("claws", "Когти", 10, 5, "2d4+5 slashing, 3d6 cold"),
        strike("tail", "Хвост", 10, 10, "2d6+5 bludgeoning, 3d6 cold"),
        { id: "wall-of-ice", name: "Стена льда", cost: [act, { recharge: 6 }], target: self, outcome: {}, tags: magical, manual: byMaster }
    ], "bite 1, claws 1, tail 1"),
    mob("imp", 277, "Бес", "tiny fiend", 13, "3d4+3", null, [6, 17, 13, 11, 12, 14], { walk: 20, fly: 40 }, 11, "1", 2, { skills: { deception: 4, insight: 3, persuasion: 4, stealth: 5 }, senses: { darkvision: 120 }, mods: [{ damage: ["fire", "poison"], how: "immune" }, { damage: ["cold"], how: "resist" }, { conditionImmune: ["poisoned"] }], languages: "Инфернальный, Общий", wards: [{ how: "resist", damage: ["bludgeoning", "piercing", "slashing"], from: "nonmagical", except: "silver" }], traits: [trait("shapechanger", "Перевёртыш"), trait("devils-sight", "Зрение дьявола"), trait("magic-resistance", "Сопротивление магии", { saves: "magic" })] }, [
        strike("sting", "Жало", 5, 5, "1d4+3 piercing", [save("con", 11, [hurt("3d6 poison")], true)]),
        { id: "invisibility", name: "Невидимость", cost: [act], target: self, outcome: { always: [state("invisible", [{ concentration: true }], { endsOn: ["attacks"] })] }, lasts: [{ concentration: true }], tags: magical }
    ]),
    mob("lemure", 278, "Лемур", "medium fiend", 7, "3d8", null, [10, 5, 11, 1, 11, 3], { walk: 15 }, 10, "0", 2, { senses: { darkvision: 120 }, mods: [{ damage: ["fire", "poison"], how: "immune" }, { damage: ["cold"], how: "resist" }, { conditionImmune: ["charmed", "frightened", "poisoned"] }], languages: "понимает Инфернальный, но не говорит", traits: [trait("devils-sight", "Зрение дьявола"), trait("hellish-rejuvenation", "Адское перерождение")] }, [
        strike("fist", "Кулак", 3, 5, "1d4 bludgeoning")
    ]),
    mob("pit-fiend", 278, "Исчадие преисподней", "large fiend", 19, "24d10+168", null, [26, 14, 24, 22, 18, 24], { walk: 30, fly: 60 }, 14, "20", 6, { saves: { dex: 8, con: 13, wis: 10 }, senses: { truesight: 120 }, mods: [{ damage: ["fire", "poison"], how: "immune" }, { damage: ["cold"], how: "resist" }, { conditionImmune: ["poisoned"] }], languages: "Инфернальный, телепатия 120 фт", wards: [{ how: "resist", damage: ["bludgeoning", "piercing", "slashing"], from: "nonmagical", except: "silver" }], magic: { ability: "cha", dc: 21 }, traits: [trait("fear-aura", "Аура страха", { acts: ["fear-aura"] }), trait("magic-resistance", "Сопротивление магии", { saves: "magic" }), trait("magic-weapons", "Магическое оружие", { weapons: "magical" }), trait("innate-spellcasting", "Врождённое колдовство", { counted: true })] }, [
        strike("bite", "Укус", 14, 5, "4d6+8 piercing", [save("con", 21, [state("poisoned", hold, { tick: { at: startOfTurn, outcome: [hurt("6d6 poison")] }, retry: again("con", 21) }), ask("Пока цель отравлена, она не восстанавливает хиты")])]),
        strike("claw", "Коготь", 14, 10, "2d8+8 slashing"),
        strike("mace", "Булава", 14, 10, "2d6+8 bludgeoning, 6d6 fire"),
        strike("tail", "Хвост", 14, 10, "3d10+8 bludgeoning"),
        cast("detect-magic", { dc: 21, mod: 7 }, "will"),
        cast("fireball", { dc: 21, mod: 7 }, "will"),
        cast("hold-monster", { dc: 21, mod: 7 }, { perDay: 3 }),
        cast("wall-of-fire", { dc: 21, mod: 7 }, { perDay: 3 }),
        { id: "fear-aura", name: "Аура страха", cost: [], target: one(20), check: saves("wis", 21), outcome: { fail: [state("frightened", [{ edge: startOfTurn, skip: 0 }])], success: [immune("fear-aura")] }, when: { kind: "event", trigger: "turnStart", ask: false, by: "other" }, if: { capable: true } }
    ], "bite 1, claw 1, mace 1, tail 1"),
    mob("plesiosaurus", 279, "Плезиозавр", "large beast", 13, "8d10+24", null, [18, 15, 16, 2, 12, 5], { walk: 20, swim: 40 }, 13, "2", 2, { skills: { perception: 3, stealth: 4 }, traits: [trait("hold-breath", "Задержка дыхания")] }, [
        strike("bite", "Укус", 6, 10, "3d6+4 piercing")
    ]),
    mob("triceratops", 279, "Трицератопс", "huge beast", 13, "10d12+30", null, [22, 9, 17, 2, 11, 5], { walk: 50 }, 10, "5", 3, { traits: [trait("trampling-charge", "Затаптывающий натиск")] }, [
        strike("gore", "Удар рогами", 9, 5, "4d8+6 piercing"),
        { id: "stomp", name: "Топот", cost: [act], target: one(5, { only: { condition: ["prone"] } }), check: { kind: "attack", mode: "melee", bonus: { fixed: 9 } }, outcome: { hit: [hurt("3d10+6 bludgeoning")] } }
    ]),
    mob("tyrannosaurus-rex", 279, "Тираннозавр рекс", "huge beast", 13, "13d12+52", null, [25, 10, 19, 2, 12, 9], { walk: 50 }, 14, "8", 3, { skills: { perception: 4 } }, [
        strike("bite", "Укус", 10, 10, "4d12+7 piercing", [state(["grappled", "restrained"], hold, { escape: escape(17) })], { manual: { reason: "Захват, Сл 17, и опутывание, только если цель не больше Среднего размера. Решает мастер по описанию." } }),
        strike("tail", "Хвост", 10, 10, "3d8+7 bludgeoning")
    ], "bite 1, tail 1"),
    mob("doppelganger", 279, "Доппельгангер", "medium monstrosity", 14, "8d8+16", null, [11, 18, 14, 11, 12, 14], { walk: 30 }, 11, "3", 2, { skills: { deception: 6, insight: 3 }, senses: { darkvision: 60 }, mods: [{ conditionImmune: ["charmed"] }], languages: "Общий", traits: [trait("shapechanger", "Перевёртыш"), trait("ambusher", "Засадник"), trait("surprise-attack", "Внезапная атака")] }, [
        strike("slam", "Удар", 6, 5, "1d6+4 bludgeoning"),
        { id: "read-thoughts", name: "Чтение мыслей", cost: [act], target: one(60, { who: "any" }), outcome: {}, tags: magical, manual: byMaster }
    ], "slam 2"),
    mob("ancient-black-dragon", 280, "Древний чёрный дракон", "gargantuan dragon", 22, "21d20+147", null, [27, 14, 25, 16, 15, 19], { walk: 40, fly: 80, swim: 40 }, 26, "21", 7, { saves: { dex: 9, con: 14, wis: 9, cha: 11 }, skills: { perception: 16, stealth: 9 }, senses: { blindsight: 60, darkvision: 120 }, mods: [{ damage: ["acid"], how: "immune" }], languages: "Общий, Драконий", legendary: 3, legendaryResist: 3, traits: [trait("amphibious", "Амфибия"), trait("legendary-resistance", "Легендарное сопротивление", { acts: ["legend-resist"] })] }, [
        strike("bite", "Укус", 15, 15, "2d10+8 piercing, 2d8 acid"),
        strike("claw", "Коготь", 15, 10, "2d6+8 slashing"),
        strike("tail", "Хвост", 15, 20, "2d8+8 bludgeoning"),
        { id: "frightful-presence", name: "Ужасающее присутствие", cost: [act], target: area("sphere", 120, { exempt: "chosen" }), check: saves("wis", 19), outcome: { fail: [state("frightened", min(1), { retry: again("wis", 19), onEnd: [immune("frightful-presence")] })], success: [immune("frightful-presence")] } },
        { id: "acid-breath", name: "Кислотное дыхание", cost: [act, { recharge: 5 }], target: area("line", 90, { width: 10 }), check: saves("dex", 22, true), outcome: { fail: [hurt("15d8 acid")] } },
        { id: "legend-resist", name: "Легендарное сопротивление", cost: [{ perDay: 3 }], target: self, outcome: { always: [{ kind: "outcome", set: "success" }] }, when: { kind: "event", trigger: "saveFailed", ask: true } },
        { id: "legend-detect", name: "Обнаружение", cost: [{ legendary: 1 }], target: self, outcome: { always: [{ kind: "use", mechanic: "base:search" }] }, when: afterTurn },
        { id: "legend-tail-attack", name: "Атака хвостом", cost: [{ legendary: 1 }], target: self, outcome: { always: [{ kind: "use", mechanic: "tail" }] }, when: afterTurn },
        { id: "legend-wing-attack", name: "Атака крыльями", cost: [{ legendary: 2 }], target: area("sphere", 15), check: saves("dex", 23), outcome: { fail: [hurt("2d6+8 bludgeoning"), state("prone", hold)], always: [{ kind: "move", feet: { of: "speed", who: "actor", mode: "fly", times: 0.5 }, how: "self" }] }, when: afterTurn }
    ], "frightful-presence 1, bite 1, claw 2"),
    mob("adult-black-dragon", 281, "Взрослый чёрный дракон", "huge dragon", 19, "17d12+85", null, [23, 14, 21, 14, 13, 17], { walk: 40, fly: 80, swim: 40 }, 21, "14", 5, { saves: { dex: 7, con: 10, wis: 6, cha: 8 }, skills: { perception: 11, stealth: 7 }, senses: { blindsight: 60, darkvision: 120 }, mods: [{ damage: ["acid"], how: "immune" }], languages: "Общий, Драконий", legendary: 3, legendaryResist: 3, traits: [trait("amphibious", "Амфибия"), trait("legendary-resistance", "Легендарное сопротивление", { acts: ["legend-resist"] })] }, [
        strike("bite", "Укус", 11, 10, "2d10+6 piercing, 1d8 acid"),
        strike("claw", "Коготь", 11, 5, "2d6+6 slashing"),
        strike("tail", "Хвост", 11, 15, "2d8+6 bludgeoning"),
        { id: "frightful-presence", name: "Ужасающее присутствие", cost: [act], target: area("sphere", 120, { exempt: "chosen" }), check: saves("wis", 16), outcome: { fail: [state("frightened", min(1), { retry: again("wis", 16), onEnd: [immune("frightful-presence")] })], success: [immune("frightful-presence")] } },
        { id: "acid-breath", name: "Кислотное дыхание", cost: [act, { recharge: 5 }], target: area("line", 60, { width: 5 }), check: saves("dex", 18, true), outcome: { fail: [hurt("12d8 acid")] } },
        { id: "legend-resist", name: "Легендарное сопротивление", cost: [{ perDay: 3 }], target: self, outcome: { always: [{ kind: "outcome", set: "success" }] }, when: { kind: "event", trigger: "saveFailed", ask: true } },
        { id: "legend-detect", name: "Обнаружение", cost: [{ legendary: 1 }], target: self, outcome: { always: [{ kind: "use", mechanic: "base:search" }] }, when: afterTurn },
        { id: "legend-tail-attack", name: "Атака хвостом", cost: [{ legendary: 1 }], target: self, outcome: { always: [{ kind: "use", mechanic: "tail" }] }, when: afterTurn },
        { id: "legend-wing-attack", name: "Атака крыльями", cost: [{ legendary: 2 }], target: area("sphere", 10), check: saves("dex", 19), outcome: { fail: [hurt("2d6+6 bludgeoning"), state("prone", hold)], always: [{ kind: "move", feet: { of: "speed", who: "actor", mode: "fly", times: 0.5 }, how: "self" }] }, when: afterTurn }
    ], "frightful-presence 1, bite 1, claw 2"),
    mob("young-black-dragon", 281, "Молодой чёрный дракон", "large dragon", 18, "15d10+45", null, [19, 14, 17, 12, 11, 15], { walk: 40, fly: 80, swim: 40 }, 16, "7", 3, { saves: { dex: 5, con: 6, wis: 3, cha: 5 }, skills: { perception: 6, stealth: 5 }, senses: { blindsight: 30, darkvision: 120 }, mods: [{ damage: ["acid"], how: "immune" }], languages: "Общий, Драконий", traits: [trait("amphibious", "Амфибия")] }, [
        strike("bite", "Укус", 7, 10, "2d10+4 piercing, 1d8 acid"),
        strike("claw", "Коготь", 7, 5, "2d6+4 slashing"),
        { id: "acid-breath", name: "Кислотное дыхание", cost: [act, { recharge: 5 }], target: area("line", 30, { width: 5 }), check: saves("dex", 14, true), outcome: { fail: [hurt("11d8 acid")] } }
    ], "bite 1, claw 2"),
    mob("black-dragon-wyrmling", 282, "Чёрный дракончик", "medium dragon", 17, "6d8+6", null, [15, 14, 13, 10, 11, 13], { walk: 30, fly: 60, swim: 30 }, 14, "2", 2, { saves: { dex: 4, con: 3, wis: 2, cha: 3 }, skills: { perception: 4, stealth: 4 }, senses: { blindsight: 10, darkvision: 60 }, mods: [{ damage: ["acid"], how: "immune" }], languages: "Драконий", traits: [trait("amphibious", "Амфибия")] }, [
        strike("bite", "Укус", 4, 5, "1d10+2 piercing, 1d4 acid"),
        { id: "acid-breath", name: "Кислотное дыхание", cost: [act, { recharge: 5 }], target: area("line", 15, { width: 5 }), check: saves("dex", 11, true), outcome: { fail: [hurt("5d8 acid")] } }
    ]),
    mob("ancient-blue-dragon", 282, "Древний синий дракон", "gargantuan dragon", 22, "26d20+208", null, [29, 10, 27, 18, 17, 21], { walk: 40, burrow: 40, fly: 80 }, 27, "23", 7, { saves: { dex: 7, con: 15, wis: 10, cha: 12 }, skills: { perception: 17, stealth: 7 }, senses: { blindsight: 60, darkvision: 120 }, mods: [{ damage: ["lightning"], how: "immune" }], languages: "Общий, Драконий", legendary: 3, legendaryResist: 3, traits: [trait("legendary-resistance", "Легендарное сопротивление", { acts: ["legend-resist"] })] }, [
        strike("bite", "Укус", 16, 15, "2d10+9 piercing, 2d10 lightning"),
        strike("claw", "Коготь", 16, 10, "2d6+9 slashing"),
        strike("tail", "Хвост", 16, 20, "2d8+9 bludgeoning"),
        { id: "frightful-presence", name: "Ужасающее присутствие", cost: [act], target: area("sphere", 120, { exempt: "chosen" }), check: saves("wis", 20), outcome: { fail: [state("frightened", min(1), { retry: again("wis", 20), onEnd: [immune("frightful-presence")] })], success: [immune("frightful-presence")] } },
        { id: "lightning-breath", name: "Дыхание молнией", cost: [act, { recharge: 5 }], target: area("line", 120, { width: 10 }), check: saves("dex", 23, true), outcome: { fail: [hurt("16d10 lightning")] } },
        { id: "legend-resist", name: "Легендарное сопротивление", cost: [{ perDay: 3 }], target: self, outcome: { always: [{ kind: "outcome", set: "success" }] }, when: { kind: "event", trigger: "saveFailed", ask: true } },
        { id: "legend-detect", name: "Обнаружение", cost: [{ legendary: 1 }], target: self, outcome: { always: [{ kind: "use", mechanic: "base:search" }] }, when: afterTurn },
        { id: "legend-tail-attack", name: "Атака хвостом", cost: [{ legendary: 1 }], target: self, outcome: { always: [{ kind: "use", mechanic: "tail" }] }, when: afterTurn },
        { id: "legend-wing-attack", name: "Атака крыльями", cost: [{ legendary: 2 }], target: area("sphere", 15), check: saves("dex", 24), outcome: { fail: [hurt("2d6+9 bludgeoning"), state("prone", hold)], always: [{ kind: "move", feet: { of: "speed", who: "actor", mode: "fly", times: 0.5 }, how: "self" }] }, when: afterTurn }
    ], "frightful-presence 1, bite 1, claw 2"),
    mob("adult-blue-dragon", 283, "Взрослый синий дракон", "huge dragon", 19, "18d12+108", null, [25, 10, 23, 16, 15, 19], { walk: 40, burrow: 30, fly: 80 }, 22, "16", 5, { saves: { dex: 5, con: 11, wis: 7, cha: 9 }, skills: { perception: 12, stealth: 5 }, senses: { blindsight: 60, darkvision: 120 }, mods: [{ damage: ["lightning"], how: "immune" }], languages: "Общий, Драконий", legendary: 3, legendaryResist: 3, traits: [trait("legendary-resistance", "Легендарное сопротивление", { acts: ["legend-resist"] })] }, [
        strike("bite", "Укус", 12, 10, "2d10+7 piercing, 1d10 lightning"),
        strike("claw", "Коготь", 12, 5, "2d6+7 slashing"),
        strike("tail", "Хвост", 12, 15, "2d8+7 bludgeoning"),
        { id: "frightful-presence", name: "Ужасающее присутствие", cost: [act], target: area("sphere", 120, { exempt: "chosen" }), check: saves("wis", 17), outcome: { fail: [state("frightened", min(1), { retry: again("wis", 17), onEnd: [immune("frightful-presence")] })], success: [immune("frightful-presence")] } },
        { id: "lightning-breath", name: "Дыхание молнией", cost: [act, { recharge: 5 }], target: area("line", 90, { width: 5 }), check: saves("dex", 19, true), outcome: { fail: [hurt("12d10 lightning")] } },
        { id: "legend-resist", name: "Легендарное сопротивление", cost: [{ perDay: 3 }], target: self, outcome: { always: [{ kind: "outcome", set: "success" }] }, when: { kind: "event", trigger: "saveFailed", ask: true } },
        { id: "legend-detect", name: "Обнаружение", cost: [{ legendary: 1 }], target: self, outcome: { always: [{ kind: "use", mechanic: "base:search" }] }, when: afterTurn },
        { id: "legend-tail-attack", name: "Атака хвостом", cost: [{ legendary: 1 }], target: self, outcome: { always: [{ kind: "use", mechanic: "tail" }] }, when: afterTurn },
        { id: "legend-wing-attack", name: "Атака крыльями", cost: [{ legendary: 2 }], target: area("sphere", 10), check: saves("dex", 20), outcome: { fail: [hurt("2d6+7 bludgeoning"), state("prone", hold)], always: [{ kind: "move", feet: { of: "speed", who: "actor", mode: "fly", times: 0.5 }, how: "self" }] }, when: afterTurn }
    ], "frightful-presence 1, bite 1, claw 2"),
    mob("young-blue-dragon", 283, "Молодой синий дракон", "large dragon", 18, "16d10+64", null, [21, 10, 19, 14, 13, 17], { walk: 40, burrow: 20, fly: 80 }, 19, "9", 4, { saves: { dex: 4, con: 8, wis: 5, cha: 7 }, skills: { perception: 9, stealth: 4 }, senses: { blindsight: 30, darkvision: 120 }, mods: [{ damage: ["lightning"], how: "immune" }], languages: "Общий, Драконий" }, [
        strike("bite", "Укус", 9, 10, "2d10+5 piercing, 1d10 lightning"),
        strike("claw", "Коготь", 9, 5, "2d6+5 slashing"),
        { id: "lightning-breath", name: "Дыхание молнией", cost: [act, { recharge: 5 }], target: area("line", 60, { width: 5 }), check: saves("dex", 16, true), outcome: { fail: [hurt("10d10 lightning")] } }
    ], "bite 1, claw 2"),
    mob("blue-dragon-wyrmling", 284, "Синий дракончик", "medium dragon", 17, "8d8+16", null, [17, 10, 15, 12, 11, 15], { walk: 30, burrow: 15, fly: 60 }, 14, "3", 2, { saves: { dex: 2, con: 4, wis: 2, cha: 4 }, skills: { perception: 4, stealth: 2 }, senses: { blindsight: 10, darkvision: 60 }, mods: [{ damage: ["lightning"], how: "immune" }], languages: "Драконий" }, [
        strike("bite", "Укус", 5, 5, "1d10+3 piercing, 1d6 lightning"),
        { id: "lightning-breath", name: "Дыхание молнией", cost: [act, { recharge: 5 }], target: area("line", 30, { width: 5 }), check: saves("dex", 12, true), outcome: { fail: [hurt("4d10 lightning")] } }
    ]),
    mob("ancient-green-dragon", 284, "Древний зелёный дракон", "gargantuan dragon", 21, "22d20+154", null, [27, 12, 25, 20, 17, 19], { walk: 40, fly: 80, swim: 40 }, 27, "22", 7, { saves: { dex: 8, con: 14, wis: 10, cha: 11 }, skills: { deception: 11, insight: 10, perception: 17, persuasion: 11, stealth: 8 }, senses: { blindsight: 60, darkvision: 120 }, mods: [{ damage: ["poison"], how: "immune" }, { conditionImmune: ["poisoned"] }], languages: "Общий, Драконий", legendary: 3, legendaryResist: 3, traits: [trait("amphibious", "Амфибия"), trait("legendary-resistance", "Легендарное сопротивление", { acts: ["legend-resist"] })] }, [
        strike("bite", "Укус", 15, 15, "2d10+8 piercing, 3d6 poison"),
        strike("claw", "Коготь", 15, 10, "4d6+8 slashing"),
        strike("tail", "Хвост", 15, 20, "2d8+8 bludgeoning"),
        { id: "frightful-presence", name: "Ужасающее присутствие", cost: [act], target: area("sphere", 120, { exempt: "chosen" }), check: saves("wis", 19), outcome: { fail: [state("frightened", min(1), { retry: again("wis", 19), onEnd: [immune("frightful-presence")] })], success: [immune("frightful-presence")] } },
        { id: "poison-breath", name: "Ядовитое дыхание", cost: [act, { recharge: 5 }], target: area("cone", 90), check: saves("con", 22, true), outcome: { fail: [hurt("22d6 poison")] } },
        { id: "legend-resist", name: "Легендарное сопротивление", cost: [{ perDay: 3 }], target: self, outcome: { always: [{ kind: "outcome", set: "success" }] }, when: { kind: "event", trigger: "saveFailed", ask: true } },
        { id: "legend-detect", name: "Обнаружение", cost: [{ legendary: 1 }], target: self, outcome: { always: [{ kind: "use", mechanic: "base:search" }] }, when: afterTurn },
        { id: "legend-tail-attack", name: "Атака хвостом", cost: [{ legendary: 1 }], target: self, outcome: { always: [{ kind: "use", mechanic: "tail" }] }, when: afterTurn },
        { id: "legend-wing-attack", name: "Атака крыльями", cost: [{ legendary: 2 }], target: area("sphere", 15), check: saves("dex", 23), outcome: { fail: [hurt("2d6+8 bludgeoning"), state("prone", hold)], always: [{ kind: "move", feet: { of: "speed", who: "actor", mode: "fly", times: 0.5 }, how: "self" }] }, when: afterTurn }
    ], "frightful-presence 1, bite 1, claw 2"),
    mob("adult-green-dragon", 285, "Взрослый зелёный дракон", "huge dragon", 19, "18d12+90", null, [23, 12, 21, 18, 15, 17], { walk: 40, fly: 80, swim: 40 }, 22, "15", 5, { saves: { dex: 6, con: 10, wis: 7, cha: 8 }, skills: { deception: 8, insight: 7, perception: 12, persuasion: 8, stealth: 6 }, senses: { blindsight: 60, darkvision: 120 }, mods: [{ damage: ["poison"], how: "immune" }, { conditionImmune: ["poisoned"] }], languages: "Общий, Драконий", legendary: 3, legendaryResist: 3, traits: [trait("amphibious", "Амфибия"), trait("legendary-resistance", "Легендарное сопротивление", { acts: ["legend-resist"] })] }, [
        strike("bite", "Укус", 11, 10, "2d10+6 piercing, 2d6 poison"),
        strike("claw", "Коготь", 11, 5, "2d6+6 slashing"),
        strike("tail", "Хвост", 11, 15, "2d8+6 bludgeoning"),
        { id: "frightful-presence", name: "Ужасающее присутствие", cost: [act], target: area("sphere", 120, { exempt: "chosen" }), check: saves("wis", 16), outcome: { fail: [state("frightened", min(1), { retry: again("wis", 16), onEnd: [immune("frightful-presence")] })], success: [immune("frightful-presence")] } },
        { id: "poison-breath", name: "Ядовитое дыхание", cost: [act, { recharge: 5 }], target: area("cone", 60), check: saves("con", 18, true), outcome: { fail: [hurt("16d6 poison")] } },
        { id: "legend-resist", name: "Легендарное сопротивление", cost: [{ perDay: 3 }], target: self, outcome: { always: [{ kind: "outcome", set: "success" }] }, when: { kind: "event", trigger: "saveFailed", ask: true } },
        { id: "legend-detect", name: "Обнаружение", cost: [{ legendary: 1 }], target: self, outcome: { always: [{ kind: "use", mechanic: "base:search" }] }, when: afterTurn },
        { id: "legend-tail-attack", name: "Атака хвостом", cost: [{ legendary: 1 }], target: self, outcome: { always: [{ kind: "use", mechanic: "tail" }] }, when: afterTurn },
        { id: "legend-wing-attack", name: "Атака крыльями", cost: [{ legendary: 2 }], target: area("sphere", 10), check: saves("dex", 19), outcome: { fail: [hurt("2d6+6 bludgeoning"), state("prone", hold)], always: [{ kind: "move", feet: { of: "speed", who: "actor", mode: "fly", times: 0.5 }, how: "self" }] }, when: afterTurn }
    ], "frightful-presence 1, bite 1, claw 2"),
    mob("young-green-dragon", 285, "Молодой зелёный дракон", "large dragon", 18, "16d10+48", null, [19, 12, 17, 16, 13, 15], { walk: 40, fly: 80, swim: 40 }, 17, "8", 3, { saves: { dex: 4, con: 6, wis: 4, cha: 5 }, skills: { deception: 5, perception: 7, stealth: 4 }, senses: { blindsight: 30, darkvision: 120 }, mods: [{ damage: ["poison"], how: "immune" }, { conditionImmune: ["poisoned"] }], languages: "Общий, Драконий", traits: [trait("amphibious", "Амфибия")] }, [
        strike("bite", "Укус", 7, 10, "2d10+4 piercing, 2d6 poison"),
        strike("claw", "Коготь", 7, 5, "2d6+4 slashing"),
        { id: "poison-breath", name: "Ядовитое дыхание", cost: [act, { recharge: 5 }], target: area("cone", 30), check: saves("con", 14, true), outcome: { fail: [hurt("12d6 poison")] } }
    ], "bite 1, claw 2"),
    mob("green-dragon-wyrmling", 286, "Зелёный дракончик", "medium dragon", 17, "7d8+7", null, [15, 12, 13, 14, 11, 13], { walk: 30, fly: 60, swim: 30 }, 14, "2", 2, { saves: { dex: 3, con: 3, wis: 2, cha: 3 }, skills: { perception: 4, stealth: 3 }, senses: { blindsight: 10, darkvision: 60 }, mods: [{ damage: ["poison"], how: "immune" }, { conditionImmune: ["poisoned"] }], languages: "Драконий", traits: [trait("amphibious", "Амфибия")] }, [
        strike("bite", "Укус", 4, 5, "1d10+2 piercing, 1d6 poison"),
        { id: "poison-breath", name: "Ядовитое дыхание", cost: [act, { recharge: 5 }], target: area("cone", 15), check: saves("con", 11, true), outcome: { fail: [hurt("6d6 poison")] } }
    ]),
    mob("ancient-red-dragon", 286, "Древний красный дракон", "gargantuan dragon", 22, "28d20+252", null, [30, 10, 29, 18, 15, 23], { walk: 40, climb: 40, fly: 80 }, 26, "24", 7, { saves: { dex: 7, con: 16, wis: 9, cha: 13 }, skills: { perception: 16, stealth: 7 }, senses: { blindsight: 60, darkvision: 120 }, mods: [{ damage: ["fire"], how: "immune" }], languages: "Общий, Драконий", legendary: 3, legendaryResist: 3, traits: [trait("legendary-resistance", "Легендарное сопротивление", { acts: ["legend-resist"] })] }, [
        strike("bite", "Укус", 17, 15, "2d10+10 piercing, 4d6 fire"),
        strike("claw", "Коготь", 17, 10, "2d6+10 slashing"),
        strike("tail", "Хвост", 17, 20, "2d8+10 bludgeoning"),
        { id: "frightful-presence", name: "Ужасающее присутствие", cost: [act], target: area("sphere", 120, { exempt: "chosen" }), check: saves("wis", 21), outcome: { fail: [state("frightened", min(1), { retry: again("wis", 21), onEnd: [immune("frightful-presence")] })], success: [immune("frightful-presence")] } },
        { id: "fire-breath", name: "Огненное дыхание", cost: [act, { recharge: 5 }], target: area("cone", 90), check: saves("dex", 24, true), outcome: { fail: [hurt("26d6 fire")] } },
        { id: "legend-resist", name: "Легендарное сопротивление", cost: [{ perDay: 3 }], target: self, outcome: { always: [{ kind: "outcome", set: "success" }] }, when: { kind: "event", trigger: "saveFailed", ask: true } },
        { id: "legend-detect", name: "Обнаружение", cost: [{ legendary: 1 }], target: self, outcome: { always: [{ kind: "use", mechanic: "base:search" }] }, when: afterTurn },
        { id: "legend-tail-attack", name: "Атака хвостом", cost: [{ legendary: 1 }], target: self, outcome: { always: [{ kind: "use", mechanic: "tail" }] }, when: afterTurn },
        { id: "legend-wing-attack", name: "Атака крыльями", cost: [{ legendary: 2 }], target: area("sphere", 15), check: saves("dex", 25), outcome: { fail: [hurt("2d6+10 bludgeoning"), state("prone", hold)], always: [{ kind: "move", feet: { of: "speed", who: "actor", mode: "fly", times: 0.5 }, how: "self" }] }, when: afterTurn }
    ], "frightful-presence 1, bite 1, claw 2"),
    mob("adult-red-dragon", 287, "Взрослый красный дракон", "huge dragon", 19, "19d12+133", null, [27, 10, 25, 16, 13, 21], { walk: 40, climb: 40, fly: 80 }, 23, "17", 6, { saves: { dex: 6, con: 13, wis: 7, cha: 11 }, skills: { perception: 13, stealth: 6 }, senses: { blindsight: 60, darkvision: 120 }, mods: [{ damage: ["fire"], how: "immune" }], languages: "Общий, Драконий", legendary: 3, legendaryResist: 3, traits: [trait("legendary-resistance", "Легендарное сопротивление", { acts: ["legend-resist"] })] }, [
        strike("bite", "Укус", 14, 10, "2d10+8 piercing, 2d6 fire"),
        strike("claw", "Коготь", 14, 5, "2d6+8 slashing"),
        strike("tail", "Хвост", 14, 15, "2d8+8 bludgeoning"),
        { id: "frightful-presence", name: "Ужасающее присутствие", cost: [act], target: area("sphere", 120, { exempt: "chosen" }), check: saves("wis", 19), outcome: { fail: [state("frightened", min(1), { retry: again("wis", 19), onEnd: [immune("frightful-presence")] })], success: [immune("frightful-presence")] } },
        { id: "fire-breath", name: "Огненное дыхание", cost: [act, { recharge: 5 }], target: area("cone", 60), check: saves("dex", 21, true), outcome: { fail: [hurt("18d6 fire")] } },
        { id: "legend-resist", name: "Легендарное сопротивление", cost: [{ perDay: 3 }], target: self, outcome: { always: [{ kind: "outcome", set: "success" }] }, when: { kind: "event", trigger: "saveFailed", ask: true } },
        { id: "legend-detect", name: "Обнаружение", cost: [{ legendary: 1 }], target: self, outcome: { always: [{ kind: "use", mechanic: "base:search" }] }, when: afterTurn },
        { id: "legend-tail-attack", name: "Атака хвостом", cost: [{ legendary: 1 }], target: self, outcome: { always: [{ kind: "use", mechanic: "tail" }] }, when: afterTurn },
        { id: "legend-wing-attack", name: "Атака крыльями", cost: [{ legendary: 2 }], target: area("sphere", 10), check: saves("dex", 22), outcome: { fail: [hurt("2d6+8 bludgeoning"), state("prone", hold)], always: [{ kind: "move", feet: { of: "speed", who: "actor", mode: "fly", times: 0.5 }, how: "self" }] }, when: afterTurn }
    ], "frightful-presence 1, bite 1, claw 2"),
    mob("young-red-dragon", 288, "Молодой красный дракон", "large dragon", 18, "17d10+85", null, [23, 10, 21, 14, 11, 19], { walk: 40, climb: 40, fly: 80 }, 18, "10", 4, { saves: { dex: 4, con: 9, wis: 4, cha: 8 }, skills: { perception: 8, stealth: 4 }, senses: { blindsight: 30, darkvision: 120 }, mods: [{ damage: ["fire"], how: "immune" }], languages: "Общий, Драконий" }, [
        strike("bite", "Укус", 10, 10, "2d10+6 piercing, 1d6 fire"),
        strike("claw", "Коготь", 10, 5, "2d6+6 slashing"),
        { id: "fire-breath", name: "Огненное дыхание", cost: [act, { recharge: 5 }], target: area("cone", 30), check: saves("dex", 17, true), outcome: { fail: [hurt("16d6 fire")] } }
    ], "bite 1, claw 2"),
    mob("red-dragon-wyrmling", 288, "Красный дракончик", "medium dragon", 17, "10d8+30", null, [19, 10, 17, 12, 11, 15], { walk: 30, climb: 30, fly: 60 }, 14, "4", 2, { saves: { dex: 2, con: 5, wis: 2, cha: 4 }, skills: { perception: 4, stealth: 2 }, senses: { blindsight: 10, darkvision: 60 }, mods: [{ damage: ["fire"], how: "immune" }], languages: "Драконий" }, [
        strike("bite", "Укус", 6, 5, "1d10+4 piercing, 1d6 fire"),
        { id: "fire-breath", name: "Огненное дыхание", cost: [act, { recharge: 5 }], target: area("cone", 15), check: saves("dex", 13, true), outcome: { fail: [hurt("7d6 fire")] } }
    ]),
    mob("ancient-white-dragon", 288, "Древний белый дракон", "gargantuan dragon", 20, "18d20+144", null, [26, 10, 26, 10, 13, 14], { walk: 40, burrow: 40, fly: 80, swim: 40 }, 23, "20", 6, { saves: { dex: 6, con: 14, wis: 7, cha: 8 }, skills: { perception: 13, stealth: 6 }, senses: { blindsight: 60, darkvision: 120 }, mods: [{ damage: ["cold"], how: "immune" }], languages: "Общий, Драконий", legendary: 3, legendaryResist: 3, traits: [trait("ice-walk", "Хождение по льду"), trait("legendary-resistance", "Легендарное сопротивление", { acts: ["legend-resist"] })] }, [
        strike("bite", "Укус", 14, 15, "2d10+8 piercing, 2d8 cold"),
        strike("claw", "Коготь", 14, 10, "2d6+8 slashing"),
        strike("tail", "Хвост", 14, 20, "2d8+8 bludgeoning"),
        { id: "frightful-presence", name: "Ужасающее присутствие", cost: [act], target: area("sphere", 120, { exempt: "chosen" }), check: saves("wis", 16), outcome: { fail: [state("frightened", min(1), { retry: again("wis", 16), onEnd: [immune("frightful-presence")] })], success: [immune("frightful-presence")] } },
        { id: "cold-breath", name: "Морозное дыхание", cost: [act, { recharge: 5 }], target: area("cone", 90), check: saves("con", 22, true), outcome: { fail: [hurt("16d8 cold")] } },
        { id: "legend-resist", name: "Легендарное сопротивление", cost: [{ perDay: 3 }], target: self, outcome: { always: [{ kind: "outcome", set: "success" }] }, when: { kind: "event", trigger: "saveFailed", ask: true } },
        { id: "legend-detect", name: "Обнаружение", cost: [{ legendary: 1 }], target: self, outcome: { always: [{ kind: "use", mechanic: "base:search" }] }, when: afterTurn },
        { id: "legend-tail-attack", name: "Атака хвостом", cost: [{ legendary: 1 }], target: self, outcome: { always: [{ kind: "use", mechanic: "tail" }] }, when: afterTurn },
        { id: "legend-wing-attack", name: "Атака крыльями", cost: [{ legendary: 2 }], target: area("sphere", 15), check: saves("dex", 22), outcome: { fail: [hurt("2d6+8 bludgeoning"), state("prone", hold)], always: [{ kind: "move", feet: { of: "speed", who: "actor", mode: "fly", times: 0.5 }, how: "self" }] }, when: afterTurn }
    ], "frightful-presence 1, bite 1, claw 2"),
    mob("adult-white-dragon", 289, "Взрослый белый дракон", "huge dragon", 18, "16d12+96", null, [22, 10, 22, 8, 12, 12], { walk: 40, burrow: 30, fly: 80, swim: 40 }, 21, "13", 5, { saves: { dex: 5, con: 11, wis: 6, cha: 6 }, skills: { perception: 11, stealth: 5 }, senses: { blindsight: 60, darkvision: 120 }, mods: [{ damage: ["cold"], how: "immune" }], languages: "Общий, Драконий", legendary: 3, legendaryResist: 3, traits: [trait("ice-walk", "Хождение по льду"), trait("legendary-resistance", "Легендарное сопротивление", { acts: ["legend-resist"] })] }, [
        strike("bite", "Укус", 11, 10, "2d10+6 piercing, 1d8 cold"),
        strike("claw", "Коготь", 11, 5, "2d6+6 slashing"),
        strike("tail", "Хвост", 11, 15, "2d8+6 bludgeoning"),
        { id: "frightful-presence", name: "Ужасающее присутствие", cost: [act], target: area("sphere", 120, { exempt: "chosen" }), check: saves("wis", 14), outcome: { fail: [state("frightened", min(1), { retry: again("wis", 14), onEnd: [immune("frightful-presence")] })], success: [immune("frightful-presence")] } },
        { id: "cold-breath", name: "Морозное дыхание", cost: [act, { recharge: 5 }], target: area("cone", 60), check: saves("con", 19, true), outcome: { fail: [hurt("12d8 cold")] } },
        { id: "legend-resist", name: "Легендарное сопротивление", cost: [{ perDay: 3 }], target: self, outcome: { always: [{ kind: "outcome", set: "success" }] }, when: { kind: "event", trigger: "saveFailed", ask: true } },
        { id: "legend-detect", name: "Обнаружение", cost: [{ legendary: 1 }], target: self, outcome: { always: [{ kind: "use", mechanic: "base:search" }] }, when: afterTurn },
        { id: "legend-tail-attack", name: "Атака хвостом", cost: [{ legendary: 1 }], target: self, outcome: { always: [{ kind: "use", mechanic: "tail" }] }, when: afterTurn },
        { id: "legend-wing-attack", name: "Атака крыльями", cost: [{ legendary: 2 }], target: area("sphere", 10), check: saves("dex", 19), outcome: { fail: [hurt("2d6+6 bludgeoning"), state("prone", hold)], always: [{ kind: "move", feet: { of: "speed", who: "actor", mode: "fly", times: 0.5 }, how: "self" }] }, when: afterTurn }
    ], "frightful-presence 1, bite 1, claw 2"),
    mob("young-white-dragon", 290, "Молодой белый дракон", "large dragon", 17, "14d10+56", null, [18, 10, 18, 6, 11, 12], { walk: 40, burrow: 20, fly: 80, swim: 40 }, 16, "6", 3, { saves: { dex: 3, con: 7, wis: 3, cha: 4 }, skills: { perception: 6, stealth: 3 }, senses: { blindsight: 30, darkvision: 120 }, mods: [{ damage: ["cold"], how: "immune" }], languages: "Общий, Драконий", traits: [trait("ice-walk", "Хождение по льду")] }, [
        strike("bite", "Укус", 7, 10, "2d10+4 piercing, 1d8 cold"),
        strike("claw", "Коготь", 7, 5, "2d6+4 slashing"),
        { id: "cold-breath", name: "Морозное дыхание", cost: [act, { recharge: 5 }], target: area("cone", 30), check: saves("con", 15, true), outcome: { fail: [hurt("10d8 cold")] } }
    ], "bite 1, claw 2"),
    mob("white-dragon-wyrmling", 290, "Белый дракончик", "medium dragon", 16, "5d8+10", null, [14, 10, 14, 5, 10, 11], { walk: 30, burrow: 15, fly: 60, swim: 30 }, 14, "2", 2, { saves: { dex: 2, con: 4, wis: 2, cha: 2 }, skills: { perception: 4, stealth: 2 }, senses: { blindsight: 10, darkvision: 60 }, mods: [{ damage: ["cold"], how: "immune" }], languages: "Драконий" }, [
        strike("bite", "Укус", 4, 5, "1d10+2 piercing, 1d4 cold"),
        { id: "cold-breath", name: "Морозное дыхание", cost: [act, { recharge: 5 }], target: area("cone", 15), check: saves("con", 12, true), outcome: { fail: [hurt("5d8 cold")] } }
    ]),
    mob("ancient-brass-dragon", 290, "Древний латунный дракон", "gargantuan dragon", 20, "17d20+119", null, [27, 10, 25, 16, 15, 19], { walk: 40, burrow: 40, fly: 80 }, 24, "20", 6, { saves: { dex: 6, con: 13, wis: 8, cha: 10 }, skills: { history: 9, perception: 14, persuasion: 10, stealth: 6 }, senses: { blindsight: 60, darkvision: 120 }, mods: [{ damage: ["fire"], how: "immune" }], languages: "Общий, Драконий", legendary: 3, legendaryResist: 3, traits: [trait("legendary-resistance", "Легендарное сопротивление", { acts: ["legend-resist"] })] }, [
        strike("bite", "Укус", 14, 15, "2d10+8 piercing"),
        strike("claw", "Коготь", 14, 10, "2d6+8 slashing"),
        strike("tail", "Хвост", 14, 20, "2d8+8 bludgeoning"),
        { id: "frightful-presence", name: "Ужасающее присутствие", cost: [act], target: area("sphere", 120, { exempt: "chosen" }), check: saves("wis", 18), outcome: { fail: [state("frightened", min(1), { retry: again("wis", 18), onEnd: [immune("frightful-presence")] })], success: [immune("frightful-presence")] } },
        { id: "breath-weapons:fire", name: "Огненное дыхание", cost: [act, { recharge: 5 }], target: area("line", 90, { width: 10 }), check: saves("dex", 21, true), outcome: { fail: [hurt("16d6 fire")] } },
        { id: "breath-weapons:sleep", name: "Усыпляющее дыхание", cost: [act, { recharge: 5 }], target: area("cone", 90), check: saves("con", 21), outcome: { fail: [state("unconscious", min(10), { endsOn: ["hurt", "shaken"] })] } },
        { id: "change-shape", name: "Изменение облика", cost: [act], target: self, outcome: {}, tags: magical, manual: byMaster },
        { id: "legend-resist", name: "Легендарное сопротивление", cost: [{ perDay: 3 }], target: self, outcome: { always: [{ kind: "outcome", set: "success" }] }, when: { kind: "event", trigger: "saveFailed", ask: true } },
        { id: "legend-detect", name: "Обнаружение", cost: [{ legendary: 1 }], target: self, outcome: { always: [{ kind: "use", mechanic: "base:search" }] }, when: afterTurn },
        { id: "legend-tail-attack", name: "Атака хвостом", cost: [{ legendary: 1 }], target: self, outcome: { always: [{ kind: "use", mechanic: "tail" }] }, when: afterTurn },
        { id: "legend-wing-attack", name: "Атака крыльями", cost: [{ legendary: 2 }], target: area("sphere", 15), check: saves("dex", 22), outcome: { fail: [hurt("2d6+8 bludgeoning"), state("prone", hold)], always: [{ kind: "move", feet: { of: "speed", who: "actor", mode: "fly", times: 0.5 }, how: "self" }] }, when: afterTurn }
    ], "frightful-presence 1, bite 1, claw 2"),
    mob("adult-brass-dragon", 291, "Взрослый латунный дракон", "huge dragon", 18, "15d12+75", null, [23, 10, 21, 14, 13, 17], { walk: 40, burrow: 30, fly: 80 }, 21, "13", 5, { saves: { dex: 5, con: 10, wis: 6, cha: 8 }, skills: { history: 7, perception: 11, persuasion: 8, stealth: 5 }, senses: { blindsight: 60, darkvision: 120 }, mods: [{ damage: ["fire"], how: "immune" }], languages: "Общий, Драконий", legendary: 3, legendaryResist: 3, traits: [trait("legendary-resistance", "Легендарное сопротивление", { acts: ["legend-resist"] })] }, [
        strike("bite", "Укус", 11, 10, "2d10+6 piercing"),
        strike("claw", "Коготь", 11, 5, "2d6+6 slashing"),
        strike("tail", "Хвост", 11, 15, "2d8+6 bludgeoning"),
        { id: "frightful-presence", name: "Ужасающее присутствие", cost: [act], target: area("sphere", 120, { exempt: "chosen" }), check: saves("wis", 16), outcome: { fail: [state("frightened", min(1), { retry: again("wis", 16), onEnd: [immune("frightful-presence")] })], success: [immune("frightful-presence")] } },
        { id: "breath-weapons:fire", name: "Огненное дыхание", cost: [act, { recharge: 5 }], target: area("line", 60, { width: 5 }), check: saves("dex", 18, true), outcome: { fail: [hurt("13d6 fire")] } },
        { id: "breath-weapons:sleep", name: "Усыпляющее дыхание", cost: [act, { recharge: 5 }], target: area("cone", 60), check: saves("con", 18), outcome: { fail: [state("unconscious", min(10), { endsOn: ["hurt", "shaken"] })] } },
        { id: "legend-resist", name: "Легендарное сопротивление", cost: [{ perDay: 3 }], target: self, outcome: { always: [{ kind: "outcome", set: "success" }] }, when: { kind: "event", trigger: "saveFailed", ask: true } },
        { id: "legend-detect", name: "Обнаружение", cost: [{ legendary: 1 }], target: self, outcome: { always: [{ kind: "use", mechanic: "base:search" }] }, when: afterTurn },
        { id: "legend-tail-attack", name: "Атака хвостом", cost: [{ legendary: 1 }], target: self, outcome: { always: [{ kind: "use", mechanic: "tail" }] }, when: afterTurn },
        { id: "legend-wing-attack", name: "Атака крыльями", cost: [{ legendary: 2 }], target: area("sphere", 10), check: saves("dex", 19), outcome: { fail: [hurt("2d6+6 bludgeoning"), state("prone", hold)], always: [{ kind: "move", feet: { of: "speed", who: "actor", mode: "fly", times: 0.5 }, how: "self" }] }, when: afterTurn }
    ], "frightful-presence 1, bite 1, claw 2"),
    mob("young-brass-dragon", 292, "Молодой латунный дракон", "large dragon", 17, "13d10+39", null, [19, 10, 17, 12, 11, 15], { walk: 40, burrow: 20, fly: 80 }, 16, "6", 3, { saves: { dex: 3, con: 6, wis: 3, cha: 5 }, skills: { perception: 6, persuasion: 5, stealth: 3 }, senses: { blindsight: 30, darkvision: 120 }, mods: [{ damage: ["fire"], how: "immune" }], languages: "Общий, Драконий" }, [
        strike("bite", "Укус", 7, 10, "2d10+4 piercing"),
        strike("claw", "Коготь", 7, 5, "2d6+4 slashing"),
        { id: "breath-weapons:fire", name: "Огненное дыхание", cost: [act, { recharge: 5 }], target: area("line", 40, { width: 5 }), check: saves("dex", 14, true), outcome: { fail: [hurt("12d6 fire")] } },
        { id: "breath-weapons:sleep", name: "Усыпляющее дыхание", cost: [act, { recharge: 5 }], target: area("cone", 30), check: saves("con", 14), outcome: { fail: [state("unconscious", min(5), { endsOn: ["hurt", "shaken"] })] } }
    ], "bite 1, claw 2"),
    mob("brass-dragon-wyrmling", 292, "Латунный дракончик", "medium dragon", 16, "3d8+3", null, [15, 10, 13, 10, 11, 13], { walk: 30, burrow: 15, fly: 60 }, 14, "1", 2, { saves: { dex: 2, con: 3, wis: 2, cha: 3 }, skills: { perception: 4, stealth: 2 }, senses: { blindsight: 10, darkvision: 60 }, mods: [{ damage: ["fire"], how: "immune" }], languages: "Драконий" }, [
        strike("bite", "Укус", 4, 5, "1d10+2 piercing"),
        { id: "breath-weapons:fire", name: "Огненное дыхание", cost: [act, { recharge: 5 }], target: area("line", 20, { width: 5 }), check: saves("dex", 11, true), outcome: { fail: [hurt("4d6 fire")] } },
        { id: "breath-weapons:sleep", name: "Усыпляющее дыхание", cost: [act, { recharge: 5 }], target: area("cone", 15), check: saves("con", 11), outcome: { fail: [state("unconscious", min(1), { endsOn: ["hurt", "shaken"] })] } }
    ]),
    mob("ancient-bronze-dragon", 293, "Древний бронзовый дракон", "gargantuan dragon", 22, "24d20+192", null, [29, 10, 27, 18, 17, 21], { walk: 40, fly: 80, swim: 40 }, 27, "22", 7, { saves: { dex: 7, con: 15, wis: 10, cha: 12 }, skills: { insight: 10, perception: 17, stealth: 7 }, senses: { blindsight: 60, darkvision: 120 }, mods: [{ damage: ["lightning"], how: "immune" }], languages: "Общий, Драконий", legendary: 3, legendaryResist: 3, traits: [trait("amphibious", "Амфибия"), trait("legendary-resistance", "Легендарное сопротивление", { acts: ["legend-resist"] })] }, [
        strike("bite", "Укус", 16, 15, "2d10+9 piercing"),
        strike("claw", "Коготь", 16, 10, "2d6+9 slashing"),
        strike("tail", "Хвост", 16, 20, "2d8+9 bludgeoning"),
        { id: "frightful-presence", name: "Ужасающее присутствие", cost: [act], target: area("sphere", 120, { exempt: "chosen" }), check: saves("wis", 20), outcome: { fail: [state("frightened", min(1), { retry: again("wis", 20), onEnd: [immune("frightful-presence")] })], success: [immune("frightful-presence")] } },
        { id: "breath-weapons:lightning", name: "Дыхание молнией", cost: [act, { recharge: 5 }], target: area("line", 120, { width: 10 }), check: saves("dex", 23, true), outcome: { fail: [hurt("16d10 lightning")] } },
        { id: "breath-weapons:repulsion", name: "Отталкивающее дыхание", cost: [act, { recharge: 5 }], target: area("cone", 30), check: saves("str", 23), outcome: { fail: [{ kind: "move", feet: { fixed: 60 }, how: "push" }] } },
        { id: "change-shape", name: "Изменение облика", cost: [act], target: self, outcome: {}, tags: magical, manual: byMaster },
        { id: "legend-resist", name: "Легендарное сопротивление", cost: [{ perDay: 3 }], target: self, outcome: { always: [{ kind: "outcome", set: "success" }] }, when: { kind: "event", trigger: "saveFailed", ask: true } },
        { id: "legend-detect", name: "Обнаружение", cost: [{ legendary: 1 }], target: self, outcome: { always: [{ kind: "use", mechanic: "base:search" }] }, when: afterTurn },
        { id: "legend-tail-attack", name: "Атака хвостом", cost: [{ legendary: 1 }], target: self, outcome: { always: [{ kind: "use", mechanic: "tail" }] }, when: afterTurn },
        { id: "legend-wing-attack", name: "Атака крыльями", cost: [{ legendary: 2 }], target: area("sphere", 15), check: saves("dex", 24), outcome: { fail: [hurt("2d6+9 bludgeoning"), state("prone", hold)], always: [{ kind: "move", feet: { of: "speed", who: "actor", mode: "fly", times: 0.5 }, how: "self" }] }, when: afterTurn }
    ], "frightful-presence 1, bite 1, claw 2"),
    mob("adult-bronze-dragon", 294, "Взрослый бронзовый дракон", "huge dragon", 19, "17d12+102", null, [25, 10, 23, 16, 15, 19], { walk: 40, fly: 80, swim: 40 }, 22, "15", 5, { saves: { dex: 5, con: 11, wis: 7, cha: 9 }, skills: { insight: 7, perception: 12, stealth: 5 }, senses: { blindsight: 60, darkvision: 120 }, mods: [{ damage: ["lightning"], how: "immune" }], languages: "Общий, Драконий", legendary: 3, legendaryResist: 3, traits: [trait("amphibious", "Амфибия"), trait("legendary-resistance", "Легендарное сопротивление", { acts: ["legend-resist"] })] }, [
        strike("bite", "Укус", 12, 10, "2d10+7 piercing"),
        strike("claw", "Коготь", 12, 5, "2d6+7 slashing"),
        strike("tail", "Хвост", 12, 15, "2d8+7 bludgeoning"),
        { id: "frightful-presence", name: "Ужасающее присутствие", cost: [act], target: area("sphere", 120, { exempt: "chosen" }), check: saves("wis", 17), outcome: { fail: [state("frightened", min(1), { retry: again("wis", 17), onEnd: [immune("frightful-presence")] })], success: [immune("frightful-presence")] } },
        { id: "breath-weapons:lightning", name: "Дыхание молнией", cost: [act, { recharge: 5 }], target: area("line", 90, { width: 5 }), check: saves("dex", 19, true), outcome: { fail: [hurt("12d10 lightning")] } },
        { id: "breath-weapons:repulsion", name: "Отталкивающее дыхание", cost: [act, { recharge: 5 }], target: area("cone", 30), check: saves("str", 19), outcome: { fail: [{ kind: "move", feet: { fixed: 60 }, how: "push" }] } },
        { id: "change-shape", name: "Изменение облика", cost: [act], target: self, outcome: {}, tags: magical, manual: byMaster },
        { id: "legend-resist", name: "Легендарное сопротивление", cost: [{ perDay: 3 }], target: self, outcome: { always: [{ kind: "outcome", set: "success" }] }, when: { kind: "event", trigger: "saveFailed", ask: true } },
        { id: "legend-detect", name: "Обнаружение", cost: [{ legendary: 1 }], target: self, outcome: { always: [{ kind: "use", mechanic: "base:search" }] }, when: afterTurn },
        { id: "legend-tail-attack", name: "Атака хвостом", cost: [{ legendary: 1 }], target: self, outcome: { always: [{ kind: "use", mechanic: "tail" }] }, when: afterTurn },
        { id: "legend-wing-attack", name: "Атака крыльями", cost: [{ legendary: 2 }], target: area("sphere", 10), check: saves("dex", 20), outcome: { fail: [hurt("2d6+7 bludgeoning"), state("prone", hold)], always: [{ kind: "move", feet: { of: "speed", who: "actor", mode: "fly", times: 0.5 }, how: "self" }] }, when: afterTurn }
    ], "frightful-presence 1, bite 1, claw 2"),
    mob("young-bronze-dragon", 295, "Молодой бронзовый дракон", "large dragon", 18, "15d10+60", null, [21, 10, 19, 14, 13, 17], { walk: 40, fly: 80, swim: 40 }, 17, "8", 3, { saves: { dex: 3, con: 7, wis: 4, cha: 6 }, skills: { insight: 4, perception: 7, stealth: 3 }, senses: { blindsight: 30, darkvision: 120 }, mods: [{ damage: ["lightning"], how: "immune" }], languages: "Общий, Драконий", traits: [trait("amphibious", "Амфибия")] }, [
        strike("bite", "Укус", 8, 10, "2d10+5 piercing"),
        strike("claw", "Коготь", 8, 5, "2d6+5 slashing"),
        { id: "breath-weapons:lightning", name: "Дыхание молнией", cost: [act, { recharge: 5 }], target: area("line", 60, { width: 5 }), check: saves("dex", 15, true), outcome: { fail: [hurt("10d10 lightning")] } },
        { id: "breath-weapons:repulsion", name: "Отталкивающее дыхание", cost: [act, { recharge: 5 }], target: area("cone", 30), check: saves("str", 15), outcome: { fail: [{ kind: "move", feet: { fixed: 40 }, how: "push" }] } }
    ], "bite 1, claw 2"),
    mob("bronze-dragon-wyrmling", 295, "Бронзовый дракончик", "medium dragon", 17, "5d8+10", null, [17, 10, 15, 12, 11, 15], { walk: 30, fly: 60, swim: 30 }, 14, "2", 2, { saves: { dex: 2, con: 4, wis: 2, cha: 4 }, skills: { perception: 4, stealth: 2 }, senses: { blindsight: 10, darkvision: 60 }, mods: [{ damage: ["lightning"], how: "immune" }], languages: "Драконий", traits: [trait("amphibious", "Амфибия")] }, [
        strike("bite", "Укус", 5, 5, "1d10+3 piercing"),
        { id: "breath-weapons:lightning", name: "Дыхание молнией", cost: [act, { recharge: 5 }], target: area("line", 40, { width: 5 }), check: saves("dex", 12, true), outcome: { fail: [hurt("3d10 lightning")] } },
        { id: "breath-weapons:repulsion", name: "Отталкивающее дыхание", cost: [act, { recharge: 5 }], target: area("cone", 30), check: saves("str", 12), outcome: { fail: [{ kind: "move", feet: { fixed: 30 }, how: "push" }] } }
    ]),
    mob("ancient-copper-dragon", 295, "Древний медный дракон", "gargantuan dragon", 21, "20d20+140", null, [27, 12, 25, 20, 17, 19], { walk: 40, climb: 40, fly: 80 }, 27, "21", 7, { saves: { dex: 8, con: 14, wis: 10, cha: 11 }, skills: { deception: 11, perception: 17, stealth: 8 }, senses: { blindsight: 60, darkvision: 120 }, mods: [{ damage: ["acid"], how: "immune" }], languages: "Общий, Драконий", legendary: 3, legendaryResist: 3, traits: [trait("legendary-resistance", "Легендарное сопротивление", { acts: ["legend-resist"] })] }, [
        strike("bite", "Укус", 15, 15, "2d10+8 piercing"),
        strike("claw", "Коготь", 15, 10, "2d6+8 slashing"),
        strike("tail", "Хвост", 15, 20, "2d8+8 bludgeoning"),
        { id: "frightful-presence", name: "Ужасающее присутствие", cost: [act], target: area("sphere", 120, { exempt: "chosen" }), check: saves("wis", 19), outcome: { fail: [state("frightened", min(1), { retry: again("wis", 19), onEnd: [immune("frightful-presence")] })], success: [immune("frightful-presence")] } },
        { id: "breath-weapons:acid", name: "Кислотное дыхание", cost: [act, { recharge: 5 }], target: area("line", 90, { width: 10 }), check: saves("dex", 22, true), outcome: { fail: [hurt("14d8 acid")] } },
        { id: "breath-weapons:slowing", name: "Замедляющее дыхание", cost: [act, { recharge: 5 }], target: area("cone", 90), check: saves("con", 22), outcome: { fail: [{ kind: "apply", effect: { key: "slowed", name: "Замедление", art: "condition:restrained", mods: [{ stat: "speed", times: 0.5 }, { forbid: ["reaction"] }], conditions: [], until: min(1), retry: again("con", 22) } }, ask("Замедленный за ход делает не больше одной атаки и либо действие, либо бонусное действие")] } },
        { id: "change-shape", name: "Изменение облика", cost: [act], target: self, outcome: {}, tags: magical, manual: byMaster },
        { id: "legend-resist", name: "Легендарное сопротивление", cost: [{ perDay: 3 }], target: self, outcome: { always: [{ kind: "outcome", set: "success" }] }, when: { kind: "event", trigger: "saveFailed", ask: true } },
        { id: "legend-detect", name: "Обнаружение", cost: [{ legendary: 1 }], target: self, outcome: { always: [{ kind: "use", mechanic: "base:search" }] }, when: afterTurn },
        { id: "legend-tail-attack", name: "Атака хвостом", cost: [{ legendary: 1 }], target: self, outcome: { always: [{ kind: "use", mechanic: "tail" }] }, when: afterTurn },
        { id: "legend-wing-attack", name: "Атака крыльями", cost: [{ legendary: 2 }], target: area("sphere", 15), check: saves("dex", 23), outcome: { fail: [hurt("2d6+8 bludgeoning"), state("prone", hold)], always: [{ kind: "move", feet: { of: "speed", who: "actor", mode: "fly", times: 0.5 }, how: "self" }] }, when: afterTurn }
    ], "frightful-presence 1, bite 1, claw 2"),
    mob("adult-copper-dragon", 296, "Взрослый медный дракон", "huge dragon", 18, "16d12+80", null, [23, 12, 21, 18, 15, 17], { walk: 40, climb: 40, fly: 80 }, 22, "14", 5, { saves: { dex: 6, con: 10, wis: 7, cha: 8 }, skills: { deception: 8, perception: 12, stealth: 6 }, senses: { blindsight: 60, darkvision: 120 }, mods: [{ damage: ["acid"], how: "immune" }], languages: "Общий, Драконий", legendary: 3, legendaryResist: 3, traits: [trait("legendary-resistance", "Легендарное сопротивление", { acts: ["legend-resist"] })] }, [
        strike("bite", "Укус", 11, 10, "2d10+6 piercing"),
        strike("claw", "Коготь", 11, 5, "2d6+6 slashing"),
        strike("tail", "Хвост", 11, 15, "2d8+6 bludgeoning"),
        { id: "frightful-presence", name: "Ужасающее присутствие", cost: [act], target: area("sphere", 120, { exempt: "chosen" }), check: saves("wis", 16), outcome: { fail: [state("frightened", min(1), { retry: again("wis", 16), onEnd: [immune("frightful-presence")] })], success: [immune("frightful-presence")] } },
        { id: "breath-weapons:acid", name: "Кислотное дыхание", cost: [act, { recharge: 5 }], target: area("line", 60, { width: 5 }), check: saves("dex", 18, true), outcome: { fail: [hurt("12d8 acid")] } },
        { id: "breath-weapons:slowing", name: "Замедляющее дыхание", cost: [act, { recharge: 5 }], target: area("cone", 60), check: saves("con", 18), outcome: { fail: [{ kind: "apply", effect: { key: "slowed", name: "Замедление", art: "condition:restrained", mods: [{ stat: "speed", times: 0.5 }, { forbid: ["reaction"] }], conditions: [], until: min(1), retry: again("con", 18) } }, ask("Замедленный за ход делает не больше одной атаки и либо действие, либо бонусное действие")] } },
        { id: "legend-resist", name: "Легендарное сопротивление", cost: [{ perDay: 3 }], target: self, outcome: { always: [{ kind: "outcome", set: "success" }] }, when: { kind: "event", trigger: "saveFailed", ask: true } },
        { id: "legend-detect", name: "Обнаружение", cost: [{ legendary: 1 }], target: self, outcome: { always: [{ kind: "use", mechanic: "base:search" }] }, when: afterTurn },
        { id: "legend-tail-attack", name: "Атака хвостом", cost: [{ legendary: 1 }], target: self, outcome: { always: [{ kind: "use", mechanic: "tail" }] }, when: afterTurn },
        { id: "legend-wing-attack", name: "Атака крыльями", cost: [{ legendary: 2 }], target: area("sphere", 10), check: saves("dex", 19), outcome: { fail: [hurt("2d6+6 bludgeoning"), state("prone", hold)], always: [{ kind: "move", feet: { of: "speed", who: "actor", mode: "fly", times: 0.5 }, how: "self" }] }, when: afterTurn }
    ], "frightful-presence 1, bite 1, claw 2"),
    mob("young-copper-dragon", 297, "Молодой медный дракон", "large dragon", 17, "14d10+42", null, [19, 12, 17, 16, 13, 15], { walk: 40, climb: 40, fly: 80 }, 17, "7", 3, { saves: { dex: 4, con: 6, wis: 4, cha: 5 }, skills: { deception: 5, perception: 7, stealth: 4 }, senses: { blindsight: 30, darkvision: 120 }, mods: [{ damage: ["acid"], how: "immune" }], languages: "Общий, Драконий" }, [
        strike("bite", "Укус", 7, 10, "2d10+4 piercing"),
        strike("claw", "Коготь", 7, 5, "2d6+4 slashing"),
        { id: "breath-weapons:acid", name: "Кислотное дыхание", cost: [act, { recharge: 5 }], target: area("line", 40, { width: 5 }), check: saves("dex", 14, true), outcome: { fail: [hurt("9d8 acid")] } },
        { id: "breath-weapons:slowing", name: "Замедляющее дыхание", cost: [act, { recharge: 5 }], target: area("cone", 30), check: saves("con", 14), outcome: { fail: [{ kind: "apply", effect: { key: "slowed", name: "Замедление", art: "condition:restrained", mods: [{ stat: "speed", times: 0.5 }, { forbid: ["reaction"] }], conditions: [], until: min(1), retry: again("con", 14) } }, ask("Замедленный за ход делает не больше одной атаки и либо действие, либо бонусное действие")] } }
    ], "bite 1, claw 2"),
    mob("copper-dragon-wyrmling", 298, "Медный дракончик", "medium dragon", 16, "4d8+4", null, [15, 12, 13, 14, 11, 13], { walk: 30, climb: 30, fly: 60 }, 14, "1", 2, { saves: { dex: 3, con: 3, wis: 2, cha: 3 }, skills: { perception: 4, stealth: 3 }, senses: { blindsight: 10, darkvision: 60 }, mods: [{ damage: ["acid"], how: "immune" }], languages: "Драконий" }, [
        strike("bite", "Укус", 4, 5, "1d10+2 piercing"),
        { id: "breath-weapons:acid", name: "Кислотное дыхание", cost: [act, { recharge: 5 }], target: area("line", 20, { width: 5 }), check: saves("dex", 11, true), outcome: { fail: [hurt("4d8 acid")] } },
        { id: "breath-weapons:slowing", name: "Замедляющее дыхание", cost: [act, { recharge: 5 }], target: area("cone", 15), check: saves("con", 11), outcome: { fail: [{ kind: "apply", effect: { key: "slowed", name: "Замедление", art: "condition:restrained", mods: [{ stat: "speed", times: 0.5 }, { forbid: ["reaction"] }], conditions: [], until: min(1), retry: again("con", 11) } }, ask("Замедленный за ход делает не больше одной атаки и либо действие, либо бонусное действие")] } }
    ]),
    mob("ancient-gold-dragon", 298, "Древний золотой дракон", "gargantuan dragon", 22, "28d20+252", null, [30, 14, 29, 18, 17, 28], { walk: 40, fly: 80, swim: 40 }, 27, "24", 7, { saves: { dex: 9, con: 16, wis: 10, cha: 16 }, skills: { insight: 10, perception: 17, persuasion: 16, stealth: 9 }, senses: { blindsight: 60, darkvision: 120 }, mods: [{ damage: ["fire"], how: "immune" }], languages: "Общий, Драконий", legendary: 3, legendaryResist: 3, traits: [trait("amphibious", "Амфибия"), trait("legendary-resistance", "Легендарное сопротивление", { acts: ["legend-resist"] })] }, [
        strike("bite", "Укус", 17, 15, "2d10+10 piercing"),
        strike("claw", "Коготь", 17, 10, "2d6+10 slashing"),
        strike("tail", "Хвост", 17, 20, "2d8+10 bludgeoning"),
        { id: "frightful-presence", name: "Ужасающее присутствие", cost: [act], target: area("sphere", 120, { exempt: "chosen" }), check: saves("wis", 24), outcome: { fail: [state("frightened", min(1), { retry: again("wis", 24), onEnd: [immune("frightful-presence")] })], success: [immune("frightful-presence")] } },
        { id: "breath-weapons:fire", name: "Огненное дыхание", cost: [act, { recharge: 5 }], target: area("cone", 90), check: saves("dex", 24, true), outcome: { fail: [hurt("13d10 fire")] } },
        { id: "breath-weapons:weakening", name: "Ослабляющее дыхание", cost: [act, { recharge: 5 }], target: area("cone", 90), check: saves("str", 24), outcome: { fail: [{ kind: "apply", effect: { key: "weakened", name: "Ослабление", art: "damage:poison", mods: [{ to: ["attack", "check", "save"], ability: "str", mode: "disadvantage" }], conditions: [], until: min(1), retry: again("str", 24) } }] } },
        { id: "change-shape", name: "Изменение облика", cost: [act], target: self, outcome: {}, tags: magical, manual: byMaster },
        { id: "legend-resist", name: "Легендарное сопротивление", cost: [{ perDay: 3 }], target: self, outcome: { always: [{ kind: "outcome", set: "success" }] }, when: { kind: "event", trigger: "saveFailed", ask: true } },
        { id: "legend-detect", name: "Обнаружение", cost: [{ legendary: 1 }], target: self, outcome: { always: [{ kind: "use", mechanic: "base:search" }] }, when: afterTurn },
        { id: "legend-tail-attack", name: "Атака хвостом", cost: [{ legendary: 1 }], target: self, outcome: { always: [{ kind: "use", mechanic: "tail" }] }, when: afterTurn },
        { id: "legend-wing-attack", name: "Атака крыльями", cost: [{ legendary: 2 }], target: area("sphere", 15), check: saves("dex", 25), outcome: { fail: [hurt("2d6+10 bludgeoning"), state("prone", hold)], always: [{ kind: "move", feet: { of: "speed", who: "actor", mode: "fly", times: 0.5 }, how: "self" }] }, when: afterTurn }
    ], "frightful-presence 1, bite 1, claw 2"),
    mob("adult-gold-dragon", 299, "Взрослый золотой дракон", "huge dragon", 19, "19d12+133", null, [27, 14, 25, 16, 15, 24], { walk: 40, fly: 80, swim: 40 }, 24, "17", 6, { saves: { dex: 8, con: 13, wis: 8, cha: 13 }, skills: { insight: 8, perception: 14, persuasion: 13, stealth: 8 }, senses: { blindsight: 60, darkvision: 120 }, mods: [{ damage: ["fire"], how: "immune" }], languages: "Общий, Драконий", legendary: 3, legendaryResist: 3, traits: [trait("amphibious", "Амфибия"), trait("legendary-resistance", "Легендарное сопротивление", { acts: ["legend-resist"] })] }, [
        strike("bite", "Укус", 14, 10, "2d10+8 piercing"),
        strike("claw", "Коготь", 14, 5, "2d6+8 slashing"),
        strike("tail", "Хвост", 14, 15, "2d8+8 bludgeoning"),
        { id: "frightful-presence", name: "Ужасающее присутствие", cost: [act], target: area("sphere", 120, { exempt: "chosen" }), check: saves("wis", 21), outcome: { fail: [state("frightened", min(1), { retry: again("wis", 21), onEnd: [immune("frightful-presence")] })], success: [immune("frightful-presence")] } },
        { id: "breath-weapons:fire", name: "Огненное дыхание", cost: [act, { recharge: 5 }], target: area("cone", 60), check: saves("dex", 21, true), outcome: { fail: [hurt("12d10 fire")] } },
        { id: "breath-weapons:weakening", name: "Ослабляющее дыхание", cost: [act, { recharge: 5 }], target: area("cone", 60), check: saves("str", 21), outcome: { fail: [{ kind: "apply", effect: { key: "weakened", name: "Ослабление", art: "damage:poison", mods: [{ to: ["attack", "check", "save"], ability: "str", mode: "disadvantage" }], conditions: [], until: min(1), retry: again("str", 21) } }] } },
        { id: "change-shape", name: "Изменение облика", cost: [act], target: self, outcome: {}, tags: magical, manual: byMaster },
        { id: "legend-resist", name: "Легендарное сопротивление", cost: [{ perDay: 3 }], target: self, outcome: { always: [{ kind: "outcome", set: "success" }] }, when: { kind: "event", trigger: "saveFailed", ask: true } },
        { id: "legend-detect", name: "Обнаружение", cost: [{ legendary: 1 }], target: self, outcome: { always: [{ kind: "use", mechanic: "base:search" }] }, when: afterTurn },
        { id: "legend-tail-attack", name: "Атака хвостом", cost: [{ legendary: 1 }], target: self, outcome: { always: [{ kind: "use", mechanic: "tail" }] }, when: afterTurn },
        { id: "legend-wing-attack", name: "Атака крыльями", cost: [{ legendary: 2 }], target: area("sphere", 10), check: saves("dex", 22), outcome: { fail: [hurt("2d6+8 bludgeoning"), state("prone", hold)], always: [{ kind: "move", feet: { of: "speed", who: "actor", mode: "fly", times: 0.5 }, how: "self" }] }, when: afterTurn }
    ], "frightful-presence 1, bite 1, claw 2"),
    mob("young-gold-dragon", 300, "Молодой золотой дракон", "large dragon", 18, "17d10+85", null, [23, 14, 21, 16, 13, 20], { walk: 40, fly: 80, swim: 40 }, 19, "10", 4, { saves: { dex: 6, con: 9, wis: 5, cha: 9 }, skills: { insight: 5, perception: 9, persuasion: 9, stealth: 6 }, senses: { blindsight: 30, darkvision: 120 }, mods: [{ damage: ["fire"], how: "immune" }], languages: "Общий, Драконий", traits: [trait("amphibious", "Амфибия")] }, [
        strike("bite", "Укус", 10, 10, "2d10+6 piercing"),
        strike("claw", "Коготь", 10, 5, "2d6+6 slashing"),
        { id: "breath-weapons:fire", name: "Огненное дыхание", cost: [act, { recharge: 5 }], target: area("cone", 30), check: saves("dex", 17, true), outcome: { fail: [hurt("10d10 fire")] } },
        { id: "breath-weapons:weakening", name: "Ослабляющее дыхание", cost: [act, { recharge: 5 }], target: area("cone", 30), check: saves("str", 17), outcome: { fail: [{ kind: "apply", effect: { key: "weakened", name: "Ослабление", art: "damage:poison", mods: [{ to: ["attack", "check", "save"], ability: "str", mode: "disadvantage" }], conditions: [], until: min(1), retry: again("str", 17) } }] } }
    ], "bite 1, claw 2"),
    mob("gold-dragon-wyrmling", 300, "Золотой дракончик", "medium dragon", 17, "8d8+24", null, [19, 14, 17, 14, 11, 16], { walk: 30, fly: 60, swim: 30 }, 14, "3", 2, { saves: { dex: 4, con: 5, wis: 2, cha: 5 }, skills: { perception: 4, stealth: 4 }, senses: { blindsight: 10, darkvision: 60 }, mods: [{ damage: ["fire"], how: "immune" }], languages: "Драконий", traits: [trait("amphibious", "Амфибия")] }, [
        strike("bite", "Укус", 6, 5, "1d10+4 piercing"),
        { id: "breath-weapons:fire", name: "Огненное дыхание", cost: [act, { recharge: 5 }], target: area("cone", 15), check: saves("dex", 13, true), outcome: { fail: [hurt("4d10 fire")] } },
        { id: "breath-weapons:weakening", name: "Ослабляющее дыхание", cost: [act, { recharge: 5 }], target: area("cone", 15), check: saves("str", 13), outcome: { fail: [{ kind: "apply", effect: { key: "weakened", name: "Ослабление", art: "damage:poison", mods: [{ to: ["attack", "check", "save"], ability: "str", mode: "disadvantage" }], conditions: [], until: min(1), retry: again("str", 13) } }] } }
    ]),
    mob("ancient-silver-dragon", 301, "Древний серебряный дракон", "gargantuan dragon", 22, "25d20+225", null, [30, 10, 29, 18, 15, 23], { walk: 40, fly: 80 }, 26, "23", 7, { saves: { dex: 7, con: 16, wis: 9, cha: 13 }, skills: { arcana: 11, history: 11, perception: 16, stealth: 7 }, senses: { blindsight: 60, darkvision: 120 }, mods: [{ damage: ["cold"], how: "immune" }], languages: "Общий, Драконий", legendary: 3, legendaryResist: 3, traits: [trait("legendary-resistance", "Легендарное сопротивление", { acts: ["legend-resist"] })] }, [
        strike("bite", "Укус", 17, 15, "2d10+10 piercing"),
        strike("claw", "Коготь", 17, 10, "2d6+10 slashing"),
        strike("tail", "Хвост", 17, 20, "2d8+10 bludgeoning"),
        { id: "frightful-presence", name: "Ужасающее присутствие", cost: [act], target: area("sphere", 120, { exempt: "chosen" }), check: saves("wis", 21), outcome: { fail: [state("frightened", min(1), { retry: again("wis", 21), onEnd: [immune("frightful-presence")] })], success: [immune("frightful-presence")] } },
        { id: "breath-weapons:cold", name: "Морозное дыхание", cost: [act, { recharge: 5 }], target: area("cone", 90), check: saves("con", 24, true), outcome: { fail: [hurt("15d8 cold")] } },
        { id: "breath-weapons:paralyzing", name: "Парализующее дыхание", cost: [act, { recharge: 5 }], target: area("cone", 90), check: saves("con", 24), outcome: { fail: [state("paralyzed", min(1), { retry: again("con", 24) })] } },
        { id: "change-shape", name: "Изменение облика", cost: [act], target: self, outcome: {}, tags: magical, manual: byMaster },
        { id: "legend-resist", name: "Легендарное сопротивление", cost: [{ perDay: 3 }], target: self, outcome: { always: [{ kind: "outcome", set: "success" }] }, when: { kind: "event", trigger: "saveFailed", ask: true } },
        { id: "legend-detect", name: "Обнаружение", cost: [{ legendary: 1 }], target: self, outcome: { always: [{ kind: "use", mechanic: "base:search" }] }, when: afterTurn },
        { id: "legend-tail-attack", name: "Атака хвостом", cost: [{ legendary: 1 }], target: self, outcome: { always: [{ kind: "use", mechanic: "tail" }] }, when: afterTurn },
        { id: "legend-wing-attack", name: "Атака крыльями", cost: [{ legendary: 2 }], target: area("sphere", 15), check: saves("dex", 25), outcome: { fail: [hurt("2d6+10 bludgeoning"), state("prone", hold)], always: [{ kind: "move", feet: { of: "speed", who: "actor", mode: "fly", times: 0.5 }, how: "self" }] }, when: afterTurn }
    ], "frightful-presence 1, bite 1, claw 2"),
    mob("adult-silver-dragon", 302, "Взрослый серебряный дракон", "huge dragon", 19, "18d12+126", null, [27, 10, 25, 16, 13, 21], { walk: 40, fly: 80 }, 21, "16", 5, { saves: { dex: 5, con: 12, wis: 6, cha: 10 }, skills: { arcana: 8, history: 8, perception: 11, stealth: 5 }, senses: { blindsight: 60, darkvision: 120 }, mods: [{ damage: ["cold"], how: "immune" }], languages: "Общий, Драконий", legendary: 3, legendaryResist: 3, traits: [trait("legendary-resistance", "Легендарное сопротивление", { acts: ["legend-resist"] })] }, [
        strike("bite", "Укус", 13, 10, "2d10+8 piercing"),
        strike("claw", "Коготь", 13, 5, "2d6+8 slashing"),
        strike("tail", "Хвост", 13, 15, "2d8+8 bludgeoning"),
        { id: "frightful-presence", name: "Ужасающее присутствие", cost: [act], target: area("sphere", 120, { exempt: "chosen" }), check: saves("wis", 18), outcome: { fail: [state("frightened", min(1), { retry: again("wis", 18), onEnd: [immune("frightful-presence")] })], success: [immune("frightful-presence")] } },
        { id: "breath-weapons:cold", name: "Морозное дыхание", cost: [act, { recharge: 5 }], target: area("cone", 60), check: saves("con", 20, true), outcome: { fail: [hurt("13d8 cold")] } },
        { id: "breath-weapons:paralyzing", name: "Парализующее дыхание", cost: [act, { recharge: 5 }], target: area("cone", 60), check: saves("con", 20), outcome: { fail: [state("paralyzed", min(1), { retry: again("con", 20) })] } },
        { id: "change-shape", name: "Изменение облика", cost: [act], target: self, outcome: {}, tags: magical, manual: byMaster },
        { id: "legend-resist", name: "Легендарное сопротивление", cost: [{ perDay: 3 }], target: self, outcome: { always: [{ kind: "outcome", set: "success" }] }, when: { kind: "event", trigger: "saveFailed", ask: true } },
        { id: "legend-detect", name: "Обнаружение", cost: [{ legendary: 1 }], target: self, outcome: { always: [{ kind: "use", mechanic: "base:search" }] }, when: afterTurn },
        { id: "legend-tail-attack", name: "Атака хвостом", cost: [{ legendary: 1 }], target: self, outcome: { always: [{ kind: "use", mechanic: "tail" }] }, when: afterTurn },
        { id: "legend-wing-attack", name: "Атака крыльями", cost: [{ legendary: 2 }], target: area("sphere", 10), check: saves("dex", 21), outcome: { fail: [hurt("2d6+8 bludgeoning"), state("prone", hold)], always: [{ kind: "move", feet: { of: "speed", who: "actor", mode: "fly", times: 0.5 }, how: "self" }] }, when: afterTurn }
    ], "frightful-presence 1, bite 1, claw 2"),
    mob("young-silver-dragon", 303, "Молодой серебряный дракон", "large dragon", 18, "16d10+80", null, [23, 10, 21, 14, 11, 19], { walk: 40, fly: 80 }, 18, "9", 4, { saves: { dex: 4, con: 9, wis: 4, cha: 8 }, skills: { arcana: 6, history: 6, perception: 8, stealth: 4 }, senses: { blindsight: 30, darkvision: 120 }, mods: [{ damage: ["cold"], how: "immune" }], languages: "Общий, Драконий" }, [
        strike("bite", "Укус", 10, 10, "2d10+6 piercing"),
        strike("claw", "Коготь", 10, 5, "2d6+6 slashing"),
        { id: "breath-weapons:cold", name: "Морозное дыхание", cost: [act, { recharge: 5 }], target: area("cone", 30), check: saves("con", 17, true), outcome: { fail: [hurt("12d8 cold")] } },
        { id: "breath-weapons:paralyzing", name: "Парализующее дыхание", cost: [act, { recharge: 5 }], target: area("cone", 30), check: saves("con", 17), outcome: { fail: [state("paralyzed", min(1), { retry: again("con", 17) })] } }
    ], "bite 1, claw 2"),
    mob("silver-dragon-wyrmling", 303, "Серебряный дракончик", "medium dragon", 17, "6d8+18", null, [19, 10, 17, 12, 11, 15], { walk: 30, fly: 60 }, 14, "2", 2, { saves: { dex: 2, con: 5, wis: 2, cha: 4 }, skills: { perception: 4, stealth: 2 }, senses: { blindsight: 10, darkvision: 60 }, mods: [{ damage: ["cold"], how: "immune" }], languages: "Драконий" }, [
        strike("bite", "Укус", 6, 5, "1d10+4 piercing"),
        { id: "breath-weapons:cold", name: "Морозное дыхание", cost: [act, { recharge: 5 }], target: area("cone", 15), check: saves("con", 13, true), outcome: { fail: [hurt("4d8 cold")] } },
        { id: "breath-weapons:paralyzing", name: "Парализующее дыхание", cost: [act, { recharge: 5 }], target: area("cone", 15), check: saves("con", 13), outcome: { fail: [state("paralyzed", min(1), { retry: again("con", 13) })] } }
    ]),
    mob("dragon-turtle", 303, "Драконья черепаха", "gargantuan dragon", 20, "22d20+110", null, [25, 10, 20, 10, 12, 12], { walk: 20, swim: 40 }, 11, "17", 6, { saves: { dex: 6, con: 11, wis: 7 }, senses: { darkvision: 120 }, mods: [{ damage: ["fire"], how: "resist" }], languages: "Акван, Драконий", traits: [trait("amphibious", "Амфибия")] }, [
        strike("bite", "Укус", 13, 15, "3d12+7 piercing"),
        strike("claw", "Коготь", 13, 10, "2d8+7 slashing"),
        strike("tail", "Хвост", 13, 15, "3d12+7 bludgeoning", [save("str", 20, [{ kind: "move", feet: { fixed: 10 }, how: "push" }, state("prone", hold)])]),
        { id: "steam-breath", name: "Паровое дыхание", cost: [act, { recharge: 5 }], target: area("cone", 60), check: saves("con", 18, true), outcome: { fail: [hurt("15d6 fire")] } }
    ], "bite 1, claw 2", "bite 1, tail 1"),
    mob("drider", 304, "Драйдер", "large monstrosity", 19, "13d10+52", null, [16, 16, 18, 13, 14, 12], { walk: 30, climb: 30 }, 15, "6", 3, { skills: { perception: 5, stealth: 9 }, senses: { darkvision: 120 }, languages: "Эльфийский, Подземный", magic: { ability: "wis", dc: 13 }, traits: [trait("fey-ancestry", "Наследие фей"), trait("innate-spellcasting", "Врождённое колдовство", { counted: true }), trait("spider-climb", "Паучье лазание"), trait("sunlight-sensitivity", "Чувствительность к солнечному свету"), trait("web-walker", "Паутинный ходок")] }, [
        strike("bite", "Укус", 6, 5, "1d4 piercing, 2d8 poison"),
        strike("longsword", "Длинный меч", 6, 5, "1d8+3 slashing"),
        shot("longbow", "Длинный лук", 6, [150, 600], "1d8+3 piercing, 1d8 poison"),
        cast("dancing-lights", { dc: 13, mod: 2 }),
        cast("darkness", { dc: 13, mod: 2 }, { perDay: 1 }),
        cast("faerie-fire", { dc: 13, mod: 2 }, { perDay: 1 })
    ], "longsword 3", "longbow 3", "longsword 2, bite 1", "longbow 2, bite 1"),
    mob("dryad", 304, "Дриада", "medium fey", 11, "5d8", null, [10, 12, 11, 14, 15, 18], { walk: 30 }, 14, "1", 2, { skills: { perception: 4, stealth: 5 }, senses: { darkvision: 60 }, languages: "Эльфийский, Сильван", magic: { ability: "cha", dc: 14 }, traits: [trait("innate-spellcasting", "Врождённое колдовство", { counted: true }), trait("magic-resistance", "Сопротивление магии", { saves: "magic" }), trait("speak-with-beasts-and-plants", "Разговор со зверями и растениями"), trait("tree-stride", "Шаг сквозь деревья")] }, [
        strike("club", "Дубинка", 2, 5, "1d4 bludgeoning"),
        strike("club:shillelagh", "Дубинка (с заклинанием «Дубинка»)", 6, 5, "1d8+4 bludgeoning"),
        { id: "fey-charm", name: "Очарование фей", cost: [act], target: one(30, { sight: true, only: { type: ["humanoid", "beast"] } }), check: saves("wis", 14), outcome: { fail: [state("charmed", min(1440)), ask("Когда дриада или её союзники вредят цели, та повторяет спасбросок, успех снимает очарование. Разом очарованы не больше одного гуманоида и трёх зверей")], success: [immune("fey-charm")] }, tags: magical },
        cast("druidcraft", { dc: 14, mod: 4 }),
        cast("entangle", { dc: 14, mod: 4 }, { perDay: 3 }),
        cast("goodberry", { dc: 14, mod: 4 }, { perDay: 3 }),
        cast("barkskin", { dc: 14, mod: 4 }, { perDay: 1 }),
        cast("pass-without-trace", { dc: 14, mod: 4 }, { perDay: 1 }),
        cast("shillelagh", { dc: 14, mod: 4 }, { perDay: 1 })
    ]),
    mob("duergar", 305, "Дуэргар", "medium humanoid", 16, "4d8+8", null, [14, 11, 14, 11, 10, 9], { walk: 25 }, 10, "1", 2, { senses: { darkvision: 120 }, mods: [{ damage: ["poison"], how: "resist" }], languages: "Дварфский, Подземный", traits: [trait("duergar-resilience", "Стойкость дуэргара", { saves: "spells", partly: true }), trait("sunlight-sensitivity", "Чувствительность к солнечному свету")] }, [
        { id: "enlarge", name: "Увеличение", cost: [act, { perDay: 1 }], target: self, outcome: { always: [{ kind: "apply", effect: { key: "enlarge", name: "Увеличение", art: "spell:enlarge-reduce", mods: [{ to: ["check", "save"], ability: "str", mode: "advantage" }], conditions: [], until: min(1) } }] }, tags: magical },
        strike("war-pick", "Боевая кирка", 4, 5, "1d8+2 piercing"),
        strike("war-pick:enlarged", "Боевая кирка (увеличен)", 4, 5, "2d8+2 piercing"),
        strike("javelin", "Метательное копьё", 4, 5, "1d6+2 piercing"),
        shot("javelin:thrown", "Метательное копьё", 4, [30, 120], "1d6+2 piercing"),
        strike("javelin:enlarged", "Метательное копьё (увеличен)", 4, 5, "2d6+2 piercing"),
        shot("javelin:enlarged:thrown", "Метательное копьё (увеличен)", 4, [30, 120], "2d6+2 piercing"),
        { id: "invisibility", name: "Невидимость", cost: [act, { perDay: 1 }], target: self, outcome: { always: [state("invisible", [{ minutes: 60 }, { concentration: true }], { endsOn: ["attacks", "casts"] })] }, lasts: [{ minutes: 60 }, { concentration: true }], tags: magical }
    ]),
    mob("air-elemental", 305, "Воздушный элементаль", "large elemental", 15, "12d10+24", null, [14, 20, 14, 6, 10, 6], { walk: 0, fly: 90 }, 10, "5", 3, { senses: { darkvision: 60 }, mods: [{ damage: ["poison"], how: "immune" }, { damage: ["lightning", "thunder"], how: "resist" }, { conditionImmune: ["grappled", "paralyzed", "petrified", "poisoned", "prone", "restrained", "unconscious"] }], languages: "Ауран", wards: [{ how: "resist", damage: ["bludgeoning", "piercing", "slashing"], from: "nonmagical" }], exhaustionImmune: true, traits: [trait("air-form", "Воздушная форма")] }, [
        strike("slam", "Удар", 8, 5, "2d8+5 bludgeoning"),
        { id: "whirlwind", name: "Вихрь", cost: [act, { recharge: 4 }], target: one(5, { count: 4 }), check: saves("str", 13, true), outcome: { fail: [hurt("3d8+2 bludgeoning"), state("prone", hold), ask("Отбросьте цель на 20 футов в случайную сторону. Удар о препятствие — 1к6 дробящего за каждые 10 футов, существо на пути спасается Ловкостью Сл 13")] } }
    ], "slam 2"),
    mob("earth-elemental", 306, "Земляной элементаль", "large elemental", 17, "12d10+60", null, [20, 8, 20, 5, 10, 5], { walk: 30, burrow: 30 }, 10, "5", 3, { senses: { darkvision: 60, tremorsense: 60 }, mods: [{ damage: ["poison"], how: "immune" }, { damage: ["thunder"], how: "weak" }, { conditionImmune: ["paralyzed", "petrified", "poisoned", "unconscious"] }], languages: "Терран", wards: [{ how: "resist", damage: ["bludgeoning", "piercing", "slashing"], from: "nonmagical" }], inorganic: true, exhaustionImmune: true, traits: [trait("earth-glide", "Скольжение сквозь землю"), trait("siege-monster", "Осадный монстр")] }, [
        strike("slam", "Удар", 8, 10, "2d8+5 bludgeoning")
    ], "slam 2"),
    mob("fire-elemental", 306, "Огненный элементаль", "large elemental", 13, "12d10+36", null, [10, 17, 16, 6, 10, 7], { walk: 50 }, 10, "5", 3, { senses: { darkvision: 60 }, mods: [{ damage: ["fire", "poison"], how: "immune" }, { conditionImmune: ["grappled", "paralyzed", "petrified", "poisoned", "prone", "restrained", "unconscious"] }], languages: "Игнан", wards: [{ how: "resist", damage: ["bludgeoning", "piercing", "slashing"], from: "nonmagical" }], exhaustionImmune: true, traits: [trait("fire-form", "Огненная форма", { acts: ["fire-form:touch"], partly: true }), trait("illumination", "Свечение"), trait("water-susceptibility", "Чувствительность к воде")] }, [
        strike("touch", "Касание", 6, 5, "2d6+3 fire", [{ kind: "apply", effect: { key: "burning", name: "Горит", art: "damage:fire", mods: [], conditions: [], until: hold, tick: { at: startOfTurn, outcome: [hurt("1d10 fire")] } } }]),
        { id: "fire-form:touch", name: "Огненная форма", cost: [], target: one(5, { who: "any" }), outcome: { always: [hurt("1d10 fire")] }, when: { kind: "event", trigger: "attackKnown", ask: false }, if: { hit: true, strike: { mode: "melee" } } }
    ], "touch 2"),
    mob("water-elemental", 307, "Водяной элементаль", "large elemental", 14, "12d10+48", null, [18, 14, 18, 5, 10, 8], { walk: 30, swim: 90 }, 10, "5", 3, { senses: { darkvision: 60 }, mods: [{ damage: ["poison"], how: "immune" }, { damage: ["acid"], how: "resist" }, { conditionImmune: ["grappled", "paralyzed", "petrified", "poisoned", "prone", "restrained", "unconscious"] }], languages: "Акван", wards: [{ how: "resist", damage: ["bludgeoning", "piercing", "slashing"], from: "nonmagical" }], exhaustionImmune: true, traits: [trait("water-form", "Водяная форма"), trait("freeze", "Замерзание")] }, [
        strike("slam", "Удар", 7, 5, "2d8+4 bludgeoning"),
        { id: "whelm", name: "Поглощение", cost: [act, { recharge: 4 }], target: one(5, { count: 4 }), check: saves("str", 15), outcome: { fail: [hurt("2d8+4 bludgeoning"), { kind: "if", target: { maxSize: "large", gripLimit: [{ maxSize: "large", count: 1 }, { maxSize: "medium", count: 2 }] }, then: [state(["grappled", "restrained"], hold, { escape: escape(14), tick: { at: startOfSource, outcome: [hurt("2d8+4 bludgeoning")] } }), ask("Не дышит, если не умеет дышать под водой. Элементаль держит одного Большого или двоих не больше Среднего. Сосед может вытащить: действие, Сила Сл 14")] }], success: [ask("Цель вытеснена из пространства элементаля")] } }
    ], "slam 2"),
    mob("drow", 307, "Эльф-дроу", "medium humanoid", 15, "3d8", null, [10, 14, 10, 11, 11, 12], { walk: 30 }, 12, "1/4", 2, { skills: { perception: 2, stealth: 4 }, senses: { darkvision: 120 }, languages: "Эльфийский, Подземный", magic: { ability: "cha", dc: 11 }, hitRuling: "Спасбросок провален. Цель отравлена на 1 час, при итоге 8 или ниже также без сознания. Цель проснётся от урона или если другое существо действием её растормошит.", traits: [trait("fey-ancestry", "Наследие фей"), trait("innate-spellcasting", "Врождённое колдовство", { counted: true }), trait("sunlight-sensitivity", "Чувствительность к солнечному свету")] }, [
        strike("shortsword", "Короткий меч", 4, 5, "1d6+2 piercing"),
        shot("hand-crossbow", "Ручной арбалет", 4, [30, 120], "1d6+2 piercing", [save("con", 13, [state("poisoned", min(60)), ask("Если спасбросок провален на 5 или больше, цель ещё и без сознания, пока отравлена. Её будит урон или встряска действием")])]),
        cast("dancing-lights", { dc: 11, mod: 1 }),
        cast("darkness", { dc: 11, mod: 1 }, { perDay: 1 }),
        cast("faerie-fire", { dc: 11, mod: 1 }, { perDay: 1 })
    ]),
    mob("ettercap", 308, "Эттеркап", "medium monstrosity", 13, "8d8+8", null, [14, 15, 13, 7, 12, 8], { walk: 30, climb: 30 }, 13, "2", 2, { skills: { perception: 3, stealth: 4, survival: 3 }, senses: { darkvision: 60 }, traits: [trait("spider-climb", "Паучье лазание"), trait("web-sense", "Чувство паутины"), trait("web-walker", "Хождение по паутине")] }, [
        strike("bite", "Укус", 4, 5, "1d8+2 piercing, 1d8 poison", [save("con", 11, [state("poisoned", min(1), { retry: again("con", 11) })])]),
        strike("claws", "Когти", 4, 5, "2d4+2 slashing"),
        { id: "web", name: "Паутина", cost: [act, { recharge: 5 }], target: one(30, { long: 60, only: { maxSize: "large" } }), check: { kind: "attack", mode: "ranged", bonus: { fixed: 4 } }, outcome: { hit: [state("restrained", hold, { escape: escape(11, true) }), ask("Паутину можно разрушить: КД 10, 5 хитов, уязвима к огню")] } }
    ], "bite 1, claws 1"),
    mob("ettin", 308, "Эттин", "large giant", 12, "10d10+30", null, [21, 8, 17, 6, 10, 8], { walk: 40 }, 14, "4", 2, { skills: { perception: 4 }, senses: { darkvision: 60 }, languages: "Великаний, Орочий", traits: [trait("two-heads", "Две головы"), trait("wakeful", "Бдительность")] }, [
        strike("battleaxe", "Боевой топор", 7, 5, "2d8+5 slashing"),
        strike("morningstar", "Моргенштерн", 7, 5, "2d8+5 piercing")
    ], "battleaxe 1, morningstar 1"),
    mob("shrieker", 309, "Визгун", "medium plant", 5, "3d8", null, [1, 1, 10, 1, 3, 1], { walk: 0 }, 6, "0", 2, { senses: { blindsight: 30 }, mods: [{ conditionImmune: ["blinded", "deafened", "frightened"] }], traits: [trait("false-appearance", "Обманчивый облик")] }, [
        { id: "shriek", name: "Визг", cost: reaction, target: one(30), outcome: {}, manual: { reason: "Когда яркий свет или существо находится в пределах 30 фт. от визгуна, он издаёт визг, слышимый в пределах 300 фт. от него. Визгун продолжает визжать, пока источник беспокойства не выйдет за пределы дальности, и ещё 1к4 хода визгуна после этого." }, when: { kind: "event", trigger: "enter", ask: true, by: "other" } }
    ]),
    mob("violet-fungus", 309, "Фиолетовый гриб", "medium plant", 5, "4d8", null, [3, 1, 10, 1, 3, 1], { walk: 5 }, 6, "1/4", 2, { senses: { blindsight: 30 }, mods: [{ conditionImmune: ["blinded", "deafened", "frightened"] }], traits: [trait("false-appearance", "Обманчивый облик")] }, [
        strike("rotting-touch", "Гнилостное касание", 2, 10, "1d8 necrotic")
    ], "rotting-touch 4"),
    mob("gargoyle", 309, "Горгулья", "medium elemental", 15, "7d8+21", null, [15, 11, 16, 6, 11, 7], { walk: 30, fly: 60 }, 10, "2", 2, { senses: { darkvision: 60 }, mods: [{ damage: ["poison"], how: "immune" }, { conditionImmune: ["petrified", "poisoned"] }], languages: "Терран", wards: [{ how: "resist", damage: ["bludgeoning", "piercing", "slashing"], from: "nonmagical", except: "adamantine" }], inorganic: true, exhaustionImmune: true, traits: [trait("false-appearance", "Обманчивый облик")] }, [
        strike("bite", "Укус", 4, 5, "1d6+2 piercing"),
        strike("claws", "Когти", 4, 5, "1d6+2 slashing")
    ], "bite 1, claws 1"),
    mob("djinni", 310, "Джинн", "large elemental", 17, "14d10+84", null, [21, 15, 22, 15, 16, 20], { walk: 30, fly: 90 }, 13, "11", 4, { saves: { dex: 6, wis: 7, cha: 9 }, senses: { darkvision: 120 }, mods: [{ damage: ["lightning", "thunder"], how: "immune" }], languages: "Ауран", magic: { ability: "cha", dc: 17, attack: 9 }, traits: [trait("elemental-demise", "Стихийная гибель"), trait("innate-spellcasting", "Врождённое колдовство", { counted: true })] }, [
        { id: "scimitar", name: "Скимитар", cost: [act], target: one(5), check: { kind: "attack", mode: "melee", bonus: { fixed: 9 } }, outcome: { hit: [{ kind: "damage", parts: [{ dice: { n: 2, d: 6, plus: 5 }, type: "slashing" }, { dice: { n: 1, d: 6 }, type: { choose: "type" } }] }] }, choose: [{ key: "type", from: ["lightning", "thunder"] }] },
        { id: "create-whirlwind", name: "Создание вихря", cost: [act], target: self, outcome: {}, tags: magical, manual: byMaster },
        cast("detect-evil-and-good", { dc: 17, attack: 9, mod: 5 }, "will"),
        cast("detect-magic", { dc: 17, attack: 9, mod: 5 }, "will"),
        cast("thunderwave", { dc: 17, attack: 9, mod: 5 }, "will"),
        cast("create-food-and-water", { dc: 17, attack: 9, mod: 5 }, { perDay: 3 }),
        cast("tongues", { dc: 17, attack: 9, mod: 5 }, { perDay: 3 }),
        cast("wind-walk", { dc: 17, attack: 9, mod: 5 }, { perDay: 3 }),
        cast("conjure-elemental", { dc: 17, attack: 9, mod: 5 }, { perDay: 1 }),
        cast("creation", { dc: 17, attack: 9, mod: 5 }, { perDay: 1 }),
        cast("gaseous-form", { dc: 17, attack: 9, mod: 5 }, { perDay: 1 }),
        cast("invisibility", { dc: 17, attack: 9, mod: 5 }, { perDay: 1 }),
        cast("major-image", { dc: 17, attack: 9, mod: 5 }, { perDay: 1 }),
        cast("plane-shift", { dc: 17, attack: 9, mod: 5 }, { perDay: 1 })
    ], "scimitar 3"),
    mob("efreeti", 310, "Ифрит", "large elemental", 17, "16d10+112", null, [22, 12, 24, 16, 15, 16], { walk: 40, fly: 60 }, 12, "11", 4, { saves: { int: 7, wis: 6, cha: 7 }, senses: { darkvision: 120 }, mods: [{ damage: ["fire"], how: "immune" }], languages: "Игнан", magic: { ability: "cha", dc: 15, attack: 7 }, traits: [trait("elemental-demise", "Стихийная гибель"), trait("innate-spellcasting", "Врождённое колдовство", { counted: true })] }, [
        strike("scimitar", "Скимитар", 10, 5, "2d6+6 slashing, 2d6 fire"),
        shot("hurl-flame", "Метание пламени", 7, 120, "5d6 fire", [], { tags: magical }),
        cast("detect-magic", { dc: 15, attack: 7, mod: 3 }, "will"),
        cast("enlarge-reduce", { dc: 15, attack: 7, mod: 3 }, { perDay: 3 }),
        cast("tongues", { dc: 15, attack: 7, mod: 3 }, { perDay: 3 }),
        cast("conjure-elemental", { dc: 15, attack: 7, mod: 3 }, { perDay: 1 }),
        cast("gaseous-form", { dc: 15, attack: 7, mod: 3 }, { perDay: 1 }),
        cast("invisibility", { dc: 15, attack: 7, mod: 3 }, { perDay: 1 }),
        cast("major-image", { dc: 15, attack: 7, mod: 3 }, { perDay: 1 }),
        cast("plane-shift", { dc: 15, attack: 7, mod: 3 }, { perDay: 1 }),
        cast("wall-of-fire", { dc: 15, attack: 7, mod: 3 }, { perDay: 1 })
    ], "scimitar 2", "hurl-flame 2"),
    mob("ghost", 311, "Привидение", "medium undead", 11, "10d8", null, [7, 13, 10, 10, 12, 17], { walk: 0, fly: 40 }, 11, "4", 2, { senses: { darkvision: 60 }, mods: [{ damage: ["cold", "necrotic", "poison"], how: "immune" }, { damage: ["acid", "fire", "lightning", "thunder"], how: "resist" }, { conditionImmune: ["charmed", "frightened", "grappled", "paralyzed", "petrified", "poisoned", "prone", "restrained"] }], languages: "любые языки, которые знал при жизни", wards: [{ how: "resist", damage: ["bludgeoning", "piercing", "slashing"], from: "nonmagical" }], exhaustionImmune: true, traits: [trait("ethereal-sight", "Эфирное зрение"), trait("incorporeal-movement", "Бестелесное перемещение")] }, [
        strike("withering-touch", "Иссушающее касание", 5, 5, "4d6+3 necrotic"),
        { id: "etherealness", name: "Эфирность", cost: [act], target: self, outcome: {}, manual: byMaster },
        { id: "horrifying-visage", name: "Ужасающий облик", cost: [act], target: area("sphere", 60, { only: { notType: ["undead"] } }), check: saves("wis", 13), outcome: { fail: [state("frightened", min(1), { retry: again("wis", 13), onEnd: [immune("horrifying-visage")] }), ask("Кто провалил спасбросок на 5 или больше, стареет на 1к4 × 10 лет")], success: [immune("horrifying-visage")] } },
        { id: "possession", name: "Одержимость", cost: [act, { recharge: 6 }], target: one(5, { who: "any" }), outcome: {}, manual: byMaster }
    ]),
    mob("ghast", 311, "Упырь", "medium undead", 13, "8d8", null, [16, 17, 10, 11, 10, 8], { walk: 30 }, 10, "2", 2, { senses: { darkvision: 60 }, mods: [{ damage: ["poison"], how: "immune" }, { damage: ["necrotic"], how: "resist" }, { conditionImmune: ["charmed", "poisoned"] }], languages: "Общий", exhaustionImmune: true, traits: [trait("stench", "Смрад", { acts: ["stench"] }), trait("turning-defiance", "Стойкость к изгнанию")] }, [
        strike("bite", "Укус", 3, 5, "2d8+3 piercing"),
        strike("claws", "Когти", 5, 5, "2d6+3 slashing", [save("con", 10, [state("paralyzed", min(1), { retry: again("con", 10) })])], { manual: { reason: "Последствие действует на всех, кроме нежити. Решает мастер по описанию." } }),
        { id: "stench", name: "Смрад", cost: [], target: one(5, { who: "any" }), check: saves("con", 10), outcome: { fail: [state("poisoned", [{ edge: startOfTurn, skip: 0 }])], success: [immune("stench")] }, when: { kind: "event", trigger: "turnStart", ask: false, by: "other" } }
    ]),
    mob("ghoul", 312, "Вурдалак", "medium undead", 12, "5d8", null, [13, 15, 10, 7, 10, 6], { walk: 30 }, 10, "1", 2, { senses: { darkvision: 60 }, mods: [{ damage: ["poison"], how: "immune" }, { conditionImmune: ["charmed", "poisoned"] }], languages: "Общий", exhaustionImmune: true }, [
        strike("bite", "Укус", 2, 5, "2d6+2 piercing"),
        strike("claws", "Когти", 4, 5, "2d4+2 slashing", [save("con", 10, [state("paralyzed", min(1), { retry: again("con", 10) })])], { manual: { reason: "Последствие действует на всех, кроме эльфов и нежити. Решает мастер по описанию." } })
    ]),
    mob("cloud-giant", 312, "Облачный великан", "huge giant", 14, "16d12+96", null, [27, 10, 22, 12, 16, 16], { walk: 40 }, 17, "9", 4, { saves: { con: 10, wis: 7, cha: 7 }, skills: { insight: 7, perception: 7 }, languages: "Общий, Великаний", magic: { ability: "cha" }, traits: [trait("keen-smell", "Острое обоняние", { keen: true }), trait("innate-spellcasting", "Врождённое колдовство", { counted: true })] }, [
        strike("morningstar", "Моргенштерн", 12, 10, "3d8+8 piercing"),
        shot("rock", "Камень", 12, [60, 240], "4d10+8 bludgeoning"),
        cast("detect-magic", { mod: 3 }, "will"),
        cast("fog-cloud", { mod: 3 }, "will"),
        cast("light", { mod: 3 }),
        cast("feather-fall", { mod: 3 }, { perDay: 3 }),
        cast("fly", { mod: 3 }, { perDay: 3 }),
        cast("misty-step", { mod: 3 }, { perDay: 3 }),
        cast("telekinesis", { mod: 3 }, { perDay: 3 }),
        cast("control-weather", { mod: 3 }, { perDay: 1 }),
        cast("gaseous-form", { mod: 3 }, { perDay: 1 })
    ], "morningstar 2"),
    mob("fire-giant", 312, "Огненный великан", "huge giant", 18, "13d12+78", null, [25, 9, 23, 10, 14, 13], { walk: 30 }, 16, "9", 4, { saves: { dex: 3, con: 10, cha: 5 }, skills: { athletics: 11, perception: 6 }, mods: [{ damage: ["fire"], how: "immune" }], languages: "Великаний" }, [
        strike("greatsword", "Двуручный меч", 11, 10, "6d6+7 slashing"),
        shot("rock", "Камень", 11, [60, 240], "4d10+7 bludgeoning")
    ], "greatsword 2"),
    mob("frost-giant", 313, "Ледяной великан", "huge giant", 15, "12d12+60", null, [23, 9, 21, 9, 10, 12], { walk: 40 }, 13, "8", 3, { saves: { con: 8, wis: 3, cha: 4 }, skills: { athletics: 9, perception: 3 }, mods: [{ damage: ["cold"], how: "immune" }], languages: "Великаний" }, [
        strike("greataxe", "Секира", 9, 10, "3d12+6 slashing"),
        shot("rock", "Камень", 9, [60, 240], "4d10+6 bludgeoning")
    ], "greataxe 2"),
    mob("hill-giant", 313, "Холмовой великан", "huge giant", 13, "10d12+40", null, [21, 8, 19, 5, 9, 6], { walk: 40 }, 12, "5", 3, { skills: { perception: 2 }, languages: "Великаний" }, [
        strike("greatclub", "Палица", 8, 10, "3d8+5 bludgeoning"),
        shot("rock", "Камень", 8, [60, 240], "3d10+5 bludgeoning")
    ], "greatclub 2"),
    mob("stone-giant", 313, "Каменный великан", "huge giant", 17, "11d12+55", null, [23, 15, 20, 10, 12, 9], { walk: 40 }, 14, "7", 3, { saves: { dex: 5, con: 8, wis: 4 }, skills: { athletics: 12, perception: 4 }, senses: { darkvision: 60 }, languages: "Великаний", traits: [trait("stone-camouflage", "Каменный камуфляж")] }, [
        strike("greatclub", "Палица", 9, 15, "3d8+6 bludgeoning"),
        shot("rock", "Камень", 9, [60, 240], "4d10+6 bludgeoning", [save("str", 17, [state("prone", hold)])]),
        { id: "rock-catching", name: "Ловля камня", cost: reaction, target: self, check: saves("dex", 10), outcome: { success: [{ kind: "outcome", set: "miss" }] }, when: { kind: "event", trigger: "attackKnown", ask: true }, if: { hit: true, strike: { mode: "ranged", type: ["bludgeoning"] } } }
    ], "greatclub 2"),
    mob("storm-giant", 313, "Штормовой великан", "huge giant", 16, "20d12+100", null, [29, 14, 20, 16, 18, 18], { walk: 50, swim: 50 }, 19, "13", 5, { saves: { str: 14, con: 10, wis: 9, cha: 9 }, skills: { arcana: 8, athletics: 14, history: 8, perception: 9 }, mods: [{ damage: ["lightning", "thunder"], how: "immune" }, { damage: ["cold"], how: "resist" }], languages: "Общий, Великаний", magic: { ability: "cha", dc: 17 }, traits: [trait("amphibious", "Амфибия"), trait("innate-spellcasting", "Врождённое колдовство", { counted: true })] }, [
        strike("greatsword", "Двуручный меч", 14, 10, "6d6+9 slashing"),
        shot("rock", "Камень", 14, [60, 240], "4d12+9 bludgeoning"),
        { id: "lightning-strike", name: "Удар молнии", cost: [act, { recharge: 5 }], target: { kind: "area", shape: "sphere", size: 10, reach: 500, from: "point" }, check: saves("dex", 17, true), outcome: { fail: [hurt("12d8 lightning")] }, tags: magical },
        cast("detect-magic", { dc: 17, mod: 4 }, "will"),
        cast("feather-fall", { dc: 17, mod: 4 }, "will"),
        cast("levitate", { dc: 17, mod: 4 }, "will"),
        cast("light", { dc: 17, mod: 4 }),
        cast("control-weather", { dc: 17, mod: 4 }, { perDay: 3 }),
        cast("water-breathing", { dc: 17, mod: 4 }, { perDay: 3 })
    ], "greatsword 2"),
    mob("gibbering-mouther", 314, "Бормочущий ротовик", "medium aberration", 9, "9d8+27", null, [10, 8, 16, 3, 10, 6], { walk: 10, swim: 10 }, 10, "2", 2, { senses: { darkvision: 60 }, mods: [{ conditionImmune: ["prone"] }], traits: [trait("aberrant-ground", "Искажённая почва", { acts: ["aberrant-ground"], partly: true }), trait("gibbering", "Бормотание", { acts: ["gibbering"] })] }, [
        strike("bites", "Укусы", 2, 5, "5d6 piercing", [save("str", 10, [state("prone", hold)])], { manual: { reason: "Последствие только для существа не больше Среднего размера. Решает мастер по описанию." } }),
        { id: "blinding-spittle", name: "Ослепляющая слюна", cost: [act, { recharge: 5 }], target: { kind: "area", shape: "sphere", size: 5, reach: 15, from: "point" }, check: saves("dex", 13), outcome: { fail: [state("blinded", sourceTurn)] } },
        { id: "aberrant-ground", name: "Искажённая почва", cost: [], target: one(10, { who: "any" }), check: saves("str", 10), outcome: { fail: [{ kind: "apply", effect: { key: "aberrant-ground", name: "Вязкая земля", art: "condition:restrained", mods: [{ stat: "speed", times: 0 }], conditions: [], until: [{ edge: startOfTurn, skip: 0 }] } }] }, when: { kind: "event", trigger: "turnStart", ask: false, by: "other" } },
        { id: "gibbering", name: "Бормотание", cost: [], target: one(20, { who: "any" }), check: saves("wis", 10), outcome: { fail: [{ kind: "apply", effect: { key: "gibbering", name: "Бормотание", art: "condition:charmed", mods: [{ forbid: ["reaction"] }], conditions: [], until: [{ edge: startOfTurn, skip: 0 }] } }, ask("Цель бросает к8. 1–4: ничего не делает. 5–6: без действия и бонусного, уходит на всю скорость в случайную сторону. 7–8: рукопашная атака по случайному существу рядом, если некого — ничего")] }, when: { kind: "event", trigger: "turnStart", ask: false, by: "other" }, if: { capable: true } }
    ], "bites 1, blinding-spittle 1"),
    mob("gnoll", 314, "Гнолл", "medium humanoid", 15, "5d8", null, [14, 12, 11, 6, 10, 7], { walk: 30 }, 10, "1/2", 2, { senses: { darkvision: 60 }, languages: "Гноллий", traits: [trait("rampage", "Бесчинство")] }, [
        strike("bite", "Укус", 4, 5, "1d4+2 piercing"),
        strike("spear", "Копьё", 4, 5, "1d6+2 piercing"),
        shot("spear:thrown", "Копьё", 4, [20, 60], "1d6+2 piercing"),
        shot("longbow", "Длинный лук", 3, [150, 600], "1d8+1 piercing")
    ]),
    mob("deep-gnome-svirfneblin", 315, "Глубинный гном (свирфнеблин)", "small humanoid", 15, "3d6+6", null, [15, 14, 14, 12, 10, 9], { walk: 20 }, 12, "1/2", 2, { skills: { investigation: 3, perception: 2, stealth: 4 }, senses: { darkvision: 120 }, languages: "Гномий, Терран, Подземный", magic: { ability: "int", dc: 11 }, traits: [trait("stone-camouflage", "Каменный камуфляж"), trait("gnome-cunning", "Гномья хитрость"), trait("innate-spellcasting", "Врождённое колдовство", { counted: true })] }, [
        strike("war-pick", "Боевая кирка", 4, 5, "1d8+2 piercing"),
        shot("poisoned-dart", "Отравленный дротик", 4, [30, 120], "1d4+2 piercing", [save("con", 12, [state("poisoned", min(1), { retry: again("con", 12) })])]),
        cast("nondetection", { dc: 11, mod: 1 }, "will"),
        cast("blindness-deafness", { dc: 11, mod: 1 }, { perDay: 1 }),
        cast("blur", { dc: 11, mod: 1 }, { perDay: 1 }),
        cast("disguise-self", { dc: 11, mod: 1 }, { perDay: 1 })
    ]),
    mob("goblin", 315, "Гоблин", "small humanoid", 15, "2d6", null, [8, 14, 10, 10, 8, 8], { walk: 30 }, 9, "1/4", 2, { skills: { stealth: 6 }, senses: { darkvision: 60 }, languages: "Общий, Гоблинский", traits: [trait("nimble-escape", "Ловкий побег", { acts: ["nimble-escape:disengage"], partly: true })] }, [
        strike("scimitar", "Скимитар", 4, 5, "1d6+2 slashing"),
        shot("shortbow", "Короткий лук", 4, [80, 320], "1d6+2 piercing"),
        { id: "nimble-escape:disengage", name: "Ловкий побег: Отход", cost: [{ economy: "bonus" }], target: self, outcome: { always: [{ kind: "use", mechanic: "base:disengage" }] }, art: "feature:base:disengage" }
    ]),
    mob("clay-golem", 315, "Глиняный голем", "large construct", 14, "14d10+56", null, [20, 9, 18, 3, 8, 1], { walk: 20 }, 9, "9", 4, { senses: { darkvision: 60 }, mods: [{ damage: ["acid", "poison", "psychic"], how: "immune" }, { conditionImmune: ["charmed", "frightened", "paralyzed", "petrified", "poisoned"] }], languages: "понимает языки своего создателя, но не говорит", wards: [{ how: "immune", damage: ["bludgeoning", "piercing", "slashing"], from: "nonmagical", except: "adamantine" }], inorganic: true, exhaustionImmune: true, traits: [trait("acid-absorption", "Поглощение кислоты", { asks: [{ at: "damage", type: "acid", text: "Проверьте лечение от поглощения урона." }] }), trait("berserk", "Берсерк"), trait("immutable-form", "Неизменная форма"), trait("magic-resistance", "Сопротивление магии", { saves: "magic" }), trait("magic-weapons", "Магическое оружие", { weapons: "magical" })] }, [
        strike("slam", "Удар", 8, 5, "2d10+5 bludgeoning", [save("con", 15, [{ kind: "hpMax", dice: { of: "dealt" }, sign: -1, until: hold }])]),
        { id: "haste", name: "Ускорение", cost: [act, { recharge: 5 }], target: self, outcome: { always: [{ kind: "apply", effect: { key: "golem-haste", name: "Ускорение", art: "spell:haste", mods: [{ stat: "ac", flat: 2 }, { to: ["save"], ability: "dex", mode: "advantage" }], conditions: [], until: [{ edge: endOfTurn, skip: 1 }] } }, ask("До конца следующего хода голем может ударить бонусным действием")] }, tags: magical }
    ], "slam 2"),
    mob("flesh-golem", 316, "Голем из плоти", "medium construct", 9, "11d8+44", null, [19, 9, 18, 6, 10, 5], { walk: 30 }, 10, "5", 3, { senses: { darkvision: 60 }, mods: [{ damage: ["lightning", "poison"], how: "immune" }, { conditionImmune: ["charmed", "frightened", "paralyzed", "petrified", "poisoned"] }], languages: "понимает языки своего создателя, но не говорит", wards: [{ how: "immune", damage: ["bludgeoning", "piercing", "slashing"], from: "nonmagical", except: "adamantine" }], inorganic: false, exhaustionImmune: true, traits: [trait("berserk", "Берсерк"), trait("aversion-of-fire", "Отвращение к огню"), trait("immutable-form", "Неизменная форма"), trait("lightning-absorption", "Поглощение электричества", { asks: [{ at: "damage", type: "lightning", text: "Проверьте лечение от поглощения урона." }] }), trait("magic-resistance", "Сопротивление магии", { saves: "magic" }), trait("magic-weapons", "Магическое оружие", { weapons: "magical" })] }, [
        strike("slam", "Удар", 7, 5, "2d8+4 bludgeoning")
    ], "slam 2"),
    mob("iron-golem", 317, "Железный голем", "large construct", 20, "20d10+100", null, [24, 9, 20, 3, 11, 1], { walk: 30 }, 10, "16", 5, { senses: { darkvision: 120 }, mods: [{ damage: ["fire", "poison", "psychic"], how: "immune" }, { conditionImmune: ["charmed", "frightened", "paralyzed", "petrified", "poisoned"] }], languages: "понимает языки своего создателя, но не говорит", wards: [{ how: "immune", damage: ["bludgeoning", "piercing", "slashing"], from: "nonmagical", except: "adamantine" }], inorganic: true, exhaustionImmune: true, traits: [trait("fire-absorption", "Поглощение огня", { asks: [{ at: "damage", type: "fire", text: "Проверьте лечение от поглощения урона." }] }), trait("immutable-form", "Неизменная форма"), trait("magic-resistance", "Сопротивление магии", { saves: "magic" }), trait("magic-weapons", "Магическое оружие", { weapons: "magical" })] }, [
        strike("slam", "Удар", 13, 5, "3d8+7 bludgeoning"),
        strike("sword", "Меч", 13, 10, "3d10+7 slashing"),
        { id: "poison-breath", name: "Ядовитое дыхание", cost: [act, { recharge: 6 }], target: area("cone", 15), check: saves("con", 19, true), outcome: { fail: [hurt("10d8 poison")] } }
    ], "slam 1, sword 1", "slam 2", "sword 2"),
    mob("stone-golem", 317, "Каменный голем", "large construct", 17, "17d10+85", null, [22, 9, 20, 3, 11, 1], { walk: 30 }, 10, "10", 4, { senses: { darkvision: 120 }, mods: [{ damage: ["poison", "psychic"], how: "immune" }, { conditionImmune: ["charmed", "frightened", "paralyzed", "petrified", "poisoned"] }], languages: "понимает языки своего создателя, но не говорит", wards: [{ how: "immune", damage: ["bludgeoning", "piercing", "slashing"], from: "nonmagical", except: "adamantine" }], inorganic: true, exhaustionImmune: true, traits: [trait("immutable-form", "Неизменная форма"), trait("magic-resistance", "Сопротивление магии", { saves: "magic" }), trait("magic-weapons", "Магическое оружие", { weapons: "magical" })] }, [
        strike("slam", "Удар", 10, 5, "3d8+6 bludgeoning"),
        { id: "slow", name: "Замедление", cost: [act, { recharge: 5 }], target: area("sphere", 10, { exempt: "chosen" }), check: saves("wis", 17), outcome: { fail: [{ kind: "apply", effect: { key: "slowed", name: "Замедление", art: "condition:restrained", mods: [{ stat: "speed", times: 0.5 }, { forbid: ["reaction"] }], conditions: [], until: min(1), retry: again("wis", 17) } }, ask("Замедленный за ход делает не больше одной атаки и либо действие, либо бонусное действие")] }, tags: magical }
    ], "slam 2"),
    mob("gorgon", 317, "Горгона", "large monstrosity", 19, "12d10+48", null, [20, 11, 18, 2, 12, 7], { walk: 40 }, 14, "5", 3, { skills: { perception: 4 }, senses: { darkvision: 60 }, mods: [{ conditionImmune: ["petrified"] }], traits: [trait("trampling-charge", "Затаптывающий натиск")] }, [
        strike("gore", "Удар рогами", 8, 5, "2d12+5 piercing"),
        strike("hooves", "Копыта", 8, 5, "2d10+5 bludgeoning"),
        { id: "petrifying-breath", name: "Окаменяющее дыхание", cost: [act, { recharge: 5 }], target: area("cone", 30), check: saves("con", 13), outcome: { fail: [state("restrained", hold, { retry: again("con", 13), count: { fails: 1, then: [{ kind: "end", what: "effect" }, state("petrified", hold)] } })] } }
    ]),
    mob("grick", 318, "Грик", "medium monstrosity", 14, "6d8", null, [14, 14, 11, 3, 14, 5], { walk: 30, climb: 30 }, 12, "2", 2, { senses: { darkvision: 60 }, wards: [{ how: "resist", damage: ["bludgeoning", "piercing", "slashing"], from: "nonmagical" }], traits: [trait("stone-camouflage", "Каменный камуфляж")] }, [
        strike("tentacles", "Щупальца", 4, 5, "2d6+2 slashing"),
        strike("beak", "Клюв", 4, 5, "1d6+2 piercing")
    ], "tentacles 1, beak 1"),
    mob("griffon", 318, "Грифон", "large monstrosity", 12, "7d10+21", null, [18, 15, 16, 2, 13, 8], { walk: 30, fly: 80 }, 15, "2", 2, { skills: { perception: 5 }, senses: { darkvision: 60 }, traits: [trait("keen-sight", "Острое зрение")] }, [
        strike("beak", "Клюв", 6, 5, "1d8+4 piercing"),
        strike("claws", "Когти", 6, 5, "2d6+4 slashing")
    ], "beak 1, claws 1"),
    mob("grimlock", 318, "Гримлок", "medium humanoid", 11, "2d8+2", null, [16, 12, 12, 9, 8, 6], { walk: 30 }, 13, "1/4", 2, { skills: { athletics: 5, perception: 3, stealth: 3 }, senses: { blindsight: 30 }, mods: [{ conditionImmune: ["blinded"] }], languages: "Подземный", traits: [trait("blind-senses", "Слепые чувства"), trait("keen-hearing-and-smell", "Острый слух и обоняние", { keen: true }), trait("stone-camouflage", "Каменный камуфляж")] }, [
        strike("spiked-bone-club", "Шипастая костяная дубинка", 5, 5, "1d4+3 bludgeoning, 1d4 piercing")
    ]),
    mob("green-hag", 319, "Зелёная карга", "medium fey", 17, "11d8+33", null, [18, 12, 16, 13, 14, 14], { walk: 30 }, 14, "3", 2, { skills: { arcana: 3, deception: 4, perception: 4, stealth: 3 }, senses: { darkvision: 60 }, languages: "Общий, Драконий, Сильван", magic: { ability: "cha", dc: 12 }, traits: [trait("amphibious", "Амфибия"), trait("innate-spellcasting", "Врождённое колдовство", { counted: true }), trait("mimicry", "Мимикрия")] }, [
        strike("claws", "Когти", 6, 5, "2d8+4 slashing"),
        { id: "illusory-appearance", name: "Иллюзорная внешность", cost: [act], target: self, outcome: {}, tags: magical, manual: byMaster },
        { id: "invisible-passage", name: "Невидимый проход", cost: [act], target: self, outcome: { always: [state("invisible", [{ concentration: true }], { endsOn: ["attacks", "casts"] })] }, lasts: [{ concentration: true }], tags: magical },
        cast("dancing-lights", { dc: 12, mod: 2 }),
        cast("minor-illusion", { dc: 12, mod: 2 }),
        cast("vicious-mockery", { dc: 12, mod: 2 })
    ]),
    mob("night-hag", 319, "Ночная карга", "medium fiend", 17, "15d8+45", null, [18, 15, 16, 16, 14, 16], { walk: 30 }, 16, "5", 3, { skills: { deception: 7, insight: 6, perception: 6, stealth: 6 }, senses: { darkvision: 120 }, mods: [{ damage: ["cold", "fire"], how: "resist" }, { conditionImmune: ["charmed"] }], languages: "Бездны, Общий, Инфернальный, Первичный", wards: [{ how: "resist", damage: ["bludgeoning", "piercing", "slashing"], from: "nonmagical", except: "silver" }], magic: { ability: "cha", dc: 14, attack: 6 }, traits: [trait("innate-spellcasting", "Врождённое колдовство", { counted: true }), trait("magic-resistance", "Сопротивление магии", { saves: "magic" })] }, [
        strike("claws", "Когти", 7, 5, "2d8+4 slashing"),
        { id: "change-shape", name: "Смена формы", cost: [act], target: self, outcome: {}, tags: magical, manual: byMaster },
        { id: "etherealness", name: "Эфирность", cost: [act], target: self, outcome: {}, tags: magical, manual: byMaster },
        { id: "nightmare-haunting", name: "Кошмарное преследование", cost: [act, { perDay: 1 }], target: self, outcome: {}, tags: magical, manual: byMaster },
        cast("detect-magic", { dc: 14, attack: 6, mod: 3 }, "will"),
        cast("magic-missile", { dc: 14, attack: 6, mod: 3 }, "will"),
        cast("plane-shift", { dc: 14, attack: 6, mod: 3 }, { perDay: 2 }),
        cast("ray-of-enfeeblement", { dc: 14, attack: 6, mod: 3 }, { perDay: 2 }),
        cast("sleep", { dc: 14, attack: 6, mod: 3 }, { perDay: 2 })
    ]),
    mob("sea-hag", 320, "Морская карга", "medium fey", 14, "7d8+21", null, [16, 13, 16, 12, 12, 13], { walk: 30, swim: 40 }, 11, "2", 2, { senses: { darkvision: 60 }, languages: "Акван, Общий, Великаний", traits: [trait("amphibious", "Амфибия"), trait("horrific-appearance", "Ужасная внешность", { acts: ["horrific-appearance"] })] }, [
        strike("claws", "Когти", 5, 5, "2d6+3 slashing"),
        { id: "death-glare", name: "Смертельный взгляд", cost: [act], target: one(30, { sight: true, only: { condition: ["frightened"] } }), check: saves("wis", 11), outcome: { fail: [ask("Хиты цели падают до 0")] }, tags: magical },
        { id: "illusory-appearance", name: "Иллюзорная внешность", cost: [act], target: self, outcome: {}, tags: magical, manual: byMaster },
        { id: "horrific-appearance", name: "Ужасная внешность", cost: [], target: one(30, { who: "any", sight: true, only: { type: ["humanoid"] } }), check: saves("wis", 11), outcome: { fail: [state("frightened", min(1), { retry: again("wis", 11), onEnd: [immune("horrific-appearance")] })], success: [immune("horrific-appearance")] }, when: { kind: "event", trigger: "turnStart", ask: true, by: "other" } }
    ]),
    mob("half-red-dragon-veteran", 321, "Ветеран — красный полудракон", "medium humanoid", 18, "10d8+20", null, [16, 13, 14, 10, 11, 10], { walk: 30 }, 12, "5", 3, { skills: { athletics: 5, perception: 2 }, senses: { blindsight: 10, darkvision: 60 }, mods: [{ damage: ["fire"], how: "resist" }], languages: "Общий, Драконий" }, [
        strike("longsword", "Длинный меч", 5, 5, "1d8+3 slashing"),
        strike("shortsword", "Короткий меч", 5, 5, "1d6+3 piercing"),
        shot("heavy-crossbow", "Тяжёлый арбалет", 3, [100, 400], "1d10+1 piercing"),
        { id: "fire-breath", name: "Огненное дыхание", cost: [act, { recharge: 5 }], target: area("cone", 15), check: saves("dex", 15, true), outcome: { fail: [hurt("7d6 fire")] } }
    ], "longsword 2, shortsword 1"),
    mob("harpy", 321, "Гарпия", "medium monstrosity", 11, "7d8+7", null, [12, 13, 12, 7, 10, 13], { walk: 20, fly: 40 }, 10, "1", 2, { languages: "Общий" }, [
        strike("claws", "Когти", 3, 5, "2d4+1 slashing"),
        strike("club", "Дубинка", 3, 5, "1d4+1 bludgeoning"),
        { id: "luring-song", name: "Манящая песнь", cost: [act], target: area("sphere", 300, { only: { type: ["humanoid", "giant"] } }), check: saves("wis", 11), outcome: { fail: [state(["charmed", "incapacitated"], hold, { requires: "charmed" }), ask("Очарованный идёт к гарпии. Спасбросок он повторяет перед опасным местом, от чужого урона и в конце каждого своего хода. Песня требует бонусного действия каждый ход")], success: [immune("luring-song")] }, tags: magical }
    ], "claws 1, club 1"),
    mob("hell-hound", 321, "Адская гончая", "medium fiend", 15, "7d8+14", null, [17, 12, 14, 6, 13, 6], { walk: 50 }, 15, "3", 2, { skills: { perception: 5 }, senses: { darkvision: 60 }, mods: [pack, { damage: ["fire"], how: "immune" }], languages: "понимает Инфернальный, но не говорит на нём", traits: [trait("keen-hearing-and-smell", "Острый слух и обоняние", { keen: true }), trait("pack-tactics", "Тактика стаи", { counted: true })] }, [
        strike("bite", "Укус", 5, 5, "1d8+3 piercing, 2d6 fire"),
        { id: "fire-breath", name: "Огненное дыхание", cost: [act, { recharge: 5 }], target: area("cone", 15), check: saves("dex", 12, true), outcome: { fail: [hurt("6d6 fire")] } }
    ]),
    mob("hippogriff", 322, "Гиппогриф", "large monstrosity", 11, "3d10+3", null, [17, 13, 13, 2, 12, 8], { walk: 40, fly: 60 }, 15, "1", 2, { skills: { perception: 5 }, traits: [trait("keen-sight", "Острое зрение")] }, [
        strike("beak", "Клюв", 5, 5, "1d10+3 piercing"),
        strike("claws", "Когти", 5, 5, "2d6+3 slashing")
    ], "beak 1, claws 1"),
    mob("hobgoblin", 322, "Хобгоблин", "medium humanoid", 18, "2d8+2", null, [13, 12, 12, 10, 10, 9], { walk: 30 }, 10, "1/2", 2, { senses: { darkvision: 60 }, languages: "Общий, Гоблинский", traits: [trait("martial-advantage", "Воинское превосходство")] }, [
        strike("longsword", "Длинный меч", 3, 5, "1d8+1 slashing"),
        shot("longbow", "Длинный лук", 3, [150, 600], "1d8+1 piercing")
    ]),
    mob("homunculus", 322, "Гомункул", "tiny construct", 13, "2d4", null, [4, 15, 11, 10, 10, 7], { walk: 20, fly: 40 }, 10, "0", 2, { senses: { darkvision: 60 }, mods: [{ damage: ["poison"], how: "immune" }, { conditionImmune: ["charmed", "poisoned"] }], languages: "понимает языки своего создателя, но не говорит", traits: [trait("telepathic-bond", "Телепатическая связь")] }, [
        strike("bite", "Укус", 4, 5, "1 piercing", [save("con", 10, [state("poisoned", min(1)), ask("Если спасбросок провален на 5 или больше, цель отравлена на 1к10 минут и всё это время без сознания")])])
    ]),
    mob("hydra", 323, "Гидра", "huge monstrosity", 15, "15d12+75", null, [20, 12, 20, 2, 10, 7], { walk: 30, swim: 30 }, 16, "8", 3, { skills: { perception: 6 }, senses: { darkvision: 60 }, traits: [trait("hold-breath", "Задержка дыхания"), trait("multiple-heads", "Множество голов"), trait("reactive-heads", "Реактивные головы"), trait("wakeful", "Бдительность")] }, [
        strike("bite", "Укус", 8, 10, "1d10+5 piercing")
    ], "bite 5"),
    mob("invisible-stalker", 323, "Невидимый охотник", "medium elemental", 14, "16d8+32", null, [16, 19, 14, 10, 15, 11], { walk: 50, fly: 50 }, 18, "6", 3, { skills: { perception: 8, stealth: 10 }, senses: { darkvision: 60 }, mods: [{ damage: ["poison"], how: "immune" }, { conditionImmune: ["grappled", "paralyzed", "petrified", "poisoned", "prone", "restrained", "unconscious"] }], languages: "Ауран, понимает Общий, но не говорит на нём", wards: [{ how: "resist", damage: ["bludgeoning", "piercing", "slashing"], from: "nonmagical" }], exhaustionImmune: true, traits: [trait("invisibility", "Невидимость"), trait("faultless-tracker", "Безупречный следопыт")] }, [
        strike("slam", "Удар", 6, 5, "2d6+3 bludgeoning")
    ], "slam 2"),
    mob("kobold", 324, "Кобольд", "small humanoid", 12, "2d6-2", null, [7, 15, 9, 8, 7, 8], { walk: 30 }, 8, "1/8", 2, { senses: { darkvision: 60 }, mods: [pack], languages: "Общий, Драконий", traits: [trait("sunlight-sensitivity", "Чувствительность к солнечному свету"), trait("pack-tactics", "Тактика стаи", { counted: true })] }, [
        strike("dagger", "Кинжал", 4, 5, "1d4+2 piercing"),
        shot("sling", "Праща", 4, [30, 120], "1d4+2 bludgeoning")
    ]),
    mob("kraken", 324, "Кракен", "gargantuan monstrosity", 18, "27d20+189", null, [30, 11, 25, 22, 18, 20], { walk: 20, swim: 60 }, 14, "23", 7, { saves: { str: 17, dex: 7, con: 14, int: 13, wis: 11 }, senses: { truesight: 120 }, mods: [{ damage: ["lightning"], how: "immune" }, { conditionImmune: ["frightened", "paralyzed"] }], languages: "понимает язык Бездны, Небесный, Инфернальный и Первичный, но не говорит, телепатия 120 фт", wards: [{ how: "immune", damage: ["bludgeoning", "piercing", "slashing"], from: "nonmagical" }], legendary: 3, traits: [trait("amphibious", "Амфибия"), trait("freedom-of-movement", "Свобода перемещения"), trait("siege-monster", "Осадное чудовище")] }, [
        strike("bite", "Укус", 17, 5, "3d8+10 piercing", [{ kind: "if", target: { maxSize: "large", grappledByActor: true }, then: [{ kind: "end", what: "condition", id: "grappled" }, { kind: "apply", effect: { key: "swallowed", name: "Проглочен", art: "damage:acid", mods: [], conditions: ["blinded", "restrained"], until: hold, tick: { at: startOfSource, outcome: [hurt("12d6 acid")] } } }, ask("Внутри полное укрытие от всего снаружи. За 50 урона изнутри за один ход — спасбросок Телосложения Сл 25 в конце этого хода, при провале все проглоченные снаружи, ничком в 10 футах. Если моб погиб, выбраться наружу стоит 15 футов движения, ничком. Освободился — снимите «Проглочен»")] }]),
        strike("tentacle", "Щупальце", 17, 30, "3d6+10 bludgeoning", [state(["grappled", "restrained"], hold, { escape: escape(18) })]),
        { id: "fling", name: "Швыряние", cost: [act], target: one(10, { only: { grappledByActor: true } }), outcome: {}, manual: byMaster },
        { id: "lightning-storm", name: "Грозовой шторм", cost: [act], target: one(120, { count: 3, sight: true }), check: saves("dex", 23, true), outcome: { fail: [hurt("4d10 lightning")] }, tags: magical },
        { id: "legend-tentacle-attack-or-fling", name: "Атака щупальцем или швыряние", cost: [{ legendary: 1 }], target: self, outcome: { always: [{ kind: "use", mechanic: "tentacle" }] }, when: afterTurn, choose: [{ key: "act", from: ["tentacle", "fling"] }], alt: { act: { fling: { always: [{ kind: "use", mechanic: "fling" }] } } } },
        { id: "legend-lightning-storm", name: "Грозовой шторм", cost: [{ legendary: 2 }], target: self, outcome: { always: [{ kind: "use", mechanic: "lightning-storm" }] }, when: afterTurn },
        { id: "legend-ink-cloud", name: "Чернильное облако", cost: [{ legendary: 3 }], target: self, outcome: {}, when: afterTurn, manual: { reason: "Находясь под водой, кракен выпускает чернильное облако радиусом 60 фт. Облако огибает углы, и эта область сильно заслонена для существ, кроме кракена. Каждое существо, кроме кракена, заканчивающее свой ход в этой области, должно преуспеть в спасброске Телосложения Сл 23, получая 16 (3к10) урона ядом при провале или половину этого урона при успехе. Сильное течение рассеивает облако, которое иначе исчезает в конце следующего хода кракена." } }
    ], "tentacle 3", "tentacle 2, fling 1", "tentacle 1, fling 2", "fling 3"),
    mob("lamia", 325, "Ламия", "large monstrosity", 13, "13d10+26", null, [16, 13, 15, 14, 15, 16], { walk: 30 }, 12, "4", 2, { skills: { deception: 7, insight: 4, stealth: 3 }, senses: { darkvision: 60 }, languages: "Бездны, Общий", magic: { ability: "cha", dc: 13 }, traits: [trait("innate-spellcasting", "Врождённое колдовство", { counted: true })] }, [
        strike("claws", "Когти", 5, 5, "2d10+3 slashing"),
        strike("dagger", "Кинжал", 5, 5, "1d4+3 piercing"),
        { id: "intoxicating-touch", name: "Одурманивающее касание", cost: [act], target: one(5), check: { kind: "attack", mode: "melee", bonus: { fixed: 5 } }, outcome: { hit: [{ kind: "apply", effect: { key: "intoxicated", name: "Проклятие", art: "condition:charmed", mods: [{ to: ["save"], ability: "wis", mode: "disadvantage" }, { to: ["check"], mode: "disadvantage" }], conditions: [], until: min(60) } }] }, tags: magical },
        cast("disguise-self", { dc: 13, mod: 3 }, "will"),
        cast("major-image", { dc: 13, mod: 3 }, "will"),
        cast("charm-person", { dc: 13, mod: 3 }, { perDay: 3 }),
        cast("mirror-image", { dc: 13, mod: 3 }, { perDay: 3 }),
        cast("scrying", { dc: 13, mod: 3 }, { perDay: 3 }),
        cast("suggestion", { dc: 13, mod: 3 }, { perDay: 3 }),
        cast("geas", { dc: 13, mod: 3 }, { perDay: 1 })
    ], "claws 1, dagger 1", "claws 1, intoxicating-touch 1"),
    mob("lich", 325, "Лич", "medium undead", 17, "18d8+54", null, [11, 16, 16, 20, 14, 16], { walk: 30 }, 19, "21", 7, { saves: { con: 10, int: 12, wis: 9 }, skills: { arcana: 18, history: 12, insight: 9, perception: 9 }, senses: { truesight: 120 }, mods: [{ damage: ["poison"], how: "immune" }, { damage: ["cold", "lightning", "necrotic"], how: "resist" }, { conditionImmune: ["charmed", "frightened", "paralyzed", "poisoned"] }], slots: [4, 3, 3, 3, 3, 1, 1, 1, 1], languages: "Общий и до пяти других языков", wards: [{ how: "immune", damage: ["bludgeoning", "piercing", "slashing"], from: "nonmagical" }], magic: { ability: "int", dc: 20, attack: 12 }, legendary: 3, legendaryResist: 3, exhaustionImmune: true, traits: [trait("legendary-resistance", "Легендарное сопротивление", { acts: ["legend-resist"] }), trait("rejuvenation", "Возрождение"), trait("spellcasting", "Использование заклинаний", { counted: true }), trait("turn-resistance", "Сопротивление изгнанию")] }, [
        strike("paralyzing-touch", "Парализующее касание", 12, 5, "3d6 cold", [save("con", 18, [state("paralyzed", min(1), { retry: again("con", 18) })])], { tags: magical }),
        cast("mage-hand", { dc: 20, attack: 12, mod: 5, level: 18 }),
        cast("prestidigitation", { dc: 20, attack: 12, mod: 5, level: 18 }),
        cast("ray-of-frost", { dc: 20, attack: 12, mod: 5, level: 18 }),
        cast("detect-magic", { dc: 20, attack: 12, mod: 5, level: 18 }),
        cast("magic-missile", { dc: 20, attack: 12, mod: 5, level: 18 }),
        cast("shield", { dc: 20, attack: 12, mod: 5, level: 18 }),
        cast("thunderwave", { dc: 20, attack: 12, mod: 5, level: 18 }),
        cast("acid-arrow", { dc: 20, attack: 12, mod: 5, level: 18 }),
        cast("detect-thoughts", { dc: 20, attack: 12, mod: 5, level: 18 }),
        cast("invisibility", { dc: 20, attack: 12, mod: 5, level: 18 }),
        cast("mirror-image", { dc: 20, attack: 12, mod: 5, level: 18 }),
        cast("animate-dead", { dc: 20, attack: 12, mod: 5, level: 18 }),
        cast("counterspell", { dc: 20, attack: 12, mod: 5, level: 18 }),
        cast("dispel-magic", { dc: 20, attack: 12, mod: 5, level: 18 }),
        cast("fireball", { dc: 20, attack: 12, mod: 5, level: 18 }),
        cast("blight", { dc: 20, attack: 12, mod: 5, level: 18 }),
        cast("dimension-door", { dc: 20, attack: 12, mod: 5, level: 18 }),
        cast("cloudkill", { dc: 20, attack: 12, mod: 5, level: 18 }),
        cast("scrying", { dc: 20, attack: 12, mod: 5, level: 18 }),
        cast("disintegrate", { dc: 20, attack: 12, mod: 5, level: 18 }),
        cast("globe-of-invulnerability", { dc: 20, attack: 12, mod: 5, level: 18 }),
        cast("finger-of-death", { dc: 20, attack: 12, mod: 5, level: 18 }),
        cast("plane-shift", { dc: 20, attack: 12, mod: 5, level: 18 }),
        cast("dominate-monster", { dc: 20, attack: 12, mod: 5, level: 18 }),
        cast("power-word-stun", { dc: 20, attack: 12, mod: 5, level: 18 }),
        cast("power-word-kill", { dc: 20, attack: 12, mod: 5, level: 18 }),
        { id: "legend-resist", name: "Легендарное сопротивление", cost: [{ perDay: 3 }], target: self, outcome: { always: [{ kind: "outcome", set: "success" }] }, when: { kind: "event", trigger: "saveFailed", ask: true } },
        { id: "legend-cantrip", name: "Заговор", cost: [{ legendary: 1 }], target: self, outcome: { always: [{ kind: "use", mechanic: "mage-hand" }] }, when: afterTurn, choose: [{ key: "act", from: ["mage-hand", "prestidigitation", "ray-of-frost"] }], alt: { act: { prestidigitation: { always: [{ kind: "use", mechanic: "prestidigitation" }] }, "ray-of-frost": { always: [{ kind: "use", mechanic: "ray-of-frost" }] } } } },
        { id: "legend-paralyzing-touch", name: "Парализующее касание", cost: [{ legendary: 2 }], target: self, outcome: { always: [{ kind: "use", mechanic: "paralyzing-touch" }] }, when: afterTurn },
        { id: "legend-frightening-gaze", name: "Пугающий взгляд", cost: [{ legendary: 2 }], target: one(10, { sight: true }), check: saves("wis", 18), outcome: { fail: [state("frightened", min(1), { retry: again("wis", 18), onEnd: [immune("legend-frightening-gaze")] })], success: [immune("legend-frightening-gaze")] }, when: afterTurn, tags: magical },
        { id: "legend-disrupt-life", name: "Разрушение жизни", cost: [{ legendary: 3 }], target: area("sphere", 20, { only: { notType: ["undead"] } }), check: saves("con", 18, true), outcome: { fail: [hurt("6d6 necrotic")] }, when: afterTurn, tags: magical }
    ]),
    mob("lizardfolk", 326, "Людоящер", "medium humanoid", 15, "4d8+4", null, [15, 10, 13, 7, 12, 7], { walk: 30, swim: 30 }, 13, "1/2", 2, { skills: { perception: 3, stealth: 4, survival: 5 }, languages: "Драконий", traits: [trait("hold-breath", "Задержка дыхания")] }, [
        strike("bite", "Укус", 4, 5, "1d6+2 piercing"),
        strike("heavy-club", "Тяжёлая дубинка", 4, 5, "1d6+2 bludgeoning"),
        strike("javelin", "Метательное копьё", 4, 5, "1d6+2 piercing"),
        shot("javelin:thrown", "Метательное копьё", 4, [30, 120], "1d6+2 piercing"),
        strike("spiked-shield", "Шипастый щит", 4, 5, "1d6+2 piercing")
    ], "bite 1, heavy-club 1", "bite 1, javelin 1", "bite 1, spiked-shield 1", "heavy-club 1, javelin 1", "heavy-club 1, spiked-shield 1", "javelin 1, spiked-shield 1"),
    mob("werebear", 326, "Медведь-оборотень", "medium humanoid", 10, "18d8+54", null, [19, 10, 17, 11, 12, 12], { walk: 30 }, 17, "5", 3, { skills: { perception: 7 }, languages: "Общий (не говорит в облике медведя)", wards: [{ how: "immune", damage: ["bludgeoning", "piercing", "slashing"], from: "nonmagical", except: "silver" }], forms: [{ id: "human", name: "Гуманоид", acts: ["greataxe", "change-shape"] }, { id: "bear", name: "Медведь", size: "large", ac: 11, speeds: { walk: 40, climb: 30 }, acts: ["bite", "claw", "change-shape"] }, { id: "hybrid", name: "Гибрид", size: "large", ac: 11, speeds: { walk: 40, climb: 30 }, acts: ["bite", "claw", "greataxe", "change-shape"] }], traits: [trait("shapechanger", "Перевёртыш"), trait("keen-smell", "Тонкий нюх", { keen: true })] }, [
        strike("bite", "Укус", 7, 5, "2d10+4 piercing", [ask("Если цель — гуманоид: спасбросок Телосложения Сл 14, при провале она проклята ликантропией медведя-оборотня")]),
        strike("claw", "Коготь", 7, 5, "2d8+4 slashing"),
        strike("greataxe", "Секира", 7, 5, "1d12+4 slashing"),
        { id: "change-shape", name: "Изменение облика", cost: [act], target: self, outcome: {}, manual: byMaster }
    ], "claw 2", "greataxe 2"),
    mob("wereboar", 327, "Кабан-оборотень", "medium humanoid", 10, "12d8+24", null, [17, 10, 15, 10, 11, 8], { walk: 30 }, 12, "4", 2, { skills: { perception: 2 }, languages: "Общий (не говорит в облике кабана)", wards: [{ how: "immune", damage: ["bludgeoning", "piercing", "slashing"], from: "nonmagical", except: "silver" }], forms: [{ id: "human", name: "Гуманоид", acts: ["maul", "change-shape"] }, { id: "boar", name: "Кабан", ac: 11, speeds: { walk: 40 }, acts: ["tusks", "change-shape"] }, { id: "hybrid", name: "Гибрид", ac: 11, acts: ["maul", "tusks", "change-shape"] }], traits: [trait("shapechanger", "Перевёртыш"), trait("charge", "Натиск"), trait("relentless", "Неумолимый", { asks: [{ at: "down", text: "Проверьте возможность остаться с одним хитом." }] })] }, [
        strike("maul", "Молот", 5, 5, "2d6+3 bludgeoning"),
        strike("tusks", "Клыки", 5, 5, "2d6+3 slashing", [ask("Если цель — гуманоид: спасбросок Телосложения Сл 12, при провале она проклята ликантропией кабана-оборотня")]),
        { id: "change-shape", name: "Изменение облика", cost: [act], target: self, outcome: {}, manual: byMaster }
    ], "maul 2", "maul 1, tusks 1"),
    mob("wererat", 327, "Крыса-оборотень", "medium humanoid", 12, "6d8+6", null, [10, 15, 12, 11, 10, 8], { walk: 30 }, 12, "2", 2, { skills: { perception: 2, stealth: 4 }, languages: "Общий (не говорит в облике крысы)", wards: [{ how: "immune", damage: ["bludgeoning", "piercing", "slashing"], from: "nonmagical", except: "silver" }], forms: [{ id: "human", name: "Гуманоид", acts: ["shortsword", "hand-crossbow", "change-shape"] }, { id: "rat", name: "Крыса", size: "small", senses: { darkvision: 60 }, acts: ["bite", "change-shape"] }, { id: "hybrid", name: "Гибрид", acts: ["bite", "shortsword", "hand-crossbow", "change-shape"] }], traits: [trait("shapechanger", "Перевёртыш"), trait("keen-smell", "Тонкий нюх", { keen: true })] }, [
        strike("bite", "Укус", 4, 5, "1d4+2 piercing", [ask("Если цель — гуманоид: спасбросок Телосложения Сл 11, при провале она проклята ликантропией крысы-оборотня")]),
        strike("shortsword", "Короткий меч", 4, 5, "1d6+2 piercing"),
        shot("hand-crossbow", "Ручной арбалет", 4, [30, 120], "1d6+2 piercing"),
        { id: "change-shape", name: "Изменение облика", cost: [act], target: self, outcome: {}, manual: byMaster }
    ], "shortsword 2", "hand-crossbow 2", "bite 1, shortsword 1", "bite 1, hand-crossbow 1", "shortsword 1, hand-crossbow 1"),
    mob("weretiger", 328, "Тигр-оборотень", "medium humanoid", 12, "16d8+48", null, [17, 15, 16, 10, 13, 11], { walk: 30 }, 15, "4", 2, { skills: { perception: 5, stealth: 4 }, senses: { darkvision: 60 }, languages: "Общий (не говорит в облике тигра)", wards: [{ how: "immune", damage: ["bludgeoning", "piercing", "slashing"], from: "nonmagical", except: "silver" }], forms: [{ id: "human", name: "Гуманоид", acts: ["scimitar", "longbow", "change-shape"] }, { id: "tiger", name: "Тигр", size: "large", speeds: { walk: 40 }, acts: ["bite", "claw", "change-shape"] }, { id: "hybrid", name: "Гибрид", acts: ["bite", "claw", "scimitar", "longbow", "change-shape"] }], traits: [trait("shapechanger", "Перевёртыш"), trait("keen-hearing-and-smell", "Острый слух и обоняние", { keen: true }), trait("pounce", "Прыжок")] }, [
        strike("bite", "Укус", 5, 5, "1d10+3 piercing", [ask("Если цель — гуманоид: спасбросок Телосложения Сл 13, при провале она проклята ликантропией тигра-оборотня")]),
        strike("claw", "Коготь", 5, 5, "1d8+3 slashing"),
        strike("scimitar", "Скимитар", 5, 5, "1d6+3 slashing"),
        shot("longbow", "Длинный лук", 4, [150, 600], "1d8+2 piercing"),
        { id: "change-shape", name: "Изменение облика", cost: [act], target: self, outcome: {}, manual: byMaster }
    ], "scimitar 2", "longbow 2", "claw 2"),
    mob("werewolf", 328, "Волк-оборотень", "medium humanoid", 11, "9d8+18", null, [15, 13, 14, 10, 11, 10], { walk: 30 }, 14, "3", 2, { skills: { perception: 4, stealth: 3 }, languages: "Общий (не говорит в облике волка)", wards: [{ how: "immune", damage: ["bludgeoning", "piercing", "slashing"], from: "nonmagical", except: "silver" }], forms: [{ id: "human", name: "Гуманоид", acts: ["spear", "change-shape"] }, { id: "wolf", name: "Волк", ac: 12, speeds: { walk: 40 }, acts: ["bite", "change-shape"] }, { id: "hybrid", name: "Гибрид", ac: 12, acts: ["bite", "claws", "change-shape"] }], traits: [trait("shapechanger", "Перевёртыш"), trait("keen-hearing-and-smell", "Острый слух и тонкий нюх", { keen: true })] }, [
        strike("bite", "Укус", 4, 5, "1d8+2 piercing", [ask("Если цель — гуманоид: спасбросок Телосложения Сл 12, при провале она проклята ликантропией волка-оборотня")]),
        strike("claws", "Когти", 4, 5, "2d4+2 slashing"),
        strike("spear", "Копьё", 4, 5, "1d6+2 piercing"),
        shot("spear:thrown", "Копьё", 4, [20, 60], "1d6+2 piercing"),
        { id: "change-shape", name: "Изменение облика", cost: [act], target: self, outcome: {}, manual: byMaster }
    ], "bite 1, claws 1", "bite 1, spear 1", "bite 1, spear:thrown 1"),
    mob("magmin", 329, "Магмин", "small elemental", 14, "2d6+2", null, [7, 15, 12, 8, 11, 10], { walk: 30 }, 10, "1/2", 2, { senses: { darkvision: 60 }, mods: [{ damage: ["fire"], how: "immune" }], languages: "Игнан", wards: [{ how: "resist", damage: ["bludgeoning", "piercing", "slashing"], from: "nonmagical" }], traits: [trait("death-burst", "Предсмертный взрыв"), trait("ignited-illumination", "Огненное свечение")] }, [
        strike("touch", "Касание", 4, 5, "2d6 fire", [{ kind: "apply", effect: { key: "burning", name: "Горит", art: "damage:fire", mods: [], conditions: [], until: hold, tick: { at: endOfTurn, outcome: [hurt("1d6 fire")] } } }])
    ]),
    mob("manticore", 329, "Мантикора", "large monstrosity", 14, "8d10+24", null, [17, 16, 17, 7, 12, 8], { walk: 30, fly: 50 }, 11, "3", 2, { senses: { darkvision: 60 }, languages: "Общий", traits: [trait("tail-spike-regrowth", "Отрастание хвостовых шипов")] }, [
        strike("bite", "Укус", 5, 5, "1d8+3 piercing"),
        strike("claw", "Коготь", 5, 5, "1d6+3 slashing"),
        shot("tail-spike", "Шип хвоста", 5, [100, 200], "1d8+3 piercing")
    ], "bite 1, claw 2", "tail-spike 3"),
    mob("medusa", 330, "Медуза", "medium monstrosity", 15, "17d8+51", null, [10, 15, 16, 12, 13, 15], { walk: 30 }, 14, "6", 3, { skills: { deception: 5, insight: 4, perception: 4, stealth: 5 }, senses: { darkvision: 60 }, languages: "Общий", traits: [trait("petrifying-gaze", "Окаменяющий взгляд", { acts: ["petrifying-gaze"] })] }, [
        strike("snake-hair", "Змеиные волосы", 5, 5, "1d4+2 piercing, 4d6 poison"),
        strike("shortsword", "Короткий меч", 5, 5, "1d6+2 piercing"),
        shot("longbow", "Длинный лук", 5, [150, 600], "1d8+2 piercing, 2d6 poison"),
        { id: "petrifying-gaze", name: "Окаменяющий взгляд", cost: [], target: one(30, { who: "any", sight: true }), check: saves("con", 14), outcome: { fail: [state("restrained", hold, { retry: again("con", 14), count: { fails: 1, then: [{ kind: "end", what: "effect" }, state("petrified", hold)] } }), ask("Провал на 5 и больше: цель окаменела сразу")] }, when: { kind: "event", trigger: "turnStart", ask: true, by: "other" }, if: { capable: true } }
    ], "snake-hair 1, shortsword 2", "longbow 2"),
    mob("dust-mephit", 330, "Пылевой мефит", "small elemental", 12, "5d6", null, [5, 14, 10, 9, 11, 10], { walk: 30, fly: 30 }, 12, "1/2", 2, { skills: { perception: 2, stealth: 4 }, senses: { darkvision: 60 }, mods: [{ damage: ["poison"], how: "immune" }, { damage: ["fire"], how: "weak" }, { conditionImmune: ["poisoned"] }], languages: "Ауран, Терран", magic: { ability: "cha" }, traits: [trait("death-burst", "Предсмертный взрыв"), trait("innate-spellcasting", "Врождённое колдовство", { counted: true })] }, [
        strike("claws", "Когти", 4, 5, "1d4+2 slashing"),
        { id: "blinding-breath", name: "Ослепляющее дыхание", cost: [act, { recharge: 6 }], target: area("cone", 15), check: saves("dex", 10), outcome: { fail: [state("blinded", min(1), { retry: again("dex", 10) })] } },
        cast("sleep", { mod: 0 }, { perDay: 1 })
    ]),
    mob("ice-mephit", 331, "Ледяной мефит", "small elemental", 11, "6d6", null, [7, 13, 10, 9, 11, 12], { walk: 30, fly: 30 }, 12, "1/2", 2, { skills: { perception: 2, stealth: 3 }, senses: { darkvision: 60 }, mods: [{ damage: ["cold", "poison"], how: "immune" }, { damage: ["bludgeoning", "fire"], how: "weak" }, { conditionImmune: ["poisoned"] }], languages: "Акван, Ауран", magic: { ability: "cha" }, inorganic: true, traits: [trait("death-burst", "Предсмертный взрыв"), trait("false-appearance", "Обманчивая внешность"), trait("innate-spellcasting", "Врождённое колдовство", { counted: true })] }, [
        strike("claws", "Когти", 3, 5, "1d4+1 slashing, 1d4 cold"),
        { id: "frost-breath", name: "Морозное дыхание", cost: [act, { recharge: 6 }], target: area("cone", 15), check: saves("dex", 10, true), outcome: { fail: [hurt("2d4 cold")] } },
        cast("fog-cloud", { mod: 1 }, { perDay: 1 })
    ]),
    mob("magma-mephit", 331, "Магмовый мефит", "small elemental", 11, "5d6+5", null, [8, 12, 12, 7, 10, 10], { walk: 30, fly: 30 }, 10, "1/2", 2, { skills: { stealth: 3 }, senses: { darkvision: 60 }, mods: [{ damage: ["fire", "poison"], how: "immune" }, { damage: ["cold"], how: "weak" }, { conditionImmune: ["poisoned"] }], languages: "Игнан, Терран", magic: { ability: "cha" }, traits: [trait("death-burst", "Предсмертный взрыв"), trait("false-appearance", "Обманчивая внешность"), trait("innate-spellcasting", "Врождённое колдовство", { counted: true })] }, [
        strike("claws", "Когти", 3, 5, "1d4+1 slashing, 1d4 fire"),
        { id: "fire-breath", name: "Огненное дыхание", cost: [act, { recharge: 6 }], target: area("cone", 15), check: saves("dex", 11, true), outcome: { fail: [hurt("2d6 fire")] } },
        cast("heat-metal", { dc: 10, mod: 0 }, { perDay: 1 })
    ]),
    mob("steam-mephit", 331, "Паровой мефит", "small elemental", 10, "6d6", null, [5, 11, 10, 11, 10, 12], { walk: 30, fly: 30 }, 10, "1/4", 2, { senses: { darkvision: 60 }, mods: [{ damage: ["fire", "poison"], how: "immune" }, { conditionImmune: ["poisoned"] }], languages: "Акван, Игнан", magic: { ability: "cha" }, traits: [trait("death-burst", "Предсмертный взрыв"), trait("innate-spellcasting", "Врождённое колдовство", { counted: true })] }, [
        strike("claws", "Когти", 2, 5, "1d4 slashing, 1d4 fire"),
        { id: "steam-breath", name: "Паровое дыхание", cost: [act, { recharge: 6 }], target: area("cone", 15), check: saves("dex", 10, true), outcome: { fail: [hurt("1d8 fire")] } },
        cast("blur", { mod: 1 }, { perDay: 1 })
    ]),
    mob("merfolk", 332, "Русал", "medium humanoid", 11, "2d8+2", null, [10, 13, 12, 11, 11, 12], { walk: 10, swim: 40 }, 12, "1/8", 2, { skills: { perception: 2 }, languages: "Акван, Общий", traits: [trait("amphibious", "Амфибия")] }, [
        strike("spear", "Копьё", 2, 5, "1d6 piercing"),
        shot("spear:thrown", "Копьё", 2, [20, 60], "1d6 piercing")
    ]),
    mob("merrow", 332, "Мерроу", "large monstrosity", 13, "6d10+12", null, [18, 10, 15, 8, 10, 9], { walk: 10, swim: 40 }, 10, "2", 2, { senses: { darkvision: 60 }, languages: "Бездны, Акван", traits: [trait("amphibious", "Амфибия")] }, [
        strike("bite", "Укус", 6, 5, "1d8+4 piercing"),
        strike("claws", "Когти", 6, 5, "2d4+4 slashing"),
        strike("harpoon", "Гарпун", 6, 5, "2d6+4 piercing", [], { manual: { reason: "Подтягивает на 20 футов только существо не больше Огромного размера, проигравшее состязание Силы. Решает мастер по описанию." } }),
        shot("harpoon:thrown", "Гарпун", 6, [20, 60], "2d6+4 piercing", [], { manual: { reason: "Подтягивает на 20 футов только существо не больше Огромного размера, проигравшее состязание Силы. Решает мастер по описанию." } })
    ], "bite 1, claws 1", "bite 1, harpoon 1", "bite 1, harpoon:thrown 1"),
    mob("mimic", 332, "Мимик", "medium monstrosity", 12, "9d8+18", null, [17, 12, 15, 5, 13, 8], { walk: 15 }, 11, "2", 2, { skills: { stealth: 5 }, senses: { darkvision: 60 }, mods: [{ damage: ["acid"], how: "immune" }, { conditionImmune: ["prone"] }], traits: [trait("shapechanger", "Перевёртыш"), trait("adhesive", "Клейкость"), trait("false-appearance", "Обманчивая внешность"), trait("grappler", "Борец")] }, [
        strike("pseudopod", "Ложноножка", 5, 5, "1d8+3 bludgeoning", [ask("Если мимик в облике предмета, цель прилипла: схвачена, Сл 13, проверки на освобождение с помехой")]),
        strike("bite", "Укус", 5, 5, "1d8+3 piercing, 1d8 acid")
    ]),
    mob("minotaur", 333, "Минотавр", "large monstrosity", 14, "9d10+27", null, [18, 11, 16, 6, 16, 9], { walk: 40 }, 17, "3", 2, { skills: { perception: 7 }, senses: { darkvision: 60 }, languages: "Бездны", traits: [trait("charge", "Натиск"), trait("labyrinthine-recall", "Память лабиринта"), trait("reckless", "Безрассудство")] }, [
        strike("greataxe", "Секира", 6, 5, "2d12+4 slashing"),
        strike("gore", "Удар рогами", 6, 5, "2d8+4 piercing")
    ]),
    mob("mummy", 333, "Мумия", "medium undead", 11, "9d8+18", null, [16, 8, 15, 6, 10, 12], { walk: 20 }, 10, "3", 2, { saves: { wis: 2 }, senses: { darkvision: 60 }, mods: [{ damage: ["necrotic", "poison"], how: "immune" }, { damage: ["fire"], how: "weak" }, { conditionImmune: ["charmed", "frightened", "paralyzed", "poisoned"] }], languages: "языки, которые знал при жизни", wards: [{ how: "resist", damage: ["bludgeoning", "piercing", "slashing"], from: "nonmagical" }], exhaustionImmune: true }, [
        strike("rotting-fist", "Гниющий кулак", 5, 5, "2d6+3 bludgeoning, 3d6 necrotic", [save("con", 12, [ask("Гниль мумии: цель не восстанавливает хиты, каждые 24 часа максимум хитов меньше на 3к6, на нуле она умирает. Снимает «Снятие проклятия»")])]),
        { id: "dreadful-glare", name: "Ужасающий взор", cost: [act], target: one(60, { sight: true }), check: saves("wis", 11), outcome: { fail: [state("frightened", sourceTurn), ask("Если спасбросок провален на 5 или больше, цель на то же время парализована")], success: [immune("dreadful-glare")] }, tags: magical }
    ], "dreadful-glare 1, rotting-fist 1"),
    mob("mummy-lord", 334, "Владыка мумий", "medium undead", 17, "13d8+39", null, [18, 10, 17, 11, 18, 16], { walk: 20 }, 14, "15", 5, { saves: { con: 8, int: 5, wis: 9, cha: 8 }, skills: { history: 5, religion: 5 }, senses: { darkvision: 60 }, mods: [{ damage: ["necrotic", "poison"], how: "immune" }, { damage: ["fire"], how: "weak" }, { conditionImmune: ["charmed", "frightened", "paralyzed", "poisoned"] }], slots: [4, 3, 3, 3, 2, 1], languages: "языки, которые знал при жизни", wards: [{ how: "immune", damage: ["bludgeoning", "piercing", "slashing"], from: "nonmagical" }], magic: { ability: "wis", dc: 17, attack: 9 }, legendary: 3, exhaustionImmune: true, traits: [trait("magic-resistance", "Сопротивление магии", { saves: "magic" }), trait("rejuvenation", "Возрождение"), trait("spellcasting", "Использование заклинаний", { counted: true })] }, [
        strike("rotting-fist", "Гниющий кулак", 9, 5, "3d6+4 bludgeoning, 6d6 necrotic", [save("con", 16, [ask("Гниль мумии: цель не восстанавливает хиты, каждые 24 часа максимум хитов меньше на 3к6, на нуле она умирает. Снимает «Снятие проклятия»")])]),
        { id: "dreadful-glare", name: "Ужасающий взор", cost: [act], target: one(60, { sight: true }), check: saves("wis", 16), outcome: { fail: [state("frightened", sourceTurn), ask("Если спасбросок провален на 5 или больше, цель на то же время парализована")], success: [immune("dreadful-glare")] }, tags: magical },
        cast("sacred-flame", { dc: 17, attack: 9, mod: 4, level: 10 }),
        cast("thaumaturgy", { dc: 17, attack: 9, mod: 4, level: 10 }),
        cast("command", { dc: 17, attack: 9, mod: 4, level: 10 }),
        cast("guiding-bolt", { dc: 17, attack: 9, mod: 4, level: 10 }),
        cast("shield-of-faith", { dc: 17, attack: 9, mod: 4, level: 10 }),
        cast("hold-person", { dc: 17, attack: 9, mod: 4, level: 10 }),
        cast("silence", { dc: 17, attack: 9, mod: 4, level: 10 }),
        cast("spiritual-weapon", { dc: 17, attack: 9, mod: 4, level: 10 }),
        cast("animate-dead", { dc: 17, attack: 9, mod: 4, level: 10 }),
        cast("dispel-magic", { dc: 17, attack: 9, mod: 4, level: 10 }),
        cast("divination", { dc: 17, attack: 9, mod: 4, level: 10 }),
        cast("guardian-of-faith", { dc: 17, attack: 9, mod: 4, level: 10 }),
        cast("contagion", { dc: 17, attack: 9, mod: 4, level: 10 }),
        cast("insect-plague", { dc: 17, attack: 9, mod: 4, level: 10 }),
        cast("harm", { dc: 17, attack: 9, mod: 4, level: 10 }),
        { id: "legend-attack", name: "Атака", cost: [{ legendary: 1 }], target: self, outcome: { always: [{ kind: "use", mechanic: "rotting-fist" }] }, when: afterTurn, choose: [{ key: "act", from: ["rotting-fist", "dreadful-glare"] }], alt: { act: { "dreadful-glare": { always: [{ kind: "use", mechanic: "dreadful-glare" }] } } } },
        { id: "legend-blinding-dust", name: "Ослепляющая пыль", cost: [{ legendary: 1 }], target: area("sphere", 5), check: saves("con", 16), outcome: { fail: [state("blinded", [{ edge: endOfTurn, skip: 1 }])] }, when: afterTurn, tags: magical },
        { id: "legend-blasphemous-word", name: "Богохульное слово", cost: [{ legendary: 2 }], target: area("sphere", 10, { only: { notType: ["undead"] } }), check: saves("con", 16), outcome: { fail: [state("stunned", sourceTurn)] }, when: afterTurn, tags: magical },
        { id: "legend-channel-negative-energy", name: "Высвобождение отрицательной энергии", cost: [{ legendary: 2 }], target: self, outcome: {}, when: afterTurn, manual: { reason: "Владыка мумий магически высвобождает отрицательную энергию. Существа в пределах 60 фт. от владыки мумий, включая тех, кто за преградами и за углами, не могут восстанавливать хиты до конца следующего хода владыки мумий." } },
        { id: "legend-whirlwind-of-sand", name: "Песчаный вихрь", cost: [{ legendary: 2 }], target: self, outcome: { always: [{ kind: "move", feet: { fixed: 60 }, how: "self", provokes: false }] }, when: afterTurn, tags: magical }
    ], "dreadful-glare 1, rotting-fist 1"),
    mob("guardian-naga", 335, "Нага-хранительница", "large monstrosity", 18, "15d10+45", null, [19, 18, 16, 16, 19, 18], { walk: 40 }, 14, "10", 4, { saves: { dex: 8, con: 7, int: 7, wis: 8, cha: 8 }, senses: { darkvision: 60 }, mods: [{ damage: ["poison"], how: "immune" }, { conditionImmune: ["charmed", "poisoned"] }], slots: [4, 3, 3, 3, 2, 1], languages: "Небесный, Общий", magic: { ability: "wis", dc: 16, attack: 8 }, traits: [trait("rejuvenation", "Возрождение"), trait("spellcasting", "Использование заклинаний", { counted: true })] }, [
        strike("bite", "Укус", 8, 10, "1d8+4 piercing", [save("con", 15, [hurt("10d8 poison")], true)]),
        { id: "spit-poison", name: "Плевок ядом", cost: [act], target: one(15, { long: 30 }), check: { kind: "attack", mode: "ranged", bonus: { fixed: 8 } }, outcome: { hit: [save("con", 15, [hurt("10d8 poison")], true)] } },
        cast("mending", { dc: 16, attack: 8, mod: 4, level: 11 }),
        cast("sacred-flame", { dc: 16, attack: 8, mod: 4, level: 11 }),
        cast("thaumaturgy", { dc: 16, attack: 8, mod: 4, level: 11 }),
        cast("command", { dc: 16, attack: 8, mod: 4, level: 11 }),
        cast("cure-wounds", { dc: 16, attack: 8, mod: 4, level: 11 }),
        cast("shield-of-faith", { dc: 16, attack: 8, mod: 4, level: 11 }),
        cast("calm-emotions", { dc: 16, attack: 8, mod: 4, level: 11 }),
        cast("hold-person", { dc: 16, attack: 8, mod: 4, level: 11 }),
        cast("bestow-curse", { dc: 16, attack: 8, mod: 4, level: 11 }),
        cast("clairvoyance", { dc: 16, attack: 8, mod: 4, level: 11 }),
        cast("banishment", { dc: 16, attack: 8, mod: 4, level: 11 }),
        cast("freedom-of-movement", { dc: 16, attack: 8, mod: 4, level: 11 }),
        cast("flame-strike", { dc: 16, attack: 8, mod: 4, level: 11 }),
        cast("geas", { dc: 16, attack: 8, mod: 4, level: 11 }),
        cast("true-seeing", { dc: 16, attack: 8, mod: 4, level: 11 })
    ]),
    mob("spirit-naga", 335, "Духовная нага", "large monstrosity", 15, "10d10+20", null, [18, 17, 14, 16, 15, 16], { walk: 40 }, 12, "8", 3, { saves: { dex: 6, con: 5, wis: 5, cha: 6 }, senses: { darkvision: 60 }, mods: [{ damage: ["poison"], how: "immune" }, { conditionImmune: ["charmed", "poisoned"] }], slots: [4, 3, 3, 3, 2], languages: "Бездны, Общий", magic: { ability: "int", dc: 14, attack: 6 }, traits: [trait("rejuvenation", "Возрождение"), trait("spellcasting", "Использование заклинаний", { counted: true })] }, [
        strike("bite", "Укус", 7, 10, "1d6+4 piercing", [save("con", 13, [hurt("7d8 poison")], true)]),
        cast("mage-hand", { dc: 14, attack: 6, mod: 3, level: 10 }),
        cast("minor-illusion", { dc: 14, attack: 6, mod: 3, level: 10 }),
        cast("ray-of-frost", { dc: 14, attack: 6, mod: 3, level: 10 }),
        cast("charm-person", { dc: 14, attack: 6, mod: 3, level: 10 }),
        cast("detect-magic", { dc: 14, attack: 6, mod: 3, level: 10 }),
        cast("sleep", { dc: 14, attack: 6, mod: 3, level: 10 }),
        cast("detect-thoughts", { dc: 14, attack: 6, mod: 3, level: 10 }),
        cast("hold-person", { dc: 14, attack: 6, mod: 3, level: 10 }),
        cast("lightning-bolt", { dc: 14, attack: 6, mod: 3, level: 10 }),
        cast("water-breathing", { dc: 14, attack: 6, mod: 3, level: 10 }),
        cast("blight", { dc: 14, attack: 6, mod: 3, level: 10 }),
        cast("dimension-door", { dc: 14, attack: 6, mod: 3, level: 10 }),
        cast("dominate-person", { dc: 14, attack: 6, mod: 3, level: 10 })
    ]),
    mob("nightmare", 336, "Кошмар", "large fiend", 13, "8d10+24", null, [18, 15, 16, 10, 13, 15], { walk: 60, fly: 90 }, 11, "3", 2, { mods: [{ damage: ["fire"], how: "immune" }], languages: "понимает язык Бездны, Общий и Инфернальный, но не говорит", traits: [trait("confer-fire-resistance", "Дарование сопротивления огню"), trait("illumination", "Свечение")] }, [
        strike("hooves", "Копыта", 6, 5, "2d8+4 bludgeoning, 2d6 fire"),
        { id: "ethereal-stride", name: "Эфирный шаг", cost: [act], target: self, outcome: {}, tags: magical, manual: byMaster }
    ]),
    mob("ogre", 336, "Огр", "large giant", 11, "7d10+21", null, [19, 8, 16, 5, 7, 7], { walk: 40 }, 8, "2", 2, { senses: { darkvision: 60 }, languages: "Общий, Великаний" }, [
        strike("greatclub", "Палица", 6, 5, "2d8+4 bludgeoning"),
        strike("javelin", "Метательное копьё", 6, 5, "2d6+4 piercing"),
        shot("javelin:thrown", "Метательное копьё", 6, [30, 120], "2d6+4 piercing")
    ]),
    mob("oni", 336, "Они", "large giant", 16, "13d10+39", null, [19, 11, 16, 14, 12, 15], { walk: 30, fly: 30 }, 14, "7", 3, { saves: { dex: 3, con: 6, wis: 4, cha: 5 }, skills: { arcana: 5, deception: 8, perception: 4 }, senses: { darkvision: 60 }, languages: "Общий, Великаний", magic: { ability: "cha", dc: 13 }, forms: [{ id: "oni", name: "Они", acts: ["claw", "glaive", "darkness", "invisibility", "charm-person", "cone-of-cold", "gaseous-form", "sleep", "change-shape"] }, { id: "humanoid", name: "Маленький или Средний гуманоид", acts: ["glaive:small", "darkness", "invisibility", "charm-person", "cone-of-cold", "gaseous-form", "sleep", "change-shape"] }, { id: "giant", name: "Великан", acts: ["glaive", "darkness", "invisibility", "charm-person", "cone-of-cold", "gaseous-form", "sleep", "change-shape"] }], traits: [trait("innate-spellcasting", "Врождённое колдовство", { counted: true }), trait("magic-weapons", "Магическое оружие", { weapons: "magical" }), trait("regeneration", "Регенерация", { acts: ["regeneration"] })] }, [
        strike("claw", "Коготь", 7, 5, "1d8+4 slashing"),
        strike("glaive", "Глефа", 7, 10, "2d10+4 slashing"),
        strike("glaive:small", "Глефа", 7, 10, "1d10+4 slashing"),
        { id: "change-shape", name: "Смена формы", cost: [act], target: self, outcome: {}, tags: magical, manual: byMaster },
        cast("darkness", { dc: 13, mod: 2 }, "will"),
        cast("invisibility", { dc: 13, mod: 2 }, "will"),
        cast("charm-person", { dc: 13, mod: 2 }, { perDay: 1 }),
        cast("cone-of-cold", { dc: 13, mod: 2 }, { perDay: 1 }),
        cast("gaseous-form", { dc: 13, mod: 2 }, { perDay: 1 }),
        cast("sleep", { dc: 13, mod: 2 }, { perDay: 1 }),
        { id: "regeneration", name: "Регенерация", cost: [], target: self, outcome: { always: [{ kind: "heal", dice: { fixed: 10 } }] }, when: { kind: "event", trigger: "turnStart", ask: false }, if: { hp: "positive" } }
    ], "claw 2", "glaive 2", "glaive:small 2"),
    mob("black-pudding", 337, "Чёрный пудинг", "large ooze", 7, "10d10+30", null, [16, 5, 16, 1, 6, 1], { walk: 20, climb: 20 }, 8, "4", 2, { senses: { blindsight: 60 }, mods: [{ damage: ["acid", "cold", "lightning", "slashing"], how: "immune" }, { conditionImmune: ["blinded", "charmed", "deafened", "frightened", "prone"] }], exhaustionImmune: true, traits: [trait("amorphous", "Аморфность"), trait("corrosive-form", "Разъедающая форма", { acts: ["corrosive-form:touch"], partly: true }), trait("spider-climb", "Паучье лазание")] }, [
        strike("pseudopod", "Ложноножка", 5, 5, "1d6+3 bludgeoning, 4d8 acid", [ask("Немагический доспех цели растворяется: КД доспеха на 1 меньше, при 10 он разрушен")]),
        { id: "corrosive-form:touch", name: "Разъедающая форма", cost: [], target: one(5, { who: "any" }), outcome: { always: [hurt("1d8 acid")] }, when: { kind: "event", trigger: "attackKnown", ask: false }, if: { hit: true, strike: { mode: "melee" } } },
        { id: "split", name: "Разделение", cost: reaction, target: self, outcome: {}, manual: { reason: "Когда пудинг Среднего размера или больше получает урон электричеством или рубящий урон, он разделяется на двух новых пудингов, если у него есть хотя бы 10 хитов. У каждого нового пудинга вдвое меньше хитов, чем у исходного, с округлением вниз. Новые пудинги на одну категорию размера меньше исходного." }, when: { kind: "event", trigger: "damaged", ask: true }, if: { tookDamage: ["lightning", "slashing"] } }
    ]),
    mob("gelatinous-cube", 337, "Студенистый куб", "large ooze", 6, "8d10+40", null, [14, 3, 20, 1, 6, 1], { walk: 15 }, 8, "2", 2, { senses: { blindsight: 60 }, mods: [{ conditionImmune: ["blinded", "charmed", "deafened", "frightened", "prone"] }], exhaustionImmune: true, traits: [trait("ooze-cube", "Куб слизи"), trait("transparent", "Прозрачность")] }, [
        strike("pseudopod", "Ложноножка", 4, 5, "3d6 acid"),
        { id: "engulf", name: "Поглощение", cost: [act], target: one(15, { count: 4, only: { maxSize: "large" } }), check: saves("dex", 12), outcome: { fail: [hurt("3d6 acid"), { kind: "apply", effect: { key: "engulfed", name: "Поглощён", art: "damage:acid", mods: [], conditions: ["restrained"], until: hold, tick: { at: startOfSource, outcome: [hurt("6d6 acid")] }, escape: escape(12, true) } }, ask("Поставьте куб вплотную: жертва внутри, не дышит, укрыта полностью и движется вместе с ним. Внутри один Большой или четверо не больше Среднего. Сосед может вытащить: действие, Сила Сл 12, и сам получает 3к6 кислотой")], success: [ask("Цель выбирает: отступить на 5 футов назад или в сторону от куба либо остаться, тогда спасбросок провален")] } }
    ]),
    mob("gray-ooze", 338, "Серая слизь", "medium ooze", 8, "3d8+9", null, [12, 6, 16, 1, 6, 2], { walk: 10, climb: 10 }, 8, "1/2", 2, { skills: { stealth: 2 }, senses: { blindsight: 60 }, mods: [{ damage: ["acid", "cold", "fire"], how: "resist" }, { conditionImmune: ["blinded", "charmed", "deafened", "frightened", "prone"] }], exhaustionImmune: true, traits: [trait("amorphous", "Аморфность"), trait("corrode-metal", "Разъедание металла"), trait("false-appearance", "Обманчивая внешность")] }, [
        strike("pseudopod", "Ложноножка", 3, 5, "1d6+1 bludgeoning, 2d6 acid", [ask("Немагический металлический доспех цели разъедает: КД доспеха на 1 меньше, при 10 он разрушен")])
    ]),
    mob("ochre-jelly", 338, "Охристое желе", "large ooze", 8, "6d10+12", null, [15, 6, 14, 2, 6, 1], { walk: 10, climb: 10 }, 8, "2", 2, { senses: { blindsight: 60 }, mods: [{ damage: ["lightning", "slashing"], how: "immune" }, { damage: ["acid"], how: "resist" }, { conditionImmune: ["blinded", "charmed", "deafened", "frightened", "prone"] }], exhaustionImmune: true, traits: [trait("amorphous", "Аморфность"), trait("spider-climb", "Паучье лазание")] }, [
        strike("pseudopod", "Ложноножка", 4, 5, "2d6+2 bludgeoning, 1d6 acid"),
        { id: "split", name: "Разделение", cost: reaction, target: self, outcome: {}, manual: { reason: "Когда желе Среднего размера или больше получает урон электричеством или рубящий урон, оно разделяется на два новых желе, если у него есть хотя бы 10 хитов. У каждого нового желе вдвое меньше хитов, чем у исходного, с округлением вниз. Новые желе на одну категорию размера меньше исходного." }, when: { kind: "event", trigger: "damaged", ask: true }, if: { tookDamage: ["lightning", "slashing"] } }
    ]),
    mob("orc", 339, "Орк", "medium humanoid", 13, "2d8+6", null, [16, 12, 16, 7, 11, 10], { walk: 30 }, 10, "1/2", 2, { skills: { intimidation: 2 }, senses: { darkvision: 60 }, languages: "Общий, Орочий", traits: [trait("aggressive", "Агрессивность")] }, [
        strike("greataxe", "Секира", 5, 5, "1d12+3 slashing"),
        strike("javelin", "Метательное копьё", 5, 5, "1d6+3 piercing"),
        shot("javelin:thrown", "Метательное копьё", 5, [30, 120], "1d6+3 piercing")
    ]),
    mob("otyugh", 339, "Отиг", "large aberration", 14, "12d10+48", null, [16, 11, 19, 6, 13, 6], { walk: 30 }, 11, "5", 3, { saves: { con: 7 }, senses: { darkvision: 120 }, languages: "язык отигов", traits: [trait("limited-telepathy", "Ограниченная телепатия")] }, [
        strike("bite", "Укус", 6, 5, "2d8+3 piercing", [save("con", 15, [state("poisoned", hold), ask("Цель больна. Каждые 24 часа спасбросок: провал уменьшает максимум хитов на 1к10, на нуле цель умирает. Успех излечивает")])]),
        strike("tentacle", "Щупальце", 6, 10, "1d8+3 bludgeoning, 1d8 piercing", [state(["grappled", "restrained"], hold, { escape: escape(13) })], { manual: { reason: "Захват, Сл 13, и опутывание, только если цель не больше Среднего размера. Решает мастер по описанию." } }),
        { id: "tentacle-slam", name: "Удар щупальцами", cost: [act], target: one(10, { count: 2, only: { grappledByActor: true } }), check: saves("con", 14, true), outcome: { fail: [hurt("2d6+3 bludgeoning"), state("stunned", sourceTurn)] } }
    ], "bite 1, tentacle 2"),
    mob("owlbear", 339, "Медвесыч", "large monstrosity", 13, "7d10+21", null, [20, 12, 17, 3, 12, 7], { walk: 40 }, 13, "3", 2, { skills: { perception: 3 }, senses: { darkvision: 60 }, traits: [trait("keen-sight-and-smell", "Острое зрение и тонкий нюх", { keen: true })] }, [
        strike("beak", "Клюв", 7, 5, "1d10+5 piercing"),
        strike("claws", "Когти", 7, 5, "2d8+5 slashing")
    ], "beak 1, claws 1"),
    mob("pegasus", 340, "Пегас", "large celestial", 12, "7d10+21", null, [18, 15, 16, 10, 15, 13], { walk: 60, fly: 90 }, 16, "2", 2, { saves: { dex: 4, wis: 4, cha: 3 }, skills: { perception: 6 }, languages: "понимает Небесный, Общий, Эльфийский и Сильван, но не говорит" }, [
        strike("hooves", "Копыта", 6, 5, "2d6+4 bludgeoning")
    ]),
    mob("pseudodragon", 340, "Псевдодракон", "tiny dragon", 13, "2d4+2", null, [6, 15, 13, 10, 12, 10], { walk: 15, fly: 60 }, 13, "1/4", 2, { skills: { perception: 3, stealth: 4 }, senses: { blindsight: 10, darkvision: 60 }, languages: "понимает Общий и Драконий, но не говорит", traits: [trait("keen-senses", "Острые чувства", { keen: true }), trait("magic-resistance", "Сопротивление магии", { saves: "magic" }), trait("limited-telepathy", "Ограниченная телепатия")] }, [
        strike("bite", "Укус", 4, 5, "1d4+2 piercing"),
        strike("sting", "Жало", 4, 5, "1d4+2 piercing", [save("con", 11, [state("poisoned", min(60)), ask("Если спасбросок провален на 5 или больше, цель ещё и без сознания, пока отравлена. Её будит урон или встряска действием")])])
    ]),
    mob("purple-worm", 340, "Пурпурный червь", "gargantuan monstrosity", 18, "15d20+90", null, [28, 7, 22, 1, 8, 4], { walk: 50, burrow: 30 }, 9, "15", 5, { saves: { con: 11, wis: 4 }, senses: { blindsight: 30, tremorsense: 60 }, traits: [trait("tunneler", "Прокладчик тоннелей")] }, [
        strike("bite", "Укус", 9, 10, "3d8+9 piercing", [{ kind: "if", target: { maxSize: "large" }, then: [save("dex", 19, [{ kind: "apply", effect: { key: "swallowed", name: "Проглочен", art: "damage:acid", mods: [], conditions: ["blinded", "restrained"], until: hold, tick: { at: startOfSource, outcome: [hurt("6d6 acid")] } } }, ask("Внутри полное укрытие от всего снаружи. За 30 урона изнутри за один ход — спасбросок Телосложения Сл 21 в конце этого хода, при провале все проглоченные снаружи, ничком в 10 футах. Если моб погиб, выбраться наружу стоит 20 футов движения, ничком. Освободился — снимите «Проглочен»")])] }]),
        strike("tail-stinger", "Жало хвоста", 9, 10, "3d6+9 piercing", [save("con", 19, [hurt("12d6 poison")], true)])
    ], "bite 1, tail-stinger 1"),
    mob("rakshasa", 341, "Ракшас", "medium fiend", 16, "13d8+52", null, [14, 17, 18, 13, 16, 20], { walk: 40 }, 13, "13", 5, { skills: { deception: 10, insight: 8 }, senses: { darkvision: 60 }, languages: "Общий, Инфернальный", wards: [{ how: "weak", damage: ["piercing"], from: "magical", ask: "Проверьте магическое оружие и мировоззрение атакующего." }, { how: "immune", damage: ["bludgeoning", "piercing", "slashing"], from: "nonmagical" }], magic: { ability: "cha", dc: 18, attack: 10 }, traits: [trait("limited-magic-immunity", "Ограниченный иммунитет к магии", { saves: "magic", asks: [{ at: "cast", upTo: 6, text: "Уточните, согласна ли цель принять эффект заклинания." }] }), trait("innate-spellcasting", "Врождённое колдовство", { counted: true })] }, [
        strike("claw", "Коготь", 7, 5, "2d6+2 slashing", [ask("Цель проклята: короткий и долгий отдых ей ничего не дают. Снимает «Снятие проклятия»")]),
        cast("detect-thoughts", { dc: 18, attack: 10, mod: 5 }, "will"),
        cast("disguise-self", { dc: 18, attack: 10, mod: 5 }, "will"),
        cast("mage-hand", { dc: 18, attack: 10, mod: 5 }),
        cast("minor-illusion", { dc: 18, attack: 10, mod: 5 }),
        cast("charm-person", { dc: 18, attack: 10, mod: 5 }, { perDay: 3 }),
        cast("detect-magic", { dc: 18, attack: 10, mod: 5 }, { perDay: 3 }),
        cast("invisibility", { dc: 18, attack: 10, mod: 5 }, { perDay: 3 }),
        cast("major-image", { dc: 18, attack: 10, mod: 5 }, { perDay: 3 }),
        cast("suggestion", { dc: 18, attack: 10, mod: 5 }, { perDay: 3 }),
        cast("dominate-person", { dc: 18, attack: 10, mod: 5 }, { perDay: 1 }),
        cast("fly", { dc: 18, attack: 10, mod: 5 }, { perDay: 1 }),
        cast("plane-shift", { dc: 18, attack: 10, mod: 5 }, { perDay: 1 }),
        cast("true-seeing", { dc: 18, attack: 10, mod: 5 }, { perDay: 1 })
    ], "claw 2"),
    mob("remorhaz", 341, "Ремораз", "huge monstrosity", 17, "17d12+85", null, [24, 13, 21, 4, 10, 5], { walk: 30, burrow: 20 }, 10, "11", 4, { senses: { darkvision: 60, tremorsense: 60 }, mods: [{ damage: ["cold", "fire"], how: "immune" }], traits: [trait("heated-body", "Раскалённое тело", { acts: ["heated-body:touch"] })] }, [
        strike("bite", "Укус", 11, 10, "6d10+7 piercing, 3d6 fire", [state(["grappled", "restrained"], hold, { escape: escape(17) })]),
        { id: "swallow", name: "Проглатывание", cost: [act], target: one(10, { only: { maxSize: "medium", grappledByActor: true } }), check: { kind: "attack", mode: "melee", bonus: { fixed: 11 } }, outcome: { hit: [hurt("6d10+7 piercing", "3d6 fire"), { kind: "end", what: "condition", id: "grappled" }, { kind: "apply", effect: { key: "swallowed", name: "Проглочен", art: "damage:acid", mods: [], conditions: ["blinded", "restrained"], until: hold, tick: { at: startOfSource, outcome: [hurt("6d6 acid")] } } }, ask("Внутри полное укрытие от всего снаружи. За 30 урона изнутри за один ход — спасбросок Телосложения Сл 15 в конце этого хода, при провале все проглоченные снаружи, ничком в 10 футах. Если моб погиб, выбраться наружу стоит 15 футов движения, ничком. Освободился — снимите «Проглочен»")] }, blow: "bite" },
        { id: "heated-body:touch", name: "Раскалённое тело", cost: [], target: one(5, { who: "any" }), outcome: { always: [hurt("3d6 fire")] }, when: { kind: "event", trigger: "attackKnown", ask: false }, if: { hit: true, strike: { mode: "melee" } } }
    ]),
    mob("roc", 342, "Птица рух", "gargantuan monstrosity", 15, "16d20+80", null, [28, 10, 20, 3, 10, 9], { walk: 20, fly: 120 }, 14, "11", 4, { saves: { dex: 4, con: 9, wis: 4, cha: 3 }, skills: { perception: 4 }, traits: [trait("keen-sight", "Острое зрение")] }, [
        strike("beak", "Клюв", 13, 10, "4d8+9 piercing"),
        strike("talons", "Когти", 13, 5, "4d6+9 slashing", [state(["grappled", "restrained"], hold, { escape: escape(19) })])
    ], "beak 1, talons 1"),
    mob("roper", 342, "Верёвочник", "large monstrosity", 20, "11d10+33", null, [18, 8, 17, 7, 16, 6], { walk: 10, climb: 10 }, 16, "5", 3, { skills: { perception: 6, stealth: 5 }, senses: { darkvision: 60 }, traits: [trait("false-appearance", "Обманчивая внешность"), trait("grasping-tendrils", "Хватающие щупальца"), trait("spider-climb", "Паучье лазание")] }, [
        strike("bite", "Укус", 7, 5, "4d8+4 piercing"),
        { id: "tendril", name: "Отросток", cost: [act], target: one(50), check: { kind: "attack", mode: "melee", bonus: { fixed: 7 } }, outcome: { hit: [state(["grappled", "restrained"], hold, { mods: [{ to: ["check", "save"], ability: "str", mode: "disadvantage" }], escape: escape(15) })] } },
        { id: "reel", name: "Подтягивание", cost: [act], target: one(50, { count: 6, only: { grappledByActor: true } }), outcome: { always: [{ kind: "move", feet: { fixed: 25 }, how: "pull" }] } }
    ], "tendril 4, reel 1, bite 1"),
    mob("rust-monster", 343, "Ржавник", "medium monstrosity", 14, "5d8+5", null, [13, 12, 13, 2, 13, 6], { walk: 40 }, 11, "1/2", 2, { senses: { darkvision: 60 }, traits: [trait("iron-scent", "Чутьё на железо"), trait("rust-metal", "Ржавление металла")] }, [
        strike("bite", "Укус", 3, 5, "1d8+1 piercing"),
        { id: "antennae", name: "Усики", cost: [act], target: self, outcome: {}, manual: byMaster }
    ]),
    mob("sahuagin", 343, "Сахуагин", "medium humanoid", 12, "4d8+4", null, [13, 11, 12, 12, 13, 9], { walk: 30, swim: 40 }, 15, "1/2", 2, { skills: { perception: 5 }, senses: { darkvision: 120 }, languages: "язык сахуагинов", traits: [trait("blood-frenzy", "Кровавое безумие"), trait("limited-amphibiousness", "Ограниченная амфибийность"), trait("shark-telepathy", "Акулья телепатия")] }, [
        strike("bite", "Укус", 3, 5, "1d4+1 piercing"),
        strike("claws", "Когти", 3, 5, "1d4+1 slashing"),
        strike("spear", "Копьё", 3, 5, "1d6+1 piercing"),
        shot("spear:thrown", "Копьё", 3, [20, 60], "1d6+1 piercing")
    ], "bite 1, claws 1", "bite 1, spear 1"),
    mob("salamander", 344, "Саламандра", "large elemental", 15, "12d10+24", null, [18, 14, 15, 11, 10, 12], { walk: 30 }, 10, "5", 3, { senses: { darkvision: 60 }, mods: [{ damage: ["fire"], how: "immune" }, { damage: ["cold"], how: "weak" }], languages: "Игнан", wards: [{ how: "resist", damage: ["bludgeoning", "piercing", "slashing"], from: "nonmagical" }], traits: [trait("heated-body", "Раскалённое тело", { acts: ["heated-body:touch"] }), trait("heated-weapons", "Раскалённое оружие", { counted: true })] }, [
        strike("spear", "Копьё", 7, 5, "2d6+4 piercing, 1d6 fire"),
        shot("spear:thrown", "Копьё", 7, 20, "2d6+4 piercing, 1d6 fire"),
        strike("tail", "Хвост", 7, 10, "2d6+4 bludgeoning, 2d6 fire", [state(["grappled", "restrained"], hold, { escape: escape(14) })]),
        { id: "heated-body:touch", name: "Раскалённое тело", cost: [], target: one(5, { who: "any" }), outcome: { always: [hurt("2d6 fire")] }, when: { kind: "event", trigger: "attackKnown", ask: false }, if: { hit: true, strike: { mode: "melee" } } }
    ], "spear 1, tail 1", "spear:thrown 1, tail 1"),
    mob("satyr", 344, "Сатир", "medium fey", 14, "7d8", null, [12, 16, 11, 12, 10, 14], { walk: 40 }, 12, "1/2", 2, { skills: { perception: 2, performance: 6, stealth: 5 }, languages: "Общий, Эльфийский, Сильван", traits: [trait("magic-resistance", "Сопротивление магии", { saves: "magic" })] }, [
        strike("ram", "Таран", 3, 5, "2d4+1 bludgeoning"),
        strike("shortsword", "Короткий меч", 5, 5, "1d6+3 piercing"),
        shot("shortbow", "Короткий лук", 5, [80, 320], "1d6+3 piercing")
    ]),
    mob("shadow", 344, "Тень", "medium undead", 12, "3d8+3", null, [6, 14, 13, 6, 10, 8], { walk: 40 }, 10, "1/2", 2, { skills: { stealth: 4 }, senses: { darkvision: 60 }, mods: [{ damage: ["necrotic", "poison"], how: "immune" }, { damage: ["acid", "cold", "fire", "lightning", "thunder"], how: "resist" }, { damage: ["radiant"], how: "weak" }, { conditionImmune: ["frightened", "grappled", "paralyzed", "petrified", "poisoned", "prone", "restrained"] }], wards: [{ how: "resist", damage: ["bludgeoning", "piercing", "slashing"], from: "nonmagical" }], exhaustionImmune: true, traits: [trait("amorphous", "Аморфность"), trait("shadow-stealth", "Теневая скрытность", { partly: true }), trait("sunlight-weakness", "Слабость к солнечному свету", { asks: [{ at: "save", text: "Проверьте, находится ли цель на солнечном свету." }] })] }, [
        strike("strength-drain", "Вытягивание Силы", 4, 5, "2d6+2 necrotic", [ask("Сила цели меньше на 1к4 до короткого или долгого отдыха, на нуле цель умирает")])
    ]),
    mob("shambling-mound", 345, "Блуждающая насыпь", "large plant", 15, "16d10+48", null, [18, 8, 16, 5, 10, 5], { walk: 20, swim: 20 }, 10, "5", 3, { skills: { stealth: 2 }, senses: { blindsight: 60 }, mods: [{ damage: ["lightning"], how: "immune" }, { damage: ["cold", "fire"], how: "resist" }, { conditionImmune: ["blinded", "deafened"] }], exhaustionImmune: true, traits: [trait("lightning-absorption", "Поглощение электричества", { asks: [{ at: "damage", type: "lightning", text: "Проверьте лечение от поглощения урона." }] })] }, [
        strike("slam", "Удар", 7, 5, "2d8+4 bludgeoning"),
        { id: "engulf", name: "Поглощение", cost: [act], target: one(5, { only: { maxSize: "medium" } }), outcome: { always: [{ kind: "apply", effect: { key: "engulfed", name: "Поглощён", art: "condition:grappled", mods: [], conditions: ["grappled", "blinded", "restrained"], until: hold, tick: { at: startOfSource, outcome: [save("con", 14, [hurt("2d8+4 bludgeoning")])] }, escape: escape(14) } }, ask("Поглощает того, по кому попали оба удара. Жертва не дышит и движется вместе с кучей. Внутри помещается только один")] } }
    ], "slam 2, engulf 1"),
    mob("shield-guardian", 345, "Страж-щит", "large construct", 17, "15d10+60", null, [18, 8, 18, 7, 10, 3], { walk: 30 }, 10, "7", 3, { senses: { blindsight: 10, darkvision: 60 }, mods: [{ damage: ["poison"], how: "immune" }, { conditionImmune: ["charmed", "frightened", "paralyzed", "poisoned"] }], languages: "понимает команды на любом языке, но не говорит", exhaustionImmune: true, traits: [trait("bound", "Привязка"), trait("regeneration", "Регенерация", { acts: ["regeneration"] }), trait("spell-storing", "Хранение заклинания")] }, [
        strike("fist", "Кулак", 7, 5, "2d6+4 bludgeoning"),
        { id: "regeneration", name: "Регенерация", cost: [], target: self, outcome: { always: [{ kind: "heal", dice: { fixed: 10 } }] }, when: { kind: "event", trigger: "turnStart", ask: false }, if: { hp: "positive" } },
        { id: "shield", name: "Щит", cost: reaction, target: one(5, { who: "ally" }), outcome: { always: [{ kind: "apply", effect: { key: "shield-guardian", name: "Прикрытие", art: "spell:shield", mods: [{ stat: "ac", flat: 2 }], conditions: [], until: [{ uses: 1 }] } }] }, when: { kind: "event", trigger: "attackKnown", ask: true, by: "other" }, if: { hit: true } }
    ], "fist 2"),
    mob("skeleton", 346, "Скелет", "medium undead", 13, "2d8+4", null, [10, 14, 15, 6, 8, 5], { walk: 30 }, 9, "1/4", 2, { senses: { darkvision: 60 }, mods: [{ damage: ["poison"], how: "immune" }, { damage: ["bludgeoning"], how: "weak" }, { conditionImmune: ["poisoned"] }], languages: "понимает все языки, которые знал при жизни, но не говорит", exhaustionImmune: true }, [
        strike("shortsword", "Короткий меч", 4, 5, "1d6+2 piercing"),
        shot("shortbow", "Короткий лук", 4, [80, 320], "1d6+2 piercing")
    ]),
    mob("minotaur-skeleton", 346, "Скелет минотавра", "large undead", 12, "9d10+18", null, [18, 11, 15, 6, 8, 5], { walk: 40 }, 9, "2", 2, { senses: { darkvision: 60 }, mods: [{ damage: ["poison"], how: "immune" }, { damage: ["bludgeoning"], how: "weak" }, { conditionImmune: ["poisoned"] }], languages: "понимает язык Бездны, но не говорит", exhaustionImmune: true, traits: [trait("charge", "Натиск")] }, [
        strike("greataxe", "Секира", 6, 5, "2d12+4 slashing"),
        strike("gore", "Удар рогами", 6, 5, "2d8+4 piercing")
    ]),
    mob("warhorse-skeleton", 346, "Скелет боевого коня", "large undead", 13, "3d10+6", null, [18, 12, 15, 2, 8, 5], { walk: 60 }, 9, "1/2", 2, { senses: { darkvision: 60 }, mods: [{ damage: ["poison"], how: "immune" }, { damage: ["bludgeoning"], how: "weak" }, { conditionImmune: ["poisoned"] }], exhaustionImmune: true }, [
        strike("hooves", "Копыта", 6, 5, "2d6+4 bludgeoning")
    ]),
    mob("specter", 346, "Спектр", "medium undead", 12, "5d8", null, [1, 14, 11, 10, 10, 11], { walk: 0, fly: 50 }, 10, "1", 2, { senses: { darkvision: 60 }, mods: [{ damage: ["necrotic", "poison"], how: "immune" }, { damage: ["acid", "cold", "fire", "lightning", "thunder"], how: "resist" }, { conditionImmune: ["charmed", "grappled", "paralyzed", "petrified", "poisoned", "prone", "restrained", "unconscious"] }], languages: "понимает все языки, которые знал при жизни, но не говорит", wards: [{ how: "resist", damage: ["bludgeoning", "piercing", "slashing"], from: "nonmagical" }], exhaustionImmune: true, traits: [trait("incorporeal-movement", "Бестелесное перемещение"), trait("sunlight-sensitivity", "Чувствительность к солнечному свету")] }, [
        strike("life-drain", "Вытягивание жизни", 4, 5, "3d6 necrotic", [save("con", 10, [{ kind: "hpMax", dice: { of: "dealt" }, sign: -1, until: [{ rest: "long" }] }])], { tags: magical })
    ]),
    mob("androsphinx", 347, "Андросфинкс", "large monstrosity", 17, "19d10+95", null, [22, 10, 20, 16, 18, 23], { walk: 40, fly: 60 }, 20, "17", 6, { saves: { dex: 6, con: 11, int: 9, wis: 10 }, skills: { arcana: 9, perception: 10, religion: 15 }, senses: { truesight: 120 }, mods: [{ damage: ["psychic"], how: "immune" }, { conditionImmune: ["charmed", "frightened"] }], slots: [4, 3, 3, 3, 2, 1], languages: "Общий, язык сфинксов", wards: [{ how: "immune", damage: ["bludgeoning", "piercing", "slashing"], from: "nonmagical" }], magic: { ability: "wis", dc: 18, attack: 10 }, legendary: 3, traits: [trait("inscrutable", "Непостижимость"), trait("magic-weapons", "Магическое оружие", { weapons: "magical" }), trait("spellcasting", "Использование заклинаний", { counted: true })] }, [
        strike("claw", "Коготь", 12, 5, "2d10+6 slashing"),
        { id: "roar", name: "Рёв", cost: [act, { perDay: 3 }], target: self, outcome: {}, tags: magical, manual: byMaster },
        cast("sacred-flame", { dc: 18, attack: 10, mod: 4, level: 12 }),
        cast("spare-the-dying", { dc: 18, attack: 10, mod: 4, level: 12 }),
        cast("thaumaturgy", { dc: 18, attack: 10, mod: 4, level: 12 }),
        cast("command", { dc: 18, attack: 10, mod: 4, level: 12 }),
        cast("detect-evil-and-good", { dc: 18, attack: 10, mod: 4, level: 12 }),
        cast("detect-magic", { dc: 18, attack: 10, mod: 4, level: 12 }),
        cast("lesser-restoration", { dc: 18, attack: 10, mod: 4, level: 12 }),
        cast("zone-of-truth", { dc: 18, attack: 10, mod: 4, level: 12 }),
        cast("dispel-magic", { dc: 18, attack: 10, mod: 4, level: 12 }),
        cast("tongues", { dc: 18, attack: 10, mod: 4, level: 12 }),
        cast("banishment", { dc: 18, attack: 10, mod: 4, level: 12 }),
        cast("freedom-of-movement", { dc: 18, attack: 10, mod: 4, level: 12 }),
        cast("flame-strike", { dc: 18, attack: 10, mod: 4, level: 12 }),
        cast("greater-restoration", { dc: 18, attack: 10, mod: 4, level: 12 }),
        cast("heroes-feast", { dc: 18, attack: 10, mod: 4, level: 12 }),
        { id: "legend-claw-attack", name: "Атака когтями", cost: [{ legendary: 1 }], target: self, outcome: { always: [{ kind: "use", mechanic: "claw" }] }, when: afterTurn },
        { id: "legend-teleport", name: "Телепортация", cost: [{ legendary: 2 }], target: self, outcome: { always: [{ kind: "move", feet: { fixed: 120 }, how: "teleport" }] }, when: afterTurn, tags: magical },
        { id: "legend-cast-a-spell", name: "Наложение заклинания", cost: [{ legendary: 3 }], target: self, outcome: { always: [{ kind: "use", mechanic: "sacred-flame" }] }, when: afterTurn, choose: [{ key: "act", from: ["sacred-flame", "spare-the-dying", "thaumaturgy", "command", "detect-evil-and-good", "detect-magic", "lesser-restoration", "zone-of-truth", "dispel-magic", "tongues", "banishment", "freedom-of-movement", "flame-strike", "greater-restoration"] }], alt: { act: { "spare-the-dying": { always: [{ kind: "use", mechanic: "spare-the-dying" }] }, thaumaturgy: { always: [{ kind: "use", mechanic: "thaumaturgy" }] }, command: { always: [{ kind: "use", mechanic: "command" }] }, "detect-evil-and-good": { always: [{ kind: "use", mechanic: "detect-evil-and-good" }] }, "detect-magic": { always: [{ kind: "use", mechanic: "detect-magic" }] }, "lesser-restoration": { always: [{ kind: "use", mechanic: "lesser-restoration" }] }, "zone-of-truth": { always: [{ kind: "use", mechanic: "zone-of-truth" }] }, "dispel-magic": { always: [{ kind: "use", mechanic: "dispel-magic" }] }, tongues: { always: [{ kind: "use", mechanic: "tongues" }] }, banishment: { always: [{ kind: "use", mechanic: "banishment" }] }, "freedom-of-movement": { always: [{ kind: "use", mechanic: "freedom-of-movement" }] }, "flame-strike": { always: [{ kind: "use", mechanic: "flame-strike" }] }, "greater-restoration": { always: [{ kind: "use", mechanic: "greater-restoration" }] } } } }
    ], "claw 2"),
    mob("gynosphinx", 348, "Гиносфинкс", "large monstrosity", 17, "16d10+48", null, [18, 15, 16, 18, 18, 18], { walk: 40, fly: 60 }, 18, "11", 4, { skills: { arcana: 12, history: 12, perception: 8, religion: 8 }, senses: { truesight: 120 }, mods: [{ damage: ["psychic"], how: "immune" }, { conditionImmune: ["charmed", "frightened"] }], slots: [4, 3, 3, 3, 1], languages: "Общий, язык сфинксов", wards: [{ how: "resist", damage: ["bludgeoning", "piercing", "slashing"], from: "nonmagical" }], magic: { ability: "int", dc: 16, attack: 8 }, legendary: 3, traits: [trait("inscrutable", "Непостижимость"), trait("magic-weapons", "Магическое оружие", { weapons: "magical" }), trait("spellcasting", "Использование заклинаний", { counted: true })] }, [
        strike("claw", "Коготь", 8, 5, "2d8+4 slashing"),
        cast("mage-hand", { dc: 16, attack: 8, mod: 4, level: 9 }),
        cast("minor-illusion", { dc: 16, attack: 8, mod: 4, level: 9 }),
        cast("prestidigitation", { dc: 16, attack: 8, mod: 4, level: 9 }),
        cast("detect-magic", { dc: 16, attack: 8, mod: 4, level: 9 }),
        cast("identify", { dc: 16, attack: 8, mod: 4, level: 9 }),
        cast("shield", { dc: 16, attack: 8, mod: 4, level: 9 }),
        cast("darkness", { dc: 16, attack: 8, mod: 4, level: 9 }),
        cast("locate-object", { dc: 16, attack: 8, mod: 4, level: 9 }),
        cast("suggestion", { dc: 16, attack: 8, mod: 4, level: 9 }),
        cast("dispel-magic", { dc: 16, attack: 8, mod: 4, level: 9 }),
        cast("remove-curse", { dc: 16, attack: 8, mod: 4, level: 9 }),
        cast("tongues", { dc: 16, attack: 8, mod: 4, level: 9 }),
        cast("banishment", { dc: 16, attack: 8, mod: 4, level: 9 }),
        cast("greater-invisibility", { dc: 16, attack: 8, mod: 4, level: 9 }),
        cast("legend-lore", { dc: 16, attack: 8, mod: 4, level: 9 }),
        { id: "legend-claw-attack", name: "Атака когтями", cost: [{ legendary: 1 }], target: self, outcome: { always: [{ kind: "use", mechanic: "claw" }] }, when: afterTurn },
        { id: "legend-teleport", name: "Телепортация", cost: [{ legendary: 2 }], target: self, outcome: { always: [{ kind: "move", feet: { fixed: 120 }, how: "teleport" }] }, when: afterTurn, tags: magical },
        { id: "legend-cast-a-spell", name: "Наложение заклинания", cost: [{ legendary: 3 }], target: self, outcome: { always: [{ kind: "use", mechanic: "mage-hand" }] }, when: afterTurn, choose: [{ key: "act", from: ["mage-hand", "minor-illusion", "prestidigitation", "detect-magic", "darkness", "locate-object", "suggestion", "dispel-magic", "remove-curse", "tongues", "banishment", "greater-invisibility"] }], alt: { act: { "minor-illusion": { always: [{ kind: "use", mechanic: "minor-illusion" }] }, prestidigitation: { always: [{ kind: "use", mechanic: "prestidigitation" }] }, "detect-magic": { always: [{ kind: "use", mechanic: "detect-magic" }] }, darkness: { always: [{ kind: "use", mechanic: "darkness" }] }, "locate-object": { always: [{ kind: "use", mechanic: "locate-object" }] }, suggestion: { always: [{ kind: "use", mechanic: "suggestion" }] }, "dispel-magic": { always: [{ kind: "use", mechanic: "dispel-magic" }] }, "remove-curse": { always: [{ kind: "use", mechanic: "remove-curse" }] }, tongues: { always: [{ kind: "use", mechanic: "tongues" }] }, banishment: { always: [{ kind: "use", mechanic: "banishment" }] }, "greater-invisibility": { always: [{ kind: "use", mechanic: "greater-invisibility" }] } } } }
    ], "claw 2"),
    mob("sprite", 348, "Спрайт", "tiny fey", 15, "1d4", null, [3, 18, 10, 14, 13, 11], { walk: 10, fly: 40 }, 13, "1/4", 2, { skills: { perception: 3, stealth: 8 }, languages: "Общий, Эльфийский, Сильван" }, [
        strike("longsword", "Длинный меч", 2, 5, "1 slashing"),
        shot("shortbow", "Короткий лук", 6, [40, 160], "1 piercing", [save("con", 10, [state("poisoned", min(1)), ask("Если на спасброске вышло 5 или меньше, цель на то же время без сознания. Её будит урон или встряска действием")])]),
        { id: "heart-sight", name: "Чтение сердца", cost: [act], target: self, outcome: {}, tags: magical, manual: byMaster },
        { id: "invisibility", name: "Невидимость", cost: [act], target: self, outcome: { always: [state("invisible", [{ concentration: true }], { endsOn: ["attacks", "casts"] })] }, lasts: [{ concentration: true }], tags: magical }
    ]),
    mob("stirge", 349, "Кровопийца", "tiny beast", 14, "1d4", null, [4, 16, 11, 2, 8, 6], { walk: 10, fly: 40 }, 9, "1/8", 2, { senses: { darkvision: 60 } }, [
        strike("blood-drain", "Высасывание крови", 5, 5, "1d4+3 piercing", [{ kind: "apply", effect: { key: "blood-drain", name: "Потеря крови", art: "damage:piercing", mods: [], conditions: [], until: hold, tick: { at: startOfSource, outcome: [{ kind: "lose", dice: { n: 1, d: 4, plus: 3 } }] } } }, ask("Пока стирг держится, он не атакует. Выпил 10 хитов — отцепляется сам. Снять его может любой действием. Отцепился — снимите «Потеря крови»")])
    ]),
    mob("succubus-incubus", 349, "Суккуб или инкуб", "medium fiend", 15, "12d8+12", null, [8, 17, 13, 15, 12, 20], { walk: 30, fly: 60 }, 15, "4", 2, { skills: { deception: 9, insight: 5, perception: 5, persuasion: 9, stealth: 7 }, senses: { darkvision: 60 }, mods: [{ damage: ["cold", "fire", "lightning", "poison"], how: "resist" }], languages: "Бездны, Общий, Инфернальный, телепатия 60 фт", wards: [{ how: "resist", damage: ["bludgeoning", "piercing", "slashing"], from: "nonmagical" }], traits: [trait("telepathic-bond", "Телепатическая связь"), trait("shapechanger", "Перевёртыш")] }, [
        strike("claw", "Коготь", 5, 5, "1d6+3 slashing"),
        { id: "charm", name: "Очарование", cost: [act], target: one(30, { sight: true, only: { type: ["humanoid"] } }), check: saves("wis", 15), outcome: { fail: [state("charmed", min(1440), { onEnd: [immune("charm")] }), ask("Цель слушается исчадия. От вреда и гибельного приказа она повторяет спасбросок. Очарован может быть только один")], success: [immune("charm")] }, tags: magical },
        { id: "draining-kiss", name: "Иссушающий поцелуй", cost: [act], target: one(5, { only: { condition: ["charmed"], willing: true, any: true } }), check: saves("con", 15, true), outcome: { fail: [hurt("5d10+5 psychic")], always: [{ kind: "hpMax", dice: { of: "dealt", type: "psychic" }, sign: -1, until: [{ rest: "long" }] }] }, tags: magical },
        { id: "etherealness", name: "Эфирность", cost: [act], target: self, outcome: {}, tags: magical, manual: byMaster }
    ]),
    mob("tarrasque", 350, "Тарраск", "gargantuan monstrosity", 25, "33d20+330", null, [30, 11, 30, 3, 11, 11], { walk: 40 }, 10, "30", 9, { saves: { int: 5, wis: 9, cha: 9 }, senses: { blindsight: 120 }, mods: [{ damage: ["fire", "poison"], how: "immune" }, { conditionImmune: ["charmed", "frightened", "paralyzed", "poisoned"] }], wards: [{ how: "immune", damage: ["bludgeoning", "piercing", "slashing"], from: "nonmagical" }], legendary: 3, legendaryResist: 3, traits: [trait("legendary-resistance", "Легендарное сопротивление", { acts: ["legend-resist"] }), trait("magic-resistance", "Сопротивление магии", { saves: "magic" }), trait("reflective-carapace", "Отражающий панцирь", { asks: [{ at: "cast", aim: ["line", "ranged", "darts"], text: "Проверьте отражение заклинания панцирем." }] }), trait("siege-monster", "Осадное чудовище")] }, [
        strike("bite", "Укус", 19, 10, "4d12+10 piercing", [state(["grappled", "restrained"], hold, { escape: escape(20) })]),
        strike("claw", "Коготь", 19, 15, "4d8+10 slashing"),
        strike("horns", "Рога", 19, 10, "4d10+10 piercing"),
        strike("tail", "Хвост", 19, 20, "4d6+10 bludgeoning", [save("str", 20, [state("prone", hold)])]),
        { id: "frightful-presence", name: "Ужасающее присутствие", cost: [act], target: area("sphere", 120, { exempt: "chosen" }), check: saves("wis", 17), outcome: { fail: [state("frightened", min(1), { retry: again("wis", 17), onEnd: [immune("frightful-presence")] })], success: [immune("frightful-presence")] } },
        { id: "swallow", name: "Проглатывание", cost: [act], target: one(10, { only: { maxSize: "large", grappledByActor: true } }), check: { kind: "attack", mode: "melee", bonus: { fixed: 19 } }, outcome: { hit: [hurt("4d12+10 piercing"), { kind: "end", what: "condition", id: "grappled" }, { kind: "apply", effect: { key: "swallowed", name: "Проглочен", art: "damage:acid", mods: [], conditions: ["blinded", "restrained"], until: hold, tick: { at: startOfSource, outcome: [hurt("16d6 acid")] } } }, ask("Внутри полное укрытие от всего снаружи. За 60 урона изнутри за один ход — спасбросок Телосложения Сл 20 в конце этого хода, при провале все проглоченные снаружи, ничком в 10 футах. Если моб погиб, выбраться наружу стоит 30 футов движения, ничком. Освободился — снимите «Проглочен»")] }, blow: "bite" },
        { id: "legend-resist", name: "Легендарное сопротивление", cost: [{ perDay: 3 }], target: self, outcome: { always: [{ kind: "outcome", set: "success" }] }, when: { kind: "event", trigger: "saveFailed", ask: true } },
        { id: "legend-attack", name: "Атака", cost: [{ legendary: 1 }], target: self, outcome: { always: [{ kind: "use", mechanic: "claw" }] }, when: afterTurn, choose: [{ key: "act", from: ["claw", "tail"] }], alt: { act: { tail: { always: [{ kind: "use", mechanic: "tail" }] } } } },
        { id: "legend-move", name: "Перемещение", cost: [{ legendary: 1 }], target: self, outcome: { always: [{ kind: "move", feet: { of: "speed", who: "actor", times: 0.5 }, how: "self" }] }, when: afterTurn },
        { id: "legend-chomp", name: "Хватка", cost: [{ legendary: 2 }], target: self, outcome: { always: [{ kind: "use", mechanic: "bite" }] }, when: afterTurn, choose: [{ key: "act", from: ["bite", "swallow"] }], alt: { act: { swallow: { always: [{ kind: "use", mechanic: "swallow" }] } } } }
    ], "frightful-presence 1, bite 1, claw 2, horns 1, tail 1", "frightful-presence 1, swallow 1, claw 2, horns 1, tail 1"),
    mob("treant", 351, "Трент", "huge plant", 16, "12d12+60", null, [23, 8, 21, 12, 16, 12], { walk: 30 }, 13, "9", 4, { mods: [{ damage: ["bludgeoning", "piercing"], how: "resist" }, { damage: ["fire"], how: "weak" }], languages: "Общий, Друидический, Эльфийский, Сильван", traits: [trait("false-appearance", "Обманчивая внешность"), trait("siege-monster", "Осадное чудовище")] }, [
        strike("slam", "Удар", 10, 5, "3d6+6 bludgeoning"),
        shot("rock", "Камень", 10, [60, 180], "4d10+6 bludgeoning"),
        { id: "animate-trees", name: "Оживление деревьев", cost: [act, { perDay: 1 }], target: self, outcome: {}, tags: magical, manual: byMaster }
    ], "slam 2"),
    mob("troll", 351, "Тролль", "large giant", 15, "8d10+40", null, [18, 13, 20, 7, 9, 7], { walk: 30 }, 12, "5", 3, { skills: { perception: 2 }, senses: { darkvision: 60 }, onZero: { waitTurn: true }, languages: "Великаний", traits: [trait("keen-smell", "Тонкий нюх", { keen: true }), trait("regeneration", "Регенерация", { acts: ["regeneration"] })] }, [
        strike("bite", "Укус", 7, 5, "1d6+4 piercing"),
        strike("claw", "Коготь", 7, 5, "2d6+4 slashing"),
        { id: "regeneration", name: "Регенерация", cost: [], target: self, outcome: { always: [{ kind: "heal", dice: { fixed: 10 } }] }, when: { kind: "event", trigger: "turnStart", ask: false }, if: { notTookDamage: ["acid", "fire"] } }
    ], "bite 1, claw 2"),
    mob("unicorn", 351, "Единорог", "large celestial", 12, "9d10+18", null, [18, 14, 15, 11, 17, 16], { walk: 50 }, 13, "5", 3, { senses: { darkvision: 60 }, mods: [{ damage: ["poison"], how: "immune" }, { conditionImmune: ["charmed", "paralyzed", "poisoned"] }], languages: "Небесный, Эльфийский, Сильван, телепатия 60 фт", magic: { ability: "cha", dc: 14 }, legendary: 3, traits: [trait("charge", "Натиск"), trait("innate-spellcasting", "Врождённое колдовство", { counted: true }), trait("magic-resistance", "Сопротивление магии", { saves: "magic" }), trait("magic-weapons", "Магическое оружие", { weapons: "magical" })] }, [
        strike("hooves", "Копыта", 7, 5, "2d6+4 bludgeoning"),
        strike("horn", "Рог", 7, 5, "1d8+4 piercing"),
        { id: "healing-touch", name: "Целительное касание", cost: [act, { perDay: 3 }], target: one(5, { who: "ally" }), outcome: { always: [{ kind: "heal", dice: { n: 2, d: 8, plus: 2 } }, { kind: "end", what: "condition", id: "poisoned" }] }, tags: magical },
        { id: "teleport", name: "Телепортация", cost: [act, { perDay: 1 }], target: self, outcome: {}, tags: magical, manual: byMaster },
        cast("detect-evil-and-good", { dc: 14, mod: 3 }, "will"),
        cast("druidcraft", { dc: 14, mod: 3 }),
        cast("pass-without-trace", { dc: 14, mod: 3 }, "will"),
        cast("calm-emotions", { dc: 14, mod: 3 }, { perDay: 1 }),
        cast("dispel-evil-and-good", { dc: 14, mod: 3 }, { perDay: 1 }),
        cast("entangle", { dc: 14, mod: 3 }, { perDay: 1 }),
        { id: "legend-hooves", name: "Копыта", cost: [{ legendary: 1 }], target: self, outcome: { always: [{ kind: "use", mechanic: "hooves" }] }, when: afterTurn },
        { id: "legend-shimmering-shield", name: "Мерцающий щит", cost: [{ legendary: 2 }], target: one(60, { who: "ally", sight: true }), outcome: { always: [{ kind: "apply", effect: { key: "shimmering-shield", name: "Мерцающий щит", art: "spell:shield", mods: [{ stat: "ac", flat: 2 }], conditions: [], until: sourceTurn } }] }, when: afterTurn, tags: magical },
        { id: "legend-heal-self", name: "Самоисцеление", cost: [{ legendary: 3 }], target: self, outcome: { always: [{ kind: "heal", dice: { n: 2, d: 8, plus: 2 } }] }, when: afterTurn, tags: magical }
    ], "hooves 1, horn 1"),
    mob("vampire", 352, "Вампир", "medium undead", 16, "17d8+68", null, [18, 18, 18, 17, 15, 18], { walk: 30 }, 17, "13", 5, { saves: { dex: 9, wis: 7, cha: 9 }, skills: { perception: 7, stealth: 9 }, senses: { darkvision: 120 }, mods: [{ damage: ["necrotic"], how: "resist" }], languages: "языки, которые знал при жизни", wards: [{ how: "resist", damage: ["bludgeoning", "piercing", "slashing"], from: "nonmagical" }], forms: [{ id: "vampire", name: "Вампир", acts: ["unarmed-strike", "bite", "charm", "children-of-the-night", "change-shape"] }, { id: "bat", name: "Летучая мышь", size: "tiny", speeds: { walk: 5, fly: 30 }, acts: ["bite", "charm", "children-of-the-night", "change-shape"] }, { id: "mist", name: "Туман", speeds: { fly: 20 }, acts: ["change-shape"] }], legendary: 3, legendaryResist: 3, traits: [trait("shapechanger", "Перевёртыш"), trait("legendary-resistance", "Легендарное сопротивление", { acts: ["legend-resist"] }), trait("misty-escape", "Туманный побег"), trait("regeneration", "Регенерация", { acts: ["regeneration"] }), trait("spider-climb", "Паучье лазание"), trait("vampire-weaknesses", "Слабости вампира")] }, [
        strike("unarmed-strike", "Безоружный удар", 9, 5, "1d8+4 bludgeoning"),
        { id: "unarmed-strike:grapple", name: "Безоружный удар: захват", cost: [act], target: one(5), check: { kind: "attack", mode: "melee", bonus: { fixed: 9 } }, outcome: { hit: [state("grappled", hold, { escape: escape(18) })] } },
        { id: "bite", name: "Укус", cost: [act], target: one(5, { only: { condition: ["incapacitated", "restrained"], grappledByActor: true, willing: true, any: true } }), check: { kind: "attack", mode: "melee", bonus: { fixed: 9 } }, outcome: { hit: [hurt("1d6+4 piercing", "3d6 necrotic"), { kind: "hpMax", dice: { of: "dealt", type: "necrotic" }, sign: -1, until: [{ rest: "long" }] }, { kind: "heal", dice: { of: "dealt", type: "necrotic" }, to: "actor" }] } },
        { id: "charm", name: "Очарование", cost: [act], target: one(30, { sight: true, only: { type: ["humanoid"] } }), check: saves("wis", 17), outcome: { fail: [state("charmed", min(1440)), ask("Цель считает вампира другом и позволяет ему себя укусить. От вреда, который причиняют вампир и его спутники, она повторяет спасбросок")] }, tags: magical },
        { id: "children-of-the-night", name: "Дети ночи", cost: [act, { perDay: 1 }], target: self, outcome: {}, tags: magical, manual: byMaster },
        { id: "change-shape", name: "Изменение облика", cost: [act], target: self, outcome: {}, manual: byMaster },
        { id: "legend-resist", name: "Легендарное сопротивление", cost: [{ perDay: 3 }], target: self, outcome: { always: [{ kind: "outcome", set: "success" }] }, when: { kind: "event", trigger: "saveFailed", ask: true } },
        { id: "regeneration", name: "Регенерация", cost: [], target: self, outcome: { always: [{ kind: "heal", dice: { fixed: 20 } }] }, when: { kind: "event", trigger: "turnStart", ask: false }, if: { hp: "positive", notTookDamage: ["radiant"], notIn: ["sunlight", "running-water"] } },
        { id: "legend-move", name: "Перемещение", cost: [{ legendary: 1 }], target: self, outcome: { always: [{ kind: "move", feet: { of: "speed", who: "actor" }, how: "self", provokes: false }] }, when: afterTurn },
        { id: "legend-unarmed-strike", name: "Безоружный удар", cost: [{ legendary: 1 }], target: self, outcome: { always: [{ kind: "use", mechanic: "unarmed-strike" }] }, when: afterTurn },
        { id: "legend-bite", name: "Укус", cost: [{ legendary: 2 }], target: self, outcome: { always: [{ kind: "use", mechanic: "bite" }] }, when: afterTurn }
    ], "unarmed-strike 2", "unarmed-strike 1, unarmed-strike:grapple 1", "unarmed-strike:grapple 2", "unarmed-strike 1, bite 1", "unarmed-strike:grapple 1, bite 1"),
    mob("vampire-spawn", 354, "Порождение вампира", "medium undead", 15, "11d8+33", null, [16, 16, 16, 11, 10, 12], { walk: 30 }, 13, "5", 3, { saves: { dex: 6, wis: 3 }, skills: { perception: 3, stealth: 6 }, senses: { darkvision: 60 }, mods: [{ damage: ["necrotic"], how: "resist" }], languages: "языки, которые знал при жизни", wards: [{ how: "resist", damage: ["bludgeoning", "piercing", "slashing"], from: "nonmagical" }], traits: [trait("regeneration", "Регенерация", { acts: ["regeneration"] }), trait("spider-climb", "Паучье лазание"), trait("vampire-weaknesses", "Слабости вампира")] }, [
        strike("claws", "Когти", 6, 5, "2d4+3 slashing"),
        { id: "claws:grapple", name: "Когти: захват", cost: [act], target: one(5), check: { kind: "attack", mode: "melee", bonus: { fixed: 6 } }, outcome: { hit: [state("grappled", hold, { escape: escape(13) })] } },
        { id: "bite", name: "Укус", cost: [act], target: one(5, { only: { condition: ["incapacitated", "restrained"], grappledByActor: true, willing: true, any: true } }), check: { kind: "attack", mode: "melee", bonus: { fixed: 6 } }, outcome: { hit: [hurt("1d6+3 piercing", "2d6 necrotic"), { kind: "hpMax", dice: { of: "dealt", type: "necrotic" }, sign: -1, until: [{ rest: "long" }] }, { kind: "heal", dice: { of: "dealt", type: "necrotic" }, to: "actor" }] } },
        { id: "regeneration", name: "Регенерация", cost: [], target: self, outcome: { always: [{ kind: "heal", dice: { fixed: 10 } }] }, when: { kind: "event", trigger: "turnStart", ask: false }, if: { hp: "positive", notTookDamage: ["radiant"], notIn: ["sunlight", "running-water"] } }
    ], "claws 1, bite 1", "claws 2", "claws:grapple 1, bite 1", "claws 1, claws:grapple 1"),
    mob("wight", 354, "Умертвие", "medium undead", 14, "6d8+18", null, [15, 14, 16, 10, 13, 15], { walk: 30 }, 13, "3", 2, { skills: { perception: 3, stealth: 4 }, senses: { darkvision: 60 }, mods: [{ damage: ["poison"], how: "immune" }, { damage: ["necrotic"], how: "resist" }, { conditionImmune: ["poisoned"] }], languages: "языки, которые знал при жизни", wards: [{ how: "resist", damage: ["bludgeoning", "piercing", "slashing"], from: "nonmagical", except: "silver" }], exhaustionImmune: true, traits: [trait("sunlight-sensitivity", "Чувствительность к солнечному свету")] }, [
        strike("life-drain", "Вытягивание жизни", 4, 5, "1d6+2 necrotic", [save("con", 13, [{ kind: "hpMax", dice: { of: "dealt" }, sign: -1, until: [{ rest: "long" }] }])]),
        strike("longsword", "Длинный меч", 4, 5, "1d8+2 slashing"),
        shot("longbow", "Длинный лук", 4, [150, 600], "1d8+2 piercing")
    ], "longsword 2", "longbow 2", "longsword 1, life-drain 1"),
    mob("will-o-wisp", 355, "Блуждающий огонёк", "tiny undead", 19, "9d4", null, [1, 28, 10, 13, 14, 11], { walk: 0, fly: 50 }, 12, "2", 2, { senses: { darkvision: 120 }, mods: [{ damage: ["lightning", "poison"], how: "immune" }, { damage: ["acid", "cold", "fire", "necrotic", "thunder"], how: "resist" }, { conditionImmune: ["grappled", "paralyzed", "poisoned", "prone", "restrained", "unconscious"] }], languages: "языки, которые знал при жизни", wards: [{ how: "resist", damage: ["bludgeoning", "piercing", "slashing"], from: "nonmagical" }], exhaustionImmune: true, traits: [trait("consume-life", "Поглощение жизни"), trait("ephemeral", "Бестелесность"), trait("incorporeal-movement", "Бестелесное перемещение"), trait("variable-illumination", "Переменное свечение")] }, [
        strike("shock", "Разряд", 4, 5, "2d8 lightning", [], { tags: magical }),
        { id: "invisibility", name: "Невидимость", cost: [act], target: self, outcome: { always: [state("invisible", [{ concentration: true }], { endsOn: ["attacks"] })] }, lasts: [{ concentration: true }], tags: magical }
    ]),
    mob("wraith", 355, "Призрак", "medium undead", 13, "9d8+27", null, [6, 16, 16, 12, 14, 15], { walk: 0, fly: 60 }, 12, "5", 3, { senses: { darkvision: 60 }, mods: [{ damage: ["necrotic", "poison"], how: "immune" }, { damage: ["acid", "cold", "fire", "lightning", "thunder"], how: "resist" }, { conditionImmune: ["charmed", "grappled", "paralyzed", "petrified", "poisoned", "prone", "restrained"] }], languages: "языки, которые знал при жизни", wards: [{ how: "resist", damage: ["bludgeoning", "piercing", "slashing"], from: "nonmagical", except: "silver" }], exhaustionImmune: true, traits: [trait("incorporeal-movement", "Бестелесное перемещение"), trait("sunlight-sensitivity", "Чувствительность к солнечному свету")] }, [
        strike("life-drain", "Вытягивание жизни", 6, 5, "4d8+3 necrotic", [save("con", 14, [{ kind: "hpMax", dice: { of: "dealt" }, sign: -1, until: [{ rest: "long" }] }])]),
        { id: "create-specter", name: "Создание спектра", cost: [act], target: one(10, { who: "any" }), outcome: {}, manual: byMaster }
    ]),
    mob("wyvern", 356, "Виверна", "large dragon", 13, "13d10+39", null, [19, 10, 16, 5, 12, 6], { walk: 20, fly: 80 }, 14, "6", 3, { skills: { perception: 4 }, senses: { darkvision: 60 } }, [
        strike("bite", "Укус", 7, 10, "2d6+4 piercing"),
        strike("claws", "Когти", 7, 5, "2d8+4 slashing"),
        strike("stinger", "Жало", 7, 10, "2d6+4 piercing", [save("con", 15, [hurt("7d6 poison")], true)])
    ], "bite 1, stinger 1", "claws 1, stinger 1", "bite 1, claws 1"),
    mob("xorn", 356, "Ксорн", "medium elemental", 19, "7d8+42", null, [17, 10, 22, 11, 10, 11], { walk: 20, burrow: 20 }, 16, "5", 3, { skills: { perception: 6, stealth: 3 }, senses: { darkvision: 60, tremorsense: 60 }, languages: "Терран", wards: [{ how: "resist", damage: ["piercing", "slashing"], from: "nonmagical", except: "adamantine" }], traits: [trait("earth-glide", "Скольжение сквозь землю"), trait("stone-camouflage", "Каменная маскировка"), trait("treasure-sense", "Чутьё на сокровища")] }, [
        strike("claw", "Коготь", 6, 5, "1d6+3 slashing"),
        strike("bite", "Укус", 6, 5, "3d6+3 piercing")
    ], "claw 3, bite 1"),
    mob("zombie", 356, "Зомби", "medium undead", 8, "3d8+9", null, [13, 6, 16, 3, 6, 5], { walk: 20 }, 8, "1/4", 2, { saves: { wis: 0 }, senses: { darkvision: 60 }, mods: [{ damage: ["poison"], how: "immune" }, { conditionImmune: ["poisoned"] }], languages: "понимает языки, которые знал при жизни, но не говорит", traits: [trait("undead-fortitude", "Стойкость нежити", { asks: [{ at: "down", unless: { crit: true, type: ["radiant"] }, text: "Проверьте спасбросок стойкости нежити перед падением до нуля хитов." }] })] }, [
        strike("slam", "Удар", 3, 5, "1d6+1 bludgeoning")
    ]),
    mob("ogre-zombie", 357, "Огр-зомби", "large undead", 8, "9d10+36", null, [19, 6, 18, 3, 6, 5], { walk: 30 }, 8, "2", 2, { saves: { wis: 0 }, senses: { darkvision: 60 }, mods: [{ damage: ["poison"], how: "immune" }, { conditionImmune: ["poisoned"] }], languages: "понимает Общий и Великаний, но не говорит", traits: [trait("undead-fortitude", "Стойкость нежити", { asks: [{ at: "down", unless: { crit: true, type: ["radiant"] }, text: "Проверьте спасбросок стойкости нежити перед падением до нуля хитов." }] })] }, [
        strike("morningstar", "Моргенштерн", 6, 5, "2d8+4 bludgeoning")
    ]),
    mob("ape", 366, "Обезьяна", "medium beast", 12, "3d8+6", null, [16, 14, 14, 6, 12, 7], { walk: 30, climb: 30 }, 13, "1/2", 2, { skills: { athletics: 5, perception: 3 } }, [
        strike("fist", "Кулак", 5, 5, "1d6+3 bludgeoning"),
        shot("rock", "Камень", 5, [25, 50], "1d6+3 bludgeoning")
    ], "fist 2"),
    mob("awakened-shrub", 366, "Пробуждённый куст", "small plant", 9, "3d6", null, [3, 8, 11, 10, 10, 6], { walk: 20 }, 10, "0", 2, { mods: [{ damage: ["piercing"], how: "resist" }, { damage: ["fire"], how: "weak" }], languages: "один язык, известный его создателю", traits: [trait("false-appearance", "Обманчивая внешность")] }, [
        strike("rake", "Рвущий удар", 1, 5, "1d4-1 slashing")
    ]),
    mob("awakened-tree", 366, "Пробуждённое дерево", "huge plant", 13, "7d12+14", null, [19, 6, 15, 10, 10, 7], { walk: 20 }, 10, "2", 2, { mods: [{ damage: ["bludgeoning", "piercing"], how: "resist" }, { damage: ["fire"], how: "weak" }], languages: "один язык, известный его создателю", traits: [trait("false-appearance", "Обманчивая внешность")] }, [
        strike("slam", "Удар", 6, 10, "3d6+4 bludgeoning")
    ]),
    mob("axe-beak", 366, "Топороклюв", "large beast", 11, "3d10+3", null, [14, 12, 12, 2, 10, 5], { walk: 50 }, 10, "1/4", 2, {}, [
        strike("beak", "Клюв", 4, 5, "1d8+2 slashing")
    ]),
    mob("baboon", 367, "Бабуин", "small beast", 12, "1d6", null, [8, 14, 11, 4, 12, 6], { walk: 30, climb: 30 }, 11, "0", 2, { mods: [pack], traits: [trait("pack-tactics", "Тактика стаи", { counted: true })] }, [
        strike("bite", "Укус", 1, 5, "1d4-1 piercing")
    ]),
    mob("badger", 367, "Барсук", "tiny beast", 10, "1d4+1", null, [4, 11, 12, 2, 12, 5], { walk: 20, burrow: 5 }, 11, "0", 2, { senses: { darkvision: 30 }, traits: [trait("keen-smell", "Острый нюх", { keen: true })] }, [
        strike("bite", "Укус", 2, 5, "1 piercing")
    ]),
    mob("bat", 367, "Летучая мышь", "tiny beast", 12, "1d4-1", null, [2, 15, 8, 2, 12, 4], { walk: 5, fly: 30 }, 11, "0", 2, { senses: { blindsight: 60 }, traits: [trait("echolocation", "Эхолокация"), trait("keen-hearing", "Острый слух", { keen: true })] }, [
        strike("bite", "Укус", 0, 5, "1 piercing")
    ]),
    mob("black-bear", 367, "Чёрный медведь", "medium beast", 11, "3d8+6", null, [15, 10, 14, 2, 12, 7], { walk: 40, climb: 30 }, 13, "1/2", 2, { skills: { perception: 3 }, traits: [trait("keen-smell", "Острый нюх", { keen: true })] }, [
        strike("bite", "Укус", 3, 5, "1d6+2 piercing"),
        strike("claws", "Когти", 3, 5, "2d4+2 slashing")
    ], "bite 1, claws 1"),
    mob("blink-dog", 368, "Мерцающий пёс", "medium fey", 13, "4d8+4", null, [12, 17, 12, 10, 13, 11], { walk: 40 }, 13, "1/4", 2, { skills: { perception: 3, stealth: 5 }, languages: "язык мерцающих псов, понимает Сильван, но не говорит на нём", traits: [trait("keen-hearing-and-smell", "Острый слух и нюх", { keen: true })] }, [
        strike("bite", "Укус", 3, 5, "1d6+1 piercing"),
        { id: "teleport", name: "Телепортация", cost: [act, { recharge: 4 }], target: self, outcome: { always: [{ kind: "move", feet: { fixed: 40 }, how: "teleport" }, ask("До или после переноса пёс может один раз укусить")] }, tags: magical }
    ]),
    mob("blood-hawk", 368, "Кровавый ястреб", "small beast", 12, "2d6", null, [6, 14, 10, 3, 14, 5], { walk: 10, fly: 60 }, 14, "1/8", 2, { skills: { perception: 4 }, mods: [pack], traits: [trait("keen-sight", "Острое зрение"), trait("pack-tactics", "Тактика стаи", { counted: true })] }, [
        strike("beak", "Клюв", 4, 5, "1d4+2 piercing")
    ]),
    mob("boar", 368, "Кабан", "medium beast", 11, "2d8+2", null, [13, 11, 12, 2, 9, 5], { walk: 40 }, 9, "1/4", 2, { traits: [trait("charge", "Натиск"), trait("relentless", "Неумолимость", { asks: [{ at: "down", text: "Проверьте возможность остаться с одним хитом." }] })] }, [
        strike("tusk", "Бивень", 3, 5, "1d6+1 slashing")
    ]),
    mob("brown-bear", 369, "Бурый медведь", "large beast", 11, "4d10+12", null, [19, 10, 16, 2, 13, 7], { walk: 40, climb: 30 }, 13, "1", 2, { skills: { perception: 3 }, traits: [trait("keen-smell", "Острый нюх", { keen: true })] }, [
        strike("bite", "Укус", 5, 5, "1d8+4 piercing"),
        strike("claws", "Когти", 5, 5, "2d6+4 slashing")
    ], "bite 1, claws 1"),
    mob("camel", 369, "Верблюд", "large beast", 9, "2d10+4", null, [16, 8, 14, 2, 8, 5], { walk: 50 }, 9, "1/8", 2, {}, [
        strike("bite", "Укус", 5, 5, "1d4 bludgeoning")
    ]),
    mob("cat", 369, "Кошка", "tiny beast", 12, "1d4", null, [3, 15, 10, 3, 12, 7], { walk: 40, climb: 30 }, 13, "0", 2, { skills: { perception: 3, stealth: 4 }, traits: [trait("keen-smell", "Острый нюх", { keen: true })] }, [
        strike("claws", "Когти", 0, 5, "1 slashing")
    ]),
    mob("constrictor-snake", 369, "Удав", "large beast", 12, "2d10+2", null, [15, 14, 12, 1, 10, 3], { walk: 30, swim: 30 }, 10, "1/4", 2, { senses: { blindsight: 10 } }, [
        strike("bite", "Укус", 4, 5, "1d6+2 piercing"),
        strike("constrict", "Сдавливание", 4, 5, "1d8+2 bludgeoning", [state(["grappled", "restrained"], hold, { escape: escape(14) })])
    ]),
    mob("crab", 370, "Краб", "tiny beast", 11, "1d4", null, [2, 11, 10, 1, 8, 2], { walk: 20, swim: 20 }, 9, "0", 2, { skills: { stealth: 2 }, senses: { blindsight: 30 }, traits: [trait("amphibious", "Амфибия")] }, [
        strike("claw", "Клешня", 0, 5, "1 bludgeoning")
    ]),
    mob("crocodile", 370, "Крокодил", "large beast", 12, "3d10+3", null, [15, 10, 13, 2, 10, 5], { walk: 20, swim: 30 }, 10, "1/2", 2, { skills: { stealth: 2 }, traits: [trait("hold-breath", "Задержка дыхания")] }, [
        strike("bite", "Укус", 4, 5, "1d10+2 piercing", [state(["grappled", "restrained"], hold, { escape: escape(12) })])
    ]),
    mob("death-dog", 370, "Пёс смерти", "medium monstrosity", 12, "6d8+12", null, [15, 14, 14, 3, 13, 6], { walk: 40 }, 15, "1", 2, { skills: { perception: 5, stealth: 4 }, senses: { darkvision: 120 }, traits: [trait("two-headed", "Двуглавый")] }, [
        strike("bite", "Укус", 4, 5, "1d6+2 piercing", [save("con", 12, [state("poisoned", hold), ask("Цель больна. Каждые 24 часа спасбросок: провал уменьшает максимум хитов на 1к10, на нуле цель умирает")])])
    ], "bite 2"),
    mob("deer", 370, "Олень", "medium beast", 13, "1d8", null, [11, 16, 11, 2, 14, 5], { walk: 50 }, 12, "0", 2, {}, [
        strike("bite", "Укус", 2, 5, "1d4 piercing")
    ]),
    mob("dire-wolf", 371, "Лютоволк", "large beast", 14, "5d10+10", null, [17, 15, 15, 3, 12, 7], { walk: 50 }, 13, "1", 2, { skills: { perception: 3, stealth: 4 }, mods: [pack], traits: [trait("keen-hearing-and-smell", "Острый слух и нюх", { keen: true }), trait("pack-tactics", "Тактика стаи", { counted: true })] }, [
        strike("bite", "Укус", 5, 5, "2d6+3 piercing", [save("str", 13, [state("prone", hold)])])
    ]),
    mob("draft-horse", 371, "Тягловая лошадь", "large beast", 10, "3d10+3", null, [18, 10, 12, 2, 11, 7], { walk: 40 }, 10, "1/4", 2, {}, [
        strike("hooves", "Копыта", 6, 5, "2d4+4 bludgeoning")
    ]),
    mob("eagle", 371, "Орёл", "small beast", 12, "1d6", null, [6, 15, 10, 2, 14, 7], { walk: 10, fly: 60 }, 14, "0", 2, { skills: { perception: 4 }, traits: [trait("keen-sight", "Острое зрение")] }, [
        strike("talons", "Когти", 4, 5, "1d4+2 slashing")
    ]),
    mob("elephant", 371, "Слон", "huge beast", 12, "8d12+24", null, [22, 9, 17, 3, 11, 6], { walk: 40 }, 10, "4", 2, { traits: [trait("trampling-charge", "Затаптывающий натиск")] }, [
        strike("gore", "Удар бивнями", 8, 5, "3d8+6 piercing"),
        { id: "stomp", name: "Топот", cost: [act], target: one(5, { only: { condition: ["prone"] } }), check: { kind: "attack", mode: "melee", bonus: { fixed: 8 } }, outcome: { hit: [hurt("3d10+6 bludgeoning")] } }
    ]),
    mob("elk", 372, "Лось", "large beast", 10, "2d10+2", null, [16, 10, 12, 2, 10, 6], { walk: 50 }, 10, "1/4", 2, { traits: [trait("charge", "Натиск")] }, [
        strike("ram", "Таран", 5, 5, "1d6+3 bludgeoning"),
        { id: "hooves", name: "Копыта", cost: [act], target: one(5, { only: { condition: ["prone"] } }), check: { kind: "attack", mode: "melee", bonus: { fixed: 5 } }, outcome: { hit: [hurt("2d4+3 bludgeoning")] } }
    ]),
    mob("flying-snake", 372, "Летающая змея", "tiny beast", 14, "2d4", null, [4, 18, 11, 2, 12, 5], { walk: 30, fly: 60, swim: 30 }, 11, "1/8", 2, { senses: { blindsight: 10 }, traits: [trait("flyby", "Пролёт", { flyby: true })] }, [
        strike("bite", "Укус", 6, 5, "1 piercing, 3d4 poison")
    ]),
    mob("frog", 372, "Лягушка", "tiny beast", 11, "1d4-1", null, [1, 13, 8, 1, 8, 3], { walk: 20, swim: 20 }, 11, "0", 2, { skills: { perception: 1, stealth: 3 }, senses: { darkvision: 30 }, traits: [trait("amphibious", "Амфибия"), trait("standing-leap", "Прыжок с места")] }, []),
    mob("giant-ape", 373, "Гигантская обезьяна", "huge beast", 12, "15d12+60", null, [23, 14, 18, 7, 12, 7], { walk: 40, climb: 40 }, 14, "7", 3, { skills: { athletics: 9, perception: 4 } }, [
        strike("fist", "Кулак", 9, 10, "3d10+6 bludgeoning"),
        shot("rock", "Камень", 9, [50, 100], "7d6+6 bludgeoning")
    ], "fist 2"),
    mob("giant-badger", 373, "Гигантский барсук", "medium beast", 10, "2d8+4", null, [13, 10, 15, 2, 12, 5], { walk: 30, burrow: 10 }, 11, "1/4", 2, { senses: { darkvision: 30 }, traits: [trait("keen-smell", "Острый нюх", { keen: true })] }, [
        strike("bite", "Укус", 3, 5, "1d6+1 piercing"),
        strike("claws", "Когти", 3, 5, "2d4+1 slashing")
    ], "bite 1, claws 1"),
    mob("giant-bat", 373, "Гигантская летучая мышь", "large beast", 13, "4d10", null, [15, 16, 11, 2, 12, 6], { walk: 10, fly: 60 }, 11, "1/4", 2, { senses: { blindsight: 60 }, traits: [trait("echolocation", "Эхолокация"), trait("keen-hearing", "Острый слух", { keen: true })] }, [
        strike("bite", "Укус", 4, 5, "1d6+2 piercing")
    ]),
    mob("giant-boar", 373, "Гигантский кабан", "large beast", 12, "5d10+15", null, [17, 10, 16, 2, 7, 5], { walk: 40 }, 8, "2", 2, { traits: [trait("charge", "Натиск"), trait("relentless", "Неумолимость", { asks: [{ at: "down", text: "Проверьте возможность остаться с одним хитом." }] })] }, [
        strike("tusk", "Бивень", 5, 5, "2d6+3 slashing")
    ]),
    mob("giant-centipede", 374, "Гигантская многоножка", "small beast", 13, "1d6+1", null, [5, 14, 12, 1, 7, 3], { walk: 30, climb: 30 }, 8, "1/4", 2, { senses: { blindsight: 30 } }, [
        strike("bite", "Укус", 4, 5, "1d4+2 piercing", [save("con", 11, [hurt("3d6 poison"), ask("Если яд опустил цель до 0 хитов: она стабильна, но на 1 час отравлена и парализована, даже если вылечена")])])
    ]),
    mob("giant-constrictor-snake", 374, "Гигантский удав", "huge beast", 12, "8d12+8", null, [19, 14, 12, 1, 10, 3], { walk: 30, swim: 30 }, 12, "2", 2, { skills: { perception: 2 }, senses: { blindsight: 10 } }, [
        strike("bite", "Укус", 6, 10, "2d6+4 piercing"),
        strike("constrict", "Сдавливание", 6, 5, "2d8+4 bludgeoning", [state(["grappled", "restrained"], hold, { escape: escape(16) })])
    ]),
    mob("giant-crab", 374, "Гигантский краб", "medium beast", 15, "3d8", null, [13, 15, 11, 1, 9, 3], { walk: 30, swim: 30 }, 9, "1/8", 2, { skills: { stealth: 4 }, senses: { blindsight: 30 }, traits: [trait("amphibious", "Амфибия")] }, [
        strike("claw", "Клешня", 3, 5, "1d6+1 bludgeoning", [state("grappled", hold, { escape: escape(11) })])
    ]),
    mob("giant-crocodile", 374, "Гигантский крокодил", "huge beast", 14, "9d12+27", null, [21, 9, 17, 2, 10, 7], { walk: 30, swim: 50 }, 10, "5", 3, { skills: { stealth: 5 }, traits: [trait("hold-breath", "Задержка дыхания")] }, [
        strike("bite", "Укус", 8, 5, "3d10+5 piercing", [state(["grappled", "restrained"], hold, { escape: escape(16) })]),
        strike("tail", "Хвост", 8, 10, "2d8+5 bludgeoning", [save("str", 16, [state("prone", hold)])])
    ], "bite 1, tail 1"),
    mob("giant-eagle", 375, "Гигантский орёл", "large beast", 13, "4d10+4", null, [16, 17, 13, 8, 14, 10], { walk: 10, fly: 80 }, 14, "1", 2, { skills: { perception: 4 }, languages: "язык гигантских орлов, понимает Общий и Ауран, но не говорит на них", traits: [trait("keen-sight", "Острое зрение")] }, [
        strike("beak", "Клюв", 5, 5, "1d6+3 piercing"),
        strike("talons", "Когти", 5, 5, "2d6+3 slashing")
    ], "beak 1, talons 1"),
    mob("giant-elk", 375, "Гигантский лось", "huge beast", 14, "5d12+10", null, [19, 16, 14, 7, 14, 10], { walk: 60 }, 14, "2", 2, { skills: { perception: 4 }, languages: "язык гигантских лосей, понимает Общий, Эльфийский и Сильван, но не говорит на них", traits: [trait("charge", "Натиск")] }, [
        strike("ram", "Таран", 6, 10, "2d6+4 bludgeoning"),
        { id: "hooves", name: "Копыта", cost: [act], target: one(5, { only: { condition: ["prone"] } }), check: { kind: "attack", mode: "melee", bonus: { fixed: 6 } }, outcome: { hit: [hurt("4d8+4 bludgeoning")] } }
    ]),
    mob("giant-fire-beetle", 375, "Гигантский огненный жук", "small beast", 13, "1d6+1", null, [8, 10, 12, 1, 7, 3], { walk: 30 }, 8, "0", 2, { senses: { blindsight: 30 }, traits: [trait("illumination", "Свечение")] }, [
        strike("bite", "Укус", 1, 5, "1d6-1 slashing")
    ]),
    mob("giant-frog", 376, "Гигантская лягушка", "medium beast", 11, "4d8", null, [12, 13, 11, 2, 10, 3], { walk: 30, swim: 30 }, 12, "1/4", 2, { skills: { perception: 2, stealth: 3 }, senses: { darkvision: 30 }, traits: [trait("amphibious", "Амфибия"), trait("standing-leap", "Прыжок с места")] }, [
        strike("bite", "Укус", 3, 5, "1d6+1 piercing", [state(["grappled", "restrained"], hold, { escape: escape(11) })]),
        { id: "swallow", name: "Проглатывание", cost: [act], target: one(5, { only: { maxSize: "small", grappledByActor: true } }), check: { kind: "attack", mode: "melee", bonus: { fixed: 3 } }, outcome: { hit: [hurt("1d6+1 piercing"), { kind: "end", what: "condition", id: "grappled" }, { kind: "apply", effect: { key: "swallowed", name: "Проглочен", art: "damage:acid", mods: [], conditions: ["blinded", "restrained"], until: hold, tick: { at: startOfSource, outcome: [hurt("2d4 acid")] } } }, ask("Внутри полное укрытие от всего снаружи. Там помещается только один. Если моб погиб, выбраться наружу стоит 5 футов движения, ничком. Освободился — снимите «Проглочен»")] }, blow: "bite" }
    ]),
    mob("giant-goat", 376, "Гигантский козёл", "large beast", 11, "3d10+3", null, [17, 11, 12, 3, 12, 6], { walk: 40 }, 11, "1/2", 2, { traits: [trait("charge", "Натиск"), trait("sure-footed", "Устойчивость")] }, [
        strike("ram", "Таран", 5, 5, "2d4+3 bludgeoning")
    ]),
    mob("giant-hyena", 376, "Гигантская гиена", "large beast", 12, "6d10+12", null, [16, 14, 14, 2, 12, 7], { walk: 50 }, 13, "1", 2, { skills: { perception: 3 }, traits: [trait("rampage", "Буйство")] }, [
        strike("bite", "Укус", 5, 5, "2d6+3 piercing")
    ]),
    mob("giant-lizard", 377, "Гигантская ящерица", "large beast", 12, "3d10+3", null, [15, 12, 13, 2, 10, 5], { walk: 30, climb: 30 }, 10, "1/4", 2, { senses: { darkvision: 30 } }, [
        strike("bite", "Укус", 4, 5, "1d8+2 piercing")
    ]),
    mob("giant-octopus", 377, "Гигантский осьминог", "large beast", 11, "8d10+8", null, [17, 13, 13, 4, 10, 4], { walk: 10, swim: 60 }, 14, "1", 2, { skills: { perception: 4, stealth: 5 }, senses: { darkvision: 60 }, traits: [trait("hold-breath", "Задержка дыхания"), trait("underwater-camouflage", "Подводная маскировка"), trait("water-breathing", "Подводное дыхание")] }, [
        strike("tentacles", "Щупальца", 5, 15, "2d6+3 bludgeoning", [state(["grappled", "restrained"], hold, { escape: escape(16) })]),
        { id: "ink-cloud", name: "Чернильное облако", cost: [act, { perDay: 1 }], target: self, outcome: {}, manual: byMaster }
    ]),
    mob("giant-owl", 377, "Гигантская сова", "large beast", 12, "3d10+3", null, [13, 15, 12, 8, 13, 10], { walk: 5, fly: 60 }, 15, "1/4", 2, { skills: { perception: 5, stealth: 4 }, senses: { darkvision: 120 }, languages: "язык гигантских сов, понимает Общий, Эльфийский и Сильван, но не говорит на них", traits: [trait("flyby", "Пролёт", { flyby: true }), trait("keen-hearing-and-sight", "Острый слух и зрение", { keen: true })] }, [
        strike("talons", "Когти", 3, 5, "2d6+1 slashing")
    ]),
    mob("giant-poisonous-snake", 378, "Гигантская ядовитая змея", "medium beast", 14, "2d8+2", null, [10, 18, 13, 2, 10, 3], { walk: 30, swim: 30 }, 12, "1/4", 2, { skills: { perception: 2 }, senses: { blindsight: 10 } }, [
        strike("bite", "Укус", 6, 10, "1d4+4 piercing", [save("con", 11, [hurt("3d6 poison")], true)])
    ]),
    mob("giant-rat", 378, "Гигантская крыса", "small beast", 12, "2d6", null, [7, 15, 11, 2, 10, 4], { walk: 30 }, 10, "1/8", 2, { senses: { darkvision: 60 }, mods: [pack], traits: [trait("keen-smell", "Острый нюх", { keen: true }), trait("pack-tactics", "Тактика стаи", { counted: true })] }, [
        strike("bite", "Укус", 4, 5, "1d4+2 piercing")
    ]),
    mob("giant-scorpion", 378, "Гигантский скорпион", "large beast", 15, "7d10+14", null, [15, 13, 15, 1, 9, 3], { walk: 40 }, 9, "3", 2, { senses: { blindsight: 60 } }, [
        strike("claw", "Клешня", 4, 5, "1d8+2 bludgeoning", [state("grappled", hold, { escape: escape(12) })]),
        strike("sting", "Жало", 4, 5, "1d10+2 piercing", [save("con", 12, [hurt("4d10 poison")], true)])
    ], "claw 2, sting 1"),
    mob("giant-sea-horse", 378, "Гигантский морской конёк", "large beast", 13, "3d10", null, [12, 15, 11, 2, 12, 5], { walk: 0, swim: 40 }, 11, "1/2", 2, { traits: [trait("charge", "Натиск"), trait("water-breathing", "Подводное дыхание")] }, [
        strike("ram", "Таран", 3, 5, "1d6+1 bludgeoning")
    ]),
    mob("giant-shark", 379, "Гигантская акула", "huge beast", 13, "11d12+55", null, [23, 11, 21, 1, 10, 5], { walk: 0, swim: 50 }, 13, "5", 3, { skills: { perception: 3 }, senses: { blindsight: 60 }, traits: [trait("blood-frenzy", "Кровавое безумие"), trait("water-breathing", "Подводное дыхание")] }, [
        strike("bite", "Укус", 9, 5, "3d10+6 piercing")
    ]),
    mob("giant-spider", 379, "Гигантский паук", "large beast", 14, "4d10+4", null, [14, 16, 12, 2, 11, 4], { walk: 30, climb: 30 }, 10, "1", 2, { skills: { stealth: 7 }, senses: { blindsight: 10, darkvision: 60 }, traits: [trait("spider-climb", "Паучье лазание"), trait("web-sense", "Чувство паутины"), trait("web-walker", "Хождение по паутине")] }, [
        strike("bite", "Укус", 5, 5, "1d8+3 piercing", [save("con", 11, [hurt("2d8 poison"), ask("Если яд опустил цель до 0 хитов: она стабильна, но на 1 час отравлена и парализована, даже если вылечена")], true)]),
        { id: "web", name: "Паутина", cost: [act, { recharge: 5 }], target: one(30, { long: 60 }), check: { kind: "attack", mode: "ranged", bonus: { fixed: 5 } }, outcome: { hit: [state("restrained", hold, { escape: escape(12, true) }), ask("Паутину можно разрушить: КД 10, 5 хитов, уязвима к огню")] } }
    ]),
    mob("giant-toad", 380, "Гигантская жаба", "large beast", 11, "6d10+6", null, [15, 13, 13, 2, 10, 3], { walk: 20, swim: 40 }, 10, "1", 2, { senses: { darkvision: 30 }, traits: [trait("amphibious", "Амфибия"), trait("standing-leap", "Прыжок с места")] }, [
        strike("bite", "Укус", 4, 5, "1d10+2 piercing, 1d10 poison", [state(["grappled", "restrained"], hold, { escape: escape(13) })]),
        { id: "swallow", name: "Проглатывание", cost: [act], target: one(5, { only: { maxSize: "medium", grappledByActor: true } }), check: { kind: "attack", mode: "melee", bonus: { fixed: 4 } }, outcome: { hit: [hurt("1d10+2 piercing", "1d10 poison"), { kind: "end", what: "condition", id: "grappled" }, { kind: "apply", effect: { key: "swallowed", name: "Проглочен", art: "damage:acid", mods: [], conditions: ["blinded", "restrained"], until: hold, tick: { at: startOfSource, outcome: [hurt("3d6 acid")] } } }, ask("Внутри полное укрытие от всего снаружи. Там помещается только один. Если моб погиб, выбраться наружу стоит 5 футов движения, ничком. Освободился — снимите «Проглочен»")] }, blow: "bite" }
    ]),
    mob("giant-vulture", 380, "Гигантский гриф", "large beast", 10, "3d10+6", null, [15, 10, 15, 6, 12, 7], { walk: 10, fly: 60 }, 13, "1", 2, { skills: { perception: 3 }, mods: [pack], languages: "понимает Общий, но не говорит", traits: [trait("keen-sight-and-smell", "Острое зрение и нюх", { keen: true }), trait("pack-tactics", "Тактика стаи", { counted: true })] }, [
        strike("beak", "Клюв", 4, 5, "2d4+2 piercing"),
        strike("talons", "Когти", 4, 5, "2d6+2 slashing")
    ], "beak 1, talons 1"),
    mob("giant-wasp", 380, "Гигантская оса", "medium beast", 12, "3d8", null, [10, 14, 10, 1, 10, 3], { walk: 10, fly: 50 }, 10, "1/2", 2, {}, [
        strike("sting", "Жало", 4, 5, "1d6+2 piercing", [save("con", 11, [hurt("3d6 poison"), ask("Если яд опустил цель до 0 хитов: она стабильна, но на 1 час отравлена и парализована, даже если вылечена")], true)])
    ]),
    mob("giant-weasel", 381, "Гигантская ласка", "medium beast", 13, "2d8", null, [11, 16, 10, 4, 12, 5], { walk: 40 }, 13, "1/8", 2, { skills: { perception: 3, stealth: 5 }, senses: { darkvision: 60 }, traits: [trait("keen-hearing-and-smell", "Острый слух и нюх", { keen: true })] }, [
        strike("bite", "Укус", 5, 5, "1d4+3 piercing")
    ]),
    mob("giant-wolf-spider", 381, "Гигантский паук-волк", "medium beast", 13, "2d8+2", null, [12, 16, 13, 3, 12, 4], { walk: 40, climb: 40 }, 13, "1/4", 2, { skills: { perception: 3, stealth: 7 }, senses: { blindsight: 10, darkvision: 60 }, traits: [trait("spider-climb", "Паучье лазание"), trait("web-sense", "Чувство паутины"), trait("web-walker", "Хождение по паутине")] }, [
        strike("bite", "Укус", 3, 5, "1d6+1 piercing", [save("con", 11, [hurt("2d6 poison"), ask("Если яд опустил цель до 0 хитов: она стабильна, но на 1 час отравлена и парализована, даже если вылечена")], true)])
    ]),
    mob("goat", 381, "Козёл", "medium beast", 10, "1d8", null, [12, 10, 11, 2, 10, 5], { walk: 40 }, 10, "0", 2, { traits: [trait("charge", "Натиск"), trait("sure-footed", "Устойчивость")] }, [
        strike("ram", "Таран", 3, 5, "1d4+1 bludgeoning")
    ]),
    mob("hawk", 382, "Ястреб", "tiny beast", 13, "1d4-1", null, [5, 16, 8, 2, 14, 6], { walk: 10, fly: 60 }, 14, "0", 2, { skills: { perception: 4 }, traits: [trait("keen-sight", "Острое зрение")] }, [
        strike("talons", "Когти", 5, 5, "1 slashing")
    ]),
    mob("hunter-shark", 382, "Акула-охотник", "large beast", 12, "6d10+12", null, [18, 13, 15, 1, 10, 4], { walk: 0, swim: 40 }, 12, "2", 2, { skills: { perception: 2 }, senses: { blindsight: 30 }, traits: [trait("blood-frenzy", "Кровавое безумие"), trait("water-breathing", "Подводное дыхание")] }, [
        strike("bite", "Укус", 6, 5, "2d8+4 piercing")
    ]),
    mob("hyena", 382, "Гиена", "medium beast", 11, "1d8+1", null, [11, 13, 12, 2, 12, 5], { walk: 50 }, 13, "0", 2, { skills: { perception: 3 }, mods: [pack], traits: [trait("pack-tactics", "Тактика стаи", { counted: true })] }, [
        strike("bite", "Укус", 2, 5, "1d6 piercing")
    ]),
    mob("jackal", 382, "Шакал", "small beast", 12, "1d6", null, [8, 15, 11, 3, 12, 6], { walk: 40 }, 13, "0", 2, { skills: { perception: 3 }, mods: [pack], traits: [trait("keen-hearing-and-smell", "Острый слух и нюх", { keen: true }), trait("pack-tactics", "Тактика стаи", { counted: true })] }, [
        strike("bite", "Укус", 1, 5, "1d4-1 piercing")
    ]),
    mob("killer-whale", 383, "Косатка", "huge beast", 12, "12d12+12", null, [19, 10, 13, 3, 12, 7], { walk: 0, swim: 60 }, 13, "3", 2, { skills: { perception: 3 }, senses: { blindsight: 120 }, traits: [trait("echolocation", "Эхолокация"), trait("hold-breath", "Задержка дыхания"), trait("keen-hearing", "Острый слух", { keen: true })] }, [
        strike("bite", "Укус", 6, 5, "5d6+4 piercing")
    ]),
    mob("lion", 383, "Лев", "large beast", 12, "4d10+4", null, [17, 15, 13, 3, 12, 8], { walk: 50 }, 13, "1", 2, { skills: { perception: 3, stealth: 6 }, mods: [pack], traits: [trait("keen-smell", "Острый нюх", { keen: true }), trait("pack-tactics", "Тактика стаи", { counted: true }), trait("pounce", "Прыжок"), trait("running-leap", "Прыжок с разбега")] }, [
        strike("bite", "Укус", 5, 5, "1d8+3 piercing"),
        strike("claw", "Коготь", 5, 5, "1d6+3 slashing")
    ]),
    mob("lizard", 383, "Ящерица", "tiny beast", 10, "1d4", null, [2, 11, 10, 1, 8, 3], { walk: 20, climb: 20 }, 9, "0", 2, { senses: { darkvision: 30 } }, [
        strike("bite", "Укус", 0, 5, "1 piercing")
    ]),
    mob("mammoth", 384, "Мамонт", "huge beast", 13, "11d12+55", null, [24, 9, 21, 3, 11, 6], { walk: 40 }, 10, "6", 3, { traits: [trait("trampling-charge", "Затаптывающий натиск")] }, [
        strike("gore", "Удар бивнями", 10, 10, "4d8+7 piercing"),
        { id: "stomp", name: "Топот", cost: [act], target: one(5, { only: { condition: ["prone"] } }), check: { kind: "attack", mode: "melee", bonus: { fixed: 10 } }, outcome: { hit: [hurt("4d10+7 bludgeoning")] } }
    ]),
    mob("mastiff", 384, "Мастиф", "medium beast", 12, "1d8+1", null, [13, 14, 12, 3, 12, 7], { walk: 40 }, 13, "1/8", 2, { skills: { perception: 3 }, traits: [trait("keen-hearing-and-smell", "Острый слух и нюх", { keen: true })] }, [
        strike("bite", "Укус", 3, 5, "1d6+1 piercing", [save("str", 11, [state("prone", hold)])])
    ]),
    mob("mule", 384, "Мул", "medium beast", 10, "2d8+2", null, [14, 10, 13, 2, 10, 5], { walk: 40 }, 10, "1/8", 2, { traits: [trait("beast-of-burden", "Вьючное животное"), trait("sure-footed", "Устойчивость")] }, [
        strike("hooves", "Копыта", 2, 5, "1d4+2 bludgeoning")
    ]),
    mob("octopus", 384, "Осьминог", "small beast", 12, "1d6", null, [4, 15, 11, 3, 10, 4], { walk: 5, swim: 30 }, 12, "0", 2, { skills: { perception: 2, stealth: 4 }, senses: { darkvision: 30 }, traits: [trait("hold-breath", "Задержка дыхания"), trait("underwater-camouflage", "Подводная маскировка"), trait("water-breathing", "Подводное дыхание")] }, [
        strike("tentacles", "Щупальца", 4, 5, "1 bludgeoning", [state("grappled", hold, { escape: escape(10) })]),
        { id: "ink-cloud", name: "Чернильное облако", cost: [act, { perDay: 1 }], target: self, outcome: {}, manual: byMaster }
    ]),
    mob("owl", 385, "Сова", "tiny beast", 11, "1d4-1", null, [3, 13, 8, 2, 12, 7], { walk: 5, fly: 60 }, 13, "0", 2, { skills: { perception: 3, stealth: 3 }, senses: { darkvision: 120 }, traits: [trait("flyby", "Пролёт", { flyby: true }), trait("keen-hearing-and-sight", "Острый слух и зрение", { keen: true })] }, [
        strike("talons", "Когти", 3, 5, "1 slashing")
    ]),
    mob("panther", 385, "Пантера", "medium beast", 12, "3d8", null, [14, 15, 10, 3, 14, 7], { walk: 50, climb: 40 }, 14, "1/4", 2, { skills: { perception: 4, stealth: 6 }, traits: [trait("keen-smell", "Острый нюх", { keen: true }), trait("pounce", "Прыжок")] }, [
        strike("bite", "Укус", 4, 5, "1d6+2 piercing"),
        strike("claw", "Коготь", 4, 5, "1d4+2 slashing")
    ]),
    mob("phase-spider", 385, "Фазовый паук", "large monstrosity", 13, "5d10+5", null, [15, 15, 12, 6, 10, 6], { walk: 30, climb: 30 }, 10, "3", 2, { skills: { stealth: 6 }, senses: { darkvision: 60 }, traits: [trait("ethereal-jaunt", "Эфирный прыжок"), trait("spider-climb", "Паучье лазание"), trait("web-walker", "Хождение по паутине")] }, [
        strike("bite", "Укус", 4, 5, "1d10+2 piercing", [save("con", 11, [hurt("4d8 poison"), ask("Если яд опустил цель до 0 хитов: она стабильна, но на 1 час отравлена и парализована, даже если вылечена")], true)])
    ]),
    mob("poisonous-snake", 386, "Ядовитая змея", "tiny beast", 13, "1d4", null, [2, 16, 11, 1, 10, 3], { walk: 30, swim: 30 }, 10, "1/8", 2, { senses: { blindsight: 10 } }, [
        strike("bite", "Укус", 5, 5, "1 piercing", [save("con", 10, [hurt("2d4 poison")], true)])
    ]),
    mob("polar-bear", 386, "Белый медведь", "large beast", 12, "5d10+15", null, [20, 10, 16, 2, 13, 7], { walk: 40, swim: 30 }, 13, "2", 2, { skills: { perception: 3 }, traits: [trait("keen-smell", "Острый нюх", { keen: true })] }, [
        strike("bite", "Укус", 7, 5, "1d8+5 piercing"),
        strike("claws", "Когти", 7, 5, "2d6+5 slashing")
    ], "bite 1, claws 1"),
    mob("pony", 386, "Пони", "medium beast", 10, "2d8+2", null, [15, 10, 13, 2, 11, 7], { walk: 40 }, 10, "1/8", 2, {}, [
        strike("hooves", "Копыта", 4, 5, "2d4+2 bludgeoning")
    ]),
    mob("quipper", 387, "Хищная рыба", "tiny beast", 13, "1d4-1", null, [2, 16, 9, 1, 7, 2], { walk: 0, swim: 40 }, 8, "0", 2, { senses: { darkvision: 60 }, traits: [trait("blood-frenzy", "Кровавое безумие"), trait("water-breathing", "Подводное дыхание")] }, [
        strike("bite", "Укус", 5, 5, "1 piercing")
    ]),
    mob("rat", 387, "Крыса", "tiny beast", 10, "1d4-1", null, [2, 11, 9, 2, 10, 4], { walk: 20 }, 10, "0", 2, { senses: { darkvision: 30 }, traits: [trait("keen-smell", "Острый нюх", { keen: true })] }, [
        strike("bite", "Укус", 0, 5, "1 piercing")
    ]),
    mob("raven", 387, "Ворон", "tiny beast", 12, "1d4-1", null, [2, 14, 8, 2, 12, 6], { walk: 10, fly: 50 }, 13, "0", 2, { skills: { perception: 3 }, traits: [trait("mimicry", "Мимикрия")] }, [
        strike("beak", "Клюв", 4, 5, "1 piercing")
    ]),
    mob("reef-shark", 387, "Рифовая акула", "medium beast", 12, "4d8+4", null, [14, 13, 13, 1, 10, 4], { walk: 0, swim: 40 }, 12, "1/2", 2, { skills: { perception: 2 }, senses: { blindsight: 30 }, mods: [pack], traits: [trait("pack-tactics", "Тактика стаи", { counted: true }), trait("water-breathing", "Подводное дыхание")] }, [
        strike("bite", "Укус", 4, 5, "1d8+2 piercing")
    ]),
    mob("rhinoceros", 388, "Носорог", "large beast", 11, "6d10+12", null, [21, 8, 15, 2, 12, 6], { walk: 40 }, 11, "2", 2, { traits: [trait("charge", "Натиск")] }, [
        strike("gore", "Удар рогами", 7, 5, "2d8+5 bludgeoning")
    ]),
    mob("riding-horse", 388, "Верховая лошадь", "large beast", 10, "2d10+2", null, [16, 10, 12, 2, 11, 7], { walk: 60 }, 10, "1/4", 2, {}, [
        strike("hooves", "Копыта", 5, 5, "2d4+3 bludgeoning")
    ]),
    mob("saber-toothed-tiger", 388, "Саблезубый тигр", "large beast", 12, "7d10+14", null, [18, 14, 15, 3, 12, 8], { walk: 40 }, 13, "2", 2, { skills: { perception: 3, stealth: 6 }, traits: [trait("keen-smell", "Острый нюх", { keen: true }), trait("pounce", "Прыжок")] }, [
        strike("bite", "Укус", 6, 5, "1d10+5 piercing"),
        strike("claw", "Коготь", 6, 5, "2d6+5 slashing")
    ]),
    mob("scorpion", 388, "Скорпион", "tiny beast", 11, "1d4-1", null, [2, 11, 8, 1, 8, 2], { walk: 10 }, 9, "0", 2, { senses: { blindsight: 10 } }, [
        strike("sting", "Жало", 2, 5, "1 piercing", [save("con", 9, [hurt("1d8 poison")], true)])
    ]),
    mob("sea-horse", 389, "Морской конёк", "tiny beast", 11, "1d4-1", null, [1, 12, 8, 1, 10, 2], { walk: 0, swim: 20 }, 10, "0", 2, { traits: [trait("water-breathing", "Подводное дыхание")] }, []),
    mob("spider", 389, "Паук", "tiny beast", 12, "1d4-1", null, [2, 14, 8, 1, 10, 2], { walk: 20, climb: 20 }, 10, "0", 2, { skills: { stealth: 4 }, senses: { darkvision: 30 }, traits: [trait("spider-climb", "Паучье лазание"), trait("web-sense", "Чувство паутины"), trait("web-walker", "Хождение по паутине")] }, [
        strike("bite", "Укус", 4, 5, "1 piercing", [save("con", 9, [hurt("1d4 poison")])])
    ]),
    mob("swarm-of-bats", 389, "Стая летучих мышей", "medium beast", 12, "5d8", null, [5, 15, 10, 2, 12, 4], { walk: 0, fly: 30 }, 11, "1/4", 2, { senses: { blindsight: 60 }, mods: [{ damage: ["bludgeoning", "piercing", "slashing"], how: "resist" }, { conditionImmune: ["charmed", "frightened", "grappled", "paralyzed", "petrified", "prone", "restrained", "stunned"] }], traits: [trait("echolocation", "Эхолокация"), trait("keen-hearing", "Острый слух", { keen: true }), trait("swarm", "Рой", { shares: true })] }, [
        strike("bites", "Укусы", 4, 0, "2d4 piercing"),
        strike("bites:half", "Укусы (половина стаи)", 4, 0, "1d4 piercing")
    ]),
    mob("swarm-of-insects", 389, "Рой насекомых", "medium beast", 12, "5d8", null, [3, 13, 10, 1, 7, 1], { walk: 20, climb: 20 }, 8, "1/2", 2, { senses: { blindsight: 10 }, mods: [{ damage: ["bludgeoning", "piercing", "slashing"], how: "resist" }, { conditionImmune: ["charmed", "frightened", "grappled", "paralyzed", "petrified", "prone", "restrained", "stunned"] }], traits: [trait("swarm", "Рой", { shares: true })] }, [
        strike("bites", "Укусы", 3, 0, "4d4 piercing"),
        strike("bites:half", "Укусы (половина стаи)", 3, 0, "2d4 piercing")
    ]),
    mob("swarm-of-poisonous-snakes", 390, "Клубок ядовитых змей", "medium beast", 14, "8d8", null, [8, 18, 11, 1, 10, 3], { walk: 30, swim: 30 }, 10, "2", 2, { senses: { blindsight: 10 }, mods: [{ damage: ["bludgeoning", "piercing", "slashing"], how: "resist" }, { conditionImmune: ["charmed", "frightened", "grappled", "paralyzed", "petrified", "prone", "restrained", "stunned"] }], traits: [trait("swarm", "Рой", { shares: true })] }, [
        strike("bites", "Укусы", 6, 0, "2d6 piercing", [save("con", 10, [hurt("4d6 poison")], true)]),
        strike("bites:half", "Укусы (половина стаи)", 6, 0, "1d6 piercing", [save("con", 10, [hurt("4d6 poison")], true)])
    ]),
    mob("swarm-of-quippers", 390, "Косяк хищных рыб", "medium beast", 13, "8d8-8", null, [13, 16, 9, 1, 7, 2], { walk: 0, swim: 40 }, 8, "1", 2, { senses: { darkvision: 60 }, mods: [{ damage: ["bludgeoning", "piercing", "slashing"], how: "resist" }, { conditionImmune: ["charmed", "frightened", "grappled", "paralyzed", "petrified", "prone", "restrained", "stunned"] }], traits: [trait("blood-frenzy", "Кровавое безумие"), trait("swarm", "Рой", { shares: true }), trait("water-breathing", "Подводное дыхание")] }, [
        strike("bites", "Укусы", 5, 0, "4d6 piercing"),
        strike("bites:half", "Укусы (половина стаи)", 5, 0, "2d6 piercing")
    ]),
    mob("swarm-of-rats", 390, "Стая крыс", "medium beast", 10, "7d8-7", null, [9, 11, 9, 2, 10, 3], { walk: 30 }, 10, "1/4", 2, { senses: { darkvision: 30 }, mods: [{ damage: ["bludgeoning", "piercing", "slashing"], how: "resist" }, { conditionImmune: ["charmed", "frightened", "grappled", "paralyzed", "petrified", "prone", "restrained", "stunned"] }], traits: [trait("keen-smell", "Острый нюх", { keen: true }), trait("swarm", "Рой", { shares: true })] }, [
        strike("bites", "Укусы", 2, 0, "2d6 piercing"),
        strike("bites:half", "Укусы (половина стаи)", 2, 0, "1d6 piercing")
    ]),
    mob("swarm-of-ravens", 391, "Стая воронов", "medium beast", 12, "7d8-7", null, [6, 14, 8, 3, 12, 6], { walk: 10, fly: 50 }, 15, "1/4", 2, { skills: { perception: 5 }, mods: [{ damage: ["bludgeoning", "piercing", "slashing"], how: "resist" }, { conditionImmune: ["charmed", "frightened", "grappled", "paralyzed", "petrified", "prone", "restrained", "stunned"] }], traits: [trait("swarm", "Рой", { shares: true })] }, [
        strike("beaks", "Клювы", 4, 5, "2d6 piercing"),
        strike("beaks:half", "Клювы (половина стаи)", 4, 5, "1d6 piercing")
    ]),
    mob("tiger", 391, "Тигр", "large beast", 12, "5d10+10", null, [17, 15, 14, 3, 12, 8], { walk: 40 }, 13, "1", 2, { skills: { perception: 3, stealth: 6 }, senses: { darkvision: 60 }, traits: [trait("keen-smell", "Острый нюх", { keen: true }), trait("pounce", "Прыжок")] }, [
        strike("bite", "Укус", 5, 5, "1d10+3 piercing"),
        strike("claw", "Коготь", 5, 5, "1d8+3 slashing")
    ]),
    mob("vulture", 392, "Гриф", "medium beast", 10, "1d8+1", null, [7, 10, 13, 2, 12, 4], { walk: 10, fly: 50 }, 13, "0", 2, { skills: { perception: 3 }, mods: [pack], traits: [trait("keen-sight-and-smell", "Острое зрение и нюх", { keen: true }), trait("pack-tactics", "Тактика стаи", { counted: true })] }, [
        strike("beak", "Клюв", 2, 5, "1d4 piercing")
    ]),
    mob("warhorse", 392, "Боевой конь", "large beast", 11, "3d10+3", null, [18, 12, 13, 2, 12, 7], { walk: 60 }, 11, "1/2", 2, { traits: [trait("trampling-charge", "Затаптывающий натиск")] }, [
        strike("hooves", "Копыта", 6, 5, "2d6+4 bludgeoning")
    ]),
    mob("weasel", 392, "Ласка", "tiny beast", 13, "1d4-1", null, [3, 16, 8, 2, 12, 3], { walk: 30 }, 13, "0", 2, { skills: { perception: 3, stealth: 5 }, traits: [trait("keen-hearing-and-smell", "Острый слух и нюх", { keen: true })] }, [
        strike("bite", "Укус", 5, 5, "1 piercing")
    ]),
    mob("winter-wolf", 392, "Зимний волк", "large monstrosity", 13, "10d10+20", null, [18, 13, 14, 7, 12, 8], { walk: 50 }, 15, "3", 2, { skills: { perception: 5, stealth: 3 }, mods: [pack, { damage: ["cold"], how: "immune" }], languages: "Общий, Великаний, язык зимних волков", traits: [trait("keen-hearing-and-smell", "Острый слух и нюх", { keen: true }), trait("pack-tactics", "Тактика стаи", { counted: true }), trait("snow-camouflage", "Снежная маскировка")] }, [
        strike("bite", "Укус", 6, 5, "2d6+4 piercing", [save("str", 14, [state("prone", hold)])]),
        { id: "cold-breath", name: "Морозное дыхание", cost: [act, { recharge: 5 }], target: area("cone", 15), check: saves("dex", 12, true), outcome: { fail: [hurt("4d8 cold")] } }
    ]),
    mob("wolf", 393, "Волк", "medium beast", 13, "2d8+2", null, [12, 15, 12, 3, 12, 6], { walk: 40 }, 13, "1/4", 2, { skills: { perception: 3, stealth: 4 }, mods: [pack], traits: [trait("keen-hearing-and-smell", "Острый слух и нюх", { keen: true }), trait("pack-tactics", "Тактика стаи", { counted: true })] }, [
        strike("bite", "Укус", 4, 5, "2d4+2 piercing", [save("str", 11, [state("prone", hold)])])
    ]),
    mob("worg", 393, "Ворг", "large monstrosity", 13, "4d10+4", null, [16, 13, 13, 7, 11, 8], { walk: 50 }, 14, "1/2", 2, { skills: { perception: 4 }, senses: { darkvision: 60 }, languages: "Гоблинский, язык воргов", traits: [trait("keen-hearing-and-smell", "Острый слух и нюх", { keen: true })] }, [
        strike("bite", "Укус", 5, 5, "2d6+3 piercing", [save("str", 13, [state("prone", hold)])])
    ]),
    mob("acolyte", 395, "Послушник", "medium humanoid", 10, "2d8", null, [10, 10, 10, 10, 14, 11], { walk: 30 }, 12, "1/4", 2, { skills: { medicine: 4, religion: 2 }, slots: [3], languages: "один любой язык (обычно Общий)", magic: { ability: "wis", dc: 12, attack: 4 }, traits: [trait("spellcasting", "Использование заклинаний", { counted: true })] }, [
        strike("club", "Дубинка", 2, 5, "1d4 bludgeoning"),
        cast("light", { dc: 12, attack: 4, mod: 2, level: 1 }),
        cast("sacred-flame", { dc: 12, attack: 4, mod: 2, level: 1 }),
        cast("thaumaturgy", { dc: 12, attack: 4, mod: 2, level: 1 }),
        cast("bless", { dc: 12, attack: 4, mod: 2, level: 1 }),
        cast("cure-wounds", { dc: 12, attack: 4, mod: 2, level: 1 }),
        cast("sanctuary", { dc: 12, attack: 4, mod: 2, level: 1 })
    ]),
    mob("archmage", 395, "Архимаг", "medium humanoid", 12, "18d8+18", null, [10, 14, 12, 20, 15, 16], { walk: 30 }, 12, "12", 4, { saves: { int: 9, wis: 6 }, skills: { arcana: 13, history: 13 }, slots: [4, 3, 3, 3, 3, 1, 1, 1, 1], languages: "шесть любых языков", wards: [{ how: "resist", damage: "all", from: "spells" }, { how: "resist", damage: ["bludgeoning", "piercing", "slashing"], from: "nonmagical", ask: "Проверьте действие «Каменной кожи»." }], magic: { ability: "int", dc: 17, attack: 9 }, traits: [trait("magic-resistance", "Сопротивление магии", { saves: "magic" }), trait("spellcasting", "Использование заклинаний", { counted: true })] }, [
        strike("dagger", "Кинжал", 6, 5, "1d4+2 piercing"),
        shot("dagger:thrown", "Кинжал", 6, [20, 60], "1d4+2 piercing"),
        cast("disguise-self", { dc: 17, attack: 9, mod: 5, level: 18 }, "will"),
        cast("invisibility", { dc: 17, attack: 9, mod: 5, level: 18 }, "will"),
        cast("fire-bolt", { dc: 17, attack: 9, mod: 5, level: 18 }),
        cast("light", { dc: 17, attack: 9, mod: 5, level: 18 }),
        cast("mage-hand", { dc: 17, attack: 9, mod: 5, level: 18 }),
        cast("prestidigitation", { dc: 17, attack: 9, mod: 5, level: 18 }),
        cast("shocking-grasp", { dc: 17, attack: 9, mod: 5, level: 18 }),
        cast("detect-magic", { dc: 17, attack: 9, mod: 5, level: 18 }),
        cast("identify", { dc: 17, attack: 9, mod: 5, level: 18 }),
        cast("mage-armor", { dc: 17, attack: 9, mod: 5, level: 18 }),
        cast("magic-missile", { dc: 17, attack: 9, mod: 5, level: 18 }),
        cast("detect-thoughts", { dc: 17, attack: 9, mod: 5, level: 18 }),
        cast("mirror-image", { dc: 17, attack: 9, mod: 5, level: 18 }),
        cast("misty-step", { dc: 17, attack: 9, mod: 5, level: 18 }),
        cast("counterspell", { dc: 17, attack: 9, mod: 5, level: 18 }),
        cast("fly", { dc: 17, attack: 9, mod: 5, level: 18 }),
        cast("lightning-bolt", { dc: 17, attack: 9, mod: 5, level: 18 }),
        cast("banishment", { dc: 17, attack: 9, mod: 5, level: 18 }),
        cast("fire-shield", { dc: 17, attack: 9, mod: 5, level: 18 }),
        cast("stoneskin", { dc: 17, attack: 9, mod: 5, level: 18 }),
        cast("cone-of-cold", { dc: 17, attack: 9, mod: 5, level: 18 }),
        cast("scrying", { dc: 17, attack: 9, mod: 5, level: 18 }),
        cast("wall-of-force", { dc: 17, attack: 9, mod: 5, level: 18 }),
        cast("globe-of-invulnerability", { dc: 17, attack: 9, mod: 5, level: 18 }),
        cast("teleport", { dc: 17, attack: 9, mod: 5, level: 18 }),
        cast("mind-blank", { dc: 17, attack: 9, mod: 5, level: 18 }),
        cast("time-stop", { dc: 17, attack: 9, mod: 5, level: 18 })
    ]),
    mob("assassin", 396, "Ассасин", "medium humanoid", 15, "12d8+24", null, [11, 16, 14, 13, 11, 10], { walk: 30 }, 13, "8", 3, { saves: { dex: 6, int: 4 }, skills: { acrobatics: 6, deception: 3, perception: 3, stealth: 9 }, mods: [{ damage: ["poison"], how: "resist" }], languages: "Воровской жаргон и ещё два любых языка", traits: [trait("assassinate", "Убийство"), trait("evasion", "Уклонение", { evasion: true }), trait("sneak-attack", "Скрытая атака")] }, [
        strike("shortsword", "Короткий меч", 6, 5, "1d6+3 piercing", [save("con", 15, [hurt("7d6 poison")], true)]),
        shot("light-crossbow", "Лёгкий арбалет", 6, [80, 320], "1d8+3 piercing", [save("con", 15, [hurt("7d6 poison")], true)])
    ], "shortsword 2"),
    mob("bandit", 396, "Бандит", "medium humanoid", 12, "2d8+2", null, [11, 12, 12, 10, 10, 10], { walk: 30 }, 10, "1/8", 2, { languages: "один любой язык (обычно Общий)" }, [
        strike("scimitar", "Скимитар", 3, 5, "1d6+1 slashing"),
        shot("light-crossbow", "Лёгкий арбалет", 3, 80, "1d8+1 piercing")
    ]),
    mob("bandit-captain", 397, "Капитан разбойников", "medium humanoid", 15, "10d8+20", null, [15, 16, 14, 14, 11, 14], { walk: 30 }, 10, "2", 2, { saves: { str: 4, dex: 5, wis: 2 }, skills: { athletics: 4, deception: 4 }, languages: "два любых языка" }, [
        strike("scimitar", "Скимитар", 5, 5, "1d6+3 slashing"),
        strike("dagger", "Кинжал", 5, 5, "1d4+3 piercing"),
        shot("dagger:thrown", "Кинжал", 5, [20, 60], "1d4+3 piercing"),
        { id: "parry", name: "Парирование", cost: reaction, target: self, outcome: { always: [{ kind: "apply", effect: { key: "parry", name: "Парирование", art: "spell:shield", mods: [{ stat: "ac", flat: 2 }], conditions: [], until: [{ uses: 1 }] } }] }, when: { kind: "event", trigger: "attackKnown", ask: true }, if: { hit: true, strike: { mode: "melee" }, attacker: "visible" } }
    ], "scimitar 2, dagger 1", "dagger:thrown 2"),
    mob("berserker", 397, "Берсерк", "medium humanoid", 13, "9d8+27", null, [16, 12, 17, 9, 11, 9], { walk: 30 }, 10, "2", 2, { languages: "один любой язык (обычно Общий)", traits: [trait("reckless", "Безрассудство")] }, [
        strike("greataxe", "Секира", 5, 5, "1d12+3 slashing")
    ]),
    mob("commoner", 398, "Обыватель", "medium humanoid", 10, "1d8", null, [10, 10, 10, 10, 10, 10], { walk: 30 }, 10, "0", 2, { languages: "один любой язык (обычно Общий)" }, [
        strike("club", "Дубинка", 2, 5, "1d4 bludgeoning")
    ]),
    mob("cultist", 398, "Культист", "medium humanoid", 12, "2d8", null, [11, 12, 10, 10, 11, 10], { walk: 30 }, 10, "1/8", 2, { skills: { deception: 2, religion: 2 }, languages: "один любой язык (обычно Общий)", traits: [trait("dark-devotion", "Тёмная преданность")] }, [
        strike("scimitar", "Скимитар", 3, 5, "1d6+1 slashing")
    ]),
    mob("cult-fanatic", 398, "Фанатик культа", "medium humanoid", 13, "6d8+6", null, [11, 14, 12, 10, 13, 14], { walk: 30 }, 11, "2", 2, { skills: { deception: 4, persuasion: 4, religion: 2 }, slots: [4, 3], languages: "один любой язык (обычно Общий)", magic: { ability: "wis", dc: 11, attack: 3 }, traits: [trait("dark-devotion", "Тёмная преданность"), trait("spellcasting", "Использование заклинаний", { counted: true })] }, [
        strike("dagger", "Кинжал", 4, 5, "1d4+2 piercing"),
        shot("dagger:thrown", "Кинжал", 4, [20, 60], "1d4+2 piercing"),
        cast("light", { dc: 11, attack: 3, mod: 1, level: 4 }),
        cast("sacred-flame", { dc: 11, attack: 3, mod: 1, level: 4 }),
        cast("thaumaturgy", { dc: 11, attack: 3, mod: 1, level: 4 }),
        cast("command", { dc: 11, attack: 3, mod: 1, level: 4 }),
        cast("inflict-wounds", { dc: 11, attack: 3, mod: 1, level: 4 }),
        cast("shield-of-faith", { dc: 11, attack: 3, mod: 1, level: 4 }),
        cast("hold-person", { dc: 11, attack: 3, mod: 1, level: 4 }),
        cast("spiritual-weapon", { dc: 11, attack: 3, mod: 1, level: 4 })
    ], "dagger 2"),
    mob("druid", 398, "Друид", "medium humanoid", 11, "5d8+5", null, [10, 12, 13, 12, 15, 11], { walk: 30 }, 14, "2", 2, { skills: { medicine: 4, nature: 3, perception: 4 }, slots: [4, 3], languages: "Друидический и ещё два любых языка", magic: { ability: "wis", dc: 12, attack: 4 }, traits: [trait("spellcasting", "Использование заклинаний", { counted: true })] }, [
        strike("quarterstaff", "Боевой посох", 2, 5, "1d6 bludgeoning"),
        strike("quarterstaff:shillelagh", "Боевой посох (с заклинанием «Дубинка»)", 4, 5, "1d8+2 bludgeoning"),
        cast("druidcraft", { dc: 12, attack: 4, mod: 2, level: 4 }),
        cast("produce-flame", { dc: 12, attack: 4, mod: 2, level: 4 }),
        cast("shillelagh", { dc: 12, attack: 4, mod: 2, level: 4 }),
        cast("entangle", { dc: 12, attack: 4, mod: 2, level: 4 }),
        cast("longstrider", { dc: 12, attack: 4, mod: 2, level: 4 }),
        cast("speak-with-animals", { dc: 12, attack: 4, mod: 2, level: 4 }),
        cast("thunderwave", { dc: 12, attack: 4, mod: 2, level: 4 }),
        cast("animal-messenger", { dc: 12, attack: 4, mod: 2, level: 4 }),
        cast("barkskin", { dc: 12, attack: 4, mod: 2, level: 4 })
    ]),
    mob("gladiator", 399, "Гладиатор", "medium humanoid", 16, "15d8+45", null, [18, 15, 16, 10, 12, 15], { walk: 30 }, 11, "5", 3, { saves: { str: 7, dex: 5, con: 6 }, skills: { athletics: 10, intimidation: 5 }, languages: "один любой язык (обычно Общий)", traits: [trait("brave", "Храбрость"), trait("brute", "Грубая сила", { counted: true })] }, [
        strike("spear", "Копьё", 7, 5, "2d6+4 piercing"),
        shot("spear:thrown", "Копьё", 7, [20, 60], "2d6+4 piercing"),
        strike("shield-bash", "Удар щитом", 7, 5, "2d4+4 bludgeoning", [save("str", 15, [state("prone", hold)])], { manual: { reason: "Последствие только для существа не больше Среднего размера. Решает мастер по описанию." } }),
        { id: "parry", name: "Парирование", cost: reaction, target: self, outcome: { always: [{ kind: "apply", effect: { key: "parry", name: "Парирование", art: "spell:shield", mods: [{ stat: "ac", flat: 3 }], conditions: [], until: [{ uses: 1 }] } }] }, when: { kind: "event", trigger: "attackKnown", ask: true }, if: { hit: true, strike: { mode: "melee" }, attacker: "visible" } }
    ], "spear 3", "spear 2, shield-bash 1", "spear 1, shield-bash 2", "shield-bash 3", "spear:thrown 2"),
    mob("guard", 399, "Стражник", "medium humanoid", 16, "2d8+2", null, [13, 12, 12, 10, 11, 10], { walk: 30 }, 12, "1/8", 2, { skills: { perception: 2 }, languages: "один любой язык (обычно Общий)" }, [
        strike("spear", "Копьё", 3, 5, "1d6+1 piercing"),
        shot("spear:thrown", "Копьё", 3, [20, 60], "1d6+1 piercing")
    ]),
    mob("knight", 400, "Рыцарь", "medium humanoid", 18, "8d8+16", null, [16, 11, 14, 11, 11, 15], { walk: 30 }, 10, "3", 2, { saves: { con: 4, wis: 2 }, languages: "один любой язык (обычно Общий)", traits: [trait("brave", "Храбрость")] }, [
        strike("greatsword", "Двуручный меч", 5, 5, "2d6+3 slashing"),
        shot("heavy-crossbow", "Тяжёлый арбалет", 2, [100, 400], "1d10 piercing"),
        { id: "leadership", name: "Лидерство", cost: [act, { perDay: 1 }], target: self, outcome: {}, manual: byMaster },
        { id: "parry", name: "Парирование", cost: reaction, target: self, outcome: { always: [{ kind: "apply", effect: { key: "parry", name: "Парирование", art: "spell:shield", mods: [{ stat: "ac", flat: 2 }], conditions: [], until: [{ uses: 1 }] } }] }, when: { kind: "event", trigger: "attackKnown", ask: true }, if: { hit: true, strike: { mode: "melee" }, attacker: "visible" } }
    ], "greatsword 2"),
    mob("mage", 400, "Маг", "medium humanoid", 12, "9d8", null, [9, 14, 11, 17, 12, 11], { walk: 30 }, 11, "6", 3, { saves: { int: 6, wis: 4 }, skills: { arcana: 6, history: 6 }, slots: [4, 3, 3, 3, 1], languages: "четыре любых языка", magic: { ability: "int", dc: 14, attack: 6 }, traits: [trait("spellcasting", "Использование заклинаний", { counted: true })] }, [
        strike("dagger", "Кинжал", 5, 5, "1d4+2 piercing"),
        shot("dagger:thrown", "Кинжал", 5, [20, 60], "1d4+2 piercing"),
        cast("fire-bolt", { dc: 14, attack: 6, mod: 3, level: 9 }),
        cast("light", { dc: 14, attack: 6, mod: 3, level: 9 }),
        cast("mage-hand", { dc: 14, attack: 6, mod: 3, level: 9 }),
        cast("prestidigitation", { dc: 14, attack: 6, mod: 3, level: 9 }),
        cast("detect-magic", { dc: 14, attack: 6, mod: 3, level: 9 }),
        cast("mage-armor", { dc: 14, attack: 6, mod: 3, level: 9 }),
        cast("magic-missile", { dc: 14, attack: 6, mod: 3, level: 9 }),
        cast("shield", { dc: 14, attack: 6, mod: 3, level: 9 }),
        cast("misty-step", { dc: 14, attack: 6, mod: 3, level: 9 }),
        cast("suggestion", { dc: 14, attack: 6, mod: 3, level: 9 }),
        cast("counterspell", { dc: 14, attack: 6, mod: 3, level: 9 }),
        cast("fireball", { dc: 14, attack: 6, mod: 3, level: 9 }),
        cast("fly", { dc: 14, attack: 6, mod: 3, level: 9 }),
        cast("greater-invisibility", { dc: 14, attack: 6, mod: 3, level: 9 }),
        cast("ice-storm", { dc: 14, attack: 6, mod: 3, level: 9 }),
        cast("cone-of-cold", { dc: 14, attack: 6, mod: 3, level: 9 })
    ]),
    mob("noble", 401, "Дворянин", "medium humanoid", 15, "2d8", null, [11, 12, 11, 12, 14, 16], { walk: 30 }, 12, "1/8", 2, { skills: { deception: 5, insight: 4, persuasion: 5 }, languages: "два любых языка" }, [
        strike("rapier", "Рапира", 3, 5, "1d8+1 piercing"),
        { id: "parry", name: "Парирование", cost: reaction, target: self, outcome: { always: [{ kind: "apply", effect: { key: "parry", name: "Парирование", art: "spell:shield", mods: [{ stat: "ac", flat: 2 }], conditions: [], until: [{ uses: 1 }] } }] }, when: { kind: "event", trigger: "attackKnown", ask: true }, if: { hit: true, strike: { mode: "melee" }, attacker: "visible" } }
    ]),
    mob("priest", 401, "Священник", "medium humanoid", 13, "5d8+5", null, [10, 10, 12, 13, 16, 13], { walk: 25 }, 13, "2", 2, { skills: { medicine: 7, persuasion: 3, religion: 4 }, slots: [4, 3, 2], languages: "два любых языка", magic: { ability: "wis", dc: 13, attack: 5 }, traits: [trait("divine-eminence", "Божественное превосходство"), trait("spellcasting", "Использование заклинаний", { counted: true })] }, [
        strike("mace", "Булава", 2, 5, "1d6 bludgeoning"),
        cast("light", { dc: 13, attack: 5, mod: 3, level: 5 }),
        cast("sacred-flame", { dc: 13, attack: 5, mod: 3, level: 5 }),
        cast("thaumaturgy", { dc: 13, attack: 5, mod: 3, level: 5 }),
        cast("cure-wounds", { dc: 13, attack: 5, mod: 3, level: 5 }),
        cast("guiding-bolt", { dc: 13, attack: 5, mod: 3, level: 5 }),
        cast("sanctuary", { dc: 13, attack: 5, mod: 3, level: 5 }),
        cast("lesser-restoration", { dc: 13, attack: 5, mod: 3, level: 5 }),
        cast("spiritual-weapon", { dc: 13, attack: 5, mod: 3, level: 5 }),
        cast("dispel-magic", { dc: 13, attack: 5, mod: 3, level: 5 }),
        cast("spirit-guardians", { dc: 13, attack: 5, mod: 3, level: 5 })
    ]),
    mob("scout", 401, "Разведчик", "medium humanoid", 13, "3d8+3", null, [11, 14, 12, 11, 13, 11], { walk: 30 }, 15, "1/2", 2, { skills: { nature: 4, perception: 5, stealth: 6, survival: 5 }, languages: "один любой язык (обычно Общий)", traits: [trait("keen-hearing-and-sight", "Острый слух и зрение", { keen: true })] }, [
        strike("shortsword", "Короткий меч", 4, 5, "1d6+2 piercing"),
        shot("longbow", "Длинный лук", 4, [150, 600], "1d8+2 piercing")
    ], "shortsword 2", "longbow 2"),
    mob("spy", 402, "Шпион", "medium humanoid", 12, "6d8", null, [10, 15, 10, 12, 14, 16], { walk: 30 }, 16, "1", 2, { skills: { deception: 5, insight: 4, investigation: 5, perception: 6, persuasion: 5, "sleight-of-hand": 4, stealth: 4 }, languages: "два любых языка", traits: [trait("cunning-action", "Хитрое действие", { acts: ["cunning-action:dash", "cunning-action:disengage"], partly: true }), trait("sneak-attack", "Скрытая атака")] }, [
        strike("shortsword", "Короткий меч", 4, 5, "1d6+2 piercing"),
        shot("hand-crossbow", "Ручной арбалет", 4, [30, 120], "1d6+2 piercing"),
        { id: "cunning-action:dash", name: "Хитрое действие: Рывок", cost: [{ economy: "bonus" }], target: self, outcome: { always: [{ kind: "use", mechanic: "base:dash" }] }, art: "feature:base:dash" },
        { id: "cunning-action:disengage", name: "Хитрое действие: Отход", cost: [{ economy: "bonus" }], target: self, outcome: { always: [{ kind: "use", mechanic: "base:disengage" }] }, art: "feature:base:disengage" }
    ], "shortsword 2"),
    mob("thug", 402, "Громила", "medium humanoid", 11, "5d8+10", null, [15, 11, 14, 10, 10, 11], { walk: 30 }, 10, "1/2", 2, { skills: { intimidation: 2 }, mods: [pack], languages: "один любой язык (обычно Общий)", traits: [trait("pack-tactics", "Тактика стаи", { counted: true })] }, [
        strike("mace", "Булава", 4, 5, "1d6+2 bludgeoning"),
        shot("heavy-crossbow", "Тяжёлый арбалет", 2, [100, 400], "1d10 piercing")
    ], "mace 2"),
    mob("tribal-warrior", 402, "Воин племени", "medium humanoid", 12, "2d8+2", null, [13, 11, 12, 8, 11, 8], { walk: 30 }, 10, "1/8", 2, { mods: [pack], languages: "один любой язык", traits: [trait("pack-tactics", "Тактика стаи", { counted: true })] }, [
        strike("spear", "Копьё", 3, 5, "1d6+1 piercing"),
        shot("spear:thrown", "Копьё", 3, [20, 60], "1d6+1 piercing")
    ]),
    mob("veteran", 403, "Ветеран", "medium humanoid", 17, "9d8+18", null, [16, 13, 14, 10, 11, 10], { walk: 30 }, 12, "3", 2, { skills: { athletics: 5, perception: 2 }, languages: "один любой язык (обычно Общий)" }, [
        strike("longsword", "Длинный меч", 5, 5, "1d8+3 slashing"),
        strike("shortsword", "Короткий меч", 5, 5, "1d6+3 piercing"),
        shot("heavy-crossbow", "Тяжёлый арбалет", 3, [100, 400], "1d10+1 piercing")
    ], "longsword 2, shortsword 1"),
];
/** Ключ — номер существа в SRD: "hell-hound". */
export const creatures = Object.fromEntries(list.map(c => [c.id, c]));
export const creature = (id) => Object.hasOwn(creatures, id) ? creatures[id] : undefined;
