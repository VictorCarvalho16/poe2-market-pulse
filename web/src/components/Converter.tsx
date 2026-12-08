import { useMemo, useState } from "react";
import type { LeaguePrices } from "../../../src/pricing/types.ts";
import { convert } from "../domain/convert.ts";
import { formatNumber } from "../domain/format.ts";
import { toRows } from "../domain/rows.ts";
import { EXALTED_UNIT } from "../domain/units.ts";
import { HowPricesLink } from "./HowPrices.tsx";
import { reasonText } from "./Trust.tsx";

/** "I have 40 Chaos, how many Divine is that?" Remount it (key) when the league changes. */
export function Converter({ prices }: { prices: LeaguePrices }) {
  const options = useMemo(() => toRows(prices, EXALTED_UNIT).filter((r) => r.price !== null), [prices]);
  /** `preferred` when it has a price, otherwise the first other currency offered. */
  const pick = (preferred: string, other = "") =>
    options.some((r) => r.slug === preferred && r.slug !== other)
      ? preferred
      : (options.find((r) => r.slug !== other) ?? options[0])?.slug ?? "";

  const [amount, setAmount] = useState("1");
  const [from, setFrom] = useState(() => pick("chaos-orb"));
  const [to, setTo] = useState(() => pick("divine-orb", from));
  if (options.length === 0) return null;

  const result = convert(prices, Number(amount), from, to);
  const name = (slug: string) => options.find((r) => r.slug === slug)?.name ?? "";
  const select = (label: string, value: string, onChange: (slug: string) => void) => (
    <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)}>
      {options.map((r) => (
        <option key={r.slug} value={r.slug}>
          {r.name}
        </option>
      ))}
    </select>
  );

  return (
    <section className="converter" aria-label="Converter">
      <label>
        Convert
        <input
          type="number"
          inputMode="decimal"
          min="0"
          step="any"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          aria-label="Amount"
        />
      </label>
      {select("From currency", from, setFrom)}
      <button
        type="button"
        aria-label="Swap currencies"
        title="Swap currencies"
        onClick={() => {
          setFrom(to);
          setTo(from);
        }}
      >
        ⇄
      </button>
      {select("To currency", to, setTo)}
      <output aria-live="polite">
        {result ? (
          <>
            = <strong>{formatNumber(result.value)}</strong> {name(to)}
            {result.reasons.length > 0 && (
              <HowPricesLink className="badge">⚠ Low confidence: {result.reasons.map((r) => reasonText(r)).join(", ")}</HowPricesLink>
            )}
          </>
        ) : (
          <span className="muted">Enter an amount above 0.</span>
        )}
      </output>
    </section>
  );
}
