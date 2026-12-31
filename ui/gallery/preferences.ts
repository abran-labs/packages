import { useSyncExternalStore } from "react";

import { defaultTheme, themes, type ThemeName } from "../src/index.js";

export type Session = "guest" | "user";

/** Runs in <head>, before anything is painted. `?theme=blood&session=user` links to a state. */
export const restoreScript = `(() => {
  const html = document.documentElement, query = new URLSearchParams(location.search);
  const allowed = { uiTheme: ${JSON.stringify(themes.map((theme) => theme.name))}, session: ["guest", "user"] };
  for (const [key, name] of [["uiTheme", "theme"], ["session", "session"]]) {
    let value = query.get(name);
    try { value ? localStorage.setItem("gallery-" + name, value) : value = localStorage.getItem("gallery-" + name); } catch {}
    if (allowed[key].includes(value)) html.dataset[key] = value;
  }
})();`;

const subscribe = (notify: () => void) => {
  const observer = new MutationObserver(notify);
  observer.observe(document.documentElement, { attributeFilter: ["data-ui-theme", "data-session"] });
  return () => observer.disconnect();
};

const set = (key: "uiTheme" | "session", name: string, value: string) => {
  document.documentElement.dataset[key] = value;
  try {
    localStorage.setItem(`gallery-${name}`, value);
  } catch {}
};

export const setTheme = (theme: ThemeName) => set("uiTheme", "theme", theme);
export const setSession = (session: Session) => set("session", "session", session);

export const useTheme = () =>
  useSyncExternalStore(
    subscribe,
    () => document.documentElement.dataset.uiTheme as ThemeName,
    () => defaultTheme,
  );

export const useSession = () =>
  useSyncExternalStore(
    subscribe,
    () => document.documentElement.dataset.session as Session,
    (): Session => "guest",
  );
