// Номера, полученные при росте, дают ссылку на описанное умение вместе с его ценой.
import { druidLandsStride } from './druid.js';
import { monkEvasion, monkUnarmoredDefense, monkExtraAttack } from "./monk.js";
import { phantomTokensOfTheDeparted, soulTrinkets } from "./rogue.js";
import { artificer, barbarian, bard, books, cleric, fighter, paladin, ranger, rogue } from "../kit/index.js";
import { barbarianUnarmoredDefense, stormEnvironment, stormHeraldStormAura } from "./barbarian.js";
import { feyWandererOtherworldlyGlamour } from "./ranger.js";
import { mysticArcanum6thLevel, pactWeapon } from "./warlock.js";
import { battleMasterManeuvers, bonusProficiency, knowledgeBlessingsOfKnowledge, scoutSurvivalist } from "./sheet.js";
import { fighterFightingStyleTwoWeaponFighting, fighterFightingStyleSuperiorTechnique, fighterFightingStyleArchery, fighterFightingStyleBlindFighting, fighterFightingStyleDefense, fighterFightingStyleDueling, fighterFightingStyleProtection } from "./fighter.js";

import { swordsFightingStyle } from "./bard.js";
import { discipleOfLife, blessedHealer, forgeArmor, forgeWeapon, knowledgePotentSpellcasting } from "./cleric.js";
import { actionSurge1Use, indomitable1Use, psiWarriorDice, secondWind } from "./fighter.js";
import { paladinChannelDivinity } from "./paladin.js";
import { divinationPortent, portentEffects, portentTurn, stoneCon, stoneDamage, stoneDark, stoneGift, stoneResist, stoneSpeed, transmutationTransmutersStone } from "./wizard.js";
import { missileCharges } from "../items.js";
import { aberrantMindPsionicSorcery } from "./sorcerer.js";
import { aberrantMindPsionicSpells } from "./sheet.js";
import { mindSliver } from "../spells/level0.js";
import { dissonantWhispers, armsOfHadar } from "../spells/level1.js";
import { detectThoughts, calmEmotions } from "../spells/level2.js";
import { hungerOfHadar, sending } from "../spells/level3.js";
import { summonAberration, blackTentacles } from "../spells/level4.js";
import { telepathicBond, telekinesis } from "../spells/level5.js";
import { actor, atLeast, auto, level, me, mod, monk, on, other, schools, skill, sub, sum, tempHp, wis, within } from "../kit/index.js";

/** TCE 67–68. Порядок исходных даров совпадает с порядком выбора в файле героя. */
export const alternateMagic = [{
  sub:sub.aberrantMind, source:aberrantMindPsionicSpells, grant:aberrantMindPsionicSorcery,
  schools:[schools.divination,schools.enchantment],
  grants:[dissonantWhispers,mindSliver,armsOfHadar,detectThoughts,calmEmotions,hungerOfHadar,sending,
    summonAberration,blackTentacles,telepathicBond,telekinesis],
}];

