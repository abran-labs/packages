export type TooltipOptions = {
  /** Before a tooltip opens under the mouse. Keyboard focus opens it at once. */
  delay?: number;
  /** After one closes, how long the next opens without a delay. */
  skipDelay?: number;
  /** Between the control and its tooltip. */
  offset?: number;
};

const EDGE = 8;
const EXIT_MS = 80;

/**
 * Shows one shared tooltip for every `[data-tooltip]` on the page, above the control or, with
 * `data-tooltip-side="bottom"`, below it. Don't use it on a page that also uses the React Tooltip.
 */
export function mountTooltips({ delay = 600, skipDelay = 300, offset = 4 }: TooltipOptions = {}): { hide(): void; destroy(): void } {
  if (!("showPopover" in HTMLElement.prototype)) return { hide() {}, destroy() {} };

  const tip = document.createElement("div");
  tip.className = "ui-tooltip";
  tip.id = "ui-tooltip";
  tip.setAttribute("popover", "manual");
  tip.setAttribute("role", "tooltip");

  const listeners = new AbortController();
  let active: HTMLElement | null = null;
  let describedBefore: string | null = null;
  let openTimer: number | undefined;
  let exitTimer: number | undefined;
  let closedAt = Number.NEGATIVE_INFINITY;

  const isOpen = () => tip.isConnected && tip.matches(":popover-open") && tip.dataset.state !== "closed";

  function finishExit() {
    window.clearTimeout(exitTimer);
    if (tip.isConnected && tip.matches(":popover-open")) tip.hidePopover();
  }

  function hide() {
    window.clearTimeout(openTimer);
    if (active && isOpen()) {
      closedAt = performance.now();
      if (describedBefore === null) active.removeAttribute("aria-describedby");
      else active.setAttribute("aria-describedby", describedBefore);
      tip.dataset.state = "closed";
      exitTimer = window.setTimeout(finishExit, matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : EXIT_MS);
    }
    active = null;
  }

  function open(control: HTMLElement) {
    const label = control.dataset.tooltip;
    if (!label || !control.isConnected) return;
    finishExit();
    // A page swap can replace <body>.
    if (!tip.isConnected) document.body.append(tip);
    tip.textContent = label;
    const theme = control.closest<HTMLElement>("[data-ui-theme]")?.dataset.uiTheme;
    if (theme) tip.dataset.uiTheme = theme;
    else delete tip.dataset.uiTheme;
    tip.style.left = "0";
    tip.style.top = "0";
    tip.dataset.state = "open";
    tip.showPopover();

    const box = control.getBoundingClientRect();
    const page = document.documentElement;
    const above = box.top - tip.offsetHeight - offset;
    const below = box.bottom + offset;
    const lowest = page.clientHeight - tip.offsetHeight - EDGE;
    const goesBelow = control.dataset.tooltipSide === "bottom" ? below <= lowest || above < EDGE : above < EDGE;
    const left = box.left + (box.width - tip.offsetWidth) / 2;
    tip.style.left = `${Math.max(EDGE, Math.min(left, page.clientWidth - tip.offsetWidth - EDGE))}px`;
    tip.style.top = `${goesBelow ? Math.max(EDGE, Math.min(below, lowest)) : above}px`;
    tip.style.transformOrigin = goesBelow ? "top" : "bottom";

    describedBefore = control.getAttribute("aria-describedby");
    if (control.getAttribute("aria-label") !== label) {
      control.setAttribute("aria-describedby", describedBefore ? `${describedBefore} ${tip.id}` : tip.id);
    }
  }

  function request(target: EventTarget | null, keyboard: boolean) {
    if (!(target instanceof Element)) return;
    const control = target.closest<HTMLElement>("[data-tooltip]");
    if (!control || control === active || control.matches(':disabled, [aria-expanded="true"]')) return;
    if (keyboard && !control.matches(":focus-visible")) return;
    hide();
    active = control;
    const wait = keyboard || performance.now() - closedAt < skipDelay ? 0 : delay;
    openTimer = window.setTimeout(() => open(control), wait);
  }

  const on = (target: EventTarget, type: string, listener: (event: any) => void, capture = false) =>
    target.addEventListener(type, listener, { capture, signal: listeners.signal });

  on(document, "pointerover", (event: PointerEvent) => {
    if (event.pointerType === "mouse" && !event.buttons) request(event.target, false);
  });
  on(document, "pointerout", (event: PointerEvent) => {
    if (active && !(event.relatedTarget instanceof Node && active.contains(event.relatedTarget))) hide();
  });
  on(document, "focusin", (event: FocusEvent) => request(event.target, true));
  on(document, "focusout", hide);
  on(document, "pointerdown", hide, true);
  on(document, "keydown", (event: KeyboardEvent) => {
    if (event.key === "Escape") hide();
  });
  on(document, "scroll", hide, true);
  on(document, "astro:before-swap", hide);
  on(window, "resize", hide);

  return {
    hide,
    destroy() {
      hide();
      finishExit();
      listeners.abort();
      tip.remove();
    },
  };
}
