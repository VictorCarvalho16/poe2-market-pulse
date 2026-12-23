import { createContext, useContext, useState } from "react";

/** Address of each item's icon by id; empty when there are none (spec 15). */
export const Icons = createContext<Record<string, string>>({});

/**
 * The item's picture, always beside its name: tiers of a currency share one, so it never stands alone.
 * Once there are icons, an item without one keeps the space, so the names in a list stay aligned.
 */
export function ItemIcon({ id, size }: { id: string; size: 20 | 24 | 32 }) {
  const icons = useContext(Icons);
  const [broken, setBroken] = useState<string>();
  if (Object.keys(icons).length === 0) return null;

  const src = Object.hasOwn(icons, id) ? icons[id] : undefined;
  return (
    <span className="icon" style={{ width: size, height: size }}>
      {src && src !== broken && <img src={src} alt="" width={size} height={size} loading="lazy" onError={() => setBroken(src)} />}
    </span>
  );
}