export const grants = [
  { cls: rogue, level: 7, owner: "rogue-evasion", oldId: "rogue-evasion", grant: monkEvasion, source: { book: books.phb, page: 96 } },
  { cls: ranger, level: 8, owner: "ranger-lands-stride", oldId: "ranger-lands-stride", grant: druidLandsStride, source: { book: books.phb, page: 92 } },
  { cls: cleric, level: 8, owner: "light-potent-spellcasting", oldId: "light-potent-spellcasting", grant: knowledgePotentSpellcasting, source: { book: books.phb, page: 63 } },
  { cls: cleric, level: 8, owner: "grave-potent-spellcasting", oldId: "grave-potent-spellcasting", grant: knowledgePotentSpellcasting, source: { book: books.xge, page: 20 } },
  { cls: paladin, level: 2, owner: "paladin-fighting-style", oldId: "fighting-style-defense", grant: fighterFightingStyleDefense, source: { book: books.phb, page: 84 } },
  { cls: paladin, level: 2, owner: "paladin-fighting-style", oldId: "fighting-style-dueling", grant: fighterFightingStyleDueling, source: { book: books.phb, page: 84 } },
  { cls: paladin, level: 2, owner: "paladin-fighting-style", oldId: "fighting-style-protection", grant: fighterFightingStyleProtection, source: { book: books.phb, page: 84 } },
  { cls: ranger, level: 2, owner: "ranger-fighting-style", oldId: "ranger-fighting-style-archery", grant: fighterFightingStyleArchery, source: { book: books.phb, page: 91 } },
  { cls: ranger, level: 2, owner: "ranger-fighting-style", oldId: "ranger-fighting-style-defense", grant: fighterFightingStyleDefense, source: { book: books.phb, page: 91 } },
  { cls: ranger, level: 2, owner: "ranger-fighting-style", oldId: "ranger-fighting-style-dueling", grant: fighterFightingStyleDueling, source: { book: books.phb, page: 91 } },
  { cls: ranger, level: 2, owner: "ranger-fighting-style", oldId: "ranger-fighting-style-blind-fighting", grant: fighterFightingStyleBlindFighting, source: { book: books.tce, page: 57 } },
  // PHB с. 164. При мультиклассе вторая атака не складывается с такой же.
  { cls: fighter, level: 5, owner: "extra-attack-1", oldId: "extra-attack-1", grant: monkExtraAttack, source: { book: books.phb, page: 72 } },
  { cls: barbarian, level: 5, owner: "barbarian-extra-attack", oldId: "barbarian-extra-attack", grant: monkExtraAttack, source: { book: books.phb, page: 49 } },
  { cls: paladin, level: 5, owner: "paladin-extra-attack", oldId: "paladin-extra-attack", grant: monkExtraAttack, source: { book: books.phb, page: 85 } },
  { cls: ranger, level: 5, owner: "ranger-extra-attack", oldId: "ranger-extra-attack", grant: monkExtraAttack, source: { book: books.phb, page: 92 } },
  { cls: bard, level: 6, owner: "valor-extra-attack", oldId: "valor-extra-attack", grant: monkExtraAttack, source: { book: books.phb, page: 55 } },
  { cls: bard, level: 6, owner: "swords-extra-attack", oldId: "swords-extra-attack", grant: monkExtraAttack, source: { book: books.xge, page: 15 } },
  { cls: artificer, level: 5, owner: "armorer-extra-attack", oldId: "armorer-extra-attack", grant: monkExtraAttack, source: { book: books.tce, page: 16 } },
  { cls: artificer, level: 5, owner: "battle-smith-extra-attack", oldId: "battle-smith-extra-attack", grant: monkExtraAttack, source: { book: books.tce, page: 19 } },
] as const;

// PHB 79. В старой копии героя за пределами новых уровней мог сохраниться срок.
export const formerStates: Readonly<Record<string,string>> = { "empty-body":"invisible" };

// XGE 14. В v1 по карточке на среду, в игре одно умение с закреплённым выбором.
export const savedVariant = { skill:stormHeraldStormAura, choice:stormEnvironment };

// Прежние индексы выборов взяты из каталога черт. В сборку идут только варианты активных владельцев.
// PHB 102. В прежнем файле хранится вариант предка вместо стихии.
export const oldElements: Readonly<Record<string,string>> = {
  "dragon-ancestor-black---acid-damage":"acid", "dragon-ancestor-copper---acid-damage":"acid",
  "dragon-ancestor-blue---lightning-damage":"lightning", "dragon-ancestor-bronze---lightning-damage":"lightning",
  "dragon-ancestor-brass---fire-damage":"fire", "dragon-ancestor-gold---fire-damage":"fire",
  "dragon-ancestor-red---fire-damage":"fire", "dragon-ancestor-green---poison-damage":"poison",
  "dragon-ancestor-silver---cold-damage":"cold", "dragon-ancestor-white---cold-damage":"cold",
};
export const previous: Record<string, string> = {
  "elemental-affinity":"dragon-ancestor",
  "fey-touched-ability": "feat:fey-touched#0", "fey-touched-first": "feat:fey-touched#2",
  "shadow-touched-ability": "feat:shadow-touched#0", "shadow-touched-first": "feat:shadow-touched#2",
  [feyWandererOtherworldlyGlamour.id]: feyWandererOtherworldlyGlamour.id + "#1",
  "kensei-weapon-melee": "kensei-melee",
  "kensei-weapon-ranged": "kensei-ranged",
  "kensei-weapon-more": "kensei-more",
  "artificer-initiate-tools": "feat:artificer-initiate#0", "mystic-arcanum-6": mysticArcanum6thLevel.id,
  "squat-nimbleness": "feat:squat-nimbleness#2",
};
export const style: Record<string, string> = { [fighterFightingStyleDueling.id]: "dueling", [fighterFightingStyleTwoWeaponFighting.id]: "two-weapon" };
export const defenses = [barbarianUnarmoredDefense.id, monkUnarmoredDefense.id];

