"use client";

import IconMenu2 from "@tabler/icons-react/icons/IconMenu2";
import * as React from "react";

import { isNavLinkActive } from "../core/nav-indicator.js";
import { cx, type LinkComponent } from "./link.js";
import type { NavLink } from "./nav.js";
import { Sheet, SheetContent, SheetTrigger } from "./sheet.js";
import { usePathname } from "./use-pathname.js";

export type SheetLinksProps = {
  links: readonly NavLink[];
  pathname: string;
  linkComponent?: LinkComponent;
  onNavigate: () => void;
};

/** The bar's links as rows of an open drawer. */
export function SheetLinks({ links, pathname: given, linkComponent: Link = "a", onNavigate }: SheetLinksProps) {
  const [pathname, follow] = usePathname(given);
  return (
    <nav className="ui-sheet__list" aria-label="Primary">
      {links.map((link) => (
        <Link
          key={link.href}
          {...link.data}
          {...link.linkProps}
          href={link.href}
          className={cx("ui-sheet__link", link.linkProps?.className)}
          aria-current={isNavLinkActive(pathname, link) ? "page" : undefined}
          onClick={(event: React.MouseEvent<HTMLAnchorElement>) => {
            link.linkProps?.onClick?.(event);
            if (event.defaultPrevented) return;
            follow(event);
            onNavigate();
          }}
        >
          {link.label}
        </Link>
      ))}
    </nav>
  );
}

export type MobileNavProps = Omit<React.ComponentPropsWithoutRef<"div">, "title"> & {
  links: readonly NavLink[];
  pathname: string;
  linkComponent?: LinkComponent;
  /** Below the links, for example a "Log in" button. */
  footer?: React.ReactNode;
  title?: string;
  triggerLabel?: string;
};

/** The menu button and its drawer, shown below 768px only. */
export function MobileNav({ links, pathname, linkComponent, footer, title = "Menu", triggerLabel = "Open menu", className, ...props }: MobileNavProps) {
  const [open, setOpen] = React.useState(false);
  const close = () => setOpen(false);
  return (
    <div {...props} className={cx("ui-phone-only", className)}>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger className="ui-sheet-trigger" aria-label={triggerLabel}>
          <IconMenu2 aria-hidden="true" />
        </SheetTrigger>
        <SheetContent title={title}>
          <SheetLinks links={links} pathname={pathname} linkComponent={linkComponent} onNavigate={close} />
          {footer ? (
            <div className="ui-sheet__foot" onClick={(event) => (event.target as Element).closest("a") && close()}>
              {footer}
            </div>
          ) : null}
        </SheetContent>
      </Sheet>
    </div>
  );
}
