/** «Понимает, но не говорит» даёт язык только слушателю. Неизвестный выбор
 * конкретного существа или пустое поле домашнего профиля уточняет мастер. */
declare function speech(u: {
    species?: string;
    languages?: string[];
}, speaking: boolean): {
    spoken: Set<string>;
    unknown: boolean;
};
type Person = Parameters<typeof speech>[0];
export declare function understandsSpeech(listener: Person, speaker: Person): boolean | undefined;
export {};
