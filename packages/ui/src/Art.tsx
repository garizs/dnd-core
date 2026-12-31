import { useEffect, useState } from "react";
import { imageSource } from "./drawings.js";

/** How many times a drawing asks again by itself: 2, 4, 8, 16 and 32 seconds later. After that only when the network returns. */
const tries = 5;

/** One decorative image per object. On failure keep the hit target and the adjacent text at their original positions.
 * A phone that has lost the Wi-Fi for a moment asks again, without a reload. */
export function Art({ art, size = 42, className = "" }: {
  art: string; size?: number; className?: string;
}) {
  const source = imageSource(art);
  const [failed, setFailed] = useState({ source: "", times: 0, waits: false });
  const waits = failed.waits && failed.source === source;
  useEffect(() => {
    if (!waits) return;
    const again = () => setFailed(old => ({ ...old, waits: false }));
    const timer = failed.times <= tries ? setTimeout(again, 1000 * 2 ** failed.times) : undefined;
    window.addEventListener("online", again);
    return () => { clearTimeout(timer); window.removeEventListener("online", again); };
  }, [waits, failed.times]);
  const status = !source ? "unmapped" : waits ? "failed" : undefined;
  return <span className={"game-art " + className} data-art={art} data-art-error={status}
    style={{ width: size, height: size }} aria-hidden="true">
    {!status && <img alt="" src={source} width={size} height={size} draggable={false}
      onError={() => setFailed(old => ({ source: source!, times: old.source === source ? old.times + 1 : 1, waits: true }))} />}
  </span>;
}
