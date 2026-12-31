"use client";

import * as React from "react";

import { mountStars, type StarsOptions } from "../core/stars.js";
import { cx } from "./link.js";

export type StarsProps = Omit<StarsOptions, "themeFrom"> &
  Omit<React.ComponentPropsWithoutRef<"canvas">, "children"> & {
    /** Takes the star colours from this element's theme. Defaults to `<html>`. */
    themeFrom?: React.RefObject<Element | null>;
  };

export function Stars({
  themeFrom,
  allStarsTwinkle,
  maxTwinkleSpeed,
  minTwinkleSpeed,
  starDensity,
  twinkleProbability,
  className,
  ...props
}: StarsProps) {
  const ref = React.useRef<HTMLCanvasElement>(null);

  // Not a layout effect: refs of elements further up are only set after those.
  React.useEffect(() => {
    if (!ref.current) return;
    const stars = mountStars(ref.current, {
      themeFrom: themeFrom?.current,
      allStarsTwinkle,
      maxTwinkleSpeed,
      minTwinkleSpeed,
      starDensity,
      twinkleProbability,
    });
    return stars.destroy;
  }, [themeFrom, allStarsTwinkle, maxTwinkleSpeed, minTwinkleSpeed, starDensity, twinkleProbability]);

  return <canvas {...props} ref={ref} aria-hidden="true" className={cx("ui-stars", className)} />;
}
