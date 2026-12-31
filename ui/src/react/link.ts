import type * as React from "react";

/** `"a"`, or a router's link such as `next/link`. */
export type LinkComponent = React.ElementType<React.ComponentPropsWithRef<"a"> & { href: string }>;

export type DataAttributes = { readonly [name: `data-${string}`]: string | number | boolean | undefined };

export type LinkProps = Omit<React.ComponentPropsWithoutRef<"a">, "href" | "children"> & DataAttributes;

export const cx = (...names: (string | false | undefined)[]) => names.filter(Boolean).join(" ") || undefined;
