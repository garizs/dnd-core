import { useState } from "react";
import { slotKey, slotSource } from "@garizs/dnd-core/slots";
import { SlotChoice } from "./Cost.js";
import { useLabels } from "./labels.js";
import type { Price, SlotView } from "./model.js";

/** Preserve the chosen source on the confirmation button as well as in the picker. */
export function slotPaymentPrice(slot: SlotView | undefined, minimum = 1): Price {
  return slot ? {kind:"slot",level:slot.level,payment:slot,compact:false} :
    {kind:"slot",level:minimum,minimum:true};
}

const same = (a: SlotView, b: SlotView) => slotKey(a) === slotKey(b) && a.level === b.level && a.left === b.left;

/** The current choice is a snapshot, never an index into a changing list.
 * A preselected level is allowed only within one source, and pays nothing by itself. */
export function useSlotChoice<T extends SlotView>(slots: readonly T[], explicit = false) {
  const say = useLabels();
  const [chosen, select] = useState<T | undefined>(() =>
    !explicit && slots.length && slots.every(s => slotSource(s) === slotSource(slots[0])) ? slots[0] : undefined);
  const slot = chosen && slots.find(s => same(s, chosen));
  const reason = !slots.length ? say.noSlots : slot ? undefined : chosen ? say.slotChanged : say.chooseSlot;
  return { slots, slot, select, reason };
}

export function SlotPayment<T extends SlotView>({ payment, preview, label }: {
  payment: { slots: readonly T[]; slot?: T; select: (slot: T) => void; reason?: string }; preview?: boolean; label?: string;
}) {
  const say = useLabels();
  const { slots, slot, select } = payment;
  if (!slots.length) return null;
  return <div className="slot-options" role="group" aria-label={label ?? say.slots}>
    {slots.map(s => <SlotChoice key={slotKey(s)} slot={s} selected={s === slot}
      preview={preview && s === slot} onSelect={() => select(s)}/>)}
  </div>;
}
