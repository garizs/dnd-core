import { useEffect } from "react";

const mouseDelay = 400, touchDelay = 470, touchStay = 4000;
const source = '[data-hint]:not([data-hint=""])';

// One tooltip for the whole page, including nested native dialogs. Mouse clicks and taps
// keep their usual meaning. A long touch only reads the hint.
function listen() {
  const node = document.createElement("div");
  node.className = "tb-hint";
  node.role = "tooltip";
  node.id = "tb-hint";
  node.dataset.ui = "";
  let owner: HTMLElement | undefined;
  let held: HTMLElement | undefined;
  let timer = 0;
  let frame = 0;
  let touch = false;

  // The owner can be renamed or removed while its hint is open.
  const watch = new MutationObserver(() => {
    if (!owner?.isConnected || !owner.dataset.hint) hide();
    else if (node.textContent !== owner.dataset.hint) place(owner);
  });
  function hide() {
    window.clearTimeout(timer);
    cancelAnimationFrame(frame);
    watch.disconnect();
    if (owner?.getAttribute("aria-describedby") === node.id) owner.removeAttribute("aria-describedby");
    node.remove();
    owner = undefined;
  }
  function place(target: HTMLElement) {
    node.textContent = target.dataset.hint!;
    const r = target.getBoundingClientRect();
    const left = Math.max(8, Math.min(innerWidth - node.offsetWidth - 8, r.x + (r.width - node.offsetWidth) / 2));
    const under = r.bottom + 6, over = r.top - node.offsetHeight - 6;
    const top = Math.max(8, under + node.offsetHeight + 8 > innerHeight ? over : under);
    node.style.left = left + "px";
    node.style.top = top + "px";
    // A dialog may count the place of its fixed parts from its own corner.
    const real = node.getBoundingClientRect();
    if (Math.abs(real.x - left) > 1) node.style.left = 2 * left - real.x + "px";
    if (Math.abs(real.y - top) > 1) node.style.top = 2 * top - real.y + "px";
  }
  function show(target: HTMLElement) {
    if (!target.isConnected || !target.dataset.hint || !target.getClientRects().length) return;
    hide();
    owner = target;
    // The name is already read out, a description with the same words would only repeat it.
    if (!target.hasAttribute("aria-describedby") && target.getAttribute("aria-label") !== target.dataset.hint) target.setAttribute("aria-describedby", node.id);
    (target.closest("dialog") ?? document.body).append(node);
    place(target);
    watch.observe(target, { attributes: true, attributeFilter: ["data-hint"] });
    watch.observe(document.body, { childList: true, subtree: true });
  }
  const tool = (event: Event) => event.target instanceof Element ? event.target.closest<HTMLElement>(source) : null;

  function over(event: PointerEvent) {
    if (event.pointerType !== "mouse" || event.buttons) return;
    const target = tool(event);
    if (target && target !== owner) {
      hide();
      timer = window.setTimeout(() => show(target), mouseDelay);
    }
  }
  function out(event: PointerEvent) {
    if (event.pointerType !== "mouse") return;
    const target = tool(event);
    if (target && !(event.relatedTarget instanceof Node && target.contains(event.relatedTarget))) hide();
  }
  function focus(event: FocusEvent) {
    if (touch) return;
    hide();
    const target = tool(event);
    if (target && event.target instanceof Element && event.target.matches(":focus-visible")) show(target);
  }
  function down(event: PointerEvent) {
    hide();
    held = undefined;
    touch = event.pointerType === "touch";
    const target = tool(event);
    if (!touch || !target) return;
    if (target.matches(":disabled, [aria-disabled=true]")) show(target);
    // A control with its own long press opens a description, a hint would cover it.
    else if (!(event.target as Element).closest("[data-hold]")) timer = window.setTimeout(() => { show(target); held = owner; }, touchDelay);
  }
  function up() {
    window.clearTimeout(timer);
    if (touch && owner) timer = window.setTimeout(hide, touchStay);
  }
  function click(event: MouseEvent) {
    const target = tool(event), byTouch = touch, before = target?.dataset.hint;
    if (held && target === held && event.detail) {
      event.preventDefault();
      event.stopImmediatePropagation();
    } else if (target && event.detail) {
      // The press itself hid the hint. A question asked in reply to it must be seen.
      frame = requestAnimationFrame(() => {
        // The second press of a double click hides the question and leaves it open.
        if (target.dataset.hint === before && !target.matches("[data-sure]")) return;
        show(target);
        if (byTouch && owner) timer = window.setTimeout(hide, touchStay);
      });
    }
    held = undefined;
    touch = false;
  }
  function key(event: KeyboardEvent) {
    touch = false;
    held = undefined;
    if (event.key === "Escape") hide();
  }

  const controller = new AbortController();
  const options = { capture: true, signal: controller.signal };
  document.addEventListener("pointerover", over, options);
  document.addEventListener("pointerout", out, options);
  document.addEventListener("pointerdown", down, options);
  document.addEventListener("pointerup", up, options);
  document.addEventListener("pointercancel", hide, options);
  document.addEventListener("click", click, options);
  document.addEventListener("focusin", focus, options);
  document.addEventListener("focusout", () => { if (!touch) hide(); }, options);
  document.addEventListener("keydown", key, options);
  document.addEventListener("scroll", hide, options);
  window.addEventListener("resize", hide, options);
  return () => { controller.abort(); hide(); };
}

let roots = 0;
let stop: (() => void) | undefined;

/** Shows data-hint of any element. Several roots on a page share one layer. */
export function Hints() {
  useEffect(() => {
    if (!roots++) stop = listen();
    return () => { if (!--roots) stop?.(); };
  }, []);
  return null;
}
