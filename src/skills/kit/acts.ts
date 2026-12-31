// Готовые действия, на которые ссылаются умения: Атака, Рывок, Засада. Сами их записи — в common.ts.
import type { Thing } from "./things.js";

/** Умение или заклинание, на которое ссылается другое. */
export interface SkillRef { readonly kind: "skill" | "spell"; readonly id: string; readonly name: string }
export type Act = Thing<"act">;
const act = (id: string, name: string): Act => ({ kind: "act", id, name });
export const acts = {
  applyPoison: act("apply-poison", "Нанести яд"),
  /** Действие Атака целиком, со всеми её ударами. */ attack: act("attack", "Атака"), /** Одна обычная атака оружием. */ strike: act("strike", "Один удар оружием"),
  meleeStrike: act("melee-strike", "Один рукопашный удар оружием"), rangedStrike: act("ranged-strike", "Один выстрел или бросок"), unarmedStrike: act("unarmed-strike", "Безоружный удар"),
  offhand: act("offhand", "Удар второй рукой"), opportunity: act("opportunity", "Удар вслед"), dash: act("dash", "Рывок"), disengage: act("disengage", "Отход"), dodge: act("dodge", "Уклонение"),
  help: act("help", "Помощь"), hide: act("hide", "Засада"), search: act("search", "Поиск"), ready: act("ready", "Подготовка"), hitDie: act("hit-die", "Кость Хитов на отдыхе"), useObject: act("use-object", "Использование предмета"),
  grapple: act("grapple", "Захват"), shove: act("shove", "Толчок"), castSpell: act("cast-spell", "Наложить заклинание"), pickLock: act("pick-lock", "Вскрыть замок или ловушку"), stand: act("stand", "Встать"), jump: act("jump", "Прыжок"),
  potion: act("potion", "Выпить зелье"), deathSave: act("death-save", "Спасбросок от смерти"), escape: act("escape", "Вырваться"), move: act("move", "Перемещение"), check: act("check", "Проверка"), mount: act("mount", "Сесть или слезть со скакуна"), stayMounted: act("stay-mounted", "Удержаться в седле"), putOn: act("put-on", "Надеть или снять доспех"), multiattack: act("multiattack", "Мультиатака"),
} as const;
