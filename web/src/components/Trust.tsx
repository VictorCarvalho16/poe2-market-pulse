import type { Row } from "../domain/rows.ts";

/** Says in words why a price should be taken with care. */
export function Trust({ row }: { row: Row }) {
  return (
    <>
      {row.doubtful && (
        <span className="badge" title="Very little was traded in that hour, so one odd trade can move the price">
          ⚠ low volume
        </span>
      )}
      {row.ageHours !== null && row.ageHours > 3 && (
        <span className="badge" title="Nothing traded since then">
          ⏱ {row.ageHours}h old
        </span>
      )}
    </>
  );
}
