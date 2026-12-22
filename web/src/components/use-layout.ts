import { useSyncExternalStore } from "react";

/** The same widths as in styles.css (spec 10). */
const phone = matchMedia("(max-width: 640px)");
const wide = matchMedia("(min-width: 900px)");

export type Layout = "phone" | "column" | "side-by-side";

function subscribe(onChange: () => void) {
  for (const query of [phone, wide]) query.addEventListener("change", onChange);
  return () => {
    for (const query of [phone, wide]) query.removeEventListener("change", onChange);
  };
}

export function useLayout(): Layout {
  return useSyncExternalStore(subscribe, () => (phone.matches ? "phone" : wide.matches ? "side-by-side" : "column"));
}
