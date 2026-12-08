// Currencies pinned to the top of the table, the same in every league (spec 08).

/** The part of `localStorage` used here, so tests can pass a fake. */
export type KeyValueStore = Pick<Storage, "getItem" | "setItem">;

const KEY = "poe2-market-pulse.favourites";

/** Favourites first; both groups keep the order they were given in. */
export function pinFirst<T extends { slug: string }>(rows: T[], favourites: Set<string>): T[] {
  return [...rows.filter((r) => favourites.has(r.slug)), ...rows.filter((r) => !favourites.has(r.slug))];
}

/** Never throws: blocked, full or damaged storage just means no favourites. */
export function loadFavourites(store: KeyValueStore | null): Set<string> {
  try {
    const saved: unknown = JSON.parse(store?.getItem(KEY) ?? "[]");
    return Array.isArray(saved) && saved.every((s) => typeof s === "string") ? new Set(saved) : new Set();
  } catch {
    return new Set();
  }
}

export function saveFavourites(store: KeyValueStore | null, favourites: Set<string>): void {
  try {
    store?.setItem(KEY, JSON.stringify([...favourites]));
  } catch {
    // Private mode or a full quota: favourites last until the page is reloaded.
  }
}
