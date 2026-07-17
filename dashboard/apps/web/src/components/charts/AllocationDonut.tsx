"use client";

import type { EChartsOption } from "echarts";
import { EChart, baseTooltip, baseAnimation } from "./EChart";
import type { OverviewAllocation } from "@/lib/types";
import { ASSET_CLASS_META } from "@/lib/assetClassMeta";
import { formatCurrency } from "@/lib/format";

interface AllocationDonutProps {
  data: OverviewAllocation[];
  totalMarketValue: number;
}

export function AllocationDonut({ data, totalMarketValue }: AllocationDonutProps) {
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
        radius: ["58%", "82%"],
        avoidLabelOverlap: true,
        itemStyle: { borderColor: "#fff", borderWidth: 2, borderRadius: 6 },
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
          top: "42%",
          style: {
            text: formatCurrency(totalMarketValue, { compact: true }),
            fontSize: 20,
            fontWeight: 600,
            fill: "#111827",
          },
        },
        {
          type: "text",
          left: "center",
          top: "56%",
          style: { text: "Total AUM", fontSize: 12, fill: "#9CA3AF" },
        },
      ],
    },
  };

  return (
    <div className="flex items-center gap-4">
      <div className="flex-1">
        <EChart option={option} height={220} />
      </div>
      <div className="flex flex-col gap-2 pr-1">
        {data.map((d) => (
          <div key={d.assetClass} className="flex items-center gap-2 text-xs">
            <span
              className="h-2.5 w-2.5 rounded-full"
              style={{ backgroundColor: ASSET_CLASS_META[d.assetClass]?.color }}
            />
            <span className="text-gray-500 dark:text-gray-400">{ASSET_CLASS_META[d.assetClass]?.label}</span>
            <span className="font-medium text-gray-800 dark:text-gray-200">{d.weightPct.toFixed(1)}%</span>
          </div>
        ))}
      </div>
    </div>
  );
}
