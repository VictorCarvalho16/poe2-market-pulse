// Runs `sync`, `price` with whatever is stored, then `icons`, and names the hours that failed.
// An error thrown by `sync` (the API refused us, the disk is full) still stops everything.
// Behaviour: docs/use-cases/09-what-to-farm.md (UC-09.10), 15-icons-and-motion.md (UC-15.5)

import { formatHour } from "./shared/time.ts";

/** A longer list would hide the message. */
const HOURS_NAMED = 5;

export type RefreshSteps = {
  /** Resolves to the hours that failed to download. */
  sync: () => Promise<number[]>;
  price: () => Promise<void>;
  /** Trouble with icons is reported and never changes the exit code (UC-15.5). */
  icons?: () => Promise<void>;
  log?: (msg: string) => void;
};

/** Returns the exit code of the whole refresh. */
export async function refresh({ sync, price, icons, log = () => {} }: RefreshSteps): Promise<number> {
  const failed = await sync();
  await price();
  try {
    await icons?.();
  } catch (err) {
    log(`the icons were not updated: ${(err as Error).message}`);
  }
  if (failed.length === 0) return 0;

  const named = failed.slice(0, HOURS_NAMED).map(formatHour).join(", ");
  const more = failed.length > HOURS_NAMED ? ` and ${failed.length - HOURS_NAMED} more` : "";
  const missing = failed.length === 1 ? "1 hour is missing" : `${failed.length} hours are missing`;
  log(`prices updated, but ${missing}: ${named}${more}. Run refresh again to download what is missing.`);
  return 1;
}
