import { mountCopyButtons } from "./core/copy.js";
import { mountNavIndicator } from "./core/nav-indicator.js";
import { mountStars } from "./core/stars.js";
import { mountTooltips } from "./core/tooltip.js";

/**
 * For pages without a bundler. Everything is found by its class name, so the
 * page needs no script of its own.
 */
const start = () => {
  for (const canvas of document.querySelectorAll<HTMLCanvasElement>("canvas.ui-stars")) mountStars(canvas);
  for (const row of document.querySelectorAll<HTMLElement>(".ui-nav__row")) mountNavIndicator(row);
  mountTooltips();
  mountCopyButtons();

  // <button data-ui-open="menu"> opens <dialog id="menu">.
  document.addEventListener("click", (event) => {
    const target = event.target as Element;
    const id = target.closest<HTMLElement>("[data-ui-open]")?.dataset.uiOpen;
    const opened = id ? document.getElementById(id) : null;
    if (opened instanceof HTMLDialogElement) opened.showModal();
    // A click on the dialog itself and not on its content is a click beside it.
    const dialog = target.closest("dialog");
    if (dialog?.matches(".ui-sheet, .ui-dialog") && (target.closest("[data-ui-close]") || isBeside(dialog, event))) dialog.close();
  });
};

const isBeside = (dialog: HTMLElement, { target, clientX, clientY, detail }: MouseEvent) => {
  if (target !== dialog || !detail) return false;
  const box = dialog.getBoundingClientRect();
  return clientX < box.left || clientX > box.right || clientY < box.top || clientY > box.bottom;
};

if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
else start();
