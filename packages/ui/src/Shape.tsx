import type { Economy } from "@garizs/dnd-core/notation";

// A letter of a font sits higher or lower on every device, so a dot written as "●" is never in the middle of its circle.
// These signs are drawings of one size with their weight in the middle. The colour and the size come from the text around.
const filled = {
  action: "M8 2.6a5.4 5.4 0 1 0 0 10.8A5.4 5.4 0 0 0 8 2.6Z",
  bonus: "M8 1.9c.4 0 .8.2 1 .6l5 8.7c.5.8-.1 1.8-1 1.8H3c-.9 0-1.5-1-1-1.8l5-8.7c.2-.4.6-.6 1-.6Z",
  reaction: "M8.9 1.7l5.4 5.4c.5.5.5 1.3 0 1.8l-5.4 5.4c-.5.5-1.3.5-1.8 0L1.7 8.9c-.5-.5-.5-1.3 0-1.8l5.4-5.4c.5-.5 1.3-.5 1.8 0Z",
  free: "M8 .9 9.8 6.2 15.1 8 9.8 9.8 8 15.1 6.2 9.8.9 8l5.3-1.8Z",
  down: "M8 14.1c-.4 0-.8-.2-1-.6L2 4.8C1.5 4 2.1 3 3 3h10c.9 0 1.5 1 1 1.8l-5 8.7c-.2.4-.6.6-1 .6Z",
  to: "M14.1 8c0 .4-.2.8-.6 1l-8.7 5C4 14.5 3 13.9 3 13V3c0-.9 1-1.5 1.8-1l8.7 5c.4.2.6.6.6 1Z",
  party: "M2 2.5 8 1l6 1.5v5.6c0 3.4-2.5 5.6-6 6.9-3.5-1.3-6-3.5-6-6.9Z",
  enemy: "M8 .8 15.2 8 8 15.2.8 8Z",
  neutral: "M8 1.5a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13Z",
} as const;
const lined = { yes: "M3 8.5 6.5 12 13 4.5", no: "M3.5 3.5l9 9M12.5 3.5l-9 9", passive: "M8 3a5 5 0 1 0 0 10A5 5 0 0 0 8 3Z" } as const;

export type ShapeId = keyof typeof filled | keyof typeof lined;
export const economyShape: Readonly<Record<Economy, ShapeId>> = { action: "action", bonus: "bonus", reaction: "reaction", free: "free", none: "free", passive: "passive" };

/** Decorative: whoever holds it has the name. */
export function Shape({ id, className }: { id: ShapeId; className?: string }) {
  const line = id in lined;
  return <svg className={className ? "ui-shape " + className : "ui-shape"} data-shape={id} data-line={line || undefined} viewBox="0 0 16 16" aria-hidden="true" focusable="false">
    <path d={line ? lined[id as keyof typeof lined] : filled[id as keyof typeof filled]}/></svg>;
}
