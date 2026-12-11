"use client";

import type { EChartsOption } from "echarts";
import { EChart, baseTooltip, baseAnimation, useIsDark, chartTheme } from "./EChart";
import type { TrendPoint } from "@/lib/types";
import { ASSET_CLASS_META, ASSET_CLASS_ORDER } from "@/lib/assetClassMeta";
import { formatCurrency, formatDate } from "@/lib/format";

interface StackedTrendAreaProps {
  data: TrendPoint[];
  metric?: "marketValue" | "returnPct" | "riskPct";
  height?: number;
}

export function StackedTrendArea({ data, metric = "marketValue", height = 340 }: StackedTrendAreaProps) {
  const isDark = useIsDark();
  const t = chartTheme(isDark);

  if (!data || data.length === 0) return null;

  const dates = data.map((d) => d.date);

  const series = ASSET_CLASS_ORDER.map((ac) => {
    const meta = ASSET_CLASS_META[ac];
    const seriesValues = data.map((d) => {
      const bucket = d[ac] as { marketValue?: number; returnPct?: number; riskPct?: number } | undefined;
      return bucket ? bucket[metric] ?? 0 : 0;
    });

    return {
      name: meta.label,
      type: "line" as const,
      stack: metric === "marketValue" ? "Total" : undefined,
      smooth: true,
      symbol: "none",
      lineStyle: { color: meta.color, width: 2 },
      areaStyle: {
        color: {
          type: "linear" as const,
          x: 0,
          y: 0,
          x2: 0,
          y2: 1,
          colorStops: [
            { offset: 0, color: `${meta.color}55` },
            { offset: 1, color: `${meta.color}05` },
          ],
        },
      },
      data: seriesValues,
    };
  });

  const option: EChartsOption = {
    ...baseAnimation,
    grid: { left: 8, right: 16, top: 28, bottom: 32, containLabel: true },
    legend: {
      top: 0,
      icon: "circle",
      textStyle: { color: t.legendText, fontSize: 11, fontWeight: 500 },
      itemWidth: 8,
      itemHeight: 8,
    },
    tooltip: {
      ...baseTooltip,
      trigger: "axis",
      formatter: (params: any) => {
        if (!Array.isArray(params)) return "";
        const header = `<div style="font-weight:700;margin-bottom:4px;color:#fff">${formatDate(params[0].axisValue)}</div>`;
        const rows = params
          .map((p: any) => {
            const val =
              metric === "marketValue" ? formatCurrency(p.value, { compact: true }) : `${Number(p.value).toFixed(2)}%`;
            return `<div style="display:flex;justify-content:space-between;gap:12px;font-size:11px;margin-bottom:2px">
              <span style="color:${p.color}">● ${p.seriesName}:</span>
              <span style="font-weight:600;color:#fff">${val}</span>
            </div>`;
          })
          .join("");
        return header + rows;
      },
    },
    xAxis: {
      type: "category",
      data: dates,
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
    series,
  };

  return <EChart option={option} height={height} />;
}
