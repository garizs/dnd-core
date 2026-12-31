import { paladinChannelDivinity } from "./paladin.js";
/** TCE 67–68. Порядок исходных даров совпадает с порядком выбора в файле героя. */
export declare const alternateMagic: {
    sub: {
        readonly kind: "subclass";
        readonly id: "aberrant-mind";
        readonly name: "Аберрантный разум";
        readonly of: import("../kit/things.js").Class;
    };
    source: import("../kit/skill.js").Skill_;
    grant: import("../kit/skill.js").Skill_;
    schools: import("../kit/things.js").Thing<"school">[];
    grants: import("../kit/skill.js").Spell[];
}[];
export declare const grants: readonly [{
    readonly cls: import("../kit/things.js").Class;
    readonly level: 7;
    readonly owner: "rogue-evasion";
    readonly oldId: "rogue-evasion";
    readonly grant: import("../kit/skill.js").Skill_;
    readonly source: {
        readonly book: import("../kit/skill.js").Book;
        readonly page: 96;
    };
}, {
    readonly cls: import("../kit/things.js").Class;
    readonly level: 8;
    readonly owner: "ranger-lands-stride";
    readonly oldId: "ranger-lands-stride";
    readonly grant: import("../kit/skill.js").Skill_;
    readonly source: {
        readonly book: import("../kit/skill.js").Book;
        readonly page: 92;
    };
}, {
    readonly cls: import("../kit/things.js").Class;
    readonly level: 8;
    readonly owner: "light-potent-spellcasting";
    readonly oldId: "light-potent-spellcasting";
    readonly grant: import("../kit/skill.js").Skill_;
    readonly source: {
        readonly book: import("../kit/skill.js").Book;
        readonly page: 63;
    };
}, {
    readonly cls: import("../kit/things.js").Class;
    readonly level: 8;
    readonly owner: "grave-potent-spellcasting";
    readonly oldId: "grave-potent-spellcasting";
    readonly grant: import("../kit/skill.js").Skill_;
    readonly source: {
        readonly book: import("../kit/skill.js").Book;
        readonly page: 20;
    };
}, {
    readonly cls: import("../kit/things.js").Class;
    readonly level: 2;
    readonly owner: "paladin-fighting-style";
    readonly oldId: "fighting-style-defense";
    readonly grant: import("../kit/skill.js").Skill_;
    readonly source: {
        readonly book: import("../kit/skill.js").Book;
        readonly page: 84;
    };
}, {
    readonly cls: import("../kit/things.js").Class;
    readonly level: 2;
    readonly owner: "paladin-fighting-style";
    readonly oldId: "fighting-style-dueling";
    readonly grant: import("../kit/skill.js").Skill_;
    readonly source: {
        readonly book: import("../kit/skill.js").Book;
        readonly page: 84;
    };
}, {
    readonly cls: import("../kit/things.js").Class;
    readonly level: 2;
    readonly owner: "paladin-fighting-style";
    readonly oldId: "fighting-style-protection";
    readonly grant: import("../kit/skill.js").Skill_;
    readonly source: {
        readonly book: import("../kit/skill.js").Book;
        readonly page: 84;
    };
}, {
    readonly cls: import("../kit/things.js").Class;
    readonly level: 2;
    readonly owner: "ranger-fighting-style";
    readonly oldId: "ranger-fighting-style-archery";
    readonly grant: import("../kit/skill.js").Skill_;
    readonly source: {
        readonly book: import("../kit/skill.js").Book;
        readonly page: 91;
    };
}, {
    readonly cls: import("../kit/things.js").Class;
    readonly level: 2;
    readonly owner: "ranger-fighting-style";
    readonly oldId: "ranger-fighting-style-defense";
    readonly grant: import("../kit/skill.js").Skill_;
    readonly source: {
        readonly book: import("../kit/skill.js").Book;
        readonly page: 91;
    };
}, {
    readonly cls: import("../kit/things.js").Class;
    readonly level: 2;
    readonly owner: "ranger-fighting-style";
    readonly oldId: "ranger-fighting-style-dueling";
    readonly grant: import("../kit/skill.js").Skill_;
    readonly source: {
        readonly book: import("../kit/skill.js").Book;
        readonly page: 91;
    };
}, {
    readonly cls: import("../kit/things.js").Class;
    readonly level: 2;
    readonly owner: "ranger-fighting-style";
    readonly oldId: "ranger-fighting-style-blind-fighting";
    readonly grant: import("../kit/skill.js").Skill_;
    readonly source: {
        readonly book: import("../kit/skill.js").Book;
        readonly page: 57;
    };
}, {
    readonly cls: import("../kit/things.js").Class;
    readonly level: 5;
    readonly owner: "extra-attack-1";
    readonly oldId: "extra-attack-1";
    readonly grant: import("../kit/skill.js").Skill_;
    readonly source: {
        readonly book: import("../kit/skill.js").Book;
        readonly page: 72;
    };
}, {
    readonly cls: import("../kit/things.js").Class;
    readonly level: 5;
    readonly owner: "barbarian-extra-attack";
    readonly oldId: "barbarian-extra-attack";
    readonly grant: import("../kit/skill.js").Skill_;
    readonly source: {
        readonly book: import("../kit/skill.js").Book;
        readonly page: 49;
    };
}, {
    readonly cls: import("../kit/things.js").Class;
    readonly level: 5;
    readonly owner: "paladin-extra-attack";
    readonly oldId: "paladin-extra-attack";
    readonly grant: import("../kit/skill.js").Skill_;
    readonly source: {
        readonly book: import("../kit/skill.js").Book;
        readonly page: 85;
    };
}, {
    readonly cls: import("../kit/things.js").Class;
    readonly level: 5;
    readonly owner: "ranger-extra-attack";
    readonly oldId: "ranger-extra-attack";
    readonly grant: import("../kit/skill.js").Skill_;
    readonly source: {
        readonly book: import("../kit/skill.js").Book;
        readonly page: 92;
    };
}, {
    readonly cls: import("../kit/things.js").Class;
    readonly level: 6;
    readonly owner: "valor-extra-attack";
    readonly oldId: "valor-extra-attack";
    readonly grant: import("../kit/skill.js").Skill_;
    readonly source: {
        readonly book: import("../kit/skill.js").Book;
        readonly page: 55;
    };
}, {
    readonly cls: import("../kit/things.js").Class;
    readonly level: 6;
    readonly owner: "swords-extra-attack";
    readonly oldId: "swords-extra-attack";
    readonly grant: import("../kit/skill.js").Skill_;
    readonly source: {
        readonly book: import("../kit/skill.js").Book;
        readonly page: 15;
    };
}, {
    readonly cls: import("../kit/things.js").Class;
    readonly level: 5;
    readonly owner: "armorer-extra-attack";
    readonly oldId: "armorer-extra-attack";
    readonly grant: import("../kit/skill.js").Skill_;
    readonly source: {
        readonly book: import("../kit/skill.js").Book;
        readonly page: 16;
    };
}, {
    readonly cls: import("../kit/things.js").Class;
    readonly level: 5;
    readonly owner: "battle-smith-extra-attack";
    readonly oldId: "battle-smith-extra-attack";
    readonly grant: import("../kit/skill.js").Skill_;
    readonly source: {
        readonly book: import("../kit/skill.js").Book;
        readonly page: 19;
    };
}];
export declare const formerStates: Readonly<Record<string, string>>;
export declare const savedVariant: {
    skill: import("../kit/skill.js").Skill_;
    choice: import("../kit/part.js").Choice;
};
export declare const oldElements: Readonly<Record<string, string>>;
export declare const previous: Record<string, string>;
export declare const style: Record<string, string>;
export declare const defenses: string[];
export declare const withExpertise: Set<string>;
export declare const additionalTraining: ({
    source: import("../kit/skill.js").Skill_;
    sub: string;
    trained: string[];
    expertise: never[];
} | {
    sub?: undefined;
    source: import("../kit/skill.js").Skill_;
    trained: never[];
    expertise: string[];
})[];
export declare const teachers: ({
    source: string;
    n: number;
    feat?: undefined;
} | {
    source?: undefined;
    feat: string;
    n: number;
})[];
export declare const maneuverList: string;
export declare const taught: Record<string, {
    since?: number;
    learn?: {
        from: string;
        n: number;
    };
}>;
/** Таблица лечения профиля v1 записывала результаты для каждого круга,
 * без идентификаторов двух источников (PHB, домен Жизни, с. 60). */
