"use client";

import { useEffect, useState } from "react";

/** Current time as state, ticking every second, so deadline comparisons
 * during render stay pure instead of calling Date.now() directly. */
export function useNow(intervalMs = 1000) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);

  return now;
}
