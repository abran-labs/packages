"use client";

import { DropdownMenu } from "radix-ui";
import { createContext, useContext, useEffect, useRef, useState, type ComponentPropsWithRef, type ReactNode, type RefCallback, type RefObject } from "react";

import { markFocusReturn } from "./focus-return.js";
import { useMergedRef } from "./merged-ref.js";
import { PortalTheme, usePortalTheme, useThemeTrigger } from "./portal-theme.js";

const cx = (...names: (string | undefined)[]) => names.filter(Boolean).join(" ");

export type MenuProps = ComponentPropsWithRef<typeof DropdownMenu.Root>;

/** This menu's own scope: a tooltip around the trigger puts another one in between. */
const TriggerScope = createContext<RefCallback<Element> | undefined>(undefined);

export function Menu(props: MenuProps) {
  return <PortalTheme><Root {...props} /></PortalTheme>;
}

function Root(props: MenuProps) {
  return <TriggerScope.Provider value={useThemeTrigger()}><DropdownMenu.Root {...props} /></TriggerScope.Provider>;
}

/** Use `asChild` to open the menu from a `Button`. With a tooltip: `<Tooltip><MenuTrigger asChild><Button>`. */
export function MenuTrigger({ ref, ...props }: ComponentPropsWithRef<typeof DropdownMenu.Trigger>) {
  return <DropdownMenu.Trigger {...props} ref={useMergedRef(ref, useContext(TriggerScope))} />;
}

type Themed = { "data-ui-theme"?: string };

/** The open submenu of one menu level, so that opening another closes it at once. */
const OpenSub = createContext<RefObject<(() => void) | null> | null>(null);

function Level({ children }: { children: ReactNode }) {
  const closeOpen = useRef<(() => void) | null>(null);
  return <OpenSub.Provider value={closeOpen}>{children}</OpenSub.Provider>;
}

export type MenuContentProps = ComponentPropsWithRef<typeof DropdownMenu.Content> & Themed & {
  /** Where to portal to. Defaults to `<body>`. */
  container?: HTMLElement | null;
};

export function MenuContent({ className, container, onCloseAutoFocus, ...props }: MenuContentProps) {
  const theme = usePortalTheme();
  return (
    <DropdownMenu.Portal container={container}>
      <Level>
        <DropdownMenu.Content
          align="start"
          sideOffset={4}
          collisionPadding={8}
          data-ui-theme={theme}
          {...props}
          className={cx("ui-menu", className)}
          onCloseAutoFocus={(event) => {
            markFocusReturn();
            onCloseAutoFocus?.(event);
          }}
        />
      </Level>
    </DropdownMenu.Portal>
  );
}

type Row = {
  variant?: "default" | "danger";
  /** Shown at the row's end, for example "⌘K". */
  shortcut?: ReactNode;
};

const shortcutLabel = (shortcut: ReactNode) => shortcut && <span className="ui-menu__shortcut">{shortcut}</span>;

export type MenuItemProps = ComponentPropsWithRef<typeof DropdownMenu.Item> & Row;

/** For a link, use `asChild` with `<a>` or your router's link inside. */
export function MenuItem({ className, variant, shortcut, asChild, children, ...props }: MenuItemProps) {
  return (
    <DropdownMenu.Item {...props} asChild={asChild} data-variant={variant} className={cx("ui-menu__item", className)}>
      {asChild ? children : <>{children}{shortcutLabel(shortcut)}</>}
    </DropdownMenu.Item>
  );
}

const Check = () => (
  <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M3.53564 8.17857L6.39279 11.75L12.4642 4.25" />
  </svg>
);

export type MenuCheckboxItemProps = ComponentPropsWithRef<typeof DropdownMenu.CheckboxItem> & Row & {
  /** `switch` also keeps the menu open when toggled. */
  indicator?: "check" | "switch";
};

export function MenuCheckboxItem({ className, variant, shortcut, indicator = "check", onSelect, children, ...props }: MenuCheckboxItemProps) {
  return (
    <DropdownMenu.CheckboxItem
      {...props}
      data-variant={variant}
      className={cx("ui-menu__item", className)}
      onSelect={(event) => {
        onSelect?.(event);
        if (indicator === "switch") event.preventDefault();
      }}
    >
      {children}
      {shortcutLabel(shortcut)}
      {indicator === "switch"
        ? <DropdownMenu.ItemIndicator forceMount className="ui-switch" />
        : <DropdownMenu.ItemIndicator forceMount className="ui-menu__indicator"><Check /></DropdownMenu.ItemIndicator>}
    </DropdownMenu.CheckboxItem>
  );
}

