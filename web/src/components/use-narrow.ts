import { useSyncExternalStore } from "react";

const query = matchMedia("(max-width: 640px)");

function subscribe(onChange: () => void) {
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

/** True on phone-sized screens. */
export function useNarrow(): boolean {
  return useSyncExternalStore(subscribe, () => query.matches);
}
