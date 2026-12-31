"use client";

import IconChevronDown from "@tabler/icons-react/icons/IconChevronDown";
import * as React from "react";

import { Avatar } from "./avatar.js";
import { cx, type DataAttributes, type LinkComponent, type LinkProps } from "./link.js";
import { Menu, MenuCheckboxItem, MenuContent, MenuItem, MenuTrigger } from "./menu.js";
import { MobileNav, SheetLinks } from "./mobile-nav.js";
import type { NavLink } from "./nav.js";
import { Sheet, SheetContent, SheetTrigger } from "./sheet.js";

export type AccountUser = {
  name: string;
  username?: string | null;
  avatarUrl?: string | null;
};

type RowBase = {
  id: string;
  label: React.ReactNode;
  icon?: React.ReactNode;
  /** A green dot at the row's end. */
  online?: boolean;
  data?: DataAttributes;
};

/** A link, a button or a switch. */
export type AccountRow = RowBase &
  (
    | { href: string; linkProps?: LinkProps; onSelect?: never; checked?: never; onCheckedChange?: never }
    | { onSelect: () => void; href?: never; linkProps?: never; checked?: never; onCheckedChange?: never }
    | { checked: boolean; onCheckedChange: (checked: boolean) => void; href?: never; linkProps?: never; onSelect?: never }
  );

export type AccountLogin = { href: string; label?: string; linkProps?: LinkProps };

export type AccountMenuProps = {
  /** `null` is a guest. With `prerendered`, the picture and name to show until the session is known. */
  user: AccountUser | null;
  rows: readonly AccountRow[];
  /** The bar's links. On phones they are in the same drawer. */
  links?: readonly NavLink[];
  pathname?: string;
  /** Leave out to show guests no button. */
  login?: AccountLogin;
  /** For pages built once for everyone: renders the guest and the signed-in state, and `html[data-session]` picks one. */
  prerendered?: boolean;
  linkComponent?: LinkComponent;
  onOpenChange?: (open: boolean) => void;
  className?: string;
};

const rowClass = "ui-account-menu__row";

function RowBody({ row }: { row: AccountRow }) {
  return (
    <>
      {row.icon}
      <span className="ui-account-menu__label">{row.label}</span>
      {row.online ? <span className="ui-account-menu__online" aria-hidden="true" /> : null}
    </>
  );
}

function MenuRow({ row, linkComponent: Link }: { row: AccountRow; linkComponent: LinkComponent }) {
  if (row.href !== undefined) {
    return (
      <MenuItem asChild className={cx(rowClass, row.linkProps?.className)} {...row.data}>
        <Link {...row.linkProps} href={row.href} className={undefined}>
          <RowBody row={row} />
        </Link>
      </MenuItem>
    );
  }
  if (row.checked !== undefined) {
    return (
      <MenuCheckboxItem indicator="switch" className={rowClass} checked={row.checked} onCheckedChange={row.onCheckedChange} {...row.data}>
        <RowBody row={row} />
      </MenuCheckboxItem>
    );
  }
  return (
    <MenuItem className={rowClass} onSelect={row.onSelect} {...row.data}>
      <RowBody row={row} />
    </MenuItem>
  );
}

function SheetRow({ row, linkComponent: Link, close }: { row: AccountRow; linkComponent: LinkComponent; close: () => void }) {
  if (row.href !== undefined) {
    return (
      <Link
        {...row.data}
        {...row.linkProps}
        href={row.href}
        className={cx(rowClass, row.linkProps?.className)}
        onClick={(event: React.MouseEvent<HTMLAnchorElement>) => {
          row.linkProps?.onClick?.(event);
          close();
        }}
      >
        <RowBody row={row} />
      </Link>
    );
  }
  if (row.checked !== undefined) {
    return (
      <button type="button" role="switch" aria-checked={row.checked} {...row.data} className={rowClass} onClick={() => row.onCheckedChange(!row.checked)}>
        <RowBody row={row} />
        <span className="ui-switch" data-state={row.checked ? "checked" : "unchecked"} aria-hidden="true" />
      </button>
    );
  }
  return (
    <button
      type="button"
      {...row.data}
      className={rowClass}
      onClick={() => {
        close();
        row.onSelect();
      }}
    >
      <RowBody row={row} />
    </button>
  );
}

