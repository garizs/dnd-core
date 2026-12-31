import { createContext } from "react";

/** Where a component stands. On the phone over the fight a card opens sideways, in the sheet it stays as it was. */
export type Surface = "play";
export const SurfaceContext = createContext<Surface | undefined>(undefined);
