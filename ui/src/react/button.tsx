"use client";

import type { ComponentPropsWithRef, ElementType, MouseEvent } from "react";

export type ButtonVariant =
  | "neutral" | "accent" | "contrast" | "danger" | "warning" | "outline"
  | "ghost" | "ghost-muted" | "ghost-faint" | "ghost-danger" | "loading";
export type ButtonSize = "small" | "normal" | "large";

type OwnProps<T extends ElementType> = {
  /** What to render instead of `<button>`: `"a"` or your router's link. */
  as?: T;
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Pulls a ghost button's label onto its container's edge. */
  flush?: "start" | "end";
  disabled?: boolean;
};

export type ButtonProps<T extends ElementType = "button"> = OwnProps<T> & Omit<ComponentPropsWithRef<T>, keyof OwnProps<T>>;

/** The attributes that make an element inert. A link has no `disabled` of its own. */
export function inertProps(as: ElementType, disabled: boolean | undefined, busy: boolean, onClick?: (event: MouseEvent) => void) {
  const link = as !== "button";
  if (!disabled && !busy) return { onClick };
  return {
    disabled: link ? undefined : disabled,
    "aria-disabled": link && disabled ? true : undefined,
    "aria-busy": busy || undefined,
    ...(link && disabled ? { tabIndex: -1 } : {}),
    onClick(event: MouseEvent) {
      event.preventDefault();
      event.stopPropagation();
    },
  };
}

export function Button<T extends ElementType = "button">({ as, variant = "neutral", size = "normal", flush, disabled, className, onClick, ...props }: ButtonProps<T>) {
  const Component: ElementType = as ?? "button";
  return (
    <Component
      type={Component === "button" ? "button" : undefined}
      {...props}
      {...inertProps(Component, disabled, variant === "loading", onClick)}
      className={className ? `ui-button ${className}` : "ui-button"}
      data-variant={variant}
      data-size={size}
      data-flush={flush}
    />
  );
}
