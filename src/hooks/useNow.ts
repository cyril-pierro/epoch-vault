import { useEffect, useState } from 'react';

/**
 * Returns the current time in milliseconds and re-renders on an interval.
 * Used by the hero countdown and by locked capsule cards.
 */
export function useNow(intervalMs = 1000, enabled = true): number {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!enabled) return;

    setNow(Date.now());
    const intervalId = window.setInterval(() => setNow(Date.now()), intervalMs);
    return () => window.clearInterval(intervalId);
  }, [intervalMs, enabled]);

  return now;
}
