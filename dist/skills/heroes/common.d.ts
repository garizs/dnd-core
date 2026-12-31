import { type Part } from "../kit/index.js";
/** Обычный удар: кость оружия и модификатор, которым бьют. Число ударов в действии Атака меняет влияние attacks. */
export declare const strike: import("../kit/skill.js").Skill_;
export declare const offhandStrike: import("../kit/skill.js").Skill_;
export declare const dash: import("../kit/skill.js").Skill_;
export declare const disengage: import("../kit/skill.js").Skill_;
export declare const dodging: import("../kit/effect.js").Effect;
export declare const dodge: import("../kit/skill.js").Skill_;
export declare const touchCreature: import("../kit/skill.js").Skill_;
/** PHB 151. В комплекте десять применений, проверка Медицины с ним не нужна. */
export declare const healersKit: import("../kit/things.js").Item;
export declare const kitUse: import("../kit/time.js").Cost;
export declare const firstAid: import("../kit/skill.js").Skill_;
/** Отвлечь врага: помощь союзнику в атаке. */
export declare const helpAttack: Part;
export declare const help: import("../kit/skill.js").Skill_;
/** Спрятан: сила броска запоминается, ею меряются с пассивной Внимательностью и поиском. */
export declare const hiding: import("../kit/effect.js").Effect;
export declare const hide: import("../kit/skill.js").Skill_;
export declare const ready: import("../kit/skill.js").Skill_;
export declare const searchAct: import("../kit/skill.js").Skill_;
export declare const useObject: import("../kit/skill.js").Skill_;
/** Вырваться из захвата: действие, Атлетика или Акробатика против Атлетики держащего. */
export declare const escapeGrapple: Part;
export declare const held: import("../kit/effect.js").Effect;
export declare const grapple: import("../kit/skill.js").Skill_;
export declare const shove: import("../kit/skill.js").Skill_;
export declare const opportunityAttack: import("../kit/skill.js").Skill_;
