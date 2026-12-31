"use client";

import IconX from "@tabler/icons-react/icons/IconX";
import { Dialog } from "radix-ui";
import * as React from "react";

import { cx } from "./link.js";
import { useMergedRef } from "./merged-ref.js";
import { PortalTheme, usePortalTheme, useThemeTrigger } from "./portal-theme.js";

export function Sheet(props: React.ComponentProps<typeof Dialog.Root>) {
  return (
    <PortalTheme>
      <Dialog.Root {...props} />
    </PortalTheme>
  );
}

export function SheetTrigger({ ref, ...props }: React.ComponentPropsWithRef<typeof Dialog.Trigger>) {
  return <Dialog.Trigger {...props} ref={useMergedRef(ref, useThemeTrigger())} />;
}

export const SheetClose = Dialog.Close;

/** Radix would skip the links and start at the first button, which can be far down. */
const focusDrawer = (event: Event) => {
  event.preventDefault();
  (event.currentTarget as HTMLElement).focus({ preventScroll: true });
};

export type SheetContentProps = Omit<React.ComponentPropsWithRef<typeof Dialog.Content>, "title"> & {
  /** Read out when the drawer opens. */
  title: React.ReactNode;
  /** Replaces the visible title bar, for example with who is signed in. */
  head?: React.ReactNode;
  side?: "right" | "left";
  closeLabel?: string;
  "data-ui-theme"?: string;
};

export function SheetContent({ title, head, side = "right", closeLabel = "Close menu", className, children, ...props }: SheetContentProps) {
  const theme = usePortalTheme();
  return (
    <Dialog.Portal>
      <Dialog.Overlay className="ui-sheet-scrim" />
      <Dialog.Content aria-describedby={undefined} data-ui-theme={theme} onOpenAutoFocus={focusDrawer} {...props} className={cx("ui-sheet", className)} data-side={side}>
        {head ? (
          <>
            <Dialog.Title className="ui-visually-hidden">{title}</Dialog.Title>
            {head}
          </>
        ) : (
          <div className="ui-sheet__head">
            <Dialog.Title className="ui-sheet__title">{title}</Dialog.Title>
          </div>
        )}
        {children}
        <Dialog.Close className="ui-sheet__close" aria-label={closeLabel}>
          <IconX stroke={1.5} aria-hidden="true" />
        </Dialog.Close>
      </Dialog.Content>
    </Dialog.Portal>
  );
}
