"use client";

import { memo } from "react";
import type { EChartsOption } from "echarts";
import { EChart, baseTooltip, baseAnimation, useIsDark, chartTheme } from "./EChart";
import type { RiskReturnPoint } from "@/lib/types";
import { ASSET_CLASS_META, ASSET_CLASS_ORDER } from "@/lib/assetClassMeta";
import { formatCurrency } from "@/lib/format";

interface RiskReturnScatterProps {
  data: RiskReturnPoint[];
  onBubbleClick?: (assetId: string) => void;
}

export const RiskReturnScatter = memo(function RiskReturnScatter({ data, onBubbleClick }: RiskReturnScatterProps) {
  const isDark = useIsDark();
  const t = chartTheme(isDark);
  const maxMv = data.reduce((max, point) => Math.max(max, point.marketValue), 1);

  const series = ASSET_CLASS_ORDER.filter((ac) => data.some((d) => d.assetClass === ac)).map((ac) => {
    const points = data.filter((d) => d.assetClass === ac);
    return {
      name: ASSET_CLASS_META[ac].label,
      type: "scatter" as const,
      symbolSize: (val: number[]) => 8 + (val[2] / maxMv) * 32,
      itemStyle: { color: ASSET_CLASS_META[ac].color, opacity: 0.78 },
      cursor: onBubbleClick ? "pointer" : "default",
      data: points.map((p) => [p.riskPct, p.returnPct, p.marketValue, p.assetName, p.portfolio, p.assetId]),
    };
  });

  const option: EChartsOption = {
    ...baseAnimation,
    grid: { left: 8, right: 16, top: 16, bottom: 32, containLabel: true },
    legend: {
      bottom: 0,
      icon: "circle",
      textStyle: { color: t.legendText, fontSize: 11 },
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
        )}% &middot; Return ${ret.toFixed(2)}%<br/>${formatCurrency(mv, { compact: true })}${onBubbleClick ? '<br/><span style="color:#38BDF8;font-size:10px">Click to drilldown →</span>' : ""}`;
      },
    },
    xAxis: {
      type: "value",
      name: "Risk (%)",
      nameLocation: "middle",
      nameGap: 26,
      nameTextStyle: { color: t.axisLabel, fontSize: 11 },
      axisLine: { lineStyle: { color: t.axisLine } },
      axisLabel: { color: t.axisLabel, fontSize: 11 },
      splitLine: { lineStyle: { type: "dashed", color: t.splitLine } },
    },
    yAxis: {
      type: "value",
      name: "Return (%)",
      nameTextStyle: { color: t.axisLabel, fontSize: 11 },
      axisLabel: { color: t.axisLabel, fontSize: 11 },
      splitLine: { lineStyle: { type: "dashed", color: t.splitLine } },
    },
    series,
  };

  function handleClick(params: any) {
    if (!onBubbleClick) return;
    const assetId = params?.value?.[5];
    if (assetId) onBubbleClick(assetId);
  }

  return <EChart option={option} height={340} onClick={onBubbleClick ? handleClick : undefined} />;
});
