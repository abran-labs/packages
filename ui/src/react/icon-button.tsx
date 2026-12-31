"use client";

import type { ComponentPropsWithRef, ElementType } from "react";

import { inertProps, type ButtonSize } from "./button.js";

export type IconButtonVariant = "neutral" | "accent" | "contrast" | "outline" | "ghost" | "ghost-muted";

type OwnProps<T extends ElementType> = {
  /** What to render instead of `<button>`: `"a"` or your router's link. */
  as?: T;
  variant?: IconButtonVariant;
  size?: ButtonSize;
  disabled?: boolean;
  /** What the button does, for screen readers. */
  "aria-label": string;
};

export type IconButtonProps<T extends ElementType = "button"> = OwnProps<T> & Omit<ComponentPropsWithRef<T>, keyof OwnProps<T>>;

export function IconButton<T extends ElementType = "button">({ as, variant = "neutral", size = "normal", disabled, className, onClick, ...props }: IconButtonProps<T>) {
  const Component: ElementType = as ?? "button";
  return (
    <Component
      type={Component === "button" ? "button" : undefined}
      {...props}
      {...inertProps(Component, disabled, false, onClick)}
      className={className ? `ui-icon-button ${className}` : "ui-icon-button"}
      data-variant={variant}
      data-size={size}
    />
  );
}
