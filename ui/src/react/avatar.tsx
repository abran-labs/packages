"use client";

import * as React from "react";

import { cx } from "./link.js";

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => [...part][0]!.toUpperCase())
    .join("");

export type AvatarProps = {
  name: string;
  src?: string | null;
  className?: string;
};

/** The picture, or the name's initials when there is none or it fails to load. */
export function Avatar({ name, src, className }: AvatarProps) {
  const [failedSrc, setFailedSrc] = React.useState<string | null>(null);

  // A server-rendered picture can fail before React listens for it.
  const check = React.useCallback(
    (image: HTMLImageElement | null) => {
      if (src && image?.complete && image.naturalWidth === 0) setFailedSrc(src);
    },
    [src],
  );

  if (src && src !== failedSrc) {
    return <img ref={check} src={src} alt="" width={40} height={40} onError={() => setFailedSrc(src)} className={cx("ui-avatar", className)} />;
  }
  return (
    <span aria-hidden="true" className={cx("ui-avatar", className)}>
      {initials(name)}
    </span>
  );
}
