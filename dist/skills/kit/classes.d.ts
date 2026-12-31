import type { Class } from "./things.js";
export declare const artificer: Class;
export declare const barbarian: Class;
export declare const bard: Class;
export declare const cleric: Class;
export declare const druid: Class;
export declare const fighter: Class;
export declare const monk: Class;
export declare const paladin: Class;
export declare const ranger: Class;
export declare const rogue: Class;
export declare const sorcerer: Class;
export declare const warlock: Class;
export declare const wizard: Class;
/** Подклассы: sub.battlerager. */
export declare const sub: {
    readonly berserker: {
        readonly kind: "subclass";
        readonly id: "berserker";
        readonly name: "Путь берсерка";
        readonly of: Class;
    };
    readonly lore: {
        readonly kind: "subclass";
        readonly id: "lore";
        readonly name: "Коллегия знаний";
        readonly of: Class;
    };
    readonly life: {
        readonly kind: "subclass";
        readonly id: "life";
        readonly name: "Домен жизни";
        readonly of: Class;
    };
    readonly land: {
        readonly kind: "subclass";
        readonly id: "land";
        readonly name: "Круг земли";
        readonly of: Class;
    };
    readonly champion: {
        readonly kind: "subclass";
        readonly id: "champion";
        readonly name: "Чемпион";
        readonly of: Class;
    };
    readonly openHand: {
        readonly kind: "subclass";
        readonly id: "open-hand";
        readonly name: "Путь открытой ладони";
        readonly of: Class;
    };
    readonly devotion: {
        readonly kind: "subclass";
        readonly id: "devotion";
        readonly name: "Клятва преданности";
        readonly of: Class;
    };
    readonly hunter: {
        readonly kind: "subclass";
        readonly id: "hunter";
        readonly name: "Охотник";
        readonly of: Class;
    };
    readonly thief: {
        readonly kind: "subclass";
        readonly id: "thief";
        readonly name: "Вор";
        readonly of: Class;
    };
    readonly draconic: {
        readonly kind: "subclass";
        readonly id: "draconic";
        readonly name: "Драконий предок";
        readonly of: Class;
    };
    readonly fiend: {
        readonly kind: "subclass";
        readonly id: "fiend";
        readonly name: "Исчадие";
        readonly of: Class;
    };
    readonly evocation: {
        readonly kind: "subclass";
        readonly id: "evocation";
        readonly name: "Школа воплощения";
        readonly of: Class;
    };
    readonly totemWarrior: {
        readonly kind: "subclass";
        readonly id: "totem-warrior";
        readonly name: "Путь тотемного воина";
        readonly of: Class;
    };
    readonly valor: {
        readonly kind: "subclass";
        readonly id: "valor";
        readonly name: "Коллегия доблести";
        readonly of: Class;
    };
    readonly knowledge: {
        readonly kind: "subclass";
        readonly id: "knowledge";
        readonly name: "Домен знаний";
        readonly of: Class;
    };
    readonly light: {
        readonly kind: "subclass";
        readonly id: "light";
        readonly name: "Домен света";
        readonly of: Class;
    };
    readonly nature: {
        readonly kind: "subclass";
        readonly id: "nature";
        readonly name: "Домен природы";
        readonly of: Class;
    };
    readonly tempest: {
        readonly kind: "subclass";
        readonly id: "tempest";
        readonly name: "Домен бури";
        readonly of: Class;
    };
    readonly trickery: {
        readonly kind: "subclass";
        readonly id: "trickery";
        readonly name: "Домен обмана";
        readonly of: Class;
    };
    readonly war: {
        readonly kind: "subclass";
        readonly id: "war";
        readonly name: "Домен войны";
        readonly of: Class;
    };
    readonly moon: {
        readonly kind: "subclass";
        readonly id: "moon";
        readonly name: "Круг Луны";
        readonly of: Class;
    };
    readonly battleMaster: {
        readonly kind: "subclass";
        readonly id: "battle-master";
        readonly name: "Мастер боевых искусств";
        readonly of: Class;
    };
    readonly eldritchKnight: {
        readonly kind: "subclass";
        readonly id: "eldritch-knight";
        readonly name: "Мистический рыцарь";
        readonly of: Class;
    };
    readonly shadow: {
        readonly kind: "subclass";
        readonly id: "shadow";
        readonly name: "Путь тени";
        readonly of: Class;
    };
    readonly fourElements: {
        readonly kind: "subclass";
        readonly id: "four-elements";
        readonly name: "Путь четырёх стихий";
        readonly of: Class;
    };
    readonly ancients: {
        readonly kind: "subclass";
        readonly id: "ancients";
        readonly name: "Клятва Древних";
        readonly of: Class;
    };
    readonly vengeance: {
        readonly kind: "subclass";
        readonly id: "vengeance";
        readonly name: "Клятва мести";
        readonly of: Class;
    };
    readonly beastMaster: {
        readonly kind: "subclass";
        readonly id: "beast-master";
        readonly name: "Повелитель зверей";
        readonly of: Class;
    };
    readonly assassin: {
        readonly kind: "subclass";
        readonly id: "assassin";
        readonly name: "Убийца";
        readonly of: Class;
    };
    readonly arcaneTrickster: {
        readonly kind: "subclass";
        readonly id: "arcane-trickster";
        readonly name: "Мистический ловкач";
        readonly of: Class;
    };
    readonly wildMagic: {
        readonly kind: "subclass";
        readonly id: "wild-magic";
        readonly name: "Дикая магия";
        readonly of: Class;
    };
    readonly archfey: {
        readonly kind: "subclass";
        readonly id: "archfey";
        readonly name: "Архифея";
        readonly of: Class;
    };
    readonly greatOldOne: {
        readonly kind: "subclass";
        readonly id: "great-old-one";
        readonly name: "Великий Древний";
        readonly of: Class;
    };
    readonly abjuration: {
        readonly kind: "subclass";
        readonly id: "abjuration";
        readonly name: "Школа Ограждения";
        readonly of: Class;
    };
    readonly conjuration: {
        readonly kind: "subclass";
        readonly id: "conjuration";
        readonly name: "Школа Вызова";
        readonly of: Class;
    };
    readonly divination: {
        readonly kind: "subclass";
        readonly id: "divination";
        readonly name: "Школа Прорицания";
        readonly of: Class;
    };
    readonly enchantment: {
        readonly kind: "subclass";
        readonly id: "enchantment";
        readonly name: "Школа Очарования";
        readonly of: Class;
    };
    readonly illusion: {
        readonly kind: "subclass";
        readonly id: "illusion";
        readonly name: "Школа Иллюзии";
        readonly of: Class;
    };
    readonly necromancy: {
        readonly kind: "subclass";
        readonly id: "necromancy";
        readonly name: "Школа Некромантии";
        readonly of: Class;
    };
    readonly transmutation: {
        readonly kind: "subclass";
        readonly id: "transmutation";
        readonly name: "Школа Преобразования";
        readonly of: Class;
    };
    readonly battlerager: {
        readonly kind: "subclass";
        readonly id: "battlerager";
        readonly name: "Путь бушующего в бою";
        readonly of: Class;
    };
    readonly arcana: {
        readonly kind: "subclass";
        readonly id: "arcana";
        readonly name: "Домен магии";
        readonly of: Class;
    };
    readonly purpleDragonKnight: {
        readonly kind: "subclass";
        readonly id: "purple-dragon-knight";
        readonly name: "Рыцарь Пурпурного Дракона";
        readonly of: Class;
    };
    readonly longDeath: {
        readonly kind: "subclass";
        readonly id: "long-death";
        readonly name: "Путь Долгой Смерти";
        readonly of: Class;
    };
    readonly crown: {
        readonly kind: "subclass";
        readonly id: "crown";
        readonly name: "Клятва короны";
        readonly of: Class;
    };
    readonly undying: {
        readonly kind: "subclass";
        readonly id: "undying";
        readonly name: "Бессмертные";
        readonly of: Class;
    };
    readonly alchemist: {
        readonly kind: "subclass";
        readonly id: "alchemist";
        readonly name: "Алхимик";
        readonly of: Class;
    };
    readonly artillerist: {
        readonly kind: "subclass";
        readonly id: "artillerist";
        readonly name: "Артиллерист";
        readonly of: Class;
    };
    readonly battleSmith: {
        readonly kind: "subclass";
        readonly id: "battle-smith";
        readonly name: "Боевой кузнец";
        readonly of: Class;
    };
    readonly armorer: {
        readonly kind: "subclass";
        readonly id: "armorer";
        readonly name: "Бронник";
        readonly of: Class;
    };
    readonly pathOfWildMagic: {
        readonly kind: "subclass";
        readonly id: "path-of-wild-magic";
        readonly name: "Путь дикой магии";
        readonly of: Class;
    };
    readonly pathOfTheBeast: {
        readonly kind: "subclass";
        readonly id: "path-of-the-beast";
        readonly name: "Путь зверя";
        readonly of: Class;
    };
    readonly collegeOfEloquence: {
        readonly kind: "subclass";
        readonly id: "college-of-eloquence";
        readonly name: "Коллегия красноречия";
        readonly of: Class;
    };
    readonly collegeOfCreation: {
        readonly kind: "subclass";
        readonly id: "college-of-creation";
        readonly name: "Коллегия созидания";
        readonly of: Class;
    };
    readonly peace: {
        readonly kind: "subclass";
        readonly id: "peace";
        readonly name: "Домен мира";
        readonly of: Class;
    };
    readonly order: {
        readonly kind: "subclass";
        readonly id: "order";
        readonly name: "Домен порядка";
        readonly of: Class;
    };
    readonly twilight: {
        readonly kind: "subclass";
        readonly id: "twilight";
        readonly name: "Домен сумерек";
        readonly of: Class;
    };
    readonly wildfire: {
        readonly kind: "subclass";
        readonly id: "wildfire";
        readonly name: "Круг дикого огня";
        readonly of: Class;
    };
    readonly stars: {
        readonly kind: "subclass";
        readonly id: "stars";
        readonly name: "Круг звёзд";
        readonly of: Class;
    };
    readonly spores: {
        readonly kind: "subclass";
        readonly id: "spores";
        readonly name: "Круг спор";
        readonly of: Class;
    };
    readonly psiWarrior: {
        readonly kind: "subclass";
        readonly id: "psi-warrior";
        readonly name: "Пси-воин";
        readonly of: Class;
    };
    readonly runeKnight: {
        readonly kind: "subclass";
        readonly id: "rune-knight";
        readonly name: "Рунный рыцарь";
        readonly of: Class;
    };
    readonly astralSelf: {
        readonly kind: "subclass";
        readonly id: "astral-self";
        readonly name: "Путь астрального «я»";
        readonly of: Class;
    };
    readonly mercy: {
        readonly kind: "subclass";
        readonly id: "mercy";
        readonly name: "Путь милосердия";
        readonly of: Class;
    };
    readonly glory: {
        readonly kind: "subclass";
        readonly id: "glory";
        readonly name: "Клятва славы";
        readonly of: Class;
    };
    readonly watchers: {
        readonly kind: "subclass";
        readonly id: "watchers";
        readonly name: "Клятва смотрителей";
        readonly of: Class;
    };
    readonly feyWanderer: {
        readonly kind: "subclass";
        readonly id: "fey-wanderer";
        readonly name: "Странник фей";
        readonly of: Class;
    };
    readonly swarmkeeper: {
        readonly kind: "subclass";
        readonly id: "swarmkeeper";
        readonly name: "Хранитель роя";
        readonly of: Class;
    };
    readonly phantom: {
        readonly kind: "subclass";
        readonly id: "phantom";
        readonly name: "Фантом";
        readonly of: Class;
    };
    readonly soulknife: {
        readonly kind: "subclass";
        readonly id: "soulknife";
        readonly name: "Клинок душ";
        readonly of: Class;
    };
    readonly aberrantMind: {
        readonly kind: "subclass";
        readonly id: "aberrant-mind";
        readonly name: "Аберрантный разум";
        readonly of: Class;
    };
    readonly clockworkSoul: {
        readonly kind: "subclass";
        readonly id: "clockwork-soul";
        readonly name: "Заводная душа";
        readonly of: Class;
    };
    readonly fathomless: {
        readonly kind: "subclass";
        readonly id: "fathomless";
        readonly name: "Бездонный";
        readonly of: Class;
    };
    readonly genie: {
        readonly kind: "subclass";
        readonly id: "genie";
        readonly name: "Гений";
        readonly of: Class;
    };
    readonly scribes: {
        readonly kind: "subclass";
        readonly id: "scribes";
        readonly name: "Орден писцов";
        readonly of: Class;
    };
    readonly bladesinging: {
        readonly kind: "subclass";
        readonly id: "bladesinging";
        readonly name: "Песнь клинка";
        readonly of: Class;
    };
    readonly treachery: {
        readonly kind: "subclass";
        readonly id: "treachery";
        readonly name: "Клятва вероломства";
        readonly of: Class;
    };
    readonly stormHerald: {
        readonly kind: "subclass";
        readonly id: "storm-herald";
        readonly name: "Путь буревестника";
        readonly of: Class;
    };
    readonly ancestralGuardian: {
        readonly kind: "subclass";
        readonly id: "ancestral-guardian";
        readonly name: "Путь предка-хранителя";
        readonly of: Class;
    };
    readonly zealot: {
        readonly kind: "subclass";
        readonly id: "zealot";
        readonly name: "Путь фанатика";
        readonly of: Class;
    };
    readonly swords: {
        readonly kind: "subclass";
        readonly id: "swords";
        readonly name: "Коллегия мечей";
        readonly of: Class;
    };
    readonly glamour: {
        readonly kind: "subclass";
        readonly id: "glamour";
        readonly name: "Коллегия очарования";
        readonly of: Class;
    };
    readonly whispers: {
        readonly kind: "subclass";
        readonly id: "whispers";
        readonly name: "Коллегия шёпотов";
        readonly of: Class;
    };
    readonly forge: {
        readonly kind: "subclass";
        readonly id: "forge";
        readonly name: "Домен кузни";
        readonly of: Class;
    };
    readonly grave: {
        readonly kind: "subclass";
        readonly id: "grave";
        readonly name: "Домен упокоения";
        readonly of: Class;
    };
    readonly shepherd: {
        readonly kind: "subclass";
        readonly id: "shepherd";
        readonly name: "Круг пастыря";
        readonly of: Class;
    };
    readonly dreams: {
        readonly kind: "subclass";
        readonly id: "dreams";
        readonly name: "Круг снов";
        readonly of: Class;
    };
    readonly cavalier: {
        readonly kind: "subclass";
        readonly id: "cavalier";
        readonly name: "Кавалерист";
        readonly of: Class;
    };
    readonly arcaneArcher: {
        readonly kind: "subclass";
        readonly id: "arcane-archer";
        readonly name: "Мистический лучник";
        readonly of: Class;
    };
    readonly samurai: {
        readonly kind: "subclass";
        readonly id: "samurai";
        readonly name: "Самурай";
        readonly of: Class;
    };
    readonly kensei: {
        readonly kind: "subclass";
        readonly id: "kensei";
        readonly name: "Путь кенсэя";
        readonly of: Class;
    };
    readonly drunkenMaster: {
        readonly kind: "subclass";
        readonly id: "drunken-master";
        readonly name: "Путь пьяного мастера";
        readonly of: Class;
    };
    readonly sunSoul: {
        readonly kind: "subclass";
        readonly id: "sun-soul";
        readonly name: "Путь солнечной души";
        readonly of: Class;
    };
    readonly redemption: {
        readonly kind: "subclass";
        readonly id: "redemption";
        readonly name: "Клятва искупления";
        readonly of: Class;
    };
    readonly conquest: {
        readonly kind: "subclass";
        readonly id: "conquest";
        readonly name: "Клятва покорения";
        readonly of: Class;
    };
    readonly horizonWalker: {
        readonly kind: "subclass";
        readonly id: "horizon-walker";
        readonly name: "Странник горизонта";
        readonly of: Class;
    };
    readonly gloomStalker: {
        readonly kind: "subclass";
        readonly id: "gloom-stalker";
        readonly name: "Сумрачный охотник";
        readonly of: Class;
    };
    readonly monsterSlayer: {
        readonly kind: "subclass";
        readonly id: "monster-slayer";
        readonly name: "Убийца монстров";
        readonly of: Class;
    };
    readonly swashbuckler: {
        readonly kind: "subclass";
        readonly id: "swashbuckler";
        readonly name: "Дуэлянт";
        readonly of: Class;
    };
    readonly mastermind: {
        readonly kind: "subclass";
        readonly id: "mastermind";
        readonly name: "Комбинатор";
        readonly of: Class;
    };
    readonly scout: {
        readonly kind: "subclass";
        readonly id: "scout";
        readonly name: "Скаут";
        readonly of: Class;
    };
    readonly inquisitive: {
        readonly kind: "subclass";
        readonly id: "inquisitive";
        readonly name: "Сыщик";
        readonly of: Class;
    };
    readonly divineSoul: {
        readonly kind: "subclass";
        readonly id: "divine-soul";
        readonly name: "Божественная душа";
        readonly of: Class;
    };
    readonly shadowMagic: {
        readonly kind: "subclass";
        readonly id: "shadow-magic";
        readonly name: "Теневая магия";
        readonly of: Class;
    };
    readonly stormSorcery: {
        readonly kind: "subclass";
        readonly id: "storm-sorcery";
        readonly name: "Штормовое колдовство";
        readonly of: Class;
    };
    readonly hexblade: {
        readonly kind: "subclass";
        readonly id: "hexblade";
        readonly name: "Ведьмовской клинок";
        readonly of: Class;
    };
    readonly celestial: {
        readonly kind: "subclass";
        readonly id: "celestial";
        readonly name: "Небожитель";
        readonly of: Class;
    };
    readonly warMagic: {
        readonly kind: "subclass";
        readonly id: "war-magic";
        readonly name: "Военная магия";
        readonly of: Class;
    };
};
export declare const races: {
    readonly dwarf: {
        readonly kind: "race";
        readonly id: "dwarf";
        readonly name: "Дварф";
    };
    readonly elf: {
        readonly kind: "race";
        readonly id: "elf";
        readonly name: "Эльф";
    };
    readonly halfling: {
        readonly kind: "race";
        readonly id: "halfling";
        readonly name: "Полурослик";
    };
    readonly human: {
        readonly kind: "race";
        readonly id: "human";
        readonly name: "Человек";
    };
    readonly dragonborn: {
        readonly kind: "race";
        readonly id: "dragonborn";
        readonly name: "Драконорождённый";
    };
    readonly gnome: {
        readonly kind: "race";
        readonly id: "gnome";
        readonly name: "Гном";
    };
    readonly halfElf: {
        readonly kind: "race";
        readonly id: "half-elf";
        readonly name: "Полуэльф";
    };
    readonly halfOrc: {
        readonly kind: "race";
        readonly id: "half-orc";
        readonly name: "Полуорк";
    };
    readonly tiefling: {
        readonly kind: "race";
        readonly id: "tiefling";
        readonly name: "Тифлинг";
    };
    readonly aarakocra: {
        readonly kind: "race";
        readonly id: "aarakocra";
        readonly name: "Ааракокра";
    };
    readonly genasi: {
        readonly kind: "race";
        readonly id: "genasi";
        readonly name: "Дженази";
    };
    readonly aasimarMpmm: {
        readonly kind: "race";
        readonly id: "aasimar-mpmm";
        readonly name: "Аасимар Мультивселенной";
    };
    readonly gith: {
        readonly kind: "race";
        readonly id: "gith";
        readonly name: "Гит";
    };
    readonly aasimar: {
        readonly kind: "race";
        readonly id: "aasimar";
        readonly name: "Аасимар";
    };
    readonly firbolg: {
        readonly kind: "race";
        readonly id: "firbolg";
        readonly name: "Фирболг";
    };
    readonly goliath: {
        readonly kind: "race";
        readonly id: "goliath";
        readonly name: "Голиаф";
    };
    readonly kenku: {
        readonly kind: "race";
        readonly id: "kenku";
        readonly name: "Кенку";
    };
    readonly lizardfolk: {
        readonly kind: "race";
        readonly id: "lizardfolk";
        readonly name: "Людоящер";
    };
    readonly tabaxi: {
        readonly kind: "race";
        readonly id: "tabaxi";
        readonly name: "Табакси";
    };
    readonly triton: {
        readonly kind: "race";
        readonly id: "triton";
        readonly name: "Тритон";
    };
    readonly bugbear: {
        readonly kind: "race";
        readonly id: "bugbear";
        readonly name: "Багбир";
    };
    readonly goblin: {
        readonly kind: "race";
        readonly id: "goblin";
        readonly name: "Гоблин";
    };
    readonly hobgoblin: {
        readonly kind: "race";
        readonly id: "hobgoblin";
        readonly name: "Хобгоблин";
    };
    readonly kobold: {
        readonly kind: "race";
        readonly id: "kobold";
        readonly name: "Кобольд";
    };
    readonly orc: {
        readonly kind: "race";
        readonly id: "orc";
        readonly name: "Орк";
    };
    readonly yuanTiPureblood: {
        readonly kind: "race";
        readonly id: "yuan-ti-pureblood";
        readonly name: "Юань-ти чистокровный";
    };
    readonly hillDwarf: {
        readonly kind: "race";
        readonly id: "hill-dwarf";
        readonly name: "Холмовой дварф";
    };
    readonly highElf: {
        readonly kind: "race";
        readonly id: "high-elf";
        readonly name: "Высший эльф";
    };
    readonly lightfootHalfling: {
        readonly kind: "race";
        readonly id: "lightfoot-halfling";
        readonly name: "Легконогий полурослик";
    };
    readonly rockGnome: {
        readonly kind: "race";
        readonly id: "rock-gnome";
        readonly name: "Скальный гном";
    };
    readonly airGenasi: {
        readonly kind: "race";
        readonly id: "air-genasi";
        readonly name: "Дженази воздуха";
    };
    readonly earthGenasi: {
        readonly kind: "race";
        readonly id: "earth-genasi";
        readonly name: "Дженази земли";
    };
    readonly fireGenasi: {
        readonly kind: "race";
        readonly id: "fire-genasi";
        readonly name: "Дженази огня";
    };
    readonly waterGenasi: {
        readonly kind: "race";
        readonly id: "water-genasi";
        readonly name: "Дженази воды";
    };
    readonly githyanki: {
        readonly kind: "race";
        readonly id: "githyanki";
        readonly name: "Гитъянки";
    };
    readonly githzerai: {
        readonly kind: "race";
        readonly id: "githzerai";
        readonly name: "Гитцерай";
    };
    readonly eladrinAutumn: {
        readonly kind: "race";
        readonly id: "eladrin-autumn";
        readonly name: "Эладрин (осень)";
    };
    readonly eladrinWinter: {
        readonly kind: "race";
        readonly id: "eladrin-winter";
        readonly name: "Эладрин (зима)";
    };
    readonly eladrinSpring: {
        readonly kind: "race";
        readonly id: "eladrin-spring";
        readonly name: "Эладрин (весна)";
    };
    readonly eladrinSummer: {
        readonly kind: "race";
        readonly id: "eladrin-summer";
        readonly name: "Эладрин (лето)";
    };
    readonly seaElf: {
        readonly kind: "race";
        readonly id: "sea-elf";
        readonly name: "Морской эльф";
    };
    readonly shadarKai: {
        readonly kind: "race";
        readonly id: "shadar-kai";
        readonly name: "Шадар-кай";
    };
    readonly baalzebulTiefling: {
        readonly kind: "race";
        readonly id: "baalzebul-tiefling";
        readonly name: "Тифлинг Вельзевула";
    };
    readonly dispaterTiefling: {
        readonly kind: "race";
        readonly id: "dispater-tiefling";
        readonly name: "Тифлинг Диспатера";
    };
    readonly fiernaTiefling: {
        readonly kind: "race";
        readonly id: "fierna-tiefling";
        readonly name: "Тифлинг Фьёрны";
    };
    readonly glasyaTiefling: {
        readonly kind: "race";
        readonly id: "glasya-tiefling";
        readonly name: "Тифлинг Гласии";
    };
    readonly levistusTiefling: {
        readonly kind: "race";
        readonly id: "levistus-tiefling";
        readonly name: "Тифлинг Левистуса";
    };
    readonly mammonTiefling: {
        readonly kind: "race";
        readonly id: "mammon-tiefling";
        readonly name: "Тифлинг Маммона";
    };
    readonly mephistophelesTiefling: {
        readonly kind: "race";
        readonly id: "mephistopheles-tiefling";
        readonly name: "Тифлинг Мефистофеля";
    };
    readonly zarielTiefling: {
        readonly kind: "race";
        readonly id: "zariel-tiefling";
        readonly name: "Тифлинг Зариэль";
    };
    readonly mountainDwarf: {
        readonly kind: "race";
        readonly id: "mountain-dwarf";
        readonly name: "Горный дварф";
    };
    readonly woodElf: {
        readonly kind: "race";
        readonly id: "wood-elf";
        readonly name: "Лесной эльф";
    };
    readonly drow: {
        readonly kind: "race";
        readonly id: "drow";
        readonly name: "Тёмный эльф (дроу)";
    };
    readonly stout: {
        readonly kind: "race";
        readonly id: "stout";
        readonly name: "Коренастый полурослик";
    };
    readonly forestGnome: {
        readonly kind: "race";
        readonly id: "forest-gnome";
        readonly name: "Лесной гном";
    };
    readonly variantHuman: {
        readonly kind: "race";
        readonly id: "variant-human";
        readonly name: "Вариант человека";
    };
    readonly duergar: {
        readonly kind: "race";
        readonly id: "duergar";
        readonly name: "Серый дварф (дуэргар)";
    };
    readonly ghostwiseHalfling: {
        readonly kind: "race";
        readonly id: "ghostwise-halfling";
        readonly name: "Призрачный полурослик";
    };
    readonly deepGnome: {
        readonly kind: "race";
        readonly id: "deep-gnome";
        readonly name: "Глубинный гном (свирфнеблин)";
    };
    readonly halfElfKeenSenses: {
        readonly kind: "race";
        readonly id: "half-elf-keen-senses";
        readonly name: "Полуэльф: острые чувства";
    };
    readonly halfElfWoodWeaponTraining: {
        readonly kind: "race";
        readonly id: "half-elf-wood-weapon-training";
        readonly name: "Полуэльф лесного происхождения: владение оружием";
    };
    readonly halfElfWoodFleetOfFoot: {
        readonly kind: "race";
        readonly id: "half-elf-wood-fleet-of-foot";
        readonly name: "Полуэльф лесного происхождения: быстрые ноги";
    };
    readonly halfElfWoodMaskOfTheWild: {
        readonly kind: "race";
        readonly id: "half-elf-wood-mask-of-the-wild";
        readonly name: "Полуэльф лесного происхождения: маскировка";
    };
    readonly halfElfMoonWeaponTraining: {
        readonly kind: "race";
        readonly id: "half-elf-moon-weapon-training";
        readonly name: "Полуэльф лунного или солнечного происхождения: владение оружием";
    };
    readonly halfElfMoonCantrip: {
        readonly kind: "race";
        readonly id: "half-elf-moon-cantrip";
        readonly name: "Полуэльф лунного или солнечного происхождения: заговор";
    };
    readonly halfElfDrow: {
        readonly kind: "race";
        readonly id: "half-elf-drow";
        readonly name: "Полуэльф происхождения дроу";
    };
    readonly halfElfAquatic: {
        readonly kind: "race";
        readonly id: "half-elf-aquatic";
        readonly name: "Полуэльф водного происхождения";
    };
    readonly tieflingFeral: {
        readonly kind: "race";
        readonly id: "tiefling-feral";
        readonly name: "Тифлинг: звероподобный";
    };
    readonly tieflingDevilsTongue: {
        readonly kind: "race";
        readonly id: "tiefling-devils-tongue";
        readonly name: "Тифлинг: дьявольский язык";
    };
    readonly tieflingHellfire: {
        readonly kind: "race";
        readonly id: "tiefling-hellfire";
        readonly name: "Тифлинг: адское пламя";
    };
    readonly tieflingWinged: {
        readonly kind: "race";
        readonly id: "tiefling-winged";
        readonly name: "Тифлинг: крылатый";
    };
    readonly tieflingFeralDevilsTongue: {
        readonly kind: "race";
        readonly id: "tiefling-feral-devils-tongue";
        readonly name: "Тифлинг: звероподобный + дьявольский язык";
    };
    readonly tieflingFeralHellfire: {
        readonly kind: "race";
        readonly id: "tiefling-feral-hellfire";
        readonly name: "Тифлинг: звероподобный + адское пламя";
    };
    readonly tieflingFeralWinged: {
        readonly kind: "race";
        readonly id: "tiefling-feral-winged";
        readonly name: "Тифлинг: звероподобный + крылатый";
    };
    readonly protectorAasimar: {
        readonly kind: "race";
        readonly id: "protector-aasimar";
        readonly name: "Аасимар-защитник";
    };
    readonly scourgeAasimar: {
        readonly kind: "race";
        readonly id: "scourge-aasimar";
        readonly name: "Аасимар-каратель";
    };
    readonly fallenAasimar: {
        readonly kind: "race";
        readonly id: "fallen-aasimar";
        readonly name: "Павший аасимар";
    };
};
