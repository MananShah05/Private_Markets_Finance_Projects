"use client";

import { useEffect, useState } from "react";
import ReactECharts from "echarts-for-react/lib/core";
import * as echarts from "echarts/core";
import { BarChart, LineChart, PieChart, ScatterChart } from "echarts/charts";
import { GraphicComponent, GridComponent, LegendComponent, TooltipComponent } from "echarts/components";
import { SVGRenderer } from "echarts/renderers";
import type { EChartsOption } from "echarts";

echarts.use([
  BarChart, LineChart, PieChart, ScatterChart,
  GraphicComponent, GridComponent, LegendComponent, TooltipComponent, SVGRenderer,
]);

export function useIsDark(): boolean {
  const [dark, setDark] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    const sync = () => setDark(root.classList.contains("dark"));
    sync();

    const observer = new MutationObserver(sync);
    observer.observe(root, { attributes: true, attributeFilter: ["class"] });
    return () => observer.disconnect();
  }, []);

  return dark;
}

export function chartTheme(isDark: boolean) {
  return {
    axisLine: isDark ? "#1E3473" : "#E2E8F0",
    splitLine: isDark ? "rgba(96, 180, 255, 0.12)" : "#EEF2F6",
    axisLabel: isDark ? "#94A3B8" : "#64748B",
    categoryLabel: isDark ? "#CBD5E1" : "#334155",
    legendText: isDark ? "#CBD5E1" : "#475569",
    panelBg: isDark ? "#07143A" : "#FFFFFF",
    textPrimary: isDark ? "#F8FAFC" : "#000F47",
    textMuted: isDark ? "#94A3B8" : "#64748B",
    serifFont: '"Marsh Serif", "Source Serif 4", Georgia, serif',
  };
}

interface EChartProps {
  option: EChartsOption;
  height?: number;
  onClick?: (params: any) => void;
}

/**
 * Shared ECharts wrapper: consistent tooltip chrome, animation duration, and
 * no-vertical-gridline base styling applied via option merge in each chart.
 */
export function EChart({ option, height = 280, onClick }: EChartProps) {
  return (
    <ReactECharts
      echarts={echarts}
      option={option}
      style={{ height }}
      notMerge={false}
      lazyUpdate
      opts={{ renderer: "svg" }}
      onEvents={onClick ? { click: onClick } : undefined}
    />
  );
}

export const baseTooltip = {
  trigger: "item" as const,
  borderWidth: 1,
  borderColor: "rgba(96, 180, 255, 0.25)",
  padding: 10,
  backgroundColor: "rgba(0, 15, 71, 0.96)",
  textStyle: { color: "#F8FAFC", fontSize: 12 },
  extraCssText: "border-radius: 10px; box-shadow: 0 12px 28px rgba(0, 15, 71, 0.35);",
};

export const baseAnimation = {
  animationDuration: 400,
  animationEasing: "cubicOut" as const,
};
