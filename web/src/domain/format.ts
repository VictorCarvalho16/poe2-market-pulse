const compact = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 });
const whole = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });
const precise = new Intl.NumberFormat("en-US", { maximumSignificantDigits: 3 });

export function formatNumber(value: number | null): string {
  if (value === null) return "—";
  if (value >= 1_000_000) return compact.format(value);
  if (value >= 1000) return whole.format(value);
  // Cheap items priced in Mirrors: "1/72K" reads better than 0.0000139.
  if (value > 0 && value < 0.0001) return `1/${compact.format(1 / value)}`;
  return precise.format(value);
}

export function formatChange(percent: number | null): string {
  if (percent === null) return "—";
  const size = Math.abs(percent).toFixed(1);
  if (size === "0.0") return "0.0%";
  return percent > 0 ? `▲ +${size}%` : `▼ −${size}%`;
}
