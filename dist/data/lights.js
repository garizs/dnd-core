// Чем светят: яркий свет и тусклый за ним, SRD 5.1, «Adventuring Gear», с. 66–67 (PHB RU, глава 5).
// dim — до самого края тусклого света, от источника: в книге он назван сверх яркого.
const light = (id, name, bright, further) => ({ id, name, bright, dim: bright + further });
export const lights = [
    light("candle", "Свеча", 5, 5), light("torch", "Факел", 20, 20), light("lamp", "Лампа", 15, 30), light("lantern-hooded", "Закрытый фонарь", 30, 30),
];
