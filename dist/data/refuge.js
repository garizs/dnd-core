const key = "genie-genies-vessel", art = "feature:" + key;
export const refuge = {
    item: "vessel", key, card: key + "#1", wrath: key + "#2", home: "Сосуд гения", welcome: "Спасительный сосуд",
    enter: "Войти в сосуд", exit: "Выйти из сосуда", open: "Открыть сосуд", missing: "Сосуд утерян",
};
const interiors = new Map([[refuge.card, refuge], [refuge.key, refuge]]);
export const interiorOf = (rule) => rule ? interiors.get(rule) : undefined;
export const refugeId = (e) => interiorOf(e.key) ? e.chosen?.refuge : undefined;
/** PHB RU, с. 189. Раунд длится шесть секунд. Для отдыха должно хватать оставшегося времени. */
export const canRestInside = (terms, left) => terms && left * 6 >= terms.minutes * 60 ? terms : undefined;
