import type * as React from "react";

import { cx, type DataAttributes } from "./link.js";

export type HeaderProps = Omit<React.ComponentPropsWithRef<"header">, "children"> & {
  /** The navigation bar, usually `<Nav>`. */
  nav?: React.ReactNode;
  /** The top right corner, usually `<AccountMenu>` or `<MobileNav>`. */
  account?: React.ReactNode;
  /** `fixed` keeps the corner in view while the page scrolls. */
  accountPosition?: "fixed" | "static";
  /** Also shows the bar on phones, for a site without a drawer. */
  navOnPhones?: boolean;
  rowProps?: React.ComponentPropsWithRef<"div"> & DataAttributes;
};

export function Header({ nav, account, accountPosition = "fixed", navOnPhones, rowProps, className, ...props }: HeaderProps) {
  return (
    <header {...props} className={cx("ui-header", className)} data-account={accountPosition} data-nav={navOnPhones ? "always" : undefined}>
      <div {...rowProps} className={cx("ui-header__row", rowProps?.className)}>
        {nav}
      </div>
      {account ? <div className="ui-header__account">{account}</div> : null}
    </header>
  );
}
