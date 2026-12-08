import { useEffect, useState } from "react";

export type Loaded<T> = { status: "loading" } | { status: "ready"; data: T } | { status: "failed"; error: Error };

/** Runs `load` again whenever `key` changes; late answers for an old key are dropped. */
export function useLoad<T>(key: string, load: () => Promise<T>): Loaded<T> {
  const [state, setState] = useState<{ key: string; result: Loaded<T> }>({ key, result: { status: "loading" } });

  useEffect(() => {
    let current = true;
    load().then(
      (data) => current && setState({ key, result: { status: "ready", data } }),
      (error: Error) => current && setState({ key, result: { status: "failed", error } }),
    );
    return () => {
      current = false;
    };
  }, [key]);

  return state.key === key ? state.result : { status: "loading" };
}