// PHB 60, 62, XGE 47. Для старых листов, где в списке только владение.
export const withExpertise = new Set([knowledgeBlessingsOfKnowledge.id]);
export const additionalTraining = [
  { source: bonusProficiency, sub: "life", trained: ["heavy-armor"], expertise: [] },
  { source: scoutSurvivalist, trained: [], expertise: ["nature", "survival"] },
];

// PHB 72, 166 и TCE 41. Приёмы без подкласса мастера боевых искусств.
export const teachers = [
  { source: fighterFightingStyleSuperiorTechnique.id, n: 1 },
  { feat: "martial-adept", n: 2 },
];
export const maneuverList = battleMasterManeuvers.id;
export const taught: Record<string, { since?: number; learn?: { from: string; n: number } }> = {
  [maneuverList]: {},
  [fighterFightingStyleSuperiorTechnique.id]: { since: 1 },
  "feat:martial-adept": { since: 1, learn: { from: maneuverList, n: 2 } },
};

/** Таблица лечения профиля v1 записывала результаты для каждого круга,
 * без идентификаторов двух источников (PHB, домен Жизни, с. 60). */
export const formerHealing = [
  { field: "plus", plusLevel: 2, grant: discipleOfLife },
  { field: "self", plusLevel: 2, grant: blessedHealer },
] as const;

/** В файле v1 частицам души соответствуют отдельные вещи или стопки
 * с префиксом номера источника. Лимит и цены задаёт запас из TCE, с. 63. */
export const formerInventoryPools = [{ owner:phantomTokensOfTheDeparted, pool:soulTrinkets }] as const;

// ── Как прежний файл героя называет то, что в записях теперь зовётся иначе. Только перевод номеров. ──
/** Метки на вещах: оружие договора, благословение кузницы (XGE 33). */
export const fileMarks = { blade: pactWeapon, forge: { weapon: forgeWeapon, armor: forgeArmor } } as const;
/** Ответы, которые в файле записаны иначе: стиль боя мечей, предок-дракон, вещь кэнсэя по её номеру в описи. */
export const fileAnswers: Readonly<Record<string, (value: string, baseOf: (uid: string) => string | null | undefined) => string>> = {
  [swordsFightingStyle.id]: v => style[v] ?? v,
  "draconic-ancestry": v => v.replace(/^draconic-ancestry-/, "dragon-"),
  "kensei-weapon-melee": (v, baseOf) => baseOf(v) ?? v,
};
/** PHB 119. Камень преобразования: название свойства либо вид урона. */
export const fileStone = { skill: transmutationTransmutersStone, gift: stoneGift, type: stoneDamage, resist: stoneResist,
  named: { speed: stoneSpeed, con: stoneCon, darkvision: stoneDark } } as const;
/** PHB 119. Две кости Знамения лежат в файле одним запасом. */
export const fileOmens = { skill: divinationPortent, faces: portentEffects, turn: portentTurn } as const;
/** PHB 72. Счётчик применений закреплён за собственником и частью. */
export const partUses: Record<string, string> = {
  [secondWind.id]: secondWind.id + "/0", "action-surge": actionSurge1Use.id + "/0", indomitable: indomitable1Use.id + "/0",
};
/** Общие запасы под прежними номерами. */
export const filePools = { [paladinChannelDivinity.id]: paladinChannelDivinity.sharedWith ?? paladinChannelDivinity,
  "psi-warrior-psionic-dice": psiWarriorDice };
/** Заряды вещи хранятся под её номером. */
export const itemCharges = missileCharges;

/** На листе есть отдельное умение 3-го уровня вне исходных 1692 записей. */
export const longDeathTouchOfDeath = skill({ id:"long-death-touch-of-death", name:"Касание смерти", from:{ sub:sub.longDeath, level:3 }, source:{ book:books.scag, page:130 } }, [
  { name:"Касание смерти", how:auto, on:on.dropped(other, me, within(5, actor)), do:[tempHp(atLeast(sum(mod(wis), level(monk)), 1), me)] },
]);
export const extraGrants = [longDeathTouchOfDeath] as const;
