// Words of the game master, the preparation and the television. They live apart from
// ../labels.ts so that a phone does not load them. Every area keeps its own file.
import { createContext, useContext } from "react";
import { baseRussian, type BaseLabels } from "./labels/base.js";
import { editRussian, type EditLabels } from "./labels/edit.js";
import { mobRussian, type MobLabels } from "./labels/mob.js";
import { prepRussian, type PrepLabels } from "./labels/prep.js";
import { queueRussian, type QueueLabels } from "./labels/queue.js";
import { turnRussian, type TurnLabels } from "./labels/turn.js";
import { tvRussian, type TvLabels } from "./labels/tv.js";

export interface TableLabels {
  base: BaseLabels;
  queue: QueueLabels;
  turn: TurnLabels;
  edit: EditLabels;
  prep: PrepLabels;
  mob: MobLabels;
  tv: TvLabels;
}

export const tableRussian: TableLabels = {
  base: baseRussian, queue: queueRussian, turn: turnRussian, edit: editRussian, prep: prepRussian, mob: mobRussian, tv: tvRussian,
};

export const TableLabelsContext = createContext<TableLabels>(tableRussian);
export const useTableLabels = () => useContext(TableLabelsContext);
