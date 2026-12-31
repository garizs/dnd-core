import { SystemSymbol } from "./SystemSymbol.js";
import { IconButton } from "./Button.js";
import { createContext, useContext, useId, useImperativeHandle, useLayoutEffect, useMemo, useRef, useSyncExternalStore, type ComponentPropsWithRef,
  type DOMAttributes, type MouseEvent as ReactMouseEvent, type ReactNode, type RefObject, type SyntheticEvent } from "react";
import { createPortal } from "react-dom";
import { HelpTrigger } from "./Help.js";
import { usePress } from "./press.js";
import { Art } from "./Art.js";
import { useLabels } from "./labels.js";
import { titleText } from "./TitleText.js";
import { SurfaceContext } from "./surface.js";

interface Props {
  presentation?: {kind: string; mode: string};
  open: boolean;
  title?: ReactNode;
  subtitle?: ReactNode;
  art?: string;
  label?: string;
  onInfo?: () => void;
  footer?: ReactNode;
  className?: string;
  onClose: () => void;
  children: ReactNode;
}

type Opened = { dialog: HTMLDialogElement; close: () => void };
const layers: Opened[] = [];
// A second tap at the same physical location can land on a new button exposed by
// closing the first sheet. A render can delay dispatch past the entire 270 ms.
let releaseGuard: (() => void) | undefined;
function protectTap(e: ReactMouseEvent<HTMLDialogElement>, pressed: PointerEvent) {
  if (e.detail === 0 || e.button !== 0 || !e.isTrusted) return;
  const origin = new WeakRef(e.currentTarget);
  const {clientX, clientY, timeStamp} = e;
  const near = (next: MouseEvent) => Math.hypot(next.clientX - clientX, next.clientY - clientY) <= 12;
  const quick = (next: MouseEvent) => next.timeStamp - timeStamp < 270 && near(next);
  // On touch screens the next finger can already be down before this click is delivered.
  let held = pressed.timeStamp >= timeStamp && quick(pressed) &&
    "pointerId" in e.nativeEvent && e.nativeEvent.pointerId !== pressed.pointerId ? pressed.pointerId : undefined;
  releaseGuard?.();
  const guard = (next: MouseEvent) => {
    if (origin.deref()?.open || !next.isTrusted || next.button !== 0 || next.type === "click" && next.detail === 0) return;
    const samePress = next.type === "click" && held !== undefined &&
      (!("pointerId" in next) || next.pointerId === held) && near(next);
    if (!samePress && !quick(next)) return remove();
    held = next.type === "pointerdown" ? (next as PointerEvent).pointerId : undefined;
    next.preventDefault();
    next.stopImmediatePropagation();
  };
  function cancel(next: PointerEvent) {
    if (next.pointerId === held) remove();
  }
  function remove() {
    window.removeEventListener("pointerdown", guard, true);
    window.removeEventListener("pointercancel", cancel, true);
    window.removeEventListener("click", guard, true);
    releaseGuard = undefined;
  }
  releaseGuard = remove;
  window.addEventListener("pointerdown", guard, true);
  window.addEventListener("pointercancel", cancel, true);
  window.addEventListener("click", guard, true);
}

const flag = "__sheetLayer";
function layerDepth(state: unknown) {
  const value = (state as Record<string, unknown> | null)?.[flag];
  return typeof value === "number" && Number.isSafeInteger(value) && value > 0 && value < history.length ? value : 0;
}
let entries = typeof window === "undefined" ? 0 : layerDepth(history.state);
let stepping = false;
let queue = false;

// The modal stack is also the mobile Back stack. Replacing a draft with a
// result in the same commit leaves the depth unchanged. Never put data into a URL.
function syncBackStack() {
  if (queue || typeof window === "undefined") return;
  queue = true;
  queueMicrotask(() => {
    queue = false;
    if (stepping) return;
    try {
      if (entries > layers.length && history.state?.[flag]) {
        stepping = true;
        history.go(layers.length - entries);
      } else {
        while (entries < layers.length) {
          history.pushState({ ...history.state, [flag]: entries + 1 }, "");
          entries++;
        }
      }
    } catch {
      // Sandboxed views can disable session history. Escape and close remain usable.
      stepping = false;
    }
  });
}
if (typeof window !== "undefined") {
  window.addEventListener("popstate", event => {
    const depth = layerDepth(event.state);
    const dismiss = !stepping && entries > depth;
    entries = depth;
    stepping = false;
    if (dismiss) layers.at(-1)?.close();
    syncBackStack();
  });
  // Reload keeps the browser's prior dialog entries, while the new tree starts closed.
  // Reconcile before the next tap, so Back never lands on a discarded help card.
  if (entries) syncBackStack();
}

