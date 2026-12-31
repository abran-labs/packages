export type CopyState = "idle" | "copied" | "failed";

/** How long "copied" shows. "failed" stays until the next try. */
export const COPY_RESET_MS = 1600;

/** For when the Clipboard API is missing or refuses. */
function copyWithSelection(text: string): boolean {
  const focused = document.activeElement;
  const area = document.createElement("textarea");
  area.value = text;
  area.readOnly = true;
  area.setAttribute("aria-hidden", "true");
  // Fixed and 16px: no scroll jump, no zoom on phones.
  area.style.cssText = "position:fixed;top:0;left:0;opacity:0;font-size:16px";
  // Inside an open dialog, a focus trap would take the focus back from <body>.
  (focused?.closest("[role=dialog], dialog") ?? document.body).append(area);
  try {
    area.focus({ preventScroll: true });
    area.select();
    area.setSelectionRange(0, text.length);
    return document.execCommand("copy");
  } catch {
    return false;
  } finally {
    area.remove();
    if (focused instanceof HTMLElement) focused.focus({ preventScroll: true });
  }
}

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return copyWithSelection(text);
  }
}

/** Makes every `[data-copy-text]` button copy that text, or its code block's text when empty, and show the result in `data-state`. */
export function mountCopyButtons(root: Document | HTMLElement = document): { destroy(): void } {
  const timers = new Map<HTMLElement, number>();

  async function onClick(event: Event) {
    const button = (event.target as Element | null)?.closest<HTMLElement>("[data-copy-text]");
    if (!button) return;
    const text = button.dataset.copyText || button.closest(".ui-code")?.querySelector("pre")?.textContent || "";
    const copied = await copyText(text);
    window.clearTimeout(timers.get(button));
    button.dataset.state = copied ? "copied" : "failed";
    const status = button.parentElement?.querySelector(".ui-copy-status");
    if (status) status.textContent = copied ? "Copied" : "Couldn't copy";
    if (!copied) return;
    timers.set(button, window.setTimeout(() => {
      button.dataset.state = "idle";
      if (status) status.textContent = "";
      timers.delete(button);
    }, COPY_RESET_MS));
  }

  root.addEventListener("click", onClick);
  return {
    destroy() {
      root.removeEventListener("click", onClick);
      for (const timer of timers.values()) window.clearTimeout(timer);
      timers.clear();
    },
  };
}
