import type { TvOutcome } from "../TvParts.js";

export interface TvLabels {
  /** Dice that did not fit. */
  more: (count: number) => string;
  total: (total: number) => string;
  outcome: Readonly<Record<TvOutcome, string>>;
  undone: string;
  waiting: string;
  targets: (count: number) => string;
  /** Damage without a type. */
  hurt: string;
  damage: (amount: number, type: string) => string;
  heal: (amount: number) => string;
  temp: (amount: number) => string;
  state: Readonly<Record<"place" | "roll" | "ready", string>>;
  initiative: (total: number) => string;
}

export const tvRussian: TvLabels = {
  more: count => "ещё " + count,
  total: total => "Итог " + total,
  outcome: { hit: "Попал", crit: "Крит", miss: "Мимо", ok: "Устоял", fail: "Не устоял" },
  undone: "Отменено",
  waiting: "Ждём ответа",
  targets: count => "Целей: " + count,
  hurt: "урон",
  damage: (amount, type) => "Урон " + amount + (type && ", " + type),
  heal: amount => "Лечение " + amount,
  temp: amount => "Временные хиты " + amount,
  state: { place: "выбирает место", roll: "бросает", ready: "готов" },
  initiative: total => "Инициатива " + total,
};
