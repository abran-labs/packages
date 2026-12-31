"use client";

import * as React from "react";

/**
 * Menus, tooltips, dialogs and drawers are drawn at the end of <body>, outside
 * the themed element they belong to. The trigger's theme is copied onto them:
 *
 *   Root     <ThemeScope>…</ThemeScope>
 *   Trigger  ref={useThemeTrigger(ref)}
 *   Content  data-ui-theme={useScopedTheme()}
 */
const Scope = React.createContext<React.RefObject<Element | null> | null>(null);

export function ThemeScope({ children }: { children?: React.ReactNode }) {
  const trigger = React.useRef<Element | null>(null);
  return <Scope.Provider value={trigger}>{children}</Scope.Provider>;
}

export function useThemeTrigger<T extends Element>(ref?: React.Ref<T>): React.RefCallback<T> {
  const trigger = React.useContext(Scope);
  return React.useCallback(
    (node: T | null) => {
      if (trigger) trigger.current = node;
      if (typeof ref === "function") return ref(node);
      if (ref) ref.current = node;
    },
    [ref, trigger],
  );
}

const themeOf = (trigger: Element | null | undefined) => {
  const themed = trigger?.closest("[data-ui-theme]");
  // <html> and <body> also contain the copied content, so it already follows them.
  if (!themed || themed === document.documentElement || themed === document.body) return undefined;
  return themed.getAttribute("data-ui-theme") ?? undefined;
};

export function useScopedTheme(): string | undefined {
  const trigger = React.useContext(Scope);
  const subscribe = React.useCallback((notify: () => void) => {
    const observer = new MutationObserver(notify);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-ui-theme"], subtree: true });
    return () => observer.disconnect();
  }, []);
  return React.useSyncExternalStore(
    subscribe,
    () => themeOf(trigger?.current),
    () => undefined,
  );
}