function Head({ user }: { user: AccountUser }) {
  return (
    <div className="ui-account-menu__head">
      <Avatar name={user.name} src={user.avatarUrl} />
      <div className="ui-account-menu__who">
        <p className="ui-account-menu__name">{user.name}</p>
        {user.username ? <p className="ui-account-menu__username">@{user.username}</p> : null}
      </div>
    </div>
  );
}

const triggerBody = (user: AccountUser) => (
  <>
    <Avatar name={user.name} src={user.avatarUrl} />
    <span className="ui-account-trigger__badge">
      <IconChevronDown aria-hidden="true" />
    </span>
  </>
);

type SignedInProps = Required<Pick<AccountMenuProps, "rows" | "links" | "pathname" | "linkComponent">> &
  Pick<AccountMenuProps, "onOpenChange"> & { user: AccountUser };

function DesktopMenu({ user, rows, linkComponent, onOpenChange }: SignedInProps) {
  return (
    <Menu modal={false} onOpenChange={onOpenChange}>
      <MenuTrigger className="ui-account-trigger" aria-label={`Open account menu for ${user.name}`}>
        {triggerBody(user)}
      </MenuTrigger>
      <MenuContent align="end" sideOffset={10} className="ui-account-menu">
        <Head user={user} />
        <div className="ui-account-menu__rows">
          {rows.map((row) => (
            <MenuRow key={row.id} row={row} linkComponent={linkComponent} />
          ))}
        </div>
      </MenuContent>
    </Menu>
  );
}

function PhoneMenu({ user, rows, links, pathname, linkComponent, onOpenChange }: SignedInProps) {
  const [open, setOpen] = React.useState(false);
  const change = (next: boolean) => {
    setOpen(next);
    onOpenChange?.(next);
  };
  const close = () => change(false);
  return (
    <Sheet open={open} onOpenChange={change}>
      <SheetTrigger className="ui-account-trigger" aria-label={`Open menu for ${user.name}`}>
        {triggerBody(user)}
      </SheetTrigger>
      <SheetContent title={`Account menu for ${user.name}`} head={<Head user={user} />}>
        <SheetLinks links={links} pathname={pathname} linkComponent={linkComponent} onNavigate={close} />
        <div className="ui-sheet__foot ui-account-menu__rows">
          {rows.map((row) => (
            <SheetRow key={row.id} row={row} linkComponent={linkComponent} close={close} />
          ))}
        </div>
      </SheetContent>
    </Sheet>
  );
}

/**
 * The header's top right corner. Signed in, the avatar opens a menu, or on
 * phones a drawer that also has the site's links. Guests get "Log in", or on
 * phones a menu button with "Log in" in its drawer.
 */
export function AccountMenu({
  user,
  rows,
  links = [],
  pathname = "/",
  login,
  prerendered = false,
  linkComponent: Link = "a",
  onOpenChange,
  className,
}: AccountMenuProps) {
  const guest = prerendered || !user;
  const shown = user ?? (prerendered ? { name: "Account" } : null);
  const loginButton = login ? (
    <Link {...login.linkProps} href={login.href} className={cx("ui-button", login.linkProps?.className)} data-size="large">
      {login.label ?? "Log in"}
    </Link>
  ) : null;

  return (
    <div className={cx("ui-account", className)}>
      {guest ? (
        <div className="ui-account__state" data-when={prerendered ? "guest" : undefined}>
          {loginButton ? <div className="ui-desktop-only">{loginButton}</div> : null}
          <MobileNav links={links} pathname={pathname} linkComponent={Link} footer={loginButton} />
        </div>
      ) : null}
      {shown ? (
        <div className="ui-account__state" data-when={prerendered ? "user" : undefined}>
          <div className="ui-desktop-only">
            <DesktopMenu user={shown} rows={rows} links={links} pathname={pathname} linkComponent={Link} onOpenChange={onOpenChange} />
          </div>
          <div className="ui-phone-only">
            <PhoneMenu user={shown} rows={rows} links={links} pathname={pathname} linkComponent={Link} onOpenChange={onOpenChange} />
          </div>
        </div>
      ) : null}
    </div>
  );
}