export declare const formerHealing: readonly [{
    readonly field: "plus";
    readonly plusLevel: 2;
    readonly grant: import("../kit/skill.js").Skill_;
}, {
    readonly field: "self";
    readonly plusLevel: 2;
    readonly grant: import("../kit/skill.js").Skill_;
}];
/** В файле v1 частицам души соответствуют отдельные вещи или стопки
 * с префиксом номера источника. Лимит и цены задаёт запас из TCE, с. 63. */
export declare const formerInventoryPools: readonly [{
    readonly owner: import("../kit/skill.js").Skill_;
    readonly pool: import("../kit/time.js").Pool;
}];
/** Метки на вещах: оружие договора, благословение кузницы (XGE 33). */
export declare const fileMarks: {
    readonly blade: import("../kit/things.js").Weapon;
    readonly forge: {
        readonly weapon: import("../kit/effect.js").Effect;
        readonly armor: import("../kit/effect.js").Effect;
    };
};
/** Ответы, которые в файле записаны иначе: стиль боя мечей, предок-дракон, вещь кэнсэя по её номеру в описи. */
export declare const fileAnswers: Readonly<Record<string, (value: string, baseOf: (uid: string) => string | null | undefined) => string>>;
/** PHB 119. Камень преобразования: название свойства либо вид урона. */
export declare const fileStone: {
    readonly skill: import("../kit/skill.js").Skill_;
    readonly gift: import("../kit/part.js").Choice;
    readonly type: import("../kit/part.js").Choice;
    readonly resist: import("../kit/part.js").Option;
    readonly named: {
        readonly speed: import("../kit/part.js").Option;
        readonly con: import("../kit/part.js").Option;
        readonly darkvision: import("../kit/part.js").Option;
    };
};
/** PHB 119. Две кости Знамения лежат в файле одним запасом. */
export declare const fileOmens: {
    readonly skill: import("../kit/skill.js").Skill_;
    readonly faces: readonly [import("../kit/effect.js").Effect, import("../kit/effect.js").Effect];
    readonly turn: import("../kit/time.js").Pool;
};
/** PHB 72. Счётчик применений закреплён за собственником и частью. */
export declare const partUses: Record<string, string>;
/** Общие запасы под прежними номерами. */
export declare const filePools: {
    [paladinChannelDivinity.id]: import("../kit/time.js").Pool;
    "psi-warrior-psionic-dice": import("../kit/time.js").Pool;
};
/** Заряды вещи хранятся под её номером. */
export declare const itemCharges: import("../kit/time.js").Pool;
/** На листе есть отдельное умение 3-го уровня вне исходных 1692 записей. */
export declare const longDeathTouchOfDeath: import("../kit/skill.js").Skill_;
export declare const extraGrants: readonly [import("../kit/skill.js").Skill_];
