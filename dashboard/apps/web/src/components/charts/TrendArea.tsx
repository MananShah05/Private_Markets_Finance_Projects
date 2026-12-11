"use client";

import type { EChartsOption } from "echarts";
import { EChart, baseTooltip, baseAnimation, useIsDark, chartTheme } from "./EChart";
import type { TrendPoint } from "@/lib/types";
import { formatCurrency, formatDate } from "@/lib/format";

interface TrendAreaProps {
  data: TrendPoint[];
  metric?: "marketValue" | "returnPct" | "riskPct";
  color?: string;
}

export function TrendArea({ data, metric = "marketValue", color = "#002D72" }: TrendAreaProps) {
  const isDark = useIsDark();
  const t = chartTheme(isDark);
  const isSingleSnapshot = data.length === 1;

  const option: EChartsOption = {
    ...baseAnimation,
    grid: { left: 8, right: 16, top: 16, bottom: 28, containLabel: true },
    tooltip: {
      ...baseTooltip,
      trigger: "axis",
      formatter: (params: any) => {
        const p = params[0];
        const val = metric === "marketValue" ? formatCurrency(p.value, { compact: true }) : `${p.value.toFixed(2)}%`;
        return `<div style="font-weight:600;margin-bottom:2px">${formatDate(p.axisValue)}</div>${val}`;
      },
    },
    xAxis: {
      type: "category",
      data: data.map((d) => d.date),
      boundaryGap: false,
      axisLine: { lineStyle: { color: t.axisLine } },
      axisLabel: { color: t.axisLabel, fontSize: 11 },
      axisTick: { show: false },
      splitLine: { show: false },
    },
    yAxis: {
      type: "value",
      splitLine: { lineStyle: { type: "dashed", color: t.splitLine } },
      axisLabel: {
        color: t.axisLabel,
        fontSize: 11,
        formatter: (v: number) => (metric === "marketValue" ? formatCurrency(v, { compact: true }) : `${v}%`),
      },
    },
    series: [
      {
        type: "line",
        data: data.map((d) => d[metric]),
        smooth: true,
        // A line cannot be drawn from one observation. Keep regular trend charts
        // clean, but render a visible point for single-snapshot tear sheets.
        symbol: isSingleSnapshot ? "circle" : "none",
        showSymbol: isSingleSnapshot,
        symbolSize: isSingleSnapshot ? 12 : 0,
        itemStyle: { color, borderColor: t.panelBg, borderWidth: 3 },
        lineStyle: { color, width: 2.5 },
        areaStyle: {
          color: {
            type: "linear",
            x: 0,
            y: 0,
            x2: 0,
            y2: 1,
            colorStops: [
              { offset: 0, color: `${color}38` },
              { offset: 1, color: `${color}00` },
            ],
          },
        },
      },
    ],
  };

  return <EChart option={option} height={280} />;
}