export const MenuGroup = DropdownMenu.Group;
export const MenuRadioGroup = DropdownMenu.RadioGroup;

export function MenuRadioItem({ className, variant, shortcut, children, ...props }: ComponentPropsWithRef<typeof DropdownMenu.RadioItem> & Row) {
  return (
    <DropdownMenu.RadioItem {...props} data-variant={variant} className={cx("ui-menu__item", className)}>
      {children}
      {shortcutLabel(shortcut)}
      <DropdownMenu.ItemIndicator forceMount className="ui-menu__indicator"><Check /></DropdownMenu.ItemIndicator>
    </DropdownMenu.RadioItem>
  );
}

export function MenuSeparator({ className, ...props }: ComponentPropsWithRef<typeof DropdownMenu.Separator>) {
  return <DropdownMenu.Separator {...props} className={cx("ui-menu__separator", className)} />;
}

export function MenuLabel({ className, ...props }: ComponentPropsWithRef<typeof DropdownMenu.Label>) {
  return <DropdownMenu.Label {...props} className={cx("ui-menu__label", className)} />;
}

const SUBMENU_LEAVE_MS = 150;

type SubState = {
  /** True while a key press is handled: only the pointer gets the leave delay. */
  byKey: boolean;
  keepOpen(): void;
};
const SubContext = createContext<SubState | null>(null);

export function MenuSub({ defaultOpen = false, onOpenChange, children }: { defaultOpen?: boolean; onOpenChange?: (open: boolean) => void; children?: ReactNode }) {
  const [open, setOpen] = useState(defaultOpen);
  const level = useContext(OpenSub);
  const timer = useRef<number | undefined>(undefined);
  const [sub] = useState<SubState>(() => ({ byKey: false, keepOpen: () => window.clearTimeout(timer.current) }));
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const close = useRef(() => {});
  close.current = () => {
    window.clearTimeout(timer.current);
    if (level?.current === closeStable) level.current = null;
    setOpen(false);
    onOpenChange?.(false);
  };
  const closeStable = useRef(() => close.current()).current;

  function change(next: boolean) {
    window.clearTimeout(timer.current);
    if (next) {
      if (level && level.current !== closeStable) {
        level.current?.();
        level.current = closeStable;
      }
      if (!open) onOpenChange?.(true);
      setOpen(true);
    } else if (open) {
      if (sub.byKey) closeStable();
      else timer.current = window.setTimeout(closeStable, SUBMENU_LEAVE_MS);
    }
  }

  return <SubContext.Provider value={sub}><DropdownMenu.Sub open={open} onOpenChange={change}>{children}</DropdownMenu.Sub></SubContext.Provider>;
}

export function MenuSubTrigger({ className, children, ...props }: ComponentPropsWithRef<typeof DropdownMenu.SubTrigger>) {
  return (
    <DropdownMenu.SubTrigger {...props} className={cx("ui-menu__item", className)}>
      {children}
      <span className="ui-menu__chevron">
        <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M6 4L10 8L6 12V4Z" /></svg>
      </span>
    </DropdownMenu.SubTrigger>
  );
}

export function MenuSubContent({ className, container, onKeyDown, onPointerEnter, ...props }: ComponentPropsWithRef<typeof DropdownMenu.SubContent> & Themed & { container?: HTMLElement | null }) {
  const theme = usePortalTheme();
  const sub = useContext(SubContext);
  return (
    <DropdownMenu.Portal container={container}>
      <Level>
        <DropdownMenu.SubContent
          sideOffset={4}
          alignOffset={-2}
          collisionPadding={8}
          data-ui-theme={theme}
          {...props}
          className={cx("ui-menu", className)}
          onPointerEnter={(event) => {
            onPointerEnter?.(event);
            sub?.keepOpen();
          }}
          onKeyDown={(event) => {
            onKeyDown?.(event);
            if (!sub) return;
            sub.byKey = true;
            queueMicrotask(() => { sub.byKey = false; });
          }}
        />
      </Level>
    </DropdownMenu.Portal>
  );
}
