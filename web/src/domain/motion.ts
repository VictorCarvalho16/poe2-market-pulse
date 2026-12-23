// Motion that needs the browser's help (spec 15). The rest is in styles.css.

export type SlideOptions = {
  /** `document.startViewTransition`, bound; undefined where the browser lacks it. */
  start: ((update: () => void) => unknown) | undefined;
  /** The player asked the system for less motion. */
  reduced: boolean;
};

/** Runs `update` so that what it moves slides to its new place, or at once when it cannot. */
export function slide(update: () => void, { start, reduced }: SlideOptions): void {
  if (start && !reduced) start(update);
  else update();
}
