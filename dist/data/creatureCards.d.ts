export interface CreatureCard {
    /** Название в книге. Русское — первая строка text, оно же имя записи в creatures.ts. */ english: string;
    page: number;
    /** Удары по порядку блока: имя в книге, по-русски и прежнее русское, под которым удар лежит в старых кампаниях. */ attacks: readonly (readonly [string, string, string?])[];
    /** Другие русские названия, только для поиска. */ aliases?: readonly string[];
    /** Русская карточка целиком, строка в строку с блоком книги. */ text: string;
    /** Блок SRD слово в слово. */ source: string;
}
/** Виды существ. Рой книга называет отдельно, хотя в записи он зверь. */
export declare const creatureTypeNames: Readonly<Record<string, string>>;
/** Порядок книги. Ключ тот же, что в creatures.ts. */
export declare const creatureCards: Readonly<Record<string, CreatureCard>>;
