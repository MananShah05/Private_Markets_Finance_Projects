"use client";

import type { EChartsOption } from "echarts";
import { EChart, baseTooltip, baseAnimation } from "./EChart";
import type { TrendPoint } from "@/lib/types";
import { formatCurrency, formatDate } from "@/lib/format";

interface TrendAreaProps {
  data: TrendPoint[];
  metric?: "marketValue" | "returnPct" | "riskPct";
  color?: string;
}

export function TrendArea({ data, metric = "marketValue", color = "#4F46E5" }: TrendAreaProps) {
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
      axisLine: { lineStyle: { color: "#E5E7EB" } },
      axisLabel: { color: "#9CA3AF", fontSize: 11 },
      axisTick: { show: false },
      splitLine: { show: false },
    },
    yAxis: {
      type: "value",
      splitLine: { lineStyle: { type: "dashed", color: "#F1F2F4" } },
      axisLabel: {
        color: "#9CA3AF",
        fontSize: 11,
        formatter: (v: number) => (metric === "marketValue" ? formatCurrency(v, { compact: true }) : `${v}%`),
      },
    },
    series: [
      {
        type: "line",
        data: data.map((d) => d[metric]),
        smooth: true,
        symbol: "none",
        lineStyle: { color, width: 2 },
        areaStyle: {
          color: {
            type: "linear",
            x: 0,
            y: 0,
            x2: 0,
            y2: 1,
            colorStops: [
              { offset: 0, color: `${color}33` },
              { offset: 1, color: `${color}00` },
            ],
          },
        },
      },
    ],
  };

  return <EChart option={option} height={280} />;
}
