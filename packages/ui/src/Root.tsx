import { useMemo, type ComponentPropsWithRef } from "react";
import { LabelsContext, russian, type UiLabels } from "./labels.js";
import { SurfaceContext, type Surface } from "./surface.js";

/** The base styles of the library work only inside an element with data-ui. A page that
 * belongs to the library entirely can set the attribute on its body instead. */
export function UiRoot({ labels, surface, children, ...props }: ComponentPropsWithRef<"div"> & { labels?: Partial<UiLabels>; surface?: Surface }) {
  const words = useMemo(() => labels ? { ...russian, ...labels } : russian, [labels]);
  return <LabelsContext.Provider value={words}><SurfaceContext.Provider value={surface}>
    <div {...props} data-ui="" data-surface={surface}>{children}</div>
  </SurfaceContext.Provider></LabelsContext.Provider>;
}
