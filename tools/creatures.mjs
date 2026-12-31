// Переводит существ SRD 5.1 в записи Creature: src/data/creatures.ts.
//   node tools/creatures.mjs           записать файл. Перед этим и после этого — npm run build: числа и проверка берутся из dist
//   node tools/creatures.mjs --check   сверить собранное с блоками книги. Код 1 — есть расхождения
//   node tools/creatures.mjs --list    что осталось мастеру и какие получились мультиатаки
// Рядом нужен dnd-sheet. Состав действий и заклинаний берётся из sources/srd листа, числа и тексты — из src/data/creatureCards.ts:
// они сняты с самого SRD, а в источнике листа есть ошибки (список в --check). Чего разбор не понял до последнего слова, на том
// он останавливается: фразу надо либо выразить в special, либо отдать мастеру.
import fs from "node:fs";
import { isDeepStrictEqual } from "node:util";
import { creatureSpell, spellAct as spellRecord } from "../dist/mob-spells.js";
import { condition, basicNames } from "../dist/mob-words.js";
import { blockOf } from "./srd/block.mjs";

const near = path => new URL("../../" + path, import.meta.url), json = path => JSON.parse(fs.readFileSync(near(path), "utf8"));
const source = new Map(json("dnd-sheet/sources/srd/en/5e-SRD-Monsters.json").map(v => [v.index, v])), spellbook = new Map(json("dnd-sheet/sources/srd/en/5e-SRD-Spells.json").map(v => [v.index, v]));
// Перевёртыши лежат в источнике листа по обликам: собираем одну запись. Числа берёт первый облик, действия — все.
for (const [id, looks] of [["werebear", ["human", "bear", "hybrid"]], ["wereboar", ["human", "boar", "hybrid"]], ["wererat", ["human", "rat", "hybrid"]], ["weretiger", ["human", "tiger", "hybrid"]], ["werewolf", ["human", "wolf", "hybrid"]], ["vampire", ["vampire", "bat", "mist"]]]) {
  const list = looks.map(look => source.get(`${id}-${look}`)), all = key => [...new Map(list.flatMap(v => v[key] ?? []).map(v => [v.name, v])).values()];
  source.set(id, { ...list[0], index: id, actions: all("actions"), special_abilities: all("special_abilities") });
}
const { creatureCards: russianCards } = await import("../dist/data/creatureCards.js"), monsters = Object.entries(russianCards).map(([id, card]) => blockOf(id, card));

