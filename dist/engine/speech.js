// PHB 2014, с. 123. Языки листа — ключи справочника, бестиарий печатает названия.
// Взаимопонимание на диалектах Первичного оговорено на той же странице.
const vocabulary = new Map([
    ["Общий", "common"], ["Дварфский", "dwarvish"], ["Дварфийский", "dwarvish"], ["Эльфийский", "elvish"],
    ["Великаний", "giant"], ["Гномий", "gnomish"], ["Гоблинский", "goblin"], ["Полуросликов", "halfling"],
    ["Орочий", "orc"], ["Бездны", "abyssal"], ["Небесный", "celestial"], ["Драконий", "draconic"],
    ["Глубинная речь", "deep-speech"], ["Глубинную речь", "deep-speech"], ["Инфернальный", "infernal"],
    ["Первичный", "primordial"], ["Акван", "primordial"], ["Ауран", "primordial"], ["Игнан", "primordial"],
    ["Терран", "primordial"], ["Сильван", "sylvan"], ["Сильванский", "sylvan"], ["Подземный", "undercommon"],
]);
/** «Понимает, но не говорит» даёт язык только слушателю. Неизвестный выбор
 * конкретного существа или пустое поле домашнего профиля уточняет мастер. */
function speech(u, speaking) {
    const spoken = new Set();
    const list = u.languages ?? [];
    let unknown = !list.length && !u.species;
    for (const raw of list) {
        if (speaking && raw.startsWith("понимает"))
            break;
        if (/^телепатия|^но не говор/.test(raw))
            continue;
        if (raw === "все" || raw.includes("на любом языке")) {
            spoken.add("*");
            continue;
        }
        const phrase = raw.split(" (")[0].replace(/^понимает (язык )?/, "");
        for (const word of phrase.split(" и ")) {
            if (/люб|язык[аи]? (своего|при|его)|при жизни|создател|других язык|все языки/.test(word)) {
                unknown = true;
                continue;
            }
            spoken.add(vocabulary.get(word) ?? word);
        }
    }
    return { spoken, unknown };
}
export function understandsSpeech(listener, speaker) {
    const a = speech(listener, false), b = speech(speaker, true);
    if (!a.unknown && !a.spoken.size || !b.unknown && !b.spoken.size)
        return false;
    if (a.spoken.has("*") || b.spoken.has("*") || [...a.spoken].some(k => b.spoken.has(k)))
        return true;
    return a.unknown || b.unknown ? undefined : false;
}
