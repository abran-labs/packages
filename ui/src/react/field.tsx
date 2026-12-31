"use client";

import { createContext, useContext, useId, type ComponentPropsWithRef, type ReactNode } from "react";

type FieldState = { id: string; describedBy?: string; invalid: boolean };
const FieldContext = createContext<FieldState | null>(null);

export type FieldProps = ComponentPropsWithRef<"div"> & {
  label: ReactNode;
  hint?: ReactNode;
  /** Marks the control invalid and replaces the hint. */
  error?: ReactNode;
};

/** Names and describes the `Input` or `Textarea` inside it. */
export function Field({ label, hint, error, className, children, ...props }: FieldProps) {
  const id = useId();
  const noteId = `${id}-note`;
  const note = error || hint;
  return (
    <FieldContext.Provider value={{ id, describedBy: note ? noteId : undefined, invalid: Boolean(error) }}>
      <div {...props} className={className ? `ui-field ${className}` : "ui-field"}>
        <label className="ui-field__label" htmlFor={id}>{label}</label>
        {children}
        {note && <p id={noteId} className={error ? "ui-field__error" : "ui-field__hint"}>{note}</p>}
      </div>
    </FieldContext.Provider>
  );
}

type AriaProps = Pick<ComponentPropsWithRef<"input">, "id" | "aria-describedby" | "aria-invalid">;

function useFieldProps(props: AriaProps) {
  const field = useContext(FieldContext);
  return {
    id: props.id ?? field?.id,
    "aria-describedby": [props["aria-describedby"], field?.describedBy].filter(Boolean).join(" ") || undefined,
    "aria-invalid": props["aria-invalid"] ?? (field?.invalid || undefined),
  };
}

const box = (className?: string) => (className ? `ui-input ${className}` : "ui-input");

export type InputProps = Omit<ComponentPropsWithRef<"input">, "size"> & {
  size?: "small" | "normal" | "large";
  /** Before the text, 16px. */
  icon?: ReactNode;
  /** After the text, such as a small `IconButton`. */
  trailing?: ReactNode;
};

/** `className` and `style` go to the box; everything else, and the ref, to the `<input>`. */
export function Input({ size = "normal", icon, trailing, className, style, ...props }: InputProps) {
  return (
    <div className={box(className)} style={style} data-size={size}>
      {icon}
      <input {...props} {...useFieldProps(props)} />
      {trailing}
    </div>
  );
}

/** `className` and `style` go to the box; everything else, and the ref, to the `<textarea>`. */
export function Textarea({ className, style, ...props }: ComponentPropsWithRef<"textarea">) {
  return <div className={box(className)} style={style}><textarea {...props} {...useFieldProps(props)} /></div>;
}