// ── Мелочи ──
const abilities = ["str", "dex", "con", "int", "wis", "cha"], abilityOf = word => abilities.find(a => word.toLowerCase().startsWith(a));
const damageTypes = "acid|bludgeoning|cold|fire|force|lightning|necrotic|piercing|poison|psychic|radiant|slashing|thunder";
const states = "blinded|charmed|frightened|paralyzed|petrified|poisoned|restrained|stunned|unconscious";
const slug = text => text.toLowerCase().replace(/['’]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const clean = text => text.replace(/[−–—]/g, "-").replace(/[’‘]/g, "'").replace(/(\d) ?ft\b\.?/g, "$1 feet").replace(/\s+/g, " ").trim();
const dice = text => { const [, n, d, sign, plus] = text.replace(/\s/g, "").match(/^(\d+)d(\d+)(?:([+-])(\d+))?$/) ?? []; if (!n) throw new Error("Не кости: " + text); return { n: +n, d: +d, ...(plus ? { plus: (sign === "-" ? -1 : 1) * plus } : {}) }; };
const amount = (average, text) => text ? dice(text) : { fixed: +average };
const range = (text, from, to) => { const lines = text.split("\n"), a = lines.findIndex(l => from.test(l)), b = lines.findIndex((l, i) => i > a && to.test(l)); return a < 0 ? [a, a] : [a + 1, b < 0 ? lines.length : b]; };

// ── Части записей. Те же сокращения стоят в начале готового файла ──
const act = { economy: "action" }, hold = [{ manual: true }], min = minutes => [{ minutes }], sourceTurn = [{ edge: { of: "source", at: "turnEnd" }, skip: 1 }], endOfTurn = { of: "target", at: "turnEnd" }, startOfTurn = { of: "target", at: "turnStart" }, startOfSource = { of: "source", at: "turnStart" };
const part = (text, type) => ({ dice: /^\d+$/.test(text) ? { fixed: +text } : dice(text), type });
const hurt = (...parts) => ({ kind: "damage", parts: parts.map(p => { const [d, type] = p.split(" "); return part(d, type); }) });
const saveCheck = (ability, dc, half) => ({ kind: "save", ability, dc: { fixed: dc }, ...(half ? { half: true } : {}) });
const save = (ability, dc, fail, half, success) => ({ kind: "check", check: saveCheck(ability, dc, half), outcome: { fail, ...(success ? { success } : {}) } });
const again = (ability, dc, at = endOfTurn) => ({ at, check: saveCheck(ability, dc) });
const state = (conditions, until, more = {}) => { const list = [conditions].flat(); return { kind: "apply", effect: { ...condition(list[0], until), conditions: list, ...more } }; };
const lay = (key, name, art, until, mods, more = {}) => ({ kind: "apply", effect: { key, name, art, mods, conditions: [], until, ...more } });
const ask = text => ({ kind: "ask", text });
const breakFree = (dc, skill = ["athletics", "acrobatics"]) => ({ cost: [act], check: { kind: "ability", ability: "str", ...(skill ? { skill } : {}), dc: { fixed: dc } } });
const grip = (dc, more = [], rest = {}) => state(["grappled", ...more], hold, { escape: breakFree(dc), ...rest });
const immune = id => ({ kind: "apply", effect: { key: "immune:" + id, name: "Больше не действует", art: "condition:charmed", conditions: [], mods: [{ immuneTo: id, until: min(1440) }], until: min(1440), hide: "gm" } });
const one = (reach, more = {}) => ({ kind: "creature", count: 1, reach, who: "enemy", sight: false, ...more });
const around = (size, more = {}) => ({ kind: "area", shape: "sphere", size, reach: 0, from: "self", ...more });
const shed = (type, until) => ({ kind: "hpMax", dice: { of: "dealt", ...(type ? { type } : {}) }, sign: -1, until });
const slowed = (ability, dc) => lay("slowed", "Замедление", "condition:restrained", min(1), [{ stat: "speed", times: 0.5 }, { forbid: ["reaction"] }], { retry: again(ability, dc) });
const slowedText = "Замедленный за ход делает не больше одной атаки и либо действие, либо бонусное действие";
const stone = (ability, dc, until) => state("restrained", hold, { retry: again(ability, dc, endOfTurn), count: { fails: 1, then: [{ kind: "end", what: "effect" }, state("petrified", until)] } });
const lose = text => ({ kind: "lose", dice: dice(text) }), when = (target, ...then) => ({ kind: "if", target, then });
/** Внутри моба: опутан, в начале каждого хода моба кислота. words — чего стол не считает. */
const held = (key, name, art, conditions, tick, more = {}) => lay(key, name, art, hold, [], { conditions, tick: { at: startOfSource, outcome: [tick] }, ...more });
const letGo = { kind: "end", what: "condition", id: "grappled" };
const swallowed = (acid, { many, spit, walk }) => [held("swallowed", "Проглочен", "damage:acid", ["blinded", "restrained"], hurt(acid + " acid")),
  ask(`Внутри полное укрытие от всего снаружи.${many ? "" : " Там помещается только один."}${spit ? ` За ${spit[0]} урона изнутри за один ход — спасбросок Телосложения Сл ${spit[1]} в конце этого хода, при провале ${many ? "все проглоченные снаружи" : "проглоченный снаружи"}, ничком в 10 футах.` : ""} Если моб погиб, выбраться наружу стоит ${walk} футов движения, ничком. Освободился — снимите «Проглочен»`)];
/** Адская рана, SRD 5.1, с. 274 и 276. */
const wound = (dc, text, said) => when({ notType: ["undead", "construct"] }, save("con", dc, [lay("infernal-wound", "Адская рана", "damage:slashing", hold, [], { tick: { at: startOfTurn, outcome: [lose(text)] } }),
  ask(`Каждое новое попадание этим ударом увеличивает потерю на ${said}: стол её не прибавляет. Рану закрывают магическое лечение или действие с проверкой Мудрости (Медицина) Сл 12. Закрыта — снимите «Адская рана»`)]));
const venom = ask("Если яд опустил цель до 0 хитов: она стабильна, но на 1 час отравлена и парализована, даже если вылечена");
const byMaster = "Решает мастер по описанию.";

// ── Чего разбор текста не выражает ──
// hit и fail — что добавить к попаданию и к провалу вложенного спасброска, act — заменить поля записи, manual — отдать мастеру.
// Текст, который здесь закрыт, разбору уже не показывается: в skip стоит его начало.
const wake = "Если спасбросок провален на 5 или больше, цель ещё и без сознания, пока отравлена. Её будит урон или встряска действием";
const noHealing = "Пока цель отравлена, она не восстанавливает хиты";
const special = {
  "aboleth/tentacle": { skip: "If the target is a creature", hit: [save("con", 14, [ask("Цель заболела. Через минуту кожа становится слизистой: вне воды хиты не восстанавливаются, а каждые 10 минут без влаги — 1к12 урона кислотой")])] },
  "aboleth/enslave": { act: { target: one(30, { sight: true }), check: saveCheck("wis", 14), outcome: { fail: [state("charmed", hold, { mods: [{ forbid: ["reaction"] }] }), ask("Цель под контролем аболета. Получив урон, она повторяет спасбросок, успех снимает очарование")] }, tags: ["magical"] } },
  "air-elemental/whirlwind": { act: { target: one(5, { count: 4 }), check: saveCheck("str", 13, true), outcome: { fail: [hurt("3d8+2 bludgeoning"), state("prone", hold), ask("Отбросьте цель на 20 футов в случайную сторону. Удар о препятствие — 1к6 дробящего за каждые 10 футов, существо на пути спасается Ловкостью Сл 13")] } } },
  "ankheg/bite": { skip: "If the target is a Large", hit: [grip(13)], manual: "Захват, Сл 13, только если цель не больше Большого размера. Пока держит, анкхег кусает только схваченного и с преимуществом" },
  "balor/longsword": { skip: "If the balor scores a critical hit", crit: [ask("Критическое попадание: кости урона бросаются трижды, а не дважды. Добавьте 3к8 рубящего и 3к8 электричеством")] },
  "balor/teleport": { act: { outcome: { always: [{ kind: "move", feet: { fixed: 120 }, how: "teleport" }] }, tags: ["magical"] } },
  "marilith/teleport": { act: { outcome: { always: [{ kind: "move", feet: { fixed: 120 }, how: "teleport" }] }, tags: ["magical"] } },
  "nalfeshnee/teleport": { act: { outcome: { always: [{ kind: "move", feet: { fixed: 120 }, how: "teleport" }] }, tags: ["magical"] } },
  "blink-dog/teleport": { act: { outcome: { always: [{ kind: "move", feet: { fixed: 40 }, how: "teleport" }, ask("До или после переноса пёс может один раз укусить")] }, tags: ["magical"] } },
  "bearded-devil/beard": { skip: "While poisoned in this way", fail: [ask(noHealing)] },
  "bearded-devil/glaive": { skip: "If the target is a creature", hit: [wound(12, "1d10", "1к10")] },
  "horned-devil/tail": { skip: "If the target is a creature", hit: [wound(17, "3d6", "3к6")] },
  // after — это же действие одним своим ударом, и последствие только при попадании.
  "behir/swallow": { after: "bite", only: { maxSize: "medium", grappledByActor: true }, hit: [letGo, ...swallowed("6d6", { spit: [30, 14], walk: 15 })] },
  "remorhaz/swallow": { after: "bite", only: { maxSize: "medium", grappledByActor: true }, hit: [letGo, ...swallowed("6d6", { many: true, spit: [30, 15], walk: 15 })] },
  "tarrasque/swallow": { after: "bite", only: { maxSize: "large", grappledByActor: true }, hit: [letGo, ...swallowed("16d6", { many: true, spit: [60, 20], walk: 30 })] },
  "giant-toad/swallow": { after: "bite", only: { maxSize: "medium", grappledByActor: true }, hit: [letGo, ...swallowed("3d6", { walk: 5 })] },
  "giant-frog/swallow": { after: "bite", only: { maxSize: "small", grappledByActor: true }, hit: [letGo, ...swallowed("2d4", { walk: 5 })] },
  "black-pudding/pseudopod": { skip: "In addition, nonmagical armor", hit: [ask("Немагический доспех цели растворяется: КД доспеха на 1 меньше, при 10 он разрушен")] },
  "gray-ooze/pseudopod": { skip: "if the target is wearing", hit: [ask("Немагический металлический доспех цели разъедает: КД доспеха на 1 меньше, при 10 он разрушен")] },
  "behir/constrict": { skip: "The target is grappled", hit: [grip(16, ["restrained"])] },
  "chain-devil/chain": { skip: "The target is grappled", hit: [grip(14, ["restrained"], { tick: { at: startOfTurn, outcome: [hurt("2d6 piercing")] } })] },
  "chuul/pincer": { skip: "The target is grappled", hit: [grip(14)], manual: "Захват, Сл 14, только если цель не больше Большого размера и чуул держит не больше одного другого существа" },
  "chuul/tentacles": { act: { target: one(10, { only: { grappledByActor: true } }), check: saveCheck("con", 13), outcome: { fail: [state(["poisoned", "paralyzed"], min(1), { retry: again("con", 13) })] } } },
  "clay-golem/slam": { skip: "or have its hit point maximum", fail: [shed(undefined, hold)] },
  "clay-golem/haste": { act: { outcome: { always: [lay("golem-haste", "Ускорение", "spell:haste", [{ edge: { of: "target", at: "turnEnd" }, skip: 1 }], [{ stat: "ac", flat: 2 }, { to: ["save"], ability: "dex", mode: "advantage" }]), ask("До конца следующего хода голем может ударить бонусным действием")] }, tags: ["magical"] } },
  "cloaker/bite": { skip: "if the target is Large", manual: "Плащевик прикрепляется, только если цель не больше Большого размера. При преимуществе он закрывает голову: цель ослеплена и не дышит. Оторвать: действие и проверка Силы Сл 16" },
  "cloaker/moan": { act: { target: around(60, { only: { notType: ["aberration"] } }), check: saveCheck("wis", 13), outcome: { fail: [state("frightened", sourceTurn)], success: [immune("moan")] } } },
  "cockatrice/bite": { skip: "against being magically petrified", fail: [stone("con", 11, min(1440))] },
  "couatl/bite": { skip: "Until this poison ends", fail: [state("unconscious", min(1440), { endsOn: ["shaken"] })] },
  "darkmantle/crush": { skip: "the darkmantle attaches", hit: [ask("Мрачный плащ прикрепился. Если цель не больше Среднего размера и у броска было преимущество, она ослеплена и не дышит. Оторвать: действие и проверка Силы Сл 13")] },
  "death-dog/bite": { skip: "until the disease is cured", fail: [ask("Цель больна. Каждые 24 часа спасбросок: провал уменьшает максимум хитов на 1к10, на нуле цель умирает")], until: hold },
  "otyugh/bite": { skip: "until the disease is cured", fail: [ask("Цель больна. Каждые 24 часа спасбросок: провал уменьшает максимум хитов на 1к10, на нуле цель умирает. Успех излечивает")], until: hold },
  "djinni/scimitar": { choose: [{ key: "type", from: ["lightning", "thunder"] }] },
  "drow/hand-crossbow": { skip: "If the saving throw fails by 5", fail: [ask(wake)] },
  "homunculus/bite": { skip: "If the saving throw fails by 5", fail: [ask("Если спасбросок провален на 5 или больше, цель отравлена на 1к10 минут и всё это время без сознания")] },
  "pseudodragon/sting": { skip: "If the saving throw fails by 5", fail: [ask(wake)] },
  "sprite/shortbow": { skip: "If its saving throw result is 5", fail: [ask("Если на спасброске вышло 5 или меньше, цель на то же время без сознания. Её будит урон или встряска действием")] },
  "dryad/fey-charm": { act: { target: one(30, { sight: true, only: { type: ["humanoid", "beast"] } }), check: saveCheck("wis", 14), outcome: { fail: [state("charmed", min(1440)), ask("Когда дриада или её союзники вредят цели, та повторяет спасбросок, успех снимает очарование. Разом очарованы не больше одного гуманоида и трёх зверей")], success: [immune("fey-charm")] }, tags: ["magical"] } },
  "duergar/enlarge": { act: { outcome: { always: [lay("enlarge", "Увеличение", "spell:enlarge-reduce", min(1), [{ to: ["check", "save"], ability: "str", mode: "advantage" }])] }, tags: ["magical"] } },
  "duergar/invisibility": { act: { lasts: [{ minutes: 60 }, { concentration: true }], outcome: { always: [state("invisible", [{ minutes: 60 }, { concentration: true }], { endsOn: ["attacks", "casts"] })] }, tags: ["magical"] } },
  ...Object.fromEntries([["green-hag/invisible-passage", ["attacks", "casts"]], ["imp/invisibility", ["attacks"]], ["quasit/invisibility", ["attacks"]], ["sprite/invisibility", ["attacks", "casts"]], ["will-o-wisp/invisibility", ["attacks"]]].map(([key, endsOn]) =>
    [key, { act: { lasts: [{ concentration: true }], outcome: { always: [state("invisible", [{ concentration: true }], { endsOn })] }, tags: ["magical"] } }])),
  "erinyes/longbow": { skip: "The poison lasts until", until: hold },
  "ettercap/web": { skip: "The creature is restrained", hit: [state("restrained", hold, { escape: breakFree(11, null) }), ask("Паутину можно разрушить: КД 10, 5 хитов, уязвима к огню")] },
  "giant-spider/web": { skip: "The target is restrained", hit: [state("restrained", hold, { escape: breakFree(12, null) }), ask("Паутину можно разрушить: КД 10, 5 хитов, уязвима к огню")] },
  "fire-elemental/touch": { skip: "If the target is a creature or a flammable", hit: [lay("burning", "Горит", "damage:fire", hold, [], { tick: { at: startOfTurn, outcome: [hurt("1d10 fire")] } })] },
  "magmin/touch": { skip: "If the target is a creature or a flammable", hit: [lay("burning", "Горит", "damage:fire", hold, [], { tick: { at: endOfTurn, outcome: [hurt("1d6 fire")] } })] },
  "ghost/horrifying-visage": { act: { target: around(60, { only: { notType: ["undead"] } }), check: saveCheck("wis", 13), outcome: { fail: [state("frightened", min(1), { retry: again("wis", 13), onEnd: [immune("horrifying-visage")] }), ask("Кто провалил спасбросок на 5 или больше, стареет на 1к4 × 10 лет")], success: [immune("horrifying-visage")] } } },
  "gibbering-mouther/blinding-spittle": { act: { target: { kind: "area", shape: "sphere", size: 5, reach: 15, from: "point" }, check: saveCheck("dex", 13), outcome: { fail: [state("blinded", sourceTurn)] } } },
  "gibbering-mouther/bites": { skip: "If the target is killed" },
  "gorgon/petrifying-breath": { act: { target: { kind: "area", shape: "cone", size: 30, reach: 0, from: "self" }, check: saveCheck("con", 13), outcome: { fail: [stone("con", 13, hold)] } } },
  "harpy/luring-song": { act: { target: around(300, { only: { type: ["humanoid", "giant"] } }), check: saveCheck("wis", 11), outcome: { fail: [state(["charmed", "incapacitated"], hold, { requires: "charmed" }), ask("Очарованный идёт к гарпии. Спасбросок он повторяет перед опасным местом, от чужого урона и в конце каждого своего хода. Песня требует бонусного действия каждый ход")], success: [immune("luring-song")] }, tags: ["magical"] } },
  "ice-mephit/frost-breath": {}, "steam-mephit/steam-breath": {},
  "kraken/bite": { skip: "If the target is a Large", hit: [when({ maxSize: "large", grappledByActor: true }, letGo, ...swallowed("12d6", { many: true, spit: [50, 25], walk: 15 }))] },
  "kraken/lightning-storm": { act: { target: one(120, { count: 3, sight: true }), check: saveCheck("dex", 23, true), outcome: { fail: [hurt("4d10 lightning")] }, tags: ["magical"] } },
  "lamia/intoxicating-touch": { skip: "The target is magically cursed", hit: [lay("intoxicated", "Проклятие", "condition:charmed", min(60), [{ to: ["save"], ability: "wis", mode: "disadvantage" }, { to: ["check"], mode: "disadvantage" }])], tags: ["magical"] },
  "marilith/tail": { skip: "If the target is Medium", hit: [grip(19, ["restrained"])], manual: "Захват, Сл 19, и опутывание, только если цель не больше Среднего размера" },
  "merrow/harpoon": { skip: "If the target is a Huge", manual: "Подтягивает на 20 футов только существо не больше Огромного размера, проигравшее состязание Силы" },
  "mimic/pseudopod": { skip: "If the mimic is in object form", hit: [ask("Если мимик в облике предмета, цель прилипла: схвачена, Сл 13, проверки на освобождение с помехой")] },
  ...Object.fromEntries([["mummy", 12], ["mummy-lord", 16]].map(([id, dc]) => [id + "/rotting-fist", { skip: "If the target is a creature", hit: [save("con", dc, [ask("Гниль мумии: цель не восстанавливает хиты, каждые 24 часа максимум хитов меньше на 3к6, на нуле она умирает. Снимает «Снятие проклятия»")])] }])),
  ...Object.fromEntries([["mummy", 11], ["mummy-lord", 16]].map(([id, dc]) => [id + "/dreadful-glare", { act: { target: one(60, { sight: true }), check: saveCheck("wis", dc), outcome: { fail: [state("frightened", sourceTurn), ask("Если спасбросок провален на 5 или больше, цель на то же время парализована")], success: [immune("dreadful-glare")] }, tags: ["magical"] } }])),
  "otyugh/tentacle": { skip: "If the target is Medium", hit: [grip(13, ["restrained"])], manual: "Захват, Сл 13, и опутывание, только если цель не больше Среднего размера" },
  "otyugh/tentacle-slam": { act: { target: one(10, { count: 2, only: { grappledByActor: true } }), check: saveCheck("con", 14, true), outcome: { fail: [hurt("2d6+3 bludgeoning"), state("stunned", sourceTurn)] } } },
  "pit-fiend/bite": { skip: "While poisoned in this way", fail: [ask(noHealing)], until: hold, more: { tick: { at: startOfTurn, outcome: [hurt("6d6 poison")] }, retry: again("con", 21) } },
  "purple-worm/bite": { skip: "If the target is a Large", hit: [when({ maxSize: "large" }, save("dex", 19, swallowed("6d6", { many: true, spit: [30, 21], walk: 20 })))] },
  // Куб сам идёт до 15 футов и входит в клетки. Две фигуры в одной клетке стол не держит, поэтому достаёт он на свою скорость.
  "gelatinous-cube/engulf": { act: { target: one(15, { count: 4, only: { maxSize: "large" } }), check: saveCheck("dex", 12), outcome: {
    fail: [hurt("3d6 acid"), held("engulfed", "Поглощён", "damage:acid", ["restrained"], hurt("6d6 acid"), { escape: breakFree(12, null) }),
      ask("Поставьте куб вплотную: жертва внутри, не дышит, укрыта полностью и движется вместе с ним. Внутри один Большой или четверо не больше Среднего. Сосед может вытащить: действие, Сила Сл 12, и сам получает 3к6 кислотой")],
    success: [ask("Цель выбирает: отступить на 5 футов назад или в сторону от куба либо остаться, тогда спасбросок провален")] } } },
  // Держит он только после двух попаданий ударами, поэтому захват лежит здесь же.
  "shambling-mound/engulf": { act: { target: one(5, { only: { maxSize: "medium" } }), outcome: { always: [
    held("engulfed", "Поглощён", "condition:grappled", ["grappled", "blinded", "restrained"], save("con", 14, [hurt("2d8+4 bludgeoning")]), { escape: breakFree(14) }),
    ask("Поглощает того, по кому попали оба удара. Жертва не дышит и движется вместе с кучей. Внутри помещается только один")] } } },
  "quasit/scare": { act: { target: one(20), check: saveCheck("wis", 10), outcome: { fail: [state("frightened", min(1), { retry: again("wis", 10) }), ask("Пока цель видит квазита, повторный спасбросок с помехой")] } } },
  "rakshasa/claw": { skip: "the target is cursed", hit: [ask("Цель проклята: короткий и долгий отдых ей ничего не дают. Снимает «Снятие проклятия»")] },
  "roper/tendril": { skip: "The target is grappled", hit: [grip(15, ["restrained"], { mods: [{ to: ["check", "save"], ability: "str", mode: "disadvantage" }] })] },
  "roper/reel": { act: { target: one(50, { count: 6, only: { grappledByActor: true } }), outcome: { always: [{ kind: "move", feet: { fixed: 25 }, how: "pull" }] } } },
  "rug-of-smothering/smother": { skip: "The creature is grappled", hit: [grip(13, ["restrained", "blinded"], { tick: { at: startOfTurn, outcome: [hurt("2d6+3 bludgeoning")] } }), ask("Цель не дышит, пока её душит ковёр")] },
  "sea-hag/death-glare": { act: { target: one(30, { sight: true, only: { condition: ["frightened"] } }), check: saveCheck("wis", 11), outcome: { fail: [ask("Хиты цели падают до 0")] }, tags: ["magical"] } },
  "shadow/strength-drain": { skip: "the target's Strength score", hit: [ask("Сила цели меньше на 1к4 до короткого или долгого отдыха, на нуле цель умирает")] },
  "solar/slaying-longbow": { skip: "If the target is a creature that has", hit: [ask("Если у цели 100 хитов или меньше: спасбросок Телосложения Сл 15, при провале она умирает")] },
  "stirge/blood-drain": { skip: "the stirge attaches", hit: [held("blood-drain", "Потеря крови", "damage:piercing", [], lose("1d4+3")),
    ask("Пока стирг держится, он не атакует. Выпил 10 хитов — отцепляется сам. Снять его может любой действием. Отцепился — снимите «Потеря крови»")] },
  "stone-golem/slow": { act: { target: around(10, { exempt: "chosen" }), check: saveCheck("wis", 17), outcome: { fail: [slowed("wis", 17), ask(slowedText)] }, tags: ["magical"] } },
  "storm-giant/lightning-strike": { act: { target: { kind: "area", shape: "sphere", size: 10, reach: 500, from: "point" }, check: saveCheck("dex", 17, true), outcome: { fail: [hurt("12d8 lightning")] }, tags: ["magical"] } },
  "succubus-incubus/charm": { act: { target: one(30, { sight: true, only: { type: ["humanoid"] } }), check: saveCheck("wis", 15), outcome: { fail: [state("charmed", min(1440), { onEnd: [immune("charm")] }), ask("Цель слушается исчадия. От вреда и гибельного приказа она повторяет спасбросок. Очарован может быть только один")], success: [immune("charm")] }, tags: ["magical"] } },
  "succubus-incubus/draining-kiss": { act: { target: one(5, { only: { condition: ["charmed"], willing: true, any: true } }), check: saveCheck("con", 15, true), outcome: { fail: [hurt("5d10+5 psychic")], always: [shed("psychic", [{ rest: "long" }])] }, tags: ["magical"] } },
  "tarrasque/frightful-presence": { note: "повтор спасброска с помехой, пока цель видит тараска" },
  "tyrannosaurus-rex/bite": { skip: "If the target is a Medium", hit: [grip(17, ["restrained"])], manual: "Захват, Сл 17, и опутывание, только если цель не больше Среднего размера" },
  "vampire-spawn/bite": { skip: "The target's hit point maximum", hit: [shed("necrotic", [{ rest: "long" }]), { kind: "heal", dice: { of: "dealt", type: "necrotic" }, to: "actor" }] },
  ...Object.fromEntries([["werebear/bite", 14, "медведя"], ["wereboar/tusks", 12, "кабана"], ["wererat/bite", 11, "крысы"], ["weretiger/bite", 13, "тигра"], ["werewolf/bite", 12, "волка"]].map(([key, dc, kind]) =>
    [key, { skip: "If the target is a humanoid", hit: [ask(`Если цель — гуманоид: спасбросок Телосложения Сл ${dc}, при провале она проклята ликантропией ${kind}-оборотня`)] }])),
  "vampire/unarmed-strike": { skip: "Instead of dealing damage", variant: ["grapple", "захват", { outcome: { hit: [grip(18)] } }] },
  "vampire/bite": { skip: "The target's hit point maximum", hit: [shed("necrotic", [{ rest: "long" }]), { kind: "heal", dice: { of: "dealt", type: "necrotic" }, to: "actor" }] },
  "vampire/charm": { act: { target: one(30, { sight: true, only: { type: ["humanoid"] } }), check: saveCheck("wis", 17), outcome: { fail: [state("charmed", min(1440)), ask("Цель считает вампира другом и позволяет ему себя укусить. От вреда, который причиняют вампир и его спутники, она повторяет спасбросок")] }, tags: ["magical"] } },
  "vampire-spawn/claws": { skip: "Instead of dealing damage", variant: ["grapple", "захват", { outcome: { hit: [grip(13)] } }] },
  "vrock/spores": { act: { target: around(15), check: saveCheck("con", 14), outcome: { fail: [state("poisoned", hold, { retry: again("con", 14), tick: { at: startOfTurn, outcome: [hurt("1d10 poison")] } })] } } },
  "vrock/stunning-screech": { act: { target: around(20), check: saveCheck("con", 14), outcome: { fail: [state("stunned", sourceTurn)] } }, manual: "Не действует на демонов и на тех, кто не слышит. Остальные: спасбросок Телосложения Сл 14, при провале ошеломлены до конца следующего хода врока" },
  // «В пространстве элементаля»: две фигуры в одной клетке стол не держит, поэтому вплотную.
  "water-elemental/whelm": { act: { target: one(5, { count: 4 }), check: saveCheck("str", 15), outcome: {
    fail: [hurt("2d8+4 bludgeoning"), when({ maxSize: "large", gripLimit: [{ maxSize: "large", count: 1 }, { maxSize: "medium", count: 2 }] }, grip(14, ["restrained"], { tick: { at: startOfSource, outcome: [hurt("2d8+4 bludgeoning")] } }),
      ask("Не дышит, если не умеет дышать под водой. Элементаль держит одного Большого или двоих не больше Среднего. Сосед может вытащить: действие, Сила Сл 14"))],
    success: [ask("Цель вытеснена из пространства элементаля")] } } },
};
// Мультиатаки, которые текст описывает выбором. Одинаковое число ударов в разных наборах позволяет смешивать их по ходу дела.
const oniSpells = ["darkness", "invisibility", "charm-person", "cone-of-cold", "gaseous-form", "sleep"];
/** Облики по карточке. В acts — что облику доступно, «Изменение облика» есть у всех. Имя удара об облике молчит: его читают игроки. Размер гигантской крысы и тигра — по их карточкам. */
const forms = {
  werebear: [{ id: "human", name: "Гуманоид", acts: ["greataxe"] }, { id: "bear", name: "Медведь", size: "large", ac: 11, speeds: { walk: 40, climb: 30 }, acts: ["bite", "claw"] }, { id: "hybrid", name: "Гибрид", size: "large", ac: 11, speeds: { walk: 40, climb: 30 }, acts: ["bite", "claw", "greataxe"] }],
  wereboar: [{ id: "human", name: "Гуманоид", acts: ["maul"] }, { id: "boar", name: "Кабан", ac: 11, speeds: { walk: 40 }, acts: ["tusks"] }, { id: "hybrid", name: "Гибрид", ac: 11, acts: ["maul", "tusks"] }],
  wererat: [{ id: "human", name: "Гуманоид", acts: ["shortsword", "hand-crossbow"] }, { id: "rat", name: "Крыса", size: "small", senses: { darkvision: 60 }, acts: ["bite"] }, { id: "hybrid", name: "Гибрид", acts: ["bite", "shortsword", "hand-crossbow"] }],
  weretiger: [{ id: "human", name: "Гуманоид", acts: ["scimitar", "longbow"] }, { id: "tiger", name: "Тигр", size: "large", speeds: { walk: 40 }, acts: ["bite", "claw"] }, { id: "hybrid", name: "Гибрид", acts: ["bite", "claw", "scimitar", "longbow"] }],
  werewolf: [{ id: "human", name: "Гуманоид", acts: ["spear"] }, { id: "wolf", name: "Волк", ac: 12, speeds: { walk: 40 }, acts: ["bite"] }, { id: "hybrid", name: "Гибрид", ac: 12, acts: ["bite", "claws"] }],
  // SRD 5.1, с. 336: во всех обликах те же параметры, кроме размера. Когти только в своём, у гуманоида глефа уменьшается.
  oni: [{ id: "oni", name: "Они", acts: ["claw", "glaive", ...oniSpells] }, { id: "humanoid", name: "Маленький или Средний гуманоид", acts: ["glaive:small", ...oniSpells] }, { id: "giant", name: "Великан", acts: ["glaive", ...oniSpells] }],
  vampire: [{ id: "vampire", name: "Вампир", acts: ["unarmed-strike", "bite", "charm", "children-of-the-night"] }, { id: "bat", name: "Летучая мышь", size: "tiny", speeds: { walk: 5, fly: 30 }, acts: ["bite", "charm", "children-of-the-night"] }, { id: "mist", name: "Туман", speeds: { fly: 20 }, acts: [] }],
};
const pairs = (...ids) => ids.flatMap((a, i) => ids.slice(i + 1).map(b => ({ [a]: 1, [b]: 1 })));
const multis = {
  "bandit-captain": [{ scimitar: 2, dagger: 1 }, { "dagger:thrown": 2 }], "barbed-devil": [{ tail: 1, claw: 2 }, { "hurl-flame": 2 }], behir: [{ bite: 1, constrict: 1 }], centaur: [{ pike: 1, hooves: 1 }, { longbow: 2 }],
  chimera: [{ bite: 1, horns: 1, claws: 1 }, { "fire-breath": 1, horns: 1, claws: 1 }, { bite: 1, "fire-breath": 1, claws: 1 }], chuul: [{ pincer: 2, tentacles: 1 }], "dragon-turtle": [{ bite: 1, claw: 2 }, { bite: 1, tail: 1 }],
  drider: [{ longsword: 3 }, { longbow: 3 }, { longsword: 2, bite: 1 }, { longbow: 2, bite: 1 }], efreeti: [{ scimitar: 2 }, { "hurl-flame": 2 }], erinyes: [{ longsword: 3 }, { longbow: 3 }, { longsword: 2, longbow: 1 }, { longsword: 1, longbow: 2 }],
  gladiator: [{ spear: 3 }, { spear: 2, "shield-bash": 1 }, { spear: 1, "shield-bash": 2 }, { "shield-bash": 3 }, { "spear:thrown": 2 }],
  glabrezu: [{ pincer: 2, fist: 2 }, ...["darkness", "detect-magic", "dispel-magic", "confusion", "fly", "power-word-stun"].map(id => ({ pincer: 2, [id]: 1 }))],
  grick: [{ tentacles: 1, beak: 1 }], "horned-devil": [{ fork: 2, tail: 1 }, { fork: 1, tail: 1, "hurl-flame": 1 }, { fork: 2, "hurl-flame": 1 }, { fork: 1, "hurl-flame": 2 }, { tail: 1, "hurl-flame": 2 }, { "hurl-flame": 3 }],
  // Пять голов — пять укусов, SRD 5.1, Hydra. Отрубленные и выросшие головы считает мастер.
  hydra: [{ bite: 5 }], "iron-golem": [{ slam: 1, sword: 1 }, { slam: 2 }, { sword: 2 }], kraken: [{ tentacle: 3 }, { tentacle: 2, fling: 1 }, { tentacle: 1, fling: 2 }, { fling: 3 }],
  lamia: [{ claws: 1, dagger: 1 }, { claws: 1, "intoxicating-touch": 1 }], lizardfolk: pairs("bite", "heavy-club", "javelin", "spiked-shield"), manticore: [{ bite: 1, claw: 2 }, { "tail-spike": 3 }],
  medusa: [{ "snake-hair": 1, shortsword: 2 }, { longbow: 2 }], merrow: [{ bite: 1, claws: 1 }, { bite: 1, harpoon: 1 }, { bite: 1, "harpoon:thrown": 1 }], oni: [{ claw: 2 }, { glaive: 2 }, { "glaive:small": 2 }], "purple-worm": [{ bite: 1, "tail-stinger": 1 }],
  sahuagin: [{ bite: 1, claws: 1 }, { bite: 1, spear: 1 }], salamander: [{ spear: 1, tail: 1 }, { "spear:thrown": 1, tail: 1 }], scout: [{ shortsword: 2 }, { longbow: 2 }], "shambling-mound": [{ slam: 2, engulf: 1 }],
  tarrasque: ["bite", "swallow"].map(id => ({ "frightful-presence": 1, [id]: 1, claw: 2, horns: 1, tail: 1 })), "vampire-spawn": [{ claws: 1, bite: 1 }, { claws: 2 }, { "claws:grapple": 1, bite: 1 }, { claws: 1, "claws:grapple": 1 }],
  werebear: [{ claw: 2 }, { greataxe: 2 }], wereboar: [{ maul: 2 }, { maul: 1, tusks: 1 }], wererat: [{ shortsword: 2 }, { "hand-crossbow": 2 }, ...pairs("bite", "shortsword", "hand-crossbow")],
  weretiger: [{ scimitar: 2 }, { longbow: 2 }, { claw: 2 }], werewolf: [{ bite: 1, claws: 1 }, { bite: 1, spear: 1 }, { bite: 1, "spear:thrown": 1 }],
  vampire: [{ "unarmed-strike": 2 }, { "unarmed-strike": 1, "unarmed-strike:grapple": 1 }, { "unarmed-strike:grapple": 2 }, { "unarmed-strike": 1, bite: 1 }, { "unarmed-strike:grapple": 1, bite: 1 }],
  // Ударов 1к4: наибольшее число, лишние мастер не делает.
  "violet-fungus": [{ "rotting-touch": 4 }], wight: [{ longsword: 2 }, { longbow: 2 }, { longsword: 1, "life-drain": 1 }], wyvern: [{ bite: 1, stinger: 1 }, { claws: 1, stinger: 1 }, { bite: 1, claws: 1 }],
};
/** Ошибки источника листа: блок стола верен, он снят с SRD. */
const sourceErrors = { "cult-fanatic": "хиты 22 вместо 33", basilisk: "КД 12 вместо 15", azer: "КД 15 без щита", lizardfolk: "КД 13 без щита", kraken: "укус и щупальце +7 вместо +17", gynosphinx: "когти +9 вместо +8" };

// ── Разбор ──
const leftovers = [], simplified = [];
/** Фразы, которые ничего не меняют: цель за столом всегда существо, а сколько клешней занято, видит мастер. */
const idle = [/^if used with two hands(?: to make a melee attack)?/, /^If the target is a flammable object[^.]*/, /^(?:Until this grapple ends, )?the [\w' -]+ can't (?:constrict|bite|smother|use its \w+ on|make tail attacks against|use the same tendril on) (?:another|other) targets?/,
  /^The (?:crab|scorpion|glabrezu|otyugh|kraken) has \w+ (?:claws|pincers|tentacles), each of which can grapple (?:only )?one target/, /^(?:Until this grapple ends, )?the [\w' -]+ can automatically hit the target with its tail,?(?: and)?/];
function rest(text) {
  let s = text;
  for (let was; was !== s;) { was = s; s = s.replace(/^[\s.,]+/, "").replace(/^and /, ""); for (const r of idle) s = s.replace(r, ""); }
  return s;
}
const sizes = "Small|Medium|Large|Huge", lasting = (n, unit) => min(n * ({ minute: 1, hour: 60, day: 1440 })[unit]);
/** Что следует за уроном: спасбросок, захват, состояние. Возвращает части исхода и условие, если оно только у последствия. */
function riders(key, text, own = {}) {
  let s = rest(text), narrow, dc, ability; const hit = [];
  if (own.skip) { const at = s.indexOf(own.skip); if (at < 0) throw new Error(`${key}: в тексте нет «${own.skip}» — ${s}`); s = s.slice(0, at).trim() ? s.slice(0, at) : ""; }
  if (own.manual) return { hit: own.hit ?? [], left: "" };
  if (own.hit) return { hit: own.hit, left: rest(s) };
  s = s.replace(/^\([\w ']+ choice\)/, ""); if (!rest(s)) return { hit, left: "" };
  const subject = s.match(new RegExp(`^(?:If the target is (?:a creature(?: other than (?:an? )?([\\w ]+?))?|(?:an? )?(${sizes}) or smaller(?: creature)?), (?:it|the target) |[Tt]he (?:target|creature) )`));
  if (!subject) return { hit, left: s };
  if (subject[1] || subject[2]) narrow = { except: subject[1], size: subject[2] };
  s = s.slice(subject[0].length);
  const grab = s.match(/^is grappled \(escape DC (\d+)\)/);
  if (grab) {
    s = rest(s.slice(grab[0].length));
    const tight = s.match(/^Until this grapple ends, the (?:target|creature) is restrained/);
    if (tight) s = rest(s.slice(tight[0].length));
    return { hit: [grip(+grab[1], tight ? ["restrained"] : [])], left: s, narrow };
  }
  const must = s.match(/^must (?:succeed on|make)(?: on)? a DC (\d+) (\w+) saving throw(?: against (?:this magic|disease))?/);
  if (!must) return { hit, left: subject[0] + s, narrow };
  dc = +must[1]; ability = abilityOf(must[2]); s = s.slice(must[0].length);
  const taking = s.match(new RegExp(`^, taking \\d+ \\((\\d+d\\d+)\\) (${damageTypes}) damage on a failed save, or half as much damage on a successful one`));
  const fail = [];
  if (taking) { fail.push(hurt(taking[1] + " " + taking[2])); s = rest(s.slice(taking[0].length)); }
  else {
    s = s.replace(/^ or /, "");
    const take = s.match(new RegExp(`^take \\d+ \\((\\d+d\\d+)\\) (${damageTypes}) damage(?: and )?`)), push = s.match(/^be pushed up to (\d+) feet away from [\w ]+? and knocked prone/), pull = s.match(/^be pulled up to (\d+) feet toward the \w+/), max = s.match(/^its hit point maximum is reduced by an amount equal to the damage taken/);
    if (take) { fail.push(hurt(take[1] + " " + take[2])); s = s.slice(take[0].length); }
    const fall = s.match(/^be knocked prone/), be = s.match(new RegExp(`^(?:be|become) (${states})(?: for (\\d+) (minute|hour|day)s?)?`));
    if (push) { fail.push({ kind: "move", feet: { fixed: +push[1] }, how: "push" }, state("prone", hold)); s = s.slice(push[0].length); }
    else if (pull) { fail.push({ kind: "move", feet: { fixed: +pull[1] }, how: "pull" }); s = s.slice(pull[0].length); }
    else if (max) { fail.push(shed(undefined, [{ rest: "long" }])); s = rest(s.slice(max[0].length)).replace(/^This reduction lasts until the (?:target|creature) finishes a long rest\. The target dies if this effect reduces its hit point maximum to 0\.?/, "").replace(/^ ?A humanoid slain by this attack rises 24 hours later as a zombie.*$/, ""); }
    else if (fall) { fail.push(state("prone", hold)); s = s.slice(fall[0].length); }
    else if (be) {
      s = rest(s.slice(be[0].length));
      const repeat = s.match(/^The (?:target|creature) can repeat the saving throw at the end of each of its turns, ending the effect on itself on a success/);
      if (repeat) s = s.slice(repeat[0].length);
      const until = own.until ?? (be[2] ? lasting(+be[2], be[3]) : undefined);
      if (!until) return { hit, left: "срок: " + be[0] + " " + s, narrow };
      fail.push(state(be[1], until, { ...(repeat ? { retry: again(ability, dc) } : {}), ...own.more }));
    }
  }
  s = rest(s);
  if (/^If the poison damage reduces the target to 0 hit points, the target is stable but poisoned for 1 hour, even after regaining hit points, and is paralyzed while poisoned in this way\.?$/.test(s)) { fail.push(venom); s = ""; }
  // Фраза «пока отравлен» может стоять до повтора: своя часть special уже вырезала её вместе с концом текста.
  if (own.fail) { if (own.skip?.startsWith("While") && /repeat the saving throw at the end of each/.test(text) && !fail.at(-1)?.effect?.retry) fail.at(-1).effect.retry = again(ability, dc); fail.push(...own.fail); }
  if (!fail.length) return { hit, left: s || "пустой провал", narrow };
  return { hit: [save(ability, dc, fail, !!taking)], left: s, narrow };
}
const narrowText = ({ except, size }) => {
  const kind = { "an elf or undead": "эльфов и нежити", "elf or undead": "эльфов и нежити", undead: "нежити" }[except];
  if (size) return `Последствие только для существа не больше ${{ Small: "Маленького", Medium: "Среднего", Large: "Большого", Huge: "Огромного" }[size]} размера. ${byMaster}`;
  if (!kind) throw new Error("Кого касается: " + except);
  return `Последствие действует на всех, кроме ${kind}. ${byMaster}`;
};

/** «18 (4d6 + 4) slashing damage, or 9 (2d6) … if …, plus 7 (2d6) fire damage»: части первого варианта, второй вариант и конец текста. */
function damageOf(text) {
  const parts = [], other = []; let s = text, m, into = parts;
  const next = new RegExp(`^(,? (?:plus|and|or) |, plus |)(\\d+)(?: \\((\\d+d\\d+(?: ?[+-] ?\\d+)?)\\))? (${damageTypes})(?: or (${damageTypes}))? damage`);
  while ((m = s.match(next)) && (parts.length === 0 || m[1])) {
    if (/or/.test(m[1])) into = other; else if (/plus/.test(m[1])) into = parts;
    into.push({ dice: amount(m[2], m[3]), type: m[5] ? { choose: "type" } : m[4] });
    s = s.slice(m[0].length);
    // «8 (1d10 + 4) damage if used with two hands, plus 13 (3d8) poison damage»: прибавка относится к обоим вариантам.
    const hands = s.match(/^ if used with two hands(?: to make a melee attack)?(?=, plus)/);
    if (hands) s = s.slice(hands[0].length);
  }
  return { parts, other, tail: s };
}

const attackHead = /^(Melee or Ranged|Melee|Ranged) (Weapon|Spell) Attack: \+(\d+) to hit(?: \(\+(\d+) to hit with shillelagh\))?, (?:reach (\d+) feet)?(?:,? ?(?:or |and )?ranged? (\d+)(?:\/(\d+))? feet)?(?:\/\d+ feet)?,? ([^.]+)\. ?Hit: (.*)$/;
const aimed = { "one target": {}, "one creature": {}, "one prone creature": { only: { condition: ["prone"] } }, "one creature in the swarm's space": {}, "one target in the swarm's space": {}, "one target not grappled by the crocodile": {},
  "one Medium or smaller creature": { only: { maxSize: "medium" } }, "one Large or smaller creature": { only: { maxSize: "large" } },
  "one willing creature, or a creature that is grappled by the vampire, incapacitated, or restrained": { only: { condition: ["incapacitated", "restrained"], grappledByActor: true, willing: true, any: true } } };

/** Одна атака текста: запись, метательный двойник, облик или половина стаи. */
function attacks(who, id, name, text, cost) {
  const key = `${who}/${id}`, own = special[key] ?? {}, head = attackHead.exec(text.replace(/range (\d+) feet \/(\d+)/, "range $1/$2 feet"));
  if (!head) throw new Error(`${key}: не разобрана атака — ${text}`);
  const [, way, kind, bonus, oak, reach, near, far, target, hitText] = head;
  if (!(target in aimed)) throw new Error(`${key}: цель «${target}»`);
  if (target.includes("not grappled")) simplified.push(`${key}: цель, которую крокодил не держит`);
  const { parts, other, tail } = damageOf(hitText);
  const make = (suffix, label, mode, reach, long, parts, more, toHit = +bonus) => ({ id: id + suffix, name: name + label, cost, ...(own.choose ? { choose: own.choose } : {}), target: { ...one(reach), ...(long ? { long } : {}), ...aimed[target] },
    check: { kind: "attack", mode, bonus: { fixed: toHit } }, outcome: { hit: [...(parts.length ? [{ kind: "damage", parts }] : []), ...more], ...(own.crit ? { crit: own.crit } : {}) }, ...(kind === "Spell" || own.tags ? { tags: ["magical"] } : {}) });
  // Урон зависит от того, что источник знает словами: облик, половина стаи, метнули или ударили. Каждому случаю своя запись.
  const [, inMelee] = tail.match(/^ in melee or \d+ \((\d+d\d+ ?[+-] ?\d+)\) piercing damage at range\.?$/) ?? [], swarm = tail.match(/^ if the swarm has half of its hit points or fewer/), large = tail.match(/^ while enlarged/), small = tail.match(/^ in Small or Medium form/);
  const oaken = oak && hitText.match(/or \d+ \((\d+d\d+ \+ \d+)\) bludgeoning damage with shillelagh\.?$/);
  const { hit: more, left, narrow } = riders(key, inMelee || oaken ? "" : tail.slice((swarm ?? large ?? small ?? [""])[0].length), own);
  if (left) leftovers.push(`${key}: ${left}`);
  const reason = own.manual ? `${own.manual}. ${byMaster}` : narrow && narrowText(narrow), list = [];
  const push = (...v) => list.push({ ...make(...v), ...(reason ? { manual: { reason } } : {}) }), both = (suffix, label, parts, thrown = parts) => {
    if (way !== "Ranged") push(suffix, label, "melee", +reach, undefined, parts, more);
    if (way !== "Melee") push(suffix + (way === "Ranged" ? "" : ":thrown"), label, "ranged", +near, +far || undefined, thrown, more);
  };
  both("", "", parts, inMelee ? [{ dice: dice(inMelee), type: "piercing" }] : parts);
  if (swarm) both(":half", " (половина стаи)", other);
  if (large) both(":enlarged", " (увеличен)", other);
  if (small) both(":small", "", other);
  if (oaken) push(":shillelagh", " (с заклинанием «Дубинка»)", "melee", +reach, undefined, [{ dice: dice(oaken[1]), type: "bludgeoning" }], [], +oak);
  if (own.variant) { const [suffix, label, over] = own.variant; list.push({ ...make(":" + suffix, `: ${label}`, "melee", +reach, undefined, [], []), ...over }); }
  return list;
}

/** Дыхания, облики страха и другие действия без броска атаки. */
function powers(who, id, name, text, cost) {
  const key = `${who}/${id}`, own = special[key] ?? {}, base = { id, name, cost, target: { kind: "self" }, outcome: {} }, reason = own.manual ? `${own.manual}. ${byMaster}` : byMaster;
  if (own.note) simplified.push(`${key}: ${own.note}`);
  if (own.act) return { ...base, ...own.act, ...(own.manual ? { manual: { reason } } : {}) };
  const magical = /\bmagic(?:al|ally)?\b/.test(text) ? { tags: ["magical"] } : {};
  const heal = text.match(/touches another creature(?: with its horn)?\. The target magically regains \d+ \((\d+d\d+ \+ \d+)\) hit points/);
  if (heal) return { ...base, target: one(5, { who: "ally" }), outcome: { always: [{ kind: "heal", dice: dice(heal[1]) }, ...[["poisoned", /poison/], ["blinded", /blindness/], ["deafened", /deafness/]].flatMap(([c, r]) => r.test(text) ? [{ kind: "end", what: "condition", id: c }] : [])] }, ...magical };
  const cone = text.match(/(\d+)-foot cone/), line = text.match(/(\d+)-foot line that is (\d+) feet wide/) ?? text.match(/line(?: of lightning)? that is (\d+) feet long and (\d+) feet wide/), presence = text.match(/^Each creature (?:of the [\w-]+'s choice )?(?:that is )?within (\d+) feet of (?:the \w+|it)(?: and aware of it| that can see the light)?/) ?? text.match(/Each creature within (\d+) feet of the \w+ that can see the light/);
  const target = cone ? { kind: "area", shape: "cone", size: +cone[1], reach: 0, from: "self" } : line ? { kind: "area", shape: "line", size: +line[1], width: +line[2], reach: 0, from: "self" } : presence ? around(+presence[1], /'s choice/.test(text) ? { exempt: "chosen" } : {}) : undefined;
  const must = text.match(/must (?:succeed on|make) a DC (\d+) (\w+) saving throw(.*)$/);
  if (target && must) {
    const dc = +must[1], ability = abilityOf(must[2]), s = must[3].trim();
    const taking = s.match(new RegExp(`^, taking \\d+ \\((\\d+d\\d+)\\) (${damageTypes}) damage on a failed save, or half as much damage on a successful one\\.(?: Being underwater doesn't grant resistance against this damage\\.)?$`));
    const be = s.match(new RegExp(`^or (?:be|become|fall) (${states}) for (\\d+) (minute|hour)s?\\.(?: A creature can repeat the saving throw at the end of each of its turns,(?: with disadvantage if the \\w+ is within line of sight,)? ending the effect on itself on a success\\.)?(.*)$`));
    const fail = taking ? [hurt(taking[1] + " " + taking[2])] : [], used = immune(id); let success, left = taking ? "" : s;
    if (be) {
      left = be[4].trim();
      const wakes = /^This effect ends for a creature if the creature takes damage or someone uses an action to wake it\.$/.test(left), once = /^If a creature's saving throw is successful or the effect ends for it, the creature is immune to the [\w -]+'s [\w ]+ for the next 24 hours ?\.$/.test(left);
      if (wakes || once) left = "";
      if (once) success = [used];
      fail.push(state(be[1], lasting(+be[2], be[3]), { ...(/can repeat/.test(s) ? { retry: again(ability, dc) } : {}), ...(wakes ? { endsOn: ["hurt", "shaken"] } : {}), ...(once ? { onEnd: [used] } : {}) }));
    }
    const push = s.match(/^\. On a failed save, the creature is pushed (\d+) feet away from the dragon\.$/);
    if (push) { fail.push({ kind: "move", feet: { fixed: +push[1] }, how: "push" }); left = ""; }
    if (/^\. On a failed save, the creature can't use reactions, its speed is halved/.test(s)) { fail.push(slowed(ability, dc), ask(slowedText)); left = ""; }
    if (/^or have disadvantage on Strength-based attack rolls, Strength checks, and Strength saving throws for 1 minute\. A creature can repeat/.test(s)) { fail.push(lay("weakened", "Ослабление", "damage:poison", min(1), [{ to: ["attack", "check", "save"], ability: "str", mode: "disadvantage" }], { retry: again(ability, dc) })); left = ""; }
    if (!left && fail.length) return { ...base, target, check: saveCheck(ability, dc, !!taking), outcome: { fail, ...(success ? { success } : {}) }, ...magical };
    leftovers.push(`${key}: ${left || s}`);
  }
  const aim = text.match(/\b(?:one|a) (?:Small or smaller |Medium or smaller |Large or smaller )?(?:creature|humanoid|target)\b[^.]*?within (\d+) feet/i), held = /creature[s]? (?:it is )?grappl|target it is grappling|creature it is grappling|creature grappled by it/.test(text);
  return { ...base, target: held ? one(10, { only: { grappledByActor: true } }) : aim ? one(+aim[1], { who: "any" }) : { kind: "self" }, ...magical, manual: { reason } };
}

const usage = text => { const [, from] = text?.match(/^Recharge (\d)/i) ?? [], [, times] = text?.match(/^(\d)\/Day/i) ?? []; return from ? [{ recharge: +from }] : times ? [{ perDay: +times }] : /^Recharges? after/i.test(text ?? "") ? [{ perDay: 1 }] : []; };

// ── Заклинания ──
/** Заклинание существа — запись общего каталога с числами из его карточки. В файл уходит вызов, а не копия. */
function spellAct(q, { dc, modifier, level }, mod) {
  const id = q.url.split("/").at(-1), record = spellRecord(id), by = { ...(dc == null ? {} : { dc }), ...(modifier == null ? {} : { attack: modifier }), mod, ...(level ? { level } : {}) };
  if (!record) throw new Error("Нет в каталоге заклинаний: " + id);
  const limit = q.usage?.type === "per day" ? { perDay: q.usage.times } : q.usage && record.spell.level ? "will" : undefined;
  return Object.defineProperty(creatureSpell(record, by, limit), "cast", { value: [id, by, ...(limit ? [limit] : [])] });
}
/** Эти два заклинания названы в самой фразе, без кавычек. */
const unquoted = { archmage: ["Маскировка", "Невидимость"] };
function spells(m, x, scores) {
  const en = m.text.split("\n"), ru = russianCards[m.id].text.split("\n"), acts = []; let slots;
  for (const { name, spellcasting: c } of x.special_abilities ?? []) if (c) {
    const [from, to] = range(m.text, new RegExp("^" + name.replace(/ \(.*/, "").replace(/[().]/g, "\\$&")), /^(?!Cantrips|\d(?:st|nd|rd|th) level|At will|\d\/day)/i), names = [...unquoted[m.id] ?? [], ...ru.slice(from - 1, to).flatMap(l => [...l.matchAll(/«([^»]+)»/g)].map(v => v[1]))];
    if (names.length !== c.spells.length) throw new Error(`${m.id}: заклинаний ${c.spells.length}, русских имён ${names.length}`);
    const [, listed] = en[from - 1].match(/spell save DC (\d+)/) ?? [], [, hit] = en[from - 1].match(/\+(\d+) to hit with spell/) ?? [];
    c.spells.forEach((q, i) => acts.push(spellAct(q, { dc: listed && +listed, modifier: hit && +hit, level: c.level }, Math.floor((scores[c.ability.index] - 10) / 2), names[i])));
    if (c.slots) slots = Array.from({ length: Math.max(...Object.keys(c.slots).filter(k => c.slots[k])) }, (_, i) => c.slots[i + 1] ?? 0);
  }
  return { acts, slots };
}

// ── Вне своего хода: реакции, легендарные действия, регенерация ──
const event = (trigger, more = {}) => ({ kind: "event", trigger, ask: true, ...more }), afterTurn = event("otherTurnEnd"), reaction = [{ economy: "reaction" }], itself = { kind: "self" };
const jump = feet => ({ target: itself, outcome: { always: [{ kind: "move", feet: { fixed: feet }, how: "teleport" }] }, tags: ["magical"] }), pace = (times, more) => ({ target: itself, outcome: { always: [{ kind: "move", feet: { of: "speed", who: "actor", ...(times ? { times } : {}) }, how: "self", ...more }] } });
const using = (...ids) => ({ target: itself, outcome: { always: [{ kind: "use", mechanic: ids[0] }] }, ...(ids.length > 1 ? { choose: [{ key: "act", from: ids }], alt: { act: Object.fromEntries(ids.slice(1).map(id => [id, { always: [{ kind: "use", mechanic: id }] }])) } } : {}) });
/** Заклинание из своих, которое накладывают одним действием. */
const casting = (acts, suits) => using(...acts.filter(a => a.spell && suits(a) && a.cost.some(c => c.economy === "action") && (a.when?.kind ?? "turn") === "turn").map(a => a.id));
const search = { target: itself, outcome: { always: [{ kind: "use", mechanic: "base:search" }] } };
/** Чего общий разбор не прочтёт. {} — решает мастер, его слова берутся из карточки. */
const legends = {
  // Дальности у «Психического слива» книга не называет.
  "aboleth/psychic-drain": { target: one(1000, { only: { condition: ["charmed"] } }), outcome: { always: [hurt("3d6 psychic"), { kind: "heal", dice: { of: "dealt", type: "psychic" }, to: "actor" }] } }, "solar/teleport": jump(120), "androsphinx/teleport": jump(120), "gynosphinx/teleport": jump(120), "androsphinx/cast-a-spell": acts => casting(acts, () => true), "gynosphinx/cast-a-spell": acts => casting(acts, () => true),
  "solar/searing-burst": { target: around(10, { exempt: "chosen" }), check: saveCheck("dex", 23, true), outcome: { fail: [hurt("4d6 fire", "4d6 radiant")] }, tags: ["magical"] },
  "solar/blinding-gaze": { target: one(30, { sight: true }), check: saveCheck("con", 15), outcome: { fail: [state("blinded", hold)] } },
  "kraken/tentacle-attack-or-fling": using("tentacle", "fling"), "kraken/ink-cloud": {}, "lich/cantrip": acts => casting(acts, a => a.spell.level === 0),
  "lich/frightening-gaze": { target: one(10, { sight: true }), check: saveCheck("wis", 18), outcome: { fail: [state("frightened", min(1), { retry: again("wis", 18), onEnd: [immune("legend-frightening-gaze")] })], success: [immune("legend-frightening-gaze")] }, tags: ["magical"] },
  "lich/disrupt-life": { target: around(20, { only: { notType: ["undead"] } }), check: saveCheck("con", 18, true), outcome: { fail: [hurt("6d6 necrotic")] }, tags: ["magical"] },
  "mummy-lord/attack": using("rotting-fist", "dreadful-glare"), "mummy-lord/channel-negative-energy": {}, "mummy-lord/whirlwind-of-sand": { target: itself, outcome: { always: [{ kind: "move", feet: { fixed: 60 }, how: "self", provokes: false }] }, tags: ["magical"] },
  "mummy-lord/blinding-dust": { target: around(5), check: saveCheck("con", 16), outcome: { fail: [state("blinded", [{ edge: endOfTurn, skip: 1 }])] }, tags: ["magical"] },
  "mummy-lord/blasphemous-word": { target: around(10, { only: { notType: ["undead"] } }), check: saveCheck("con", 16), outcome: { fail: [state("stunned", sourceTurn)] }, tags: ["magical"] },
  "tarrasque/attack": using("claw", "tail"), "tarrasque/chomp": using("bite", "swallow"), "tarrasque/move": pace(0.5), "vampire/move": pace(undefined, { provokes: false }),
  "unicorn/shimmering-shield": { target: one(60, { who: "ally", sight: true }), outcome: { always: [lay("shimmering-shield", "Мерцающий щит", "spell:shield", sourceTurn, [{ stat: "ac", flat: 2 }])] }, tags: ["magical"] },
  "unicorn/heal-self": { target: itself, outcome: { always: [{ kind: "heal", dice: dice("2d8+2") }] }, tags: ["magical"] },
};
const replies = {
  "chain-devil/unnerving-mask": { when: event("turnStart", { by: "other" }), target: one(30, { sight: true }), check: saveCheck("wis", 14), outcome: { fail: [state("frightened", [{ edge: endOfTurn, skip: 0 }])] } },
  "shrieker/shriek": { when: event("enter", { by: "other" }), target: one(30) }, // Спасбросок удался — камень пойман, урона нет.
  "stone-giant/rock-catching": { when: event("attackKnown"), if: { hit: true, strike: { mode: "ranged", type: ["bludgeoning"] } }, target: itself, check: saveCheck("dex", 10), outcome: { success: [{ kind: "outcome", set: "miss" }] } }, // SRD 5.1, с. 337–338. Сам делит мастер: второй такой же моб и хиты пополам.
  "black-pudding/split": { when: event("damaged"), if: { tookDamage: ["lightning", "slashing"] } }, "ochre-jelly/split": { when: event("damaged"), if: { tookDamage: ["lightning", "slashing"] } }, // Кто носит амулет, стол не знает: об этом напоминает вопрос.
  "shield-guardian/shield": { when: event("attackKnown", { by: "other" }), if: { hit: true }, target: one(5, { who: "ally" }), outcome: { always: [lay("shield-guardian", "Прикрытие", "spell:shield", [{ uses: 1 }], [{ stat: "ac", flat: 2 }])] } },
};
/** Заголовок строки карточки, русский заголовок и русский текст. */
const headed = (en, ru) => { const [, name, note, body] = clean(en).match(/^([A-Z][^.:(]{1,60}?)(?: \(([^)]*)\))?\. (.*)$/) ?? [], [, label, said] = ru.match(/^([^.:«(]+?)(?: \([^)]*\))?\. (.*)$/) ?? []; return name && { id: slug(name), note, body, label, said }; };
const words = said => ({ target: itself, outcome: {}, manual: { reason: said } });
function answersOf(who, en, ru, acts) {
  const out = [], rows = title => { const at = en.indexOf(title); if (at < 0) return []; const to = en.findIndex((l, i) => i > at && /^(?:Legendary Actions|Variant.*)$/.test(l)); return en.slice(at + 1, to < 0 ? undefined : to).map((l, i) => headed(l, ru[at + 1 + i])).filter(Boolean); };
  for (const { id, body, label, said } of rows("Reactions")) {
    const [, plus] = body.match(/ adds (\d+) to its AC against one melee attack that would hit it\./) ?? [], own = replies[`${who}/${id}`];
    if (!plus && !own) throw new Error(`${who}: реакция ${id} не разобрана`);
    out.push({ id, name: label, cost: reaction, ...(plus ? { when: event("attackKnown"), if: { hit: true, strike: { mode: "melee" }, attacker: "visible" }, target: itself, outcome: { always: [lay("parry", "Парирование", "spell:shield", [{ uses: 1 }], [{ stat: "ac", flat: +plus }])] } } : own.outcome ? own : { ...words(said), ...own }) });
  }
  const named = text => { const at = slug(text), found = acts.find(a => a.id === at || a.id === at + "s"); if (!found) throw new Error(`${who}: легендарное действие ссылается на «${text}»`); return found.id; };
  const list = rows("Legendary Actions").filter(v => !/^The [\w ]+ can take \d legendary actions/.test(v.body) && v.id);
  for (const { id, note, body, label, said } of list) {
    const cost = [{ legendary: +(note?.match(/^Costs (\d) Actions$/)?.[1] ?? 1) }], rule = legends[`${who}/${id}`], own = typeof rule === "function" ? rule(acts) : rule;
    const wings = body.match(/^The dragon beats its wings\. Each creature within (\d+) feet of the dragon must succeed on a DC (\d+) Dexterity saving throw or take \d+ \((\d+d\d+ \+ \d+)\) bludgeoning damage and be knocked prone\. The dragon can then fly up to half its flying speed\.$/);
    const other = body.match(/^The [\w ]+? (?:makes (?:one|a) (?!Wisdom|attack with)([\w ]+?)(?: attack)?|makes one attack with its ([\w ]+)|uses (?:its )?([\w ]+))\.$/);
    const does = own ? own.outcome ? own : words(said) : wings ? { target: around(+wings[1]), check: saveCheck("dex", +wings[2]), outcome: { fail: [hurt(wings[3].replace(/ /g, "") + " bludgeoning"), state("prone", hold)], always: [{ kind: "move", feet: { of: "speed", who: "actor", mode: "fly", times: 0.5 }, how: "self" }] } }
      : / Wisdom \(Perception\) check\.$/.test(body) ? search : other ? using(named(other[1] ?? other[2] ?? other[3])) : undefined;
    if (!does) throw new Error(`${who}: легендарное действие ${id} не разобрано — ${body}`);
    out.push({ id: "legend-" + id, name: label, when: afterTurn, cost, ...does });
  }
  return out;
}
/** Условия — SRD 5.1, карточки они, стража-щита, тролля, вампира и его порождения. Святая вода и есть урон излучением. */
function regenerationOf(who, body) {
  const [, feet] = body.match(/regains (\d+) hit points at the start of its turn/) ?? [], hot = body.match(/takes (\w+)(?: or (\w+))? damage/), alive = /if it has at least 1 hit point/.test(body);
  if (!feet) throw new Error(who + ": регенерация не разобрана");
  return { id: "regeneration", when: { kind: "event", trigger: "turnStart", ask: false }, cost: [], if: { ...(alive ? { hp: "positive" } : {}), ...(hot ? { notTookDamage: [hot[1], hot[2]].filter(Boolean) } : {}), ...(/in sunlight or running water/.test(body) ? { notIn: ["sunlight", "running-water"] } : {}) },
    target: itself, outcome: { always: [{ kind: "heal", dice: { fixed: +feet } }] } };
}

// ── Ауры и урон в начале хода, SRD 5.1 ──
const nextStart = [{ edge: startOfTurn, skip: 0 }], own = event("turnStart", { ask: false }), others = event("turnStart", { by: "other", ask: false }), everybody = { who: "any" };
/** «Дотронулся или попал рукопашной атакой, стоя в 5 футах». Прикосновение решает мастер: стол его не видит. */
const sears = damage => [{ id: "touch", when: event("attackKnown", { ask: false }), if: { hit: true, strike: { mode: "melee" } }, target: one(5, everybody), outcome: { always: [hurt(damage)] } }];
const stench = (reach, dc, id = "stench") => [{ when: others, target: one(reach, everybody), check: saveCheck("con", dc), outcome: { fail: [state("poisoned", nextStart)], success: [immune(id)] } }];
/** Взгляд можно не встречать: игрок отводит глаза, поэтому каждый раз спрашивает мастер. */
const gaze = event("turnStart", { by: "other" });
/** Ключ — «кто/особенность». id — двойник после двоеточия, когда у особенности две части. partly — сделана только часть. */
const auras = {
  "balor/fire-aura": [{ when: own, target: around(5), outcome: { always: [hurt("3d6 fire")] } }, ...sears("3d6 fire")],
  "azer/heated-body": sears("1d10 fire"), "remorhaz/heated-body": sears("3d6 fire"), "salamander/heated-body": sears("2d6 fire"), "fire-elemental/fire-form": sears("1d10 fire"), "black-pudding/corrosive-form": sears("1d8 acid"),
  "barbed-devil/barbed-hide": [{ when: own, target: around(30, { only: { grapplesActor: true } }), outcome: { always: [hurt("1d10 piercing")] } }],
  "hezrou/stench": stench(10, 14), "ghast/stench": stench(5, 10),
  "pit-fiend/fear-aura": [{ when: others, if: { capable: true }, target: one(20), check: saveCheck("wis", 21), outcome: { fail: [state("frightened", nextStart)], success: [immune("fear-aura")] } }],
  "gibbering-mouther/aberrant-ground": [{ when: others, target: one(10, everybody), check: saveCheck("str", 10), outcome: { fail: [lay("aberrant-ground", "Вязкая земля", "condition:restrained", nextStart, [{ stat: "speed", times: 0 }])] } }],
  "gibbering-mouther/gibbering": [{ when: others, if: { capable: true }, target: one(20, everybody), check: saveCheck("wis", 10), outcome: { fail: [lay("gibbering", "Бормотание", "condition:charmed", nextStart, [{ forbid: ["reaction"] }]),
    ask("Цель бросает к8. 1–4: ничего не делает. 5–6: без действия и бонусного, уходит на всю скорость в случайную сторону. 7–8: рукопашная атака по случайному существу рядом, если некого — ничего")] } }],
  "basilisk/petrifying-gaze": [{ when: gaze, if: { capable: true }, target: one(30, { sight: true, who: "any" }), check: saveCheck("con", 12), outcome: { fail: [stone("con", 12, hold)] }, tags: ["magical"] }],
  "medusa/petrifying-gaze": [{ when: gaze, if: { capable: true }, target: one(30, { sight: true, who: "any" }), check: saveCheck("con", 14), outcome: { fail: [stone("con", 14, hold), ask("Провал на 5 и больше: цель окаменела сразу")] } }],
  "sea-hag/horrific-appearance": [{ when: gaze, target: one(30, { sight: true, who: "any", only: { type: ["humanoid"] } }), check: saveCheck("wis", 11), outcome: { fail: [state("frightened", min(1), { retry: again("wis", 11), onEnd: [immune("horrific-appearance")] })], success: [immune("horrific-appearance")] } }],
};
/** Что из книги в записи не помещается. */
const lesser = new Set(["fire-elemental/fire-form", "black-pudding/corrosive-form", "gibbering-mouther/aberrant-ground"]);
const met = new Set();

// ── Особенности и защиты с условием ──
const absorb = { text: "Проверьте лечение от поглощения урона." };
/** Что из особенности берёт стол. Остальные в карточке с книгой. */
const gifts = {
  "magic-resistance": { saves: "magic" }, "limited-magic-immunity": { saves: "magic", asks: [{ at: "cast", upTo: 6, text: "Уточните, согласна ли цель принять эффект заклинания." }] },
  // Ещё яд, иллюзии, очарование и паралич: их стол у спасброска не различает.
  "duergar-resilience": { saves: "spells", partly: true }, "magic-weapons": { weapons: "magical" }, "angelic-weapons": { weapons: "magical", counted: true }, "hellish-weapons": { weapons: "magical", counted: true },
  reactive: { reacts: "everyTurn" }, brute: { counted: true }, "heated-weapons": { counted: true }, "pack-tactics": { counted: true }, spellcasting: { counted: true }, "innate-spellcasting": { counted: true }, evasion: { evasion: true }, flyby: { flyby: true }, swarm: { shares: true },
  "undead-fortitude": { asks: [{ at: "down", unless: { crit: true, type: ["radiant"] }, text: "Проверьте спасбросок стойкости нежити перед падением до нуля хитов." }] }, relentless: { asks: [{ at: "down", text: "Проверьте возможность остаться с одним хитом." }] },
  "fire-absorption": { asks: [{ at: "damage", type: "fire", ...absorb }] }, "lightning-absorption": { asks: [{ at: "damage", type: "lightning", ...absorb }] }, "acid-absorption": { asks: [{ at: "damage", type: "acid", ...absorb }] },
  "damage-transfer": { asks: [{ at: "damage", text: "Проверьте распределение урона между существами." }] }, "reflective-carapace": { asks: [{ at: "cast", aim: ["line", "ranged", "darts"], text: "Проверьте отражение заклинания панцирем." }] },
  "sunlight-weakness": { asks: [{ at: "save", text: "Проверьте, находится ли цель на солнечном свету." }] },
};
function traitsOf(who, en, ru, acts) {
  const from = en.findIndex(l => l.startsWith("Challenge ")) + 1, to = en.findIndex((l, i) => i >= from && /^(?:Actions|Reactions|Legendary Actions)$/.test(l)), traits = [], more = []; let resist;
  en.slice(from, to < 0 ? undefined : to).forEach((l, i) => {
    const row = headed(l, ru[from + i]); if (!row) return;
    const { id, note, body, label } = row; if (!label) throw new Error(`${who}: нет русского заголовка — ${ru[from + i]}`);
    const quick = acts.filter(a => a.id.startsWith(id + ":")).map(a => a.id), trait = { id, name: label, ...gifts[id], ...(/^keen-/.test(id) && id !== "keen-sight" ? { keen: true } : {}), ...(quick.length ? { acts: quick } : {}), ...(/\bHide action\b/.test(body) && !quick.includes(id + ":hide") ? { partly: true } : {}) };
    if (id === "regeneration") { more.push({ name: label, ...regenerationOf(who, body) }); trait.acts = [id]; }
    if (auras[`${who}/${id}`]) {
      met.add(`${who}/${id}`);
      const list = auras[`${who}/${id}`].map(({ id: part, ...rest }) => ({ id: part ? `${id}:${part}` : id, name: label, cost: [], ...rest }));
      more.push(...list); trait.acts = list.map(a => a.id);
      if (lesser.has(`${who}/${id}`)) trait.partly = true;
    }
    if (id === "legendary-resistance") { resist = +note.match(/^(\d)\/Day$/)[1]; more.push({ id: "legend-resist", name: label, when: event("saveFailed"), cost: [{ perDay: resist }], target: itself, outcome: { always: [{ kind: "outcome", set: "success" }] } }); trait.acts = ["legend-resist"]; }
    traits.push(trait);
  });
  return { traits, more, resist };
}
const beaten = "bludgeoning|piercing|slashing", stuff = { silvered: "silver", adamantine: "adamantine" };
const wardsOf = text => [["Damage Vulnerabilities", "weak"], ["Damage Resistances?", "resist"], ["Damage Immunities", "immune"]].flatMap(([title, how]) => (line(text, title) ?? "").split("; ").flatMap(v => {
  if (!/\bfrom | that /.test(v)) return [];
  if (v === "damage from spells") return [{ how, damage: "all", from: "spells" }];
  const damage = v.match(new RegExp(beaten, "g")), except = stuff[v.match(/silvered|adamantine/)?.[0]];
  if (/^piercing from magic weapons wielded by good creatures$/.test(v)) return [{ how, damage, from: "magical", ask: "Проверьте магическое оружие и мировоззрение атакующего." }];
  if (/\(from stoneskin\)$/.test(v)) return [{ how, damage, from: "nonmagical", ask: "Проверьте действие «Каменной кожи»." }];
  if (!/ from nonmagical attacks(?:$| that aren't (?:silvered|adamantine)$| not made with silvered weapons$)/.test(v)) throw new Error("Защита не разобрана: " + v);
  return [{ how, damage, from: "nonmagical", ...(except ? { except } : {}) }];
}));
/** Из чего сделано, SRD 5.1, с. 263–264, 306, 309, 315, 317, 331. Плоть голема органическая. */
const inorganic = { "animated-armor": true, "flying-sword": true, "earth-elemental": true, gargoyle: true, "clay-golem": true, "iron-golem": true, "stone-golem": true, "ice-mephit": true, "flesh-golem": false };
/** Слова мастеру о проваленном спасброске после попадания, SRD 5.1, с. 307. */
const hitRulings = { drow: "Спасбросок провален. Цель отравлена на 1 час, при итоге 8 или ниже также без сознания. Цель проснётся от урона или если другое существо действием её растормошит." };
const magicOf = text => { const [, word, dc, attack] = text.match(/spellcasting ability is (\w+)(?:\s+\(spell save DC (\d+)(?:,\s+\+(\d+)\s+to\s+hit)?)?/) ?? []; return word && { ability: abilityOf(word), ...(dc ? { dc: +dc } : {}), ...(attack ? { attack: +attack } : {}) }; };

// ── Мультиатака ──
const numbers = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6 };
/** Число берётся из текста: в источнике листа у ветерана два коротких меча. */
function multiOf(who, text, acts) {
  const sets = multis[who];
  if (sets) return sets.map(set => Object.entries(set).map(([id, n]) => { if (!acts.some(a => a.id === id)) throw new Error(`${who}: в мультиатаке нет действия ${id}`); return { id, n }; }));
  const s = clean(text).toLowerCase(), found = acts.filter(a => !a.id.includes(":") && !a.spell).flatMap(a => {
    const word = a.id.replace(/-/g, " ").replace(/s$/, ""), m = s.match(new RegExp(`\\b(${Object.keys(numbers).join("|")})\\b(?: \\w+){0,3}? ${word}`)) ?? s.match(new RegExp(`\\buses?(?: its)? ${word}`));
    return m ? [{ id: a.id, n: numbers[m[1]] ?? 1, at: m.index }] : [];
  }).sort((a, b) => a.at - b.at);
  if (found.length) return [found.map(({ id, n }) => ({ id, n }))];
  // «Две рукопашные атаки» при одном рукопашном оружии.
  const [, n] = s.match(/makes (\w+) melee attacks/) ?? [], melee = acts.filter(a => a.check?.mode === "melee" && !a.spell && !a.id.includes(":"));
  if (n && melee.length === 1) return [[{ id: melee[0].id, n: numbers[n] }]];
  throw new Error(`${who}: мультиатака не разобрана — ${text}`);
}

// ── Существо ──
const line = (text, title) => text.match(new RegExp(`^${title} (.+)$`, "m"))?.[1];
const pack = { to: ["attack"], mode: "advantage", when: { pack: true }, label: "Тактика стаи" };
const conditionIds = new Set("blinded charmed deafened frightened grappled incapacitated invisible paralyzed petrified poisoned prone restrained stunned unconscious".split(" "));
function creatureOf(m) {
  const x = source.get(m.id); if (!x) return undefined;
  const { text } = m, scores = Object.fromEntries(abilities.map((a, i) => [a, m.stats[i]])), pairsOf = title => Object.fromEntries((line(text, title) ?? "").split(", ").filter(Boolean).map(v => { const [, name, sign, n] = clean(v).match(/^(.+) ([+-])(\d+)/); return [name, sign === "-" ? -n : +n]; }));
  const roll = dice(clean(line(text, "Hit Points").match(/\((.+?)\)/)[1])), usual = Math.floor(roll.n * (roll.d + 1) / 2 + (roll.plus ?? 0));
  // «От немагических атак» модель не выражает: такие защиты стол читает из текста.
  const plain = title => (line(text, title) ?? "").split(";").filter(v => !/ from | that /.test(v)).flatMap(v => v.split(/,? and |, /)).map(v => v.trim()).filter(Boolean);
  const mods = [...(/^Pack Tactics\./m.test(text) ? [pack] : []), ...[["Damage Immunities", "immune"], ["Damage Resistances", "resist"], ["Damage Vulnerabilities", "weak"]].flatMap(([title, how]) => { const damage = plain(title); return damage.length ? [{ damage, how }] : []; }),
    ...(c => c.length ? [{ conditionImmune: c }] : [])(plain("Condition Immunities").filter(c => conditionIds.has(c)))];
  // «Только в облике крысы» — чувство облика, а не записи. \b держит число целым: без него от «60» оставалось «6».
  const senses = Object.fromEntries([...(line(text, "Senses") ?? "").matchAll(/(darkvision|blindsight|truesight|tremorsense) (\d+)\b(?! ft\. \([a-z]+ form only\))/g)].map(v => [v[1], +v[2]]));
  const en = text.split("\n"), ru = russianCards[m.id].text.split("\n"), [from, to] = range(text, /^Actions$/, /^(?:Reactions|Legendary Actions)$/), acts = []; let multi, group;
  if (en.length !== ru.length) throw new Error(`${m.id}: строк ${en.length}, русских ${ru.length}`);
  const bare = name => name.replace(/ \([^)]*\)$/, "").replace(/s$/, ""), listed = new Set((x.actions ?? []).map(a => bare(a.name)));
  for (let i = from; i < to; i++) {
    const [, name, note, body] = en[i].match(/^([A-Z][^.:(]{1,60}?)(?: \(([^)]*)\))?\. (.*)$/) ?? [], label = ru[i].match(/^([^.(]+?)(?: \([^)]*\))?\. /)?.[1];
    if (/^Variant/.test(en[i])) break;
    if (!name) continue;
    const said = clean(body), limit = usage(clean(note ?? "")), id = slug(name);
    if (group && / Breath$/.test(name) && !listed.has(bare(name))) { acts.push(powers(m.id, `${group.id}:${slug(name.replace(/ Breath$/, ""))}`, label, said, group.cost)); continue; }
    group = undefined;
    // Чего нет в источнике, то вариант или пояснение. «Изменение облика» у трёх драконов источник пропустил.
    if (!listed.has(bare(name)) && name !== "Change Shape") continue;
    if (name === "Multiattack") { multi = body; continue; }
    if (/^The dragon uses one of the following breath weapons/.test(said)) { group = { id, cost: [act, ...limit] }; continue; }
    const { after, only, hit: then } = special[`${m.id}/${id}`] ?? {}, blow = after && acts.find(a => a.id === after);
    if (blow) acts.push({ ...blow, id, blow: after, name: label, cost: [act, ...limit], target: { ...blow.target, only }, outcome: { hit: [blow.outcome.hit.find(e => e.kind === "damage"), ...then] } });
    else if (/ Attack: /.test(said)) acts.push(...attacks(m.id, id, label, said, [act, ...limit]));
    else acts.push(powers(m.id, id, label, said, [act, ...limit]));
  }
  const looks = forms[m.id]?.map(f => ({ ...f, acts: [...f.acts, "change-shape"] }));
  if (looks && !acts.some(a => a.id === "change-shape")) acts.push({ id: "change-shape", name: "Изменение облика", cost: [act], target: { kind: "self" }, outcome: {}, manual: { reason: byMaster } });
  const cast = spells(m, x, scores);
  acts.push(...cast.acts);
  const sets = multi && multiOf(m.id, multi, acts), saves = Object.fromEntries(Object.entries(pairsOf("Saving Throws")).map(([k, v]) => [abilityOf(k), v])), skills = Object.fromEntries(Object.entries(pairsOf("Skills")).map(([k, v]) => [slug(k), v]));
  // «Ловкий побег», «Хитрое действие»: Рывок и Отход бонусным действием. Прячет моба сам мастер, поэтому особенность с Засадой помечена partly.
  for (let i = 0; i < from; i++) {
    const [, name, list] = clean(en[i]).match(/^([A-Z][^.]*)\. (?=.*\bbonus action\b).*\btake the (.*?) action\b/) ?? [], label = ru[i].match(/^([^.]+)\. /)?.[1];
    for (const way of ["dash", "disengage"]) if (list?.toLowerCase().split(/\W+/).includes(way)) acts.push({ id: `${slug(name)}:${way}`, name: `${label}: ${basicNames["base:" + way]}`,
      cost: [{ economy: "bonus" }], target: { kind: "self" }, outcome: { always: [{ kind: "use", mechanic: "base:" + way }] }, art: "feature:base:" + way });
  }
  const { traits, more, resist } = traitsOf(m.id, en, ru, acts), replied = answersOf(m.id, en, ru, acts), wards = wardsOf(text), magic = magicOf(text), said = line(russianCards[m.id].text, "Языки"), legendary = +text.match(/ can take (\d) legendary actions/)?.[1] || undefined;
  acts.push(...more, ...replied);
  const cr = m.cr.split("/").reduce((a, b) => a / b), mastery = Math.max(2, Math.ceil(cr / 4) + 1);
  return { page: m.page, creature: { id: m.id, name: ru[0], type: m.type === "swarm" ? text.match(/ swarm of Tiny (\w+?)s\b/)[1] : m.type, size: m.size, ac: m.ac, hp: { dice: roll, ...(usual === m.hp ? {} : { own: m.hp }) }, scores, saves, skills, speeds: m.speeds, senses, passive: +line(text, "Senses").match(/passive Perception (\d+)/)[1], ...(said && said !== "—" ? { languages: said } : {}), cr: m.cr, mastery, mods,
    ...(wards.length ? { wards } : {}), ...(traits.length ? { traits } : {}), ...(magic ? { magic } : {}), ...(looks ? { forms: looks } : {}), ...(legendary ? { legendary } : {}), ...(resist ? { legendaryResist: resist } : {}), ...(plain("Condition Immunities").includes("exhaustion") ? { exhaustionImmune: true } : {}), ...(m.id in inorganic ? { inorganic: inorganic[m.id] } : {}), ...(m.id in hitRulings ? { hitRuling: hitRulings[m.id] } : {}),
    acts, ...(sets ? { multi: sets } : {}), ...(cast.slots ? { slots: cast.slots } : {}),
    // Тролль умирает, только если начал ход с 0 хитов и не восстановился. «Туманный побег» вампира решает мастер.
    onZero: /dies only if it starts its turn with 0 hit points/.test(text) ? { waitTurn: true } : "dies" } };
}

/** «Спасбросок от волшебного окаменения» после обычного укуса, SRD 5.1, с. 267. */
const magicSaves = ["cockatrice/bite"];
function enchant(row) {
  for (const a of row?.creature.acts ?? []) if (magicSaves.includes(`${row.creature.id}/${a.id}`)) for (const e of a.outcome.hit) if (e.kind === "check") e.check = { ...e.check, magical: true };
  return row;
}
const built = monsters.flatMap(m => enchant(creatureOf(m)) ?? []), full = ({ page, creature }) => ({ ...creature, acts: creature.acts.map(a => ({ when: { kind: "turn" }, ...a, source: { book: "SRD 5.1", page } })) });
for (const key of Object.keys(auras)) if (!met.has(key)) leftovers.push(`${key}: такой особенности в блоке нет`);
if (leftovers.length) { console.log("Не разобрано до конца:\n" + leftovers.join("\n")); process.exit(1); }

// ── Запись файла: повторы заменяются сокращениями, проверка сравнивает собранное с исходными записями ──
const same = isDeepStrictEqual, key = k => /^[A-Za-z_]\w*$/.test(k) ? k : JSON.stringify(k), text = v => JSON.stringify(v);
const die = d => "fixed" in d ? String(d.fixed) : `${d.n}d${d.d}${d.plus ? (d.plus > 0 ? "+" : "") + d.plus : ""}`, args = list => { while (list.length && list.at(-1) === undefined) list.pop(); return list.map(v => v ?? "undefined").join(", "); };
const without = (o, ...keys) => Object.fromEntries(Object.entries(o).filter(([k]) => !keys.includes(k)));
const constants = [["act", act], ["hold", hold], ["sourceTurn", sourceTurn], ["endOfTurn", endOfTurn], ["startOfTurn", startOfTurn], ["startOfSource", startOfSource], ["byMaster", { reason: byMaster }], ["magical", ["magical"]], ["self", { kind: "self" }], ["pack", pack], ["afterTurn", afterTurn], ["reaction", reaction]];
function code(v) {
  if (v === null || typeof v !== "object") return text(v);
  for (const [name, value] of constants) if (same(v, value)) return name;
  if (Array.isArray(v)) return v.length === 1 && typeof v[0].minutes === "number" ? `min(${v[0].minutes})` : `[${v.map(code).join(", ")}]`;
  if (v.kind === "damage" && v.parts.every(p => typeof p.type === "string") && same(v, { kind: "damage", parts: v.parts })) return `hurt(${v.parts.map(p => text(`${die(p.dice)} ${p.type}`)).join(", ")})`;
  if (v.kind === "ask" && Object.keys(v).length === 2) return `ask(${text(v.text)})`;
  if (v.kind === "save" && "fixed" in v.dc && !v.magical) return `saves(${args([text(v.ability), v.dc.fixed, v.half ? "true" : undefined])})`;
  if (v.kind === "check" && v.check.kind === "save" && !v.check.magical) return `save(${args([text(v.check.ability), v.check.dc.fixed, code(v.outcome.fail), v.check.half ? "true" : undefined])})`;
  if (v.at && v.check?.kind === "save" && same(v.at, endOfTurn)) return `again(${text(v.check.ability)}, ${v.check.dc.fixed})`;
  if (v.kind === "creature") { const more = Object.fromEntries(Object.entries(v).filter(([k, x]) => !["kind", "reach"].includes(k) && !same(x, { count: 1, who: "enemy", sight: false }[k]))); return `one(${args([v.reach, Object.keys(more).length ? code(more) : undefined])})`; }
  if (v.kind === "area" && v.from === "self" && v.reach === 0) { const more = without(v, "kind", "from", "reach", "shape", "size"); return `area(${args([text(v.shape), v.size, Object.keys(more).length ? code(more) : undefined])})`; }
  if (v.cost && v.check?.kind === "ability" && Object.keys(v).length === 2) return `escape(${args([v.check.dc.fixed, v.check.skill ? undefined : "true"])})`;
  if (v.kind === "apply") {
    const { effect } = v;
    if (effect.key.startsWith("immune:")) return `immune(${text(effect.key.slice(7))})`;
    if (effect.key === effect.conditions[0]) {
      const more = Object.fromEntries(Object.entries(effect).filter(([k, x]) => !["key", "name", "art", "conditions", "until"].includes(k) && !(k === "mods" && !x.length)));
      return `state(${args([effect.conditions.length === 1 ? text(effect.key) : code(effect.conditions), code(effect.until), Object.keys(more).length ? code(more) : undefined])})`;
    }
  }
  return `{ ${Object.entries(v).map(([k, x]) => `${key(k)}: ${code(x)}`).join(", ")} }`;
}
function actCode(a) {
  if (a.cast) return `cast(${a.cast.map(code).join(", ")})`;
  const more = without(a, "id", "name", "cost", "target", "check", "outcome"), cost = same(a.cost, [act]) ? {} : { cost: a.cost }, rest = Object.keys({ ...more, ...cost }).length ? code({ ...cost, ...more }) : undefined;
  const [damage, ...after] = a.outcome.hit ?? [], simple = damage?.kind === "damage" && damage.parts.every(p => typeof p.type === "string");
  if (a.check?.kind === "attack" && simple && Object.keys(a.outcome).length === 1 && !a.spell && same(without(a.target, "reach", "long"), without(one(0), "reach")))
    return `${a.check.mode === "melee" ? "strike" : "shot"}(${args([text(a.id), text(a.name), a.check.bonus.fixed, a.target.long ? `[${a.target.reach}, ${a.target.long}]` : a.target.reach, text(damage.parts.map(p => `${die(p.dice)} ${p.type}`).join(", ")), after.length ? code(after) : rest && "[]", rest])})`;
  return `{ id: ${text(a.id)}, name: ${text(a.name)}, cost: ${code(a.cost)}, target: ${code(a.target)}, ${a.check ? `check: ${code(a.check)}, ` : ""}outcome: ${same(a.outcome, {}) ? "{}" : code(a.outcome)}${Object.keys(more).length ? ", " + code(more).slice(2, -2) : ""} }`;
}
function creatureCode({ page, creature: c }) {
  const more = { ...(Object.keys(c.saves).length ? { saves: c.saves } : {}), ...(Object.keys(c.skills).length ? { skills: c.skills } : {}), ...(Object.keys(c.senses).length ? { senses: c.senses } : {}), ...(c.mods.length ? { mods: c.mods } : {}), ...(c.slots ? { slots: c.slots } : {}), ...(c.onZero === "dies" ? {} : { onZero: c.onZero }),
    ...Object.fromEntries(["languages", "wards", "magic", "forms", "legendary", "legendaryResist", "inorganic", "exhaustionImmune", "hitRuling"].filter(k => c[k] !== undefined).map(k => [k, c[k]])) };
  const pack = Object.keys(more).length ? code(more).slice(2, -2) : "", traits = c.traits?.map(({ id, name, ...rest }) => `trait(${args([text(id), text(name), Object.keys(rest).length ? code(rest) : undefined])})`).join(", ");
  const extra = [pack, traits && `traits: [${traits}]`].filter(Boolean).join(", ");
  const multi = c.multi?.map(set => text(set.map(v => `${v.id} ${v.n}`).join(", ")));
  return `  mob(${text(c.id)}, ${page}, ${text(c.name)}, ${text(`${c.size} ${c.type}`)}, ${c.ac}, ${text(die(c.hp.dice))}, ${c.hp.own ?? "null"}, [${Object.values(c.scores).join(", ")}], ${code(c.speeds)}, ${c.passive}, ${text(c.cr)}, ${c.mastery}, ${extra ? `{ ${extra} }` : "{}"}, [\n${c.acts.map(a => "    " + actCode(a)).join(",\n")}\n  ]${multi ? ", " + multi.join(", ") : ""}),`;
}
const head = `// Создано tools/creatures.mjs. Руками не править.
// This work includes material taken from the System Reference Document 5.1 (“SRD 5.1”) by Wizards of the Coast LLC and available at https://dnd.wizards.com/resources/systems-reference-document. The SRD 5.1 is licensed under the Creative Commons Attribution 4.0 International License available at https://creativecommons.org/licenses/by/4.0/legalcode.
// Changes: selected monster blocks, translation into Russian, actions rewritten as structured data.
// Реакции, легендарные действия и регенерация лежат в acts: их запускает событие (when). Логова у существ SRD нет.
// ask — часть последствия, которую решает мастер, manual — всё действие. Двойники после двоеточия: метнуть, другой облик, половина стаи.
import { condition } from "../mob-words.js";
import { parseDice } from "../dice.js";
import type { Ability, Amount, Check, Condition, Cost, Creature, CreatureType, DamageType, Dice, Edge, Effect, Imposed, Mechanic, Mod, Shape, Size, Target, Trait, Until } from "../mechanic.js";
import { creatureSpell, spellAct, type Caster } from "../mob-spells.js";

type Act = Omit<Mechanic, "source" | "when"> & Partial<Pick<Mechanic, "when">>;
type Pack = Partial<Omit<Creature, "id" | "name" | "acts" | "multi">>;
const act: Cost = { economy: "action" }, self: Target = { kind: "self" }, hold: Until[] = [{ manual: true }], magical: Mechanic["tags"] = ["magical"], byMaster = { reason: ${text(byMaster)} };
const min = (minutes: number): Until[] => [{ minutes }], sourceTurn: Until[] = [{ edge: { of: "source", at: "turnEnd" }, skip: 1 }], endOfTurn: Edge = { of: "target", at: "turnEnd" }, startOfTurn: Edge = { of: "target", at: "turnStart" }, startOfSource: Edge = { of: "source", at: "turnStart" };
const pack: Mod = { to: ["attack"], mode: "advantage", when: { pack: true }, label: "Тактика стаи" };
const afterTurn: Mechanic["when"] = { kind: "event", trigger: "otherTurnEnd", ask: true }, reaction: Cost[] = [{ economy: "reaction" }];
const trait = (id: string, name: string, more: Partial<Trait> = {}): Trait => ({ id, name, ...more });
/** «2d6+3», «1». */
const roll = (text: string): Dice => { const { dice: [die], flat } = parseDice(text); return { ...die!, ...(flat ? { plus: flat } : {}) }; };
const part = (text: string): { dice: Amount; type: DamageType } => { const [dice, type] = text.split(" "); return { dice: dice!.includes("d") ? roll(dice!) : { fixed: Number(dice) }, type: type as DamageType }; };
const hurt = (...parts: string[]): Effect => ({ kind: "damage", parts: parts.map(part) });
const ask = (text: string): Effect => ({ kind: "ask", text });
const saves = (ability: Ability, dc: number, half?: true): Check => ({ kind: "save", ability, dc: { fixed: dc }, ...(half ? { half } : {}) });
const save = (ability: Ability, dc: number, fail: Effect[], half?: true): Effect => ({ kind: "check", check: saves(ability, dc, half), outcome: { fail } });
const again = (ability: Ability, dc: number): Imposed["retry"] => ({ at: endOfTurn, check: saves(ability, dc) });
const escape = (dc: number, bare?: true): Imposed["escape"] => ({ cost: [act], check: { kind: "ability", ability: "str", ...(bare ? {} : { skill: ["athletics", "acrobatics"] }), dc: { fixed: dc } } });
const state = (what: Condition | Condition[], until: Until[], more: Partial<Imposed> = {}): Effect => { const conditions = [what].flat(); return { kind: "apply", effect: { ...condition(conditions[0]!, until), conditions, ...more } }; };
const immune = (id: string): Effect => ({ kind: "apply", effect: { key: "immune:" + id, name: "Больше не действует", art: "condition:charmed", conditions: [], mods: [{ immuneTo: id, until: min(1440) }], until: min(1440), hide: "gm" } });
/** Заклинание из общего каталога с числами этого существа. */
const cast = (id: string, by: Caster, limit?: { perDay: number } | "will"): Act => creatureSpell(spellAct(id)!, by, limit);
const one = (reach: number, more: Partial<Extract<Target, { kind: "creature" }>> = {}): Target => ({ kind: "creature", count: 1, reach, who: "enemy", sight: false, ...more });
const area = (shape: Shape, size: number, more: Partial<Extract<Target, { kind: "area" }>> = {}): Target => ({ kind: "area", shape, size, reach: 0, from: "self", ...more });
const attack = (mode: "melee" | "ranged") => (id: string, name: string, bonus: number, reach: number | [number, number], damage: string, after: Effect[] = [], more: Partial<Act> = {}): Act => ({ id, name, cost: [act],
  target: typeof reach === "number" ? one(reach) : one(reach[0], { long: reach[1] }), check: { kind: "attack", mode, bonus: { fixed: bonus } }, outcome: { hit: [hurt(...damage.split(", ")), ...after] }, ...more });
const strike = attack("melee"), shot = attack("ranged");
function mob(id: string, page: number, name: string, kind: string, ac: number, hits: string, own: number | null, [str, dex, con, int, wis, cha]: [number, number, number, number, number, number], speeds: Creature["speeds"], passive: number, cr: string, mastery: number, more: Pack, acts: Act[], ...multi: string[]): Creature {
  const [size, type] = kind.split(" ") as [Size, CreatureType], source = { book: "SRD 5.1", page };
  return { id, name, type, size, ac, hp: { dice: roll(hits), ...(own === null ? {} : { own }) }, scores: { str, dex, con, int, wis, cha }, saves: {}, skills: {}, speeds, senses: {}, passive, cr, mastery, mods: [], onZero: "dies", ...more,
    acts: acts.map(a => ({ when: { kind: "turn" }, ...a, source })), ...(multi.length ? { multi: multi.map(set => set.split(", ").map(v => { const [act, n] = v.split(" "); return { id: act!, n: Number(n) }; })) } : {}) };
}

const list: readonly Creature[] = [
`;
const foot = `];

/** Ключ — номер существа в SRD: "hell-hound". */
export const creatures: Readonly<Record<string, Creature>> = Object.fromEntries(list.map(c => [c.id, c]));
export const creature = (id: string): Creature | undefined => Object.hasOwn(creatures, id) ? creatures[id] : undefined;
`;

const file = new URL("../src/data/creatures.ts", import.meta.url), mode = process.argv[2];
if (mode === "--list") {
  for (const { creature: c } of built) if (c.multi) console.log(`${c.id}: ${c.multi.map(set => set.map(v => `${v.id}×${v.n}`).join(" + ")).join(" | ")}`);
  console.log("\nРешает мастер:\n" + built.flatMap(({ creature: c }) => c.acts.filter(a => a.manual && !a.spell).map(a => `${c.id}/${a.id} ${a.name}: ${a.manual.reason}`)).join("\n"));
  console.log("\nУпрощено:\n" + simplified.join("\n"));
} else if (mode === "--check") {
  const { creatures } = await import("../dist/data/creatures.js"), wrong = [], signed = n => n.replace(/\s/g, "").replace(/[−–]/g, "-"); let strikes = 0;
  const bare = name => slug(name.replace(/ \([^)]*\)$/, "")).replace(/s$/, "");
  for (const m of monsters) {
    const c = creatures[m.id], x = source.get(m.id);
    if (!c) { wrong.push(`${m.id}: записи нет`); continue; }
    const hits = c.hp.own ?? Math.floor(c.hp.dice.n * (c.hp.dice.d + 1) / 2 + (c.hp.dice.plus ?? 0)), list = c.acts.filter(a => a.check?.kind === "attack" && !a.spell && !a.blow);
    if (c.ac !== m.ac) wrong.push(`${m.id}: КД ${c.ac}, в блоке ${m.ac}`);
    if (hits !== m.hp) wrong.push(`${m.id}: хиты ${hits}, в блоке ${m.hp}`);
    for (const a of m.attacks) {
      const mine = list.find(v => v.id.replace(/s$/, "") === bare(a.name)); strikes++;
      if (!mine) { wrong.push(`${m.id}: нет атаки ${a.name}`); continue; }
      const first = mine.outcome.hit.find(e => e.kind === "damage")?.parts[0].dice, damage = first ? die(first) : "";
      if (mine.check.bonus.fixed !== a.hit || damage !== signed(a.damage) || (a.reach !== undefined && mine.target.reach !== a.reach)) wrong.push(`${m.id}/${mine.id}: ${mine.check.bonus.fixed} ${damage} ${mine.target.reach}, в блоке ${a.hit} ${a.damage} ${a.reach}`);
    }
    // Правки мастера стол накладывает по номеру атаки, поэтому порядок тот же.
    const order = [...new Set(list.map(a => a.id.split(":")[0]))], theirs = [...new Set(m.attacks.map(a => bare(a.name)))];
    if (order.map(id => id.replace(/s$/, "")).join() !== theirs.join()) wrong.push(`${m.id}: порядок атак ${order}, в блоке ${theirs}`);
    if (c.mastery !== x.proficiency_bonus) wrong.push(`${m.id}: мастерство ${c.mastery}, в источнике листа ${x.proficiency_bonus}`);
    for (const a of list) if (!m.attacks.some(v => bare(v.name) === a.id.split(":")[0].replace(/s$/, ""))) wrong.push(`${m.id}: лишняя атака ${a.id}`);
    // Второй, независимый источник. Его известные ошибки названы в sourceErrors.
    if (m.id in sourceErrors) continue;
    if (x.hit_points !== m.hp || x.armor_class[0].value !== c.ac) wrong.push(`${m.id}: в источнике листа КД ${x.armor_class[0].value}, хиты ${x.hit_points}`);
    for (const a of x.actions ?? []) if (/ Attack: /.test(a.desc)) { const mine = list.find(v => v.id.replace(/s$/, "") === bare(a.name)); if (!mine || mine.check.bonus.fixed !== a.attack_bonus) wrong.push(`${m.id}/${a.name}: в источнике листа +${a.attack_bonus}`); }
  }
  for (const v of built) if (!isDeepStrictEqual(creatures[v.creature.id], full(v))) wrong.push(`${v.creature.id}: собранный файл отличается от разбора, запустите скрипт без ключей`);
  console.log(wrong.slice(0, 60).join("\n") + `${wrong.length ? "\n" : ""}Существ ${Object.keys(creatures).length}, атак ${strikes}, расхождений ${wrong.length}`);
  console.log("Ошибки источника листа: " + Object.entries(sourceErrors).map(([id, why]) => `${id} — ${why}`).join("; "));
  process.exit(wrong.length ? 1 : 0);
} else {
  fs.writeFileSync(file, head + built.map(creatureCode).join("\n") + "\n" + foot);
  const acts = built.flatMap(v => v.creature.acts);
  console.log(`Существ ${built.length}, действий ${acts.length}, из них заклинаний ${acts.filter(a => a.spell).length}, решает мастер ${acts.filter(a => a.manual).length}, ${Math.round(fs.statSync(file).size / 1024)} КБ`);
}
