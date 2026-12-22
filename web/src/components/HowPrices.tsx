import { useEffect, useRef, type MouseEvent, type ReactNode } from "react";
import { LOW_CONFIDENCE_BELOW_DIV, MARKET_DAYS } from "../../../src/pricing/hour.ts";
import { DISAGREE_RATIO, MOVER_MIN_CHANGE, MOVER_MIN_DIVINE, PRICE_HOURS, PRICE_WINDOW_HOURS } from "../domain/rules.ts";

const ID = "how-prices";

/** Closed by default; `#how-prices` in the URL, or any link to it, opens it. */
export function HowPrices({ belowDiv = LOW_CONFIDENCE_BELOW_DIV }: { belowDiv?: number }) {
  const panel = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    const follow = () => {
      if (location.hash !== `#${ID}` || !panel.current) return;
      panel.current.open = true;
      panel.current.scrollIntoView({ block: "start" });
    };
    // The panel renders after the data loads, too late for the browser's own jump to the fragment.
    follow();
    addEventListener("hashchange", follow);
    return () => removeEventListener("hashchange", follow);
  }, []);

  return (
    <details id={ID} className="how" ref={panel}>
      <summary>How prices are calculated</summary>
      <ul>
        <li>Prices come from Path of Exile 2's in-game Currency Exchange, published hourly by GGG.</li>
        <li>
          For each hour, a currency's price is the average rate paid in one market, against Exalted or Divine, converted
          to Exalted. It is always the same market, the one where more units traded over the last {MARKET_DAYS} days,
          because the two can pay quite different prices.
        </li>
        <li>
          The <strong>price</strong> shown is the median of the last {PRICE_HOURS} hours in which it traded, within the
          last {PRICE_WINDOW_HOURS} hours. One unusual hour can't move it.
        </li>
        <li>
          <strong>24h change</strong> compares that with the same median about 24 hours earlier.
        </li>
        <li>
          <strong>24h low–high</strong> is the range of hourly prices, not single trades.
        </li>
        <li>
          <strong>24h volume</strong> adds what traded against Exalted and against Divine. Trades against other
          currencies are not counted.
        </li>
        <li>
          <strong>⚠ Low confidence</strong> means less than {belowDiv} Divine's worth traded across those hours, or
          fewer than {PRICE_HOURS} hours traded, or those hours disagree by more than {DISAGREE_RATIO}×. In a league
          where Divine never traded, volume can't be judged, and the badge says so.
        </li>
        <li>
          <strong>What moved in 24h</strong> lists the largest 24h changes of {MOVER_MIN_CHANGE}% or more, among
          currencies that traded at least {MOVER_MIN_DIVINE} Divine in 24 hours and whose price has no low-confidence
          warning.
        </li>
        <li>
          <strong>What to farm now</strong> ranks each map mechanic by the Divine its loot traded in the last 24 hours,
          always in Divine. The bar compares it with the first mechanic. It is traded value, not profit per hour: the API has no drop rates, so how fast you can
          farm is unknown. Popular mechanics trade more, simply because more players run them. A mechanic's 7-day
          change is the median of its items' changes weighted by traded value, and "top item" is the share of its
          total that one item makes, so a high share means luck decides the income.
        </li>
        <li>The chart shows each hour's price, with gaps where nothing traded.</li>
      </ul>
    </details>
  );
}

/**
 * A link that opens the panel, even when the URL already points at it.
 * `tip` is shown on hover and on keyboard focus, and read by screen readers.
 */
export function HowPricesLink({ children, className, tip }: { children: ReactNode; className?: string; tip?: string }) {
  const open = (event: MouseEvent) => {
    event.stopPropagation(); // inside a table row, don't also select the row
    const panel = document.getElementById(ID) as HTMLDetailsElement | null;
    if (panel) panel.open = true;
  };
  return (
    <a href={`#${ID}`} className={className} aria-label={tip} data-tip={tip} onClick={open}>
      {children}
    </a>
  );
}
