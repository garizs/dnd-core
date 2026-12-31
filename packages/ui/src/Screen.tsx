import type { ReactNode } from "react";
import { Layer } from "./Sheet.js";
import { SurfaceContext } from "./surface.js";

/** A page over the fight, dark in a light sheet too. Closing never answers and never pays. */
export function Screen({ open, label, onClose, className, children, "data-testid": testId }: {
  open: boolean; label: string; onClose: () => void; className?: string; children: ReactNode; "data-testid"?: string;
}) {
  return open ? <SurfaceContext.Provider value="play">
    <Layer className={("play-screen " + (className ?? "")).trim()} aria-label={label} data-testid={testId} data-tone="dark" onClose={onClose}>
      <div className="play-screen-body">{children}</div>
    </Layer>
  </SurfaceContext.Provider> : null;
}
