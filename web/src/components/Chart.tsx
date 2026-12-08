import { useEffect, useRef } from "react";
import uPlot from "uplot";
import "uplot/dist/uPlot.min.css";
import { formatNumber } from "../domain/format.ts";

type Props = { hours: number[]; values: (number | null)[]; label: string };

export function Chart({ hours, values, label }: Props) {
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = host.current!;
    const css = getComputedStyle(element);
    const color = (name: string) => css.getPropertyValue(name).trim();
    const axis = { stroke: color("--muted"), grid: { stroke: color("--line") }, ticks: { stroke: color("--line") } };

    const plot = new uPlot(
      {
        width: element.clientWidth,
        height: 220,
        series: [{}, { label, stroke: color("--accent"), width: 2, value: (_, v) => formatNumber(v) }],
        axes: [axis, { ...axis, size: 60, values: (_, ticks) => ticks.map(formatNumber) }],
      },
      [hours, values],
      element,
    );
    const resize = new ResizeObserver(() => plot.setSize({ width: element.clientWidth, height: 220 }));
    resize.observe(element);

    return () => {
      resize.disconnect();
      plot.destroy();
    };
  }, [hours, values, label]);

  return <div ref={host} className="chart" />;
}
