// Умение и заклинание целиком: имя, откуда, части. Логики здесь нет.
import { bearer, other } from "./things.js";
import { attack, creature, damage, endThis } from "./part.js";
import { action, auto } from "./time.js";
const book = (id, name) => ({ kind: "book", id, name });
export const books = { dmg: book("dmg", "Руководство Мастера"), phb: book("phb", "Книга игрока"), xge: book("xge", "Руководство Занатара"), tce: book("tce", "Котёл Таши"), scag: book("scag", "Путеводитель по Побережью Мечей"), srd: book("srd", "SRD 5.1"), eepc: book("eepc", "Стихийное зло"), mtf: book("mtf", "Том Морденкайнена"), vgm: book("vgm", "Руководство Воло"), mpmm: book("mpmm", "Монстры Мультивселенной"), ua: book("ua", "Раскопанная Аркана") };
/** Умение для боя. */
export const skill = (head, parts, more = {}) => ({ kind: "skill", use: "fight", ...head, parts, ...more });
/** Умение вне боя: карточка в листе, действие и трата ресурса. */
export const card = (head, more = {}) => ({ kind: "skill", use: "card", parts: [], ...head, ...more });
/** Только запись в листе: владение, язык, выбор. */
export const sheetOnly = (s) => ({ kind: "skill", use: "sheet", parts: [], ...s });
export const spell = (head, parts, more = {}) => ({ kind: "spell", use: "fight", ...head, parts, ...more });
export const spellCard = (s) => ({ kind: "spell", use: "card", parts: [], ...s });
/** Повторный спасбросок, который снимает эффект: saveEnds(save(wis, spellDc), on.turnEnd(bearer)). fail — что будет при новом провале. */
export const saveEnds = (check, onWhen, fail = []) => ({ name: "Спасбросок", how: auto, on: onWhen, at: { a: "role", who: bearer }, check, do: fail, orElse: [endThis] });
/** Носитель сам пробует освободиться. */
export const breakFree = (how, check, more = {}) => ({ name: "Освободиться", how, by: bearer, ...more, ...(check ? { check } : {}), do: [endThis] });
/** mobSkill(h.bite, [{ of: [bestiary.wolf], parts: [blow("Укус", "melee", 4, 5, [[sum(d(2, 4), 2), piercing]], […])] }]) */
export const mobSkill = (head, variants) => ({ kind: "skill", use: "fight", ...head, variants });
/** Вне боя: просто текст в карточке моба. */
export const mobText = (head, ...of) => ({ kind: "skill", use: "text", ...head, variants: [{ of, parts: [] }] });
/** Удар моба: бонус к попаданию и урон готовыми числами. reach — футы или [обычная, предельная] дистанция выстрела. */
export const blow = (name, mode, total, reach, hurt, then = [], more = {}) => ({ name, how: action, at: creature(typeof reach === "number" ? reach : reach[0], other, typeof reach === "number" ? {} : { long: reach[1] }), check: attack(mode, "weapon", { total }), do: [...hurt.map(([n, type]) => damage(n, type)), ...then], ...more });
