"use client";

import type { EChartsOption } from "echarts";
import { EChart, baseTooltip, baseAnimation, useIsDark, chartTheme } from "./EChart";
import type { OverviewAllocation } from "@/lib/types";
import { ASSET_CLASS_META } from "@/lib/assetClassMeta";
import { formatCurrency } from "@/lib/format";

interface AllocationDonutProps {
  data: OverviewAllocation[];
  totalMarketValue: number;
}

export function AllocationDonut({ data, totalMarketValue }: AllocationDonutProps) {
  const isDark = useIsDark();
  const t = chartTheme(isDark);

  const option: EChartsOption = {
    ...baseAnimation,
    tooltip: {
      ...baseTooltip,
      formatter: (params: any) =>
        `<div style="font-weight:600;margin-bottom:2px">${params.name}</div>${formatCurrency(params.value, {
          compact: true,
        })} &middot; ${params.percent}%`,
    },
    series: [
      {
        type: "pie",
        radius: ["60%", "84%"],
        avoidLabelOverlap: true,
        itemStyle: { borderColor: t.panelBg, borderWidth: 2.5, borderRadius: 6 },
        label: { show: false },
        labelLine: { show: false },
        data: data.map((d) => ({
          name: ASSET_CLASS_META[d.assetClass]?.label ?? d.label,
          value: d.marketValue,
          itemStyle: { color: ASSET_CLASS_META[d.assetClass]?.color ?? "#9CA3AF" },
        })),
      },
    ],
    graphic: {
      elements: [
        {
          type: "text",
          left: "center",
          top: "40%",
          style: {
            text: formatCurrency(totalMarketValue, { compact: true }),
            fontSize: 21,
            fontWeight: 600,
            fontFamily: t.serifFont,
            fill: t.textPrimary,
          },
        },
        {
          type: "text",
          left: "center",
          top: "56%",
          style: { text: "Total AUM", fontSize: 11, fill: t.textMuted },
        },
      ],
    },
  };

  return (
    <div className="flex flex-col sm:flex-row items-center gap-4">
      <div className="w-full sm:flex-1">
        <EChart option={option} height={220} />
      </div>
      <div className="flex w-full sm:w-auto flex-row sm:flex-col flex-wrap justify-center gap-x-4 gap-y-2.5 pr-1">
        {data.map((d) => (
          <div key={d.assetClass} className="flex items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2">
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-full"
                style={{ backgroundColor: ASSET_CLASS_META[d.assetClass]?.color }}
              />
              <span className="text-slate-600 dark:text-slate-300 font-medium">
                {ASSET_CLASS_META[d.assetClass]?.label}
              </span>
            </div>
            <span className="font-semibold tabular-nums text-slate-900 dark:text-white">
              {d.weightPct.toFixed(1)}%
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
