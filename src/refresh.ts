// Runs `sync`, then `price` only when `sync` succeeded.
// Behaviour: docs/use-cases/09-what-to-farm.md (UC-09.10)

export type RefreshSteps = {
  /** Resolves to the exit code of sync: 0 on success. */
  sync: () => Promise<number>;
  price: () => Promise<void>;
  log?: (msg: string) => void;
};

/** Returns the exit code of the whole refresh. */
export async function refresh({ sync, price, log = () => {} }: RefreshSteps): Promise<number> {
  const code = await sync();
  if (code !== 0) {
    log("sync did not finish cleanly, price skipped: run refresh again to retry the failed hours");
    return code;
  }
  await price();
  return 0;
}
