import { useCallback, type Ref } from "react";

export function useMergedRef<T>(first: Ref<T> | undefined, second: Ref<T> | undefined) {
  return useCallback((node: T | null) => {
    if (!node) return;
    const cleanups = [first, second].map((ref) => {
      if (typeof ref !== "function") {
        if (ref) ref.current = node;
        return () => { if (ref) ref.current = null; };
      }
      const cleanup = ref(node);
      return typeof cleanup === "function" ? cleanup : () => { ref(null); };
    });
    return () => cleanups.forEach((cleanup) => cleanup());
  }, [first, second]);
}
