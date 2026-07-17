"use client";

import type { EChartsOption } from "echarts";
import { EChart, baseTooltip, baseAnimation } from "./EChart";
import type { RiskReturnPoint } from "@/lib/types";
import { ASSET_CLASS_META, ASSET_CLASS_ORDER } from "@/lib/assetClassMeta";
import { formatCurrency } from "@/lib/format";

interface RiskReturnScatterProps {
  data: RiskReturnPoint[];
}

export function RiskReturnScatter({ data }: RiskReturnScatterProps) {
  const maxMv = Math.max(1, ...data.map((d) => d.marketValue));

  const series = ASSET_CLASS_ORDER.map((ac) => {
    const points = data.filter((d) => d.assetClass === ac);
    return {
      name: ASSET_CLASS_META[ac].label,
      type: "scatter" as const,
      symbolSize: (val: number[]) => 8 + (val[2] / maxMv) * 32,
      itemStyle: { color: ASSET_CLASS_META[ac].color, opacity: 0.75 },
      data: points.map((p) => [p.riskPct, p.returnPct, p.marketValue, p.assetName, p.portfolio]),
    };
  });

  const option: EChartsOption = {
    ...baseAnimation,
    grid: { left: 8, right: 16, top: 16, bottom: 32, containLabel: true },
    legend: {
      bottom: 0,
      icon: "circle",
      textStyle: { color: "#6B7280", fontSize: 11 },
      itemWidth: 8,
      itemHeight: 8,
    },
    tooltip: {
      ...baseTooltip,
      trigger: "item",
      formatter: (params: any) => {
        const [risk, ret, mv, name, portfolio] = params.value;
        return `<div style="font-weight:600;margin-bottom:2px">${name}</div>${portfolio}<br/>Risk ${risk.toFixed(
          2,
        )}% &middot; Return ${ret.toFixed(2)}%<br/>${formatCurrency(mv, { compact: true })}`;
      },
    },
    xAxis: {
      type: "value",
      name: "Risk (%)",
      nameLocation: "middle",
      nameGap: 26,
      nameTextStyle: { color: "#9CA3AF", fontSize: 11 },
      axisLine: { lineStyle: { color: "#E5E7EB" } },
      axisLabel: { color: "#9CA3AF", fontSize: 11 },
      splitLine: { lineStyle: { type: "dashed", color: "#F1F2F4" } },
    },
    yAxis: {
      type: "value",
      name: "Return (%)",
      nameTextStyle: { color: "#9CA3AF", fontSize: 11 },
      axisLabel: { color: "#9CA3AF", fontSize: 11 },
      splitLine: { lineStyle: { type: "dashed", color: "#F1F2F4" } },
    },
    series,
  };

  return <EChart option={option} height={340} />;
}