const watchers = new Set<() => void>();
function changed() {
  syncBackStack();
  for (const tell of watchers) tell();
}
function show(layer: Opened) {
  layers.push(layer);
  layer.dialog.showModal();
  changed();
}
function hide(layer: Opened) {
  const at = layers.indexOf(layer);
  if (at >= 0) layers.splice(at, 1);
  layer.dialog.close();
  changed();
}

/** Takes an open window off the screen without closing it for its owner. Returns how to put it back as it was. */
function tuck(dialog: HTMLDialogElement): () => void {
  if (!dialog.open) return () => {};
  const layer = layers.find(one => one.dialog === dialog), field = document.activeElement;
  const scrolled = [dialog, ...dialog.querySelectorAll("*")].filter(node => node.scrollTop).map(node => [node, node.scrollTop] as const);
  if (layer) hide(layer); else dialog.close();
  return () => {
    // Its owner may have closed it meanwhile, or asked for it anew.
    if (!dialog.isConnected || dialog.open) return;
    if (layer) show(layer); else dialog.showModal();
    for (const [node, top] of scrolled) node.scrollTop = top;
    if (field instanceof HTMLElement && dialog.contains(field)) field.focus({ preventScroll: true });
  };
}

/** Every window on the page, a stranger's too, the lowest first. */
export const openWindows = (): HTMLDialogElement[] => [...document.querySelectorAll("dialog")].filter(dialog => dialog.open);
/** Something more important takes the whole screen: the windows go from under the eye and the finger, and nothing in them is lost. */
export function putAside(windows: readonly HTMLDialogElement[]): () => void {
  const back = windows.map(tuck);
  return () => { for (const put of back) put(); };
}
/** True as soon as no window is on the screen, a stranger's counted too. Not asked, it is false and never redraws anything.
 * A change of the stack tells of itself, so a window that has to be waited for takes useModal. */
export const useNoWindows = (ask: boolean): boolean => useSyncExternalStore(watch, () => ask && !openWindows().length, () => false);
function watch(tell: () => void) {
  watchers.add(tell);
  return () => { watchers.delete(tell); };
}

const topWindow = () => layers.at(-1)?.dialog ?? openWindows().at(-1);
/** The window over all the others, if any is open. */
export const useTopWindow = (): HTMLDialogElement | undefined => useSyncExternalStore(watch, topWindow, () => undefined);
/** Something short that must be seen and touched whatever is open. A window lets nothing beside itself be touched, so this
 * stands in the top one, and moves when another one opens or closes: what it has to remember belongs to its owner. */
export function OverWindows({ children, ...props }: ComponentPropsWithRef<"div">) {
  const top = useTopWindow(), node = useRef<HTMLDivElement>(null);
  // In the top layer neither the edge nor the scroll of the window cuts it off. An older browser keeps it inside.
  // A window that has just left the page is still the top one for a moment, and a popover in it cannot be shown.
  useLayoutEffect(() => { if (node.current?.isConnected) node.current.showPopover?.(); }, [top]);
  const content = <div {...props} ref={node} popover="manual">{children}</div>;
  return typeof document === "undefined" ? content : createPortal(content, top ?? document.body);
}

const AsideContext = createContext<{ on: boolean; own: Set<Opened> } | undefined>(undefined);
/** Whether the part of the page around is put aside, see Aside. */
export const useAside = (): boolean => !!useContext(AsideContext)?.on;
/** While it is on, the windows opened inside are not on the screen, the new ones neither. They live on, and come back in the same order. */
export function Aside({ on: asked, children }: { on: boolean; children: ReactNode }) {
  const around = useAside(), on = asked || around;
  const own = useRef<Set<Opened>>(undefined);
  own.current ??= new Set();
  const back = useRef<(() => void)[]>([]);
  useLayoutEffect(() => {
    if (on) {
      back.current = [...own.current!].map(({ dialog }) => tuck(dialog));
      return;
    }
    for (const put of back.current.splice(0)) put();
    for (const layer of own.current!) if (!layer.dialog.open) show(layer);
  }, [on]);
  const value = useMemo(() => ({ on, own: own.current! }), [on]);
  return <AsideContext.Provider value={value}>{children}</AsideContext.Provider>;
}

