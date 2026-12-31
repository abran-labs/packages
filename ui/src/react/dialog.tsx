"use client";

import { Dialog as Radix } from "radix-ui";
import { createContext, useContext, useLayoutEffect, useRef, type ComponentPropsWithRef, type ReactNode, type RefCallback } from "react";

import { markFocusReturn } from "./focus-return.js";
import { IconButton } from "./icon-button.js";
import { useMergedRef } from "./merged-ref.js";
import { PortalTheme, usePortalTheme, useThemeTrigger } from "./portal-theme.js";

/** This dialog's own scope: a tooltip or menu around the trigger puts another one in between. */
const TriggerScope = createContext<RefCallback<Element> | undefined>(undefined);

export function Dialog(props: ComponentPropsWithRef<typeof Radix.Root>) {
  return <PortalTheme><Root {...props} /></PortalTheme>;
}

function Root(props: ComponentPropsWithRef<typeof Radix.Root>) {
  const setTheme = useThemeTrigger();
  const trigger = useRef<Element>(null);
  const setTrigger = useMergedRef<Element>(trigger, setTheme);
  // Opened from code, without a DialogTrigger: the focused control stands in for it.
  useLayoutEffect(() => {
    if (props.open && !trigger.current) setTheme(document.activeElement);
  }, [props.open, setTheme]);
  return <TriggerScope.Provider value={setTrigger}><Radix.Root {...props} /></TriggerScope.Provider>;
}

/** Use `asChild` to open the dialog from a `Button`. */
export function DialogTrigger({ ref, ...props }: ComponentPropsWithRef<typeof Radix.Trigger>) {
  return <Radix.Trigger {...props} ref={useMergedRef(ref, useContext(TriggerScope))} />;
}

/** Use `asChild` with a `Button` inside. */
export const DialogClose = Radix.Close;

const TEXT_FIELD = "input:not([type=hidden], [type=checkbox], [type=radio], [type=button], [type=submit]):not(:disabled), textarea:not(:disabled), [contenteditable=true]";

/** The first text field, or the dialog itself: never the close button. */
function focusFirst(event: Event) {
  event.preventDefault();
  const content = event.currentTarget as HTMLElement;
  const fields = [...content.querySelectorAll<HTMLElement>(TEXT_FIELD)];
  (fields.find((field) => field.checkVisibility()) ?? content).focus({ preventScroll: true });
}

export type DialogContentProps = Omit<ComponentPropsWithRef<typeof Radix.Content>, "title"> & {
  title: ReactNode;
  description?: ReactNode;
  /** At most 480, 680 or 880px wide. */
  size?: "normal" | "large" | "x-large";
  hideClose?: boolean;
  closeLabel?: string;
  "data-ui-theme"?: string;
};

export function DialogContent({ className, title, description, size = "normal", hideClose, closeLabel = "Close", onCloseAutoFocus, children, ...props }: DialogContentProps) {
  const theme = usePortalTheme();
  return (
    <Radix.Portal>
      <Radix.Overlay className="ui-dialog-scrim" />
      <Radix.Content
        data-ui-theme={theme}
        onOpenAutoFocus={focusFirst}
        // Without a description, Radix wants to hear that this is on purpose.
        {...(description ? {} : { "aria-describedby": undefined })}
        {...props}
        onCloseAutoFocus={(event) => {
          markFocusReturn();
          onCloseAutoFocus?.(event);
        }}
        className={className ? `ui-dialog ${className}` : "ui-dialog"}
        data-size={size}
      >
        <div className="ui-dialog__head">
          <div className="ui-dialog__titles">
            <Radix.Title className="ui-dialog__title">{title}</Radix.Title>
            {description && <Radix.Description className="ui-dialog__description">{description}</Radix.Description>}
          </div>
          {!hideClose && (
            <Radix.Close asChild>
              <IconButton variant="ghost" size="small" aria-label={closeLabel}>
                <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" aria-hidden="true"><path d="M12.4446 3.55469L3.55566 12.4436M3.55566 3.55469L12.4446 12.4436" /></svg>
              </IconButton>
            </Radix.Close>
          )}
        </div>
        {children}
      </Radix.Content>
    </Radix.Portal>
  );
}

/** Scrolls when the dialog is taller than the window. */
export function DialogBody({ className, ...props }: ComponentPropsWithRef<"div">) {
  return <div {...props} className={className ? `ui-dialog__body ${className}` : "ui-dialog__body"} />;
}

export function DialogFooter({ className, ...props }: ComponentPropsWithRef<"div">) {
  return <div {...props} className={className ? `ui-dialog__foot ${className}` : "ui-dialog__foot"} />;
}
