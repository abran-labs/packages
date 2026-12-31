"use client";

import { Tooltip as Radix } from "radix-ui";
import { createContext, useContext, type ComponentPropsWithRef, type ReactNode } from "react";

import { ThemeScope, useScopedTheme, useThemeTrigger } from "./theme-scope.js";

const HasProvider = createContext(false);

/** Put one around the page: moving between neighbours then skips the delay. */
export function TooltipProvider({ children, ...props }: ComponentPropsWithRef<typeof Radix.Provider>) {
  return (
    <Radix.Provider delayDuration={600} skipDelayDuration={300} disableHoverableContent {...props}>
      <HasProvider.Provider value={true}>{children}</HasProvider.Provider>
    </Radix.Provider>
  );
}

/** Key caps, one per key: `<Keys keys={["Ctrl", "K"]} />`. */
export function Keys({ keys, variant = "neutral", className, ...props }: ComponentPropsWithRef<"span"> & { keys: string[]; variant?: "neutral" | "ghost" | "outline" }) {
  return (
    <span {...props} data-variant={variant} className={className ? `ui-keys ${className}` : "ui-keys"}>
      {keys.map((key, index) => <kbd key={index}>{key}</kbd>)}
    </span>
  );
}

export type TooltipProps = Omit<ComponentPropsWithRef<typeof Radix.Content>, "content"> & {
  /** What the tooltip says. Without it, only the child is rendered. */
  content: ReactNode;
  /** A shortcut, as key caps after the text. */
  keys?: string[];
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Overrides the provider's 600ms. */
  delay?: number;
  "data-ui-theme"?: string;
  /** One element that takes a ref and native props, such as a `Button`. */
  children: ReactNode;
};

function Trigger({ children }: { children: ReactNode }) {
  return (
    <Radix.Trigger
      asChild
      ref={useThemeTrigger<HTMLButtonElement>()}
      // Focus that returns from a menu or dialog closed with the mouse must not open it.
      onFocus={(event) => { if (!event.currentTarget.matches(":focus-visible")) event.preventDefault(); }}
      onPointerMove={(event) => { if (event.currentTarget.getAttribute("aria-expanded") === "true") event.preventDefault(); }}
    >
      {children}
    </Radix.Trigger>
  );
}

function Content({ className, keys, children, ...props }: Omit<TooltipProps, "content">) {
  const theme = useScopedTheme();
  return (
    <Radix.Portal>
      <Radix.Content sideOffset={4} collisionPadding={8} data-ui-theme={theme} {...props} className={className ? `ui-tooltip ${className}` : "ui-tooltip"}>
        {children}
        {keys && <Keys keys={keys} />}
      </Radix.Content>
    </Radix.Portal>
  );
}

export function Tooltip({ content, open, defaultOpen, onOpenChange, delay, children, ...props }: TooltipProps) {
  const hasProvider = useContext(HasProvider);
  if (!content) return children;

  const tooltip = (
    <ThemeScope>
      <Radix.Root open={open} defaultOpen={defaultOpen} onOpenChange={onOpenChange} delayDuration={delay}>
        <Trigger>{children}</Trigger>
        <Content {...props}>{content}</Content>
      </Radix.Root>
    </ThemeScope>
  );
  return hasProvider ? tooltip : <TooltipProvider>{tooltip}</TooltipProvider>;
}
