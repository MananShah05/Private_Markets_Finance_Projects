"use client";

import type { EChartsOption } from "echarts";
import { EChart, baseTooltip, baseAnimation, useIsDark, chartTheme } from "./EChart";
import type { AssetClassKey, AttributionRow } from "@/lib/types";
import { ASSET_CLASS_META } from "@/lib/assetClassMeta";
import { formatCurrency } from "@/lib/format";

interface AttributionBarProps {
  data: AttributionRow[];
  metric?: "marketValue" | "contributionToReturn" | "contributionToRisk";
  height?: number;
}

export function AttributionBar({ data, metric = "contributionToReturn", height = 240 }: AttributionBarProps) {
  const isDark = useIsDark();
  const t = chartTheme(isDark);

  if (!data.length) return null;

  const sorted = [...data].sort((a, b) => b[metric] - a[metric]);
  const labels = sorted.map((d) => d.label);
  const values = sorted.map((d) => d[metric]);

  const isValue = metric === "marketValue";

  const colors = ["#0052B4", "#0078AE", "#0D9488", "#D97706", "#4F46E5"];

  const option: EChartsOption = {
    ...baseAnimation,
    grid: { left: 0, right: 56, top: 8, bottom: 8, containLabel: true },
    tooltip: {
      ...baseTooltip,
      trigger: "axis",
      axisPointer: { type: "none" },
      formatter: (params: any) => {
        const p = params[0];
        const val = isValue
          ? formatCurrency(p.value, { compact: true })
          : `${Number(p.value).toFixed(4)}%`;
        return `<div style="font-weight:600;margin-bottom:2px">${p.name}</div>${val}`;
      },
    },
    xAxis: {
      type: "value",
      axisLabel: {
        color: t.axisLabel,
        fontSize: 10,
        formatter: (v: number) => (isValue ? formatCurrency(v, { compact: true }) : `${v.toFixed(2)}%`),
      },
      splitLine: { lineStyle: { type: "dashed", color: t.splitLine } },
    },
    yAxis: {
      type: "category",
      inverse: true,
      data: labels,
      axisLabel: { color: t.categoryLabel, fontSize: 11, fontWeight: 500 },
      axisLine: { show: false },
      axisTick: { show: false },
    },
    series: [
      {
        type: "bar",
        data: values.map((v, i) => ({
          value: v,
          itemStyle: {
            color: ASSET_CLASS_META[sorted[i].group as AssetClassKey]?.color ?? colors[i % colors.length],
            borderRadius: v < 0 ? [5, 0, 0, 5] : [0, 5, 5, 0],
          },
        })),
        label: {
          show: true,
          position: "right",
          formatter: (p: any) =>
            isValue
              ? formatCurrency(p.value, { compact: true })
              : `${Number(p.value).toFixed(4)}%`,
          fontSize: 10,
          color: t.axisLabel,
        },
        barMaxWidth: 20,
      },
    ],
  };

  return <EChart option={option} height={height} />;
}
