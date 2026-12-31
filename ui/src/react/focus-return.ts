let returning = false;

/** Call when an overlay is about to hand focus back to its trigger. */
export function markFocusReturn() {
  returning = true;
  queueMicrotask(() => { returning = false; });
}

/** A tooltip on that trigger must not open just because the focus came back. */
export const isFocusReturning = () => returning;
