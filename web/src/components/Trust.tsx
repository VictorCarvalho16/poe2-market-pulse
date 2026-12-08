import type { Reason, Row } from "../domain/rows.ts";
import { OLD_AFTER_HOURS } from "../domain/rules.ts";
import { HowPricesLink } from "./HowPrices.tsx";

/** Says in words why a price should be taken with care, and links to the explanation. */
export function Trust({ row }: { row: Row }) {
  return (
    <>
      {row.reasons.length > 0 && (
        <HowPricesLink className="badge">⚠ Low confidence: {row.reasons.map((r) => reasonText(r, row.hoursUsed)).join(", ")}</HowPricesLink>
      )}
      {row.ageHours !== null && row.ageHours > OLD_AFTER_HOURS && (
        <span className="badge" title="Nothing traded since then">
          ⏱ {row.ageHours}h old
        </span>
      )}
    </>
  );
}

/** `hoursUsed` makes "few hours" precise when one price is meant. */
export function reasonText(reason: Reason, hoursUsed?: number): string {
  switch (reason) {
    case "thin":
      return "little traded";
    case "no-divine":
      return "no Divine price to judge volume";
    case "few-hours":
      if (hoursUsed === undefined) return "few hours";
      return hoursUsed === 1 ? "only 1 hour" : `only ${hoursUsed} hours`;
    case "disagree":
      return "hours disagree";
  }
}
