"use client";

import type { EChartsOption } from "echarts";
import { EChart, baseTooltip, baseAnimation, useIsDark, chartTheme } from "./EChart";
import { formatCurrency } from "@/lib/format";

interface RankedBarProps {
  data: { label: string; value: number }[];
  color?: string;
  height?: number;
}

export function RankedBar({ data, color = "#002D72", height }: RankedBarProps) {
  const isDark = useIsDark();
  const t = chartTheme(isDark);
  const sorted = [...data].sort((a, b) => a.value - b.value).slice(-10);

  const option: EChartsOption = {
    ...baseAnimation,
    grid: { left: 8, right: 24, top: 8, bottom: 8, containLabel: true },
    tooltip: {
      ...baseTooltip,
      trigger: "axis",
      axisPointer: { type: "shadow" },
      formatter: (params: any) => {
        const p = params[0];
        return `<div style="font-weight:600;margin-bottom:2px">${p.name}</div>${formatCurrency(p.value, {
          compact: true,
        })}`;
      },
    },
    xAxis: {
      type: "value",
      axisLabel: { color: t.axisLabel, fontSize: 11, formatter: (v: number) => formatCurrency(v, { compact: true }) },
      splitLine: { lineStyle: { type: "dashed", color: t.splitLine } },
    },
    yAxis: {
      type: "category",
      data: sorted.map((d) => d.label),
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: { color: t.categoryLabel, fontSize: 12 },
    },
    series: [
      {
        type: "bar",
        data: sorted.map((d) => d.value),
        barMaxWidth: 18,
        itemStyle: { color, borderRadius: [0, 5, 5, 0] },
      },
    ],
  };

  return <EChart option={option} height={height ?? Math.max(180, sorted.length * 34)} />;
}
