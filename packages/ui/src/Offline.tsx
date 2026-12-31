import { createContext, useContext } from "react";
import { Button, type ButtonProps } from "./Button.js";

/** The screen has lost its table. Whatever only the table can do is dimmed there, and a tap on it calls this:
 * the host draws the eye to the line that says why. */
const Offline = createContext<(() => void) | undefined>(undefined);
export const OfflineRoot = Offline.Provider;
export const useOffline = () => useContext(Offline);

/** A button of what only the table can do. Without connection it looks disabled but still hears a tap. */
export function TableButton({ disabled, onClick, ...props }: ButtonProps) {
  const lost = useOffline();
  if (!lost) return <Button {...props} disabled={disabled} onClick={onClick}/>;
  return <Button {...props} data-offline="" aria-disabled onClick={() => lost()}/>;
}
