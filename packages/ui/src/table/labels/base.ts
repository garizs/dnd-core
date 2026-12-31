export interface BaseLabels {
  hits: string;
  hitsExact: (label: string, current: number, max: number, temp: number) => string;
  /** The numbers are hidden from the viewer, so are their share and its percent. */
  hitsShare: (label: string, low: boolean) => string;
  fate: Readonly<Record<"down" | "stable" | "dead", string>>;
  deathMarks: (ok: number, fail: number) => string;
  stock: (label: string, left: number, max: number) => string;

  strikes: string;
  perDay: string;
  slots: string;
  legendary: (price: number) => string;
  recharge: (range: string, ready: boolean) => string;
  own: string;
  /** On a button that asks before it does. */
  sure: string;

  less: (label: string) => string;
  more: (label: string) => string;
  /** Name of the number of a step: pressing it opens a field. */
  enter: (label: string, value: string) => string;
}
export const baseRussian: BaseLabels = {
  hits: "Хиты",
  hitsExact: (label, current, max, temp) => label + " " + current + " из " + max + (temp ? ", временные " + temp : ""),
  hitsShare: (label, low) => label + ", " + (low ? "половина или меньше" : "больше половины"),
  fate: { down: "Без сознания", stable: "Стабилен", dead: "Погиб" },
  deathMarks: (ok, fail) => "Успехи " + ok + ", провалы " + fail,
  stock: (label, left, max) => label + ": " + left + " из " + max,

  strikes: "Удары",
  perDay: "В день",
  slots: "Ячейки",
  legendary: price => "Цена в легендарных действиях: " + price,
  recharge: (range, ready) => "Перезарядка " + range + (ready ? ", готово" : ", не готово"),
  own: "вписано вручную",
  sure: "Точно?",

  less: label => label + ", меньше",
  more: label => label + ", больше",
  enter: (label, value) => label + ": " + value + ". Вписать число",
};