/** A dialog of the stack: the Back button, focus, and Aside. Whoever draws it himself takes this. */
export function useModal(node: RefObject<HTMLDialogElement | null>, onClose: () => void) {
  const aside = useContext(AsideContext), close = useRef(onClose), now = useRef(aside);
  close.current = onClose;
  now.current = aside;
  useLayoutEffect(() => {
    const dialog = node.current!, previous = document.activeElement, layer: Opened = { dialog, close: () => close.current() }, own = now.current?.own;
    own?.add(layer);
    if (!now.current?.on) show(layer);
    return () => {
      const top = layers.at(-1) === layer;
      own?.delete(layer);
      hide(layer);
      if (top && previous instanceof HTMLElement && previous.isConnected) previous.focus({ preventScroll: true });
    };
  }, []);
}

// React carries events of a dialog through the portal to the screen that opened it.
// A map below must not zoom, drag or delete anything while a dialog is open.
const contained = ["onPointerMove", "onPointerUp", "onPointerCancel", "onWheel", "onTouchStart", "onTouchMove", "onTouchEnd",
  "onKeyDown", "onKeyUp", "onContextMenu", "onDoubleClick"] as const;
type LayerProps = Omit<ComponentPropsWithRef<"dialog">, "onClose"> & {
  onClose: () => void;
  /** a tap outside closes it */
  light?: boolean;
};

/** One modal of the stack: Esc, the Back button, focus and events. The content decides how it looks. */
export function Layer({ ref, onClose, light, children, ...props }: LayerProps) {
  const surface = useContext(SurfaceContext);
  const node = useRef<HTMLDialogElement>(null);
  const pressedOutside = useRef(false);
  const pressedHere = useRef<PointerEvent | null>(null);
  const openAt = useRef(0);
  useImperativeHandle(ref, () => node.current!, []);
  useLayoutEffect(() => { openAt.current = performance.now(); }, []);
  useModal(node, onClose);

  const kept: DOMAttributes<HTMLDialogElement> = {};
  for (const name of contained) kept[name] = (e: SyntheticEvent) => {
    (props[name] as ((e: SyntheticEvent) => void) | undefined)?.(e);
    e.stopPropagation();
  };
  const content = (
    <dialog data-ui="" data-surface={surface} aria-modal="true" {...props} {...kept} ref={node}
      onPointerDownCapture={e => {
        // A hold can open this sheet under a finger still touching the old layer.
        // Its eventual release is not a tap that started in this sheet.
        pressedHere.current = e.target instanceof Element && e.target.closest("dialog") === e.currentTarget ? e.nativeEvent : null;
        props.onPointerDownCapture?.(e);
      }}
      onPointerCancelCapture={e => { pressedHere.current = null; props.onPointerCancelCapture?.(e); }}
      onClickCapture={e => {
        if (pressedHere.current) protectTap(e, pressedHere.current);
        pressedHere.current = null;
        props.onClickCapture?.(e);
      }}
      onCancel={e => {
        props.onCancel?.(e);
        e.stopPropagation();
        // React also brings here the Esc of a dialog opened from this one and of a file field.
        if (e.target !== e.currentTarget) return;
        e.preventDefault();
        onClose();
      }}
      onPointerDown={e => {
        pressedOutside.current = e.target === e.currentTarget;
        props.onPointerDown?.(e);
        e.stopPropagation();
      }}
      onClick={e => {
        props.onClick?.(e);
        e.stopPropagation();
        if (light && e.target === e.currentTarget && pressedOutside.current && performance.now() - openAt.current > 350) onClose();
        pressedOutside.current = false;
      }}>{children}</dialog>
  );
  return typeof document === "undefined" ? content : createPortal(content, document.body);
}

