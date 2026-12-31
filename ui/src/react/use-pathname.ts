"use client";

import * as React from "react";

/**
 * The current path, also inside an Astro component that stays mounted across
 * pages. `follow` moves to a link's page on click, before it has loaded.
 */
export function usePathname(given: string) {
  const [pathname, setPathname] = React.useState(given);
  React.useEffect(() => setPathname(given), [given]);

  React.useEffect(() => {
    const sync = () => setPathname(window.location.pathname);
    const listeners = new AbortController();
    const options = { signal: listeners.signal };
    document.addEventListener("astro:page-load", sync, options);
    document.addEventListener("astro:after-swap", sync, options);
    window.addEventListener("popstate", sync, options);
    return () => listeners.abort();
  }, []);

  const follow = React.useCallback((event: React.MouseEvent<HTMLAnchorElement>) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button) return;
    const link = event.currentTarget;
    if (link.origin === window.location.origin && (!link.target || link.target === "_self")) setPathname(link.pathname);
  }, []);

  return [pathname, follow] as const;
}
