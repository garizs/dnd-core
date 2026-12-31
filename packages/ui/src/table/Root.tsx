import type { ComponentPropsWithRef } from "react";
import { Hints } from "./Hints.js";
import { TableLabelsContext, tableRussian, type TableLabels } from "./labels.js";

/** Root of a screen: the words, the size of a press and whatever exists once per screen.
 * table.css sets the size by data-table: a mouse needs less room than a finger. */
export function TableRoot({ labels = tableRussian, screen = "gm", children, ...props }:
  ComponentPropsWithRef<"div"> & { labels?: TableLabels; screen?: "gm" | "tv" | "phone" }) {
  return <TableLabelsContext.Provider value={labels}>
    <div {...props} data-ui="" data-table={screen}>
      {children}
      {screen !== "tv" && <Hints/>}
    </div>
  </TableLabelsContext.Provider>;
}
