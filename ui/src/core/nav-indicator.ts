export type NavIndicator = {
  update(): void;
  destroy(): void;
};

/**
 * Slides one line to the active item of a `.ui-nav__row`. The active item is
 * the one with `aria-current="page"` or `aria-pressed="true"`.
 */
export function mountNavIndicator(row: HTMLElement): NavIndicator {
  const existing = row.querySelector<HTMLElement>(":scope > .ui-nav__bar");
  const bar = existing ?? document.createElement("span");
  if (!existing) {
    bar.className = "ui-nav__bar";
    bar.ariaHidden = "true";
    row.append(bar);
  }
  let frame: number | null = null;

  const update = () => {
    if (!row.getClientRects().length) {
      // Hidden, for example on a phone: start again without a slide when it shows.
      delete row.dataset.measured;
      return;
    }
    const label = row.querySelector<HTMLElement>('.ui-nav__item:is([aria-current="page"], [aria-pressed="true"]) .ui-nav__label');
    if (!label?.getClientRects().length) {
      bar.style.opacity = "0";
      return;
    }

    const rect = label.getBoundingClientRect();
    const width = Math.max(14, Math.round(rect.width - 8));
    // The last letter's spacing is part of the label; 1px moves the line back under the text.
    const left = rect.left - row.getBoundingClientRect().left + (rect.width - width) / 2 - 1;
    bar.style.left = `${left}px`;
    bar.style.width = `${width}px`;
    bar.style.opacity = "1";

    if (row.dataset.measured) return;
    row.dataset.measured = "placed";
    frame = requestAnimationFrame(() => {
      if (row.dataset.measured) row.dataset.measured = "moving";
    });
  };

  update();
  const resizes = new ResizeObserver(update);
  resizes.observe(row);
  const items = new MutationObserver(update);
  items.observe(row, { attributeFilter: ["aria-current", "aria-pressed"], childList: true, subtree: true });
  window.addEventListener("resize", update);

  return {
    update,
    destroy() {
      if (frame !== null) cancelAnimationFrame(frame);
      resizes.disconnect();
      items.disconnect();
      window.removeEventListener("resize", update);
      delete row.dataset.measured;
      if (!existing) bar.remove();
    },
  };
}

export type NavMatch = {
  readonly href: string;
  /** The path that counts as this link's page, when it is not `href`. */
  readonly activePath?: string;
  /** Pages below this one do not count. */
  readonly exact?: boolean;
};

const trim = (path: string) => path.replace(/\/$/, "") || "/";

export function isNavLinkActive(pathname: string, { href, activePath = href, exact }: NavMatch): boolean {
  const current = trim(pathname);
  const target = trim(activePath);
  if (current === target) return true;
  return target !== "/" && !exact && current.startsWith(`${target}/`);
}
