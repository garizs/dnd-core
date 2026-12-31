import { type Answers, type Command, type World } from "./world.js";
import { type Result } from "./runtime.js";
/** Ни случайности, ни записи в исходный снимок. Всё до последнего вопроса разыгрывается заново. */
export declare function resolve(world: World, command: Command, answers?: Answers): Result;
