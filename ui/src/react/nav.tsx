"use client";

import * as React from "react";

import { isNavLinkActive, mountNavIndicator, type NavMatch } from "../core/nav-indicator.js";
import { cx, type DataAttributes, type LinkComponent, type LinkProps } from "./link.js";
import { usePathname } from "./use-pathname.js";

export type NavLink = NavMatch & {
  label: string;
  /** Put on the link together with its separator, so a site's CSS can hide both. */
  data?: DataAttributes;
  /** Put on the `<a>` itself, for example `data-astro-reload`. */
  linkProps?: LinkProps;
};

type BarProps = Omit<React.ComponentPropsWithRef<"nav">, "children" | "onChange"> & {
  /** `compact` fits about five items on a phone. */
  density?: "normal" | "compact";
};

function Bar({ density, className, entries, ...props }: BarProps & { entries: { key: string; data?: DataAttributes; item: React.ReactNode }[] }) {
  const row = React.useRef<HTMLDivElement>(null);
  React.useLayoutEffect(() => (row.current ? mountNavIndicator(row.current).destroy : undefined), []);

  return (
    <nav {...props} className={cx("ui-nav", className)} data-density={density}>
      <div ref={row} className="ui-nav__row">
        {entries.map(({ key, data, item }, index) => (
          <span key={key} {...data} className="ui-nav__entry">
            {index > 0 ? (
              <span className="ui-nav__separator" aria-hidden="true">
                |
              </span>
            ) : null}
            {item}
          </span>
        ))}
        <span className="ui-nav__bar" aria-hidden="true" />
      </div>
    </nav>
  );
}

export type NavProps = BarProps & {
  links: readonly NavLink[];
  pathname: string;
  linkComponent?: LinkComponent;
};

export function Nav({ links, pathname: given, linkComponent: Link = "a", "aria-label": label = "Primary", ...props }: NavProps) {
  const [pathname, follow] = usePathname(given);
  return (
    <Bar
      {...props}
      aria-label={label}
      entries={links.map((link) => ({
        key: link.href,
        data: link.data,
        item: (
          <Link
            {...link.linkProps}
            href={link.href}
            className={cx("ui-nav__item", link.linkProps?.className)}
            aria-current={isNavLinkActive(pathname, link) ? "page" : undefined}
            onClick={(event: React.MouseEvent<HTMLAnchorElement>) => {
              link.linkProps?.onClick?.(event);
              if (!event.defaultPrevented) follow(event);
            }}
          >
            <span className="ui-nav__label">{link.label}</span>
          </Link>
        ),
      }))}
    />
  );
}

export type NavTab<Value extends string> = { value: Value; label: string; data?: DataAttributes };

export type NavTabsProps<Value extends string> = BarProps & {
  tabs: readonly NavTab<Value>[];
  value: Value;
  onValueChange: (value: Value) => void;
  "aria-label": string;
};

/** The same bar with buttons that change something on the page. */
export function NavTabs<Value extends string>({ tabs, value, onValueChange, ...props }: NavTabsProps<Value>) {
  return (
    <Bar
      {...props}
      entries={tabs.map((tab) => ({
        key: tab.value,
        data: tab.data,
        item: (
          <button type="button" className="ui-nav__item" aria-pressed={tab.value === value} onClick={() => onValueChange(tab.value)}>
            <span className="ui-nav__label">{tab.label}</span>
          </button>
        ),
      }))}
    />
  );
}