function LayerDialog({ onClose, onInfo, title, subtitle, art, footer, label, className, children, presentation }: Props) {
  const say = useLabels();
  const infoButton = useRef<HTMLButtonElement>(null);
  const captionPress = usePress(() => {}, () => {
    infoButton.current?.focus({preventScroll:true});
    onInfo?.();
  });
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  // The layer inside has already opened the dialog, and closes it after this cleanup.
  useLayoutEffect(() => {
    const node = ref.current!;
    const header = node.querySelector<HTMLElement>(".sheet-title")!;
    const footer = node.querySelector<HTMLElement>(".sheet-footer");
    // A late text-size change can leave the dialog's width unchanged. Listen
    // to the caption as well, so that the buttons stay above a wrapped title.
    function stackHeader() {
      const em = parseFloat(getComputedStyle(node).fontSize);
      node.toggleAttribute("data-stacked",node.clientWidth <= 14 * em);
    }
    stackHeader();
    let lastHeight = 0;
    let reveal = 0;
    let reflow = 0;
    function fit() {
      const view = window.visualViewport;
      if (!view || view.scale !== 1) return;
      const resized = lastHeight > 0 && view.height !== lastHeight;
      lastHeight = view.height;
      node.style.setProperty("--sheet-visible", view.height + "px");
      node.style.setProperty("--sheet-offset", view.offsetTop + "px");
      // The viewport can stay tall while large text consumes all room for the body.
      const reserved = header.offsetHeight + (footer?.offsetHeight ?? 0);
      node.toggleAttribute("data-short", view.height < 400 || view.height - reserved < 200);
      // With a keyboard the whole sheet can take over scrolling from its body.
      // Reveal the active field in the new scroller once layout has settled.
      // A viewport pan alone must not undo the user's own scroll.
      if (resized) {
        cancelAnimationFrame(reveal);
        const field = document.activeElement;
        if (field instanceof HTMLElement && node.contains(field) &&
            field.matches("input, textarea, select, [contenteditable=true]")) {
          reveal = requestAnimationFrame(() => {
            if (node.open && document.activeElement === field) {
              field.scrollIntoView({block:"center", inline:"nearest", behavior:"instant"});
            }
          });
        }
      }
    }
    fit();
    const observe = typeof ResizeObserver === "function" ? new ResizeObserver(()=>{
      cancelAnimationFrame(reflow);
      // A window put aside has no size. Measured then, its header came back taller for a moment and the text under it slipped.
      reflow = requestAnimationFrame(()=>{ if (node.clientWidth) { stackHeader(); fit(); } });
    }) : undefined;
    observe?.observe(header);
    if (footer) observe?.observe(footer);
    const viewport = window.visualViewport;
    viewport?.addEventListener("resize", fit);
    viewport?.addEventListener("scroll", fit);
    return () => {
      cancelAnimationFrame(reveal);
      cancelAnimationFrame(reflow);
      observe?.disconnect();
      viewport?.removeEventListener("resize", fit);
      viewport?.removeEventListener("scroll", fit);
    };
  }, []);

  return (
    <Layer ref={ref} light onClose={onClose} className={("sheet-dialog " + (className ?? "")).trim()}
      data-mechanic={presentation && "card"} data-kind={presentation?.kind} data-mode={presentation?.mode}
      aria-label={label || (!title ? say.details : undefined)} aria-labelledby={title && !label ? titleId : undefined}>
      <div className="sheet">
        <header className={"sheet-title" + (art ? " with-art" : "")}>
          {art && <Art art={art} size={72} />}
          <div className="sheet-caption" {...(onInfo ? captionPress : {})}>
            {title && <h2 id={titleId}>{typeof title === "string" ? titleText(title) : title}</h2>}
            {subtitle && <div className="sheet-subtitle">{subtitle}</div>}
          </div>
          {onInfo && <HelpTrigger variant="ghost" className="roll-info" ref={infoButton}
            label={presentation?.kind==="roll"?say.rollDescription:typeof title==="string"?say.descriptionOf(title):say.openDescription}
            onInfo={onInfo}/>}
          <IconButton type="button" className="sheet-close ghost" onClick={onClose} aria-label={say.close}><SystemSymbol id="system:x" size={21} stroke={1.7}/></IconButton>
        </header>
        <div className="sheet-body">{children}</div>
        {footer && <footer className="sheet-footer">{footer}</footer>}
      </div>
    </Layer>
  );
}

/** A native modal owns focus and inertness. Nested help leaves the parent mounted. */
export function Sheet(props: Props) {
  return props.open ? <LayerDialog {...props} /> : null;
}
