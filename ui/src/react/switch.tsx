"use client";

import type { ComponentPropsWithRef, ReactNode } from "react";

export type SwitchProps = Omit<ComponentPropsWithRef<"input">, "type" | "role" | "size" | "children"> & {
  onCheckedChange?: (checked: boolean) => void;
  /** The label beside it. Without one, pass `aria-label`. */
  children?: ReactNode;
};

/** A native checkbox, so it submits with a form and works before JavaScript loads. */
export function Switch({ className, onChange, onCheckedChange, children, ...props }: SwitchProps) {
  const input = (
    <input
      {...props}
      type="checkbox"
      role="switch"
      className={className ? `ui-switch ${className}` : "ui-switch"}
      onChange={(event) => {
        onChange?.(event);
        onCheckedChange?.(event.currentTarget.checked);
      }}
    />
  );
  return children ? <label className="ui-switch-label">{input}<span>{children}</span></label> : input;
}
