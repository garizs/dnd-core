// Часы классовых эффектов. Только данные правила, общие для листа и стола.
// Поле toggle сохраняет переключатель старого листа при переносе героя.
import type { DamageType, Mod } from "../mechanic.js";

export interface TimerOwner {
  int: number;
  features: ReadonlySet<string>;
}
export interface FeatureTimer {
  source: { book: string; page: number };
  name: string;
  art?: string;
  minutes: number;
  mods: (owner: TimerOwner) => Mod[];
  /** Расход уже оплачен. Вместо отдыха запас возвращается по окончании этого срока. */
  cooldown?: string;
  toggle?: string;
  mind?: true;
  /** Окончание от снаряжения и удара, TCE RU, с. 78. */
  lightOnly?: true;
  oneHand?: true;
}
const elixir = (name: string, minutes: number, ...mods: Mod[]): FeatureTimer => ({
  source: { book: "TCE RU", page: 14 }, name, art: "feature:alchemist-experimental-elixir", minutes, mods: () => mods,
});
const affinity = (type: DamageType): FeatureTimer => ({
  source: { book: "PHB RU", page: 102 }, name: "Родство со стихией", art: "feature:elemental-affinity#1", minutes: 60,
  mods: () => [{ how: "resist", damage: [type] }],
});
/** PHB RU, с. 59. Уровень жреца, включая улучшение на 20-м. */
export const intervention = {
  key: "divine-intervention", name: "Божественное вмешательство", source: { book: "PHB RU", page: 59 },
  cooldown: "act:divine-intervention", minutes: 7 * 24 * 60, mods: () => [],
  die: 100, first: 10, automatic: 20, channel: "channel-divinity-turn-undead#0",
  success: "Успех · помощь выбирает мастер", failure: "Неудача",
};
export const featureTimers: Readonly<Record<string, FeatureTimer>> = {
  [intervention.key]: intervention,
  "bladesinging-bladesong": {
    source: { book: "TCE RU", page: 78 }, name: "Песнь клинка", minutes: 1, toggle: "bladesong", mind: true, lightOnly: true, oneHand: true,
    mods: ({ int, features }) => {
      const flat = Math.max(1, int);
      const mods: Mod[] = [{ stat: "ac", flat }, { stat: "speed", flat: 10 },
        { to: ["check"], ability: "dex", skill: ["acrobatics"], mode: "advantage" }, { to: ["concentration"], flat }];
      if (features.has("bladesinging-song-of-victory"))
        mods.push({ by: "bearer", onHit: { weapon: true, melee: true, type: "weapon", dice: { n: 0, d: 0, plus: flat } } });
      return mods;
    },
  },
  "phantom-ghost-walk": {
    source: { book: "TCE RU", page: 63 }, name: "Призрачная походка", minutes: 10,
    mods: () => [{ gives: "fly", feet: 10 }, { against: "attack", mode: "disadvantage" }],
  },
  "vengeance-avenging-angel": {
    source: { book: "PHB RU", page: 88 }, name: "Мстящий ангел", minutes: 60, mods: () => [{ gives: "fly", feet: 60 }],
  },
  "elixir-2": elixir("Стремительность", 60, { stat: "speed", flat: 10 }),
  "elixir-3": elixir("Устойчивость", 10, { stat: "ac", flat: 1 }),
  "elixir-4": elixir("Смелость", 1, { to: ["attack", "save"], dice: { n: 1, d: 4 } }),
  "elixir-5": elixir("Полёт", 10, { gives: "fly", feet: 10 }),
  "draconic-resistance:acid": affinity("acid"),
  "draconic-resistance:cold": affinity("cold"),
  "draconic-resistance:fire": affinity("fire"),
  "draconic-resistance:lightning": affinity("lightning"),
  "draconic-resistance:poison": affinity("poison"),
};
