"use client";

import { createContext, useCallback, useContext, useRef, useSyncExternalStore, type ReactNode, type RefCallback, type RefObject } from "react";

/**
 * Menus, tooltips and dialogs are drawn at the end of <body>, outside the themed element they belong to,
 * so their content takes `data-ui-theme` from the nearest themed ancestor of the trigger.
 */
const Trigger = createContext<RefObject<Element | null> | null>(null);

export function PortalTheme({ children }: { children?: ReactNode }) {
  return <Trigger.Provider value={useRef<Element>(null)}>{children}</Trigger.Provider>;
}

export function useThemeTrigger(): RefCallback<Element> {
  const trigger = useContext(Trigger);
  return useCallback((node) => { if (trigger) trigger.current = node; }, [trigger]);
}

function subscribe(notify: () => void) {
  const observer = new MutationObserver(notify);
  observer.observe(document.documentElement, { attributeFilter: ["data-ui-theme"], subtree: true });
  return () => observer.disconnect();
}

export function usePortalTheme(): string | undefined {
  const trigger = useContext(Trigger);
  return useSyncExternalStore(
    subscribe,
    () => trigger?.current?.closest("[data-ui-theme]")?.getAttribute("data-ui-theme") ?? undefined,
    () => undefined,
  );
}
