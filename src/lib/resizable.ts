import { useCallback, useEffect, useState } from "react";

export interface WidthLimits {
  min: number;
  max: number;
  /** Cap as a share of the window width, so a wide pane can't squeeze out the grid. */
  maxWindowFraction: number;
}

export function clampWidth(width: number, limits: WidthLimits, windowWidth: number): number {
  const max = Math.max(limits.min, Math.min(limits.max, Math.floor(windowWidth * limits.maxWindowFraction)));
  return Math.round(Math.min(max, Math.max(limits.min, width)));
}

function readStoredWidth(key: string): number | null {
  try {
    const value = Number(localStorage.getItem(key));
    return Number.isFinite(value) && value > 0 ? value : null;
  } catch {
    return null;
  }
}

/** A pane width that's clamped to `limits` and remembered across restarts under `storageKey`. */
export function useResizableWidth(storageKey: string, defaultWidth: number, limits: WidthLimits) {
  const [width, setWidthState] = useState(() =>
    clampWidth(readStoredWidth(storageKey) ?? defaultWidth, limits, window.innerWidth),
  );

  const setWidth = useCallback(
    (next: number) => setWidthState(clampWidth(next, limits, window.innerWidth)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [limits.min, limits.max, limits.maxWindowFraction],
  );

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, String(width));
    } catch {
      // Not remembered across restarts; resizing still works.
    }
  }, [storageKey, width]);

  // Shrinking the window re-applies the window-fraction cap.
  useEffect(() => {
    const onResize = () => setWidthState((w) => clampWidth(w, limits, window.innerWidth));
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [limits.min, limits.max, limits.maxWindowFraction]);

  const reset = useCallback(() => setWidth(defaultWidth), [setWidth, defaultWidth]);

  return { width, setWidth, reset };
}
