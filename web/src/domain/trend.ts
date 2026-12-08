// The small line drawn in each table row (spec 08).

/**
 * SVG path of `values` in a `width` × `height` box, scaled to their own lowest and
 * highest value. A gap starts a new segment, and an hour traded on its own is a
 * zero-length segment (`h0`), drawn as a dot by a round line cap. A flat series sits at mid-height.
 */
export function trendPath(values: (number | null)[], width: number, height: number): string {
  const traded = values.filter((v): v is number => v !== null);
  if (traded.length === 0) return "";
  const [low, high] = [Math.min(...traded), Math.max(...traded)];
  const step = values.length > 1 ? width / (values.length - 1) : 0;
  const y = (v: number) => (high === low ? height / 2 : height - ((v - low) / (high - low)) * height);
  const round = (n: number) => Math.round(n * 10) / 10;

  const segments: string[][] = [];
  let current: string[] | null = null;
  values.forEach((v, i) => {
    if (v === null) {
      current = null;
      return;
    }
    if (!current) segments.push((current = []));
    current.push(`${round(i * step)} ${round(y(v))}`);
  });
  return segments
    .map(([first, ...rest]) => (rest.length ? `M${first} ${rest.map((p) => `L${p}`).join(" ")}` : `M${first} h0`))
    .join(" ");
}
