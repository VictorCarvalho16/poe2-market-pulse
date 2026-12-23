// The parts of spec 15's motion that need the page: pinning and the display currency.

import { useLayoutEffect, useRef } from "react";
import { flushSync } from "react-dom";
import { slide } from "../domain/motion.ts";

const FADE_MS = 150;

const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Applies a change of state that moves table rows, sliding them where the browser can. */
export function slideRows(update: () => void): void {
  const root = document.documentElement;
  const start = (change: () => void) => {
    // Rows are named only while they slide: a name also changes how an element is painted.
    root.classList.add("sliding");
    const transition = document.startViewTransition(() => flushSync(change));
    const done = () => root.classList.remove("sliding");
    transition.finished.then(done, done);
  };
  slide(update, { start: "startViewTransition" in document ? start : undefined, reduced: reduced() });
}

/** Fades in everything marked `data-priced` when the display currency changes, not on the first render. */
export function useFadeOnChange(unit: string): void {
  const last = useRef(unit);
  useLayoutEffect(() => {
    if (last.current === unit) return;
    last.current = unit;
    if (reduced()) return;
    for (const element of document.querySelectorAll("[data-priced]")) element.animate([{ opacity: 0 }, { opacity: 1 }], FADE_MS);
  }, [unit]);
}
