"use client";

import { TopBar } from "@/components/layout/TopBar";
import { ChartCard } from "@/components/ui/ChartCard";
import { ChartCardSkeleton } from "@/components/ui/Skeleton";
import { RiskReturnScatter } from "@/components/charts/RiskReturnScatter";
import { useCommonFilterParams, useRiskReturn } from "@/lib/queries";

export default function RiskReturnPage() {
  const filters = useCommonFilterParams();
  const { data, isLoading } = useRiskReturn(filters);

  return (
    <div className="flex flex-col">
      <TopBar title="Risk & Return" />
      <div className="p-6 space-y-6">
        {isLoading || !data ? (
          <ChartCardSkeleton height={400} />
        ) : (
          <ChartCard
            title="Risk vs. Return"
            subtitle="Bubble size represents market value · latest available date"
          >
            <RiskReturnScatter data={data} />
          </ChartCard>
        )}
      </div>
    </div>
  );
}
