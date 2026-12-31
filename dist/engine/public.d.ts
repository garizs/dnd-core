import { type Id, type Notice, type World } from "./world.js";
/** Снимок лишь для расчёта. В сеть уходит результат cards или forecast, никогда сам мир. */
export declare function openWorld(world: World, own: readonly Id[], visible?: string[]): World;
/** Белый список для зрителей. Враг не выдаёт название наложения, даже когда цель принадлежит игроку. */
export declare function redact(notices: readonly Notice[], own: readonly Id[], visible: readonly Id[]): Notice[];
