"use client";

import ReactECharts from "echarts-for-react";
import type { EChartsOption } from "echarts";

interface EChartProps {
  option: EChartsOption;
  height?: number;
}

/**
 * Shared ECharts wrapper: consistent tooltip chrome, animation duration, and
 * no-vertical-gridline base styling applied via option merge in each chart.
 */
export function EChart({ option, height = 280 }: EChartProps) {
  return (
    <ReactECharts
      option={option}
      style={{ height }}
      notMerge={false}
      lazyUpdate
      opts={{ renderer: "svg" }}
    />
  );
}

export const baseTooltip = {
  trigger: "item" as const,
  borderWidth: 0,
  padding: 10,
  backgroundColor: "rgba(17,24,39,0.95)",
  textStyle: { color: "#fff", fontSize: 12 },
  extraCssText: "border-radius: 10px; box-shadow: 0 4px 14px rgba(0,0,0,0.15);",
};

export const baseAnimation = {
  animationDuration: 400,
  animationEasing: "cubicOut" as const,
};
