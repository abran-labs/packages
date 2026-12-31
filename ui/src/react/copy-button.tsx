"use client";

import { IconCheck, IconCopy, IconX } from "@tabler/icons-react";
import { useCallback, useEffect, useRef, useState, type ComponentPropsWithRef } from "react";

import { COPY_RESET_MS, copyText, type CopyState } from "../core/copy.js";
import { IconButton, type IconButtonProps } from "./icon-button.js";

/** "copied" resets after 1.6 s; "failed" stays until the next try. */
export function useCopy(text: string) {
  const [state, setState] = useState<CopyState>("idle");
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const copy = useCallback(async () => {
    const copied = await copyText(text);
    window.clearTimeout(timer.current);
    setState(copied ? "copied" : "failed");
    if (copied) timer.current = window.setTimeout(() => setState("idle"), COPY_RESET_MS);
  }, [text]);

  return { state, copy };
}

const Status = ({ state }: { state: CopyState }) => (
  <span className="ui-copy-status" role="status">{{ idle: "", copied: "Copied", failed: "Couldn't copy" }[state]}</span>
);

export type CopyButtonProps = Omit<IconButtonProps, "as" | "children" | "aria-label"> & { text: string; "aria-label"?: string };

export function CopyButton({ text, variant = "ghost", onClick, "aria-label": label = "Copy", ...props }: CopyButtonProps) {
  const { state, copy } = useCopy(text);
  const Icon = { idle: IconCopy, copied: IconCheck, failed: IconX }[state];
  return (
    <>
      <IconButton
        {...props}
        variant={variant}
        aria-label={label}
        data-state={state}
        onClick={(event) => {
          onClick?.(event);
          if (!event.defaultPrevented) void copy();
        }}
      >
        <Icon size={16} stroke={1.8} aria-hidden="true" />
      </IconButton>
      <Status state={state} />
    </>
  );
}

/** The "Copy" label in the head of a `.ui-code` block. */
export function CodeCopyButton({ text, className, onClick, "aria-label": label = "Copy code", ...props }: ComponentPropsWithRef<"button"> & { text: string }) {
  const { state, copy } = useCopy(text);
  return (
    <>
      <button
        type="button"
        {...props}
        aria-label={label}
        data-state={state}
        className={className ? `ui-code__copy ${className}` : "ui-code__copy"}
        onClick={(event) => {
          onClick?.(event);
          if (!event.defaultPrevented) void copy();
        }}
      >
        <span aria-hidden="true">
          <span data-label="idle">Copy</span>
          <span data-label="copied">Copied</span>
          <span data-label="failed">Failed</span>
        </span>
      </button>
      <Status state={state} />
    </>
  );
}
