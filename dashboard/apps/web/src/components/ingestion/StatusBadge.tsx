import clsx from "clsx";
import type { IngestionJob } from "@/lib/types";

const STATUS_STYLES: Record<IngestionJob["status"], string> = {
  RECEIVED: "bg-gray-100 text-gray-600 dark:bg-white/10 dark:text-gray-300",
  PARSING: "bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400",
  VALIDATING: "bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400",
  STAGED: "bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400",
  COMMITTING: "bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400",
  COMPLETED: "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400",
  COMPLETED_WITH_ERRORS: "bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-400",
  FAILED: "bg-red-50 text-red-600 dark:bg-red-500/10 dark:text-red-400",
};

export function StatusBadge({ status }: { status: IngestionJob["status"] }) {
  return (
    <span className={clsx("rounded-full px-2.5 py-1 text-xs font-medium", STATUS_STYLES[status])}>
      {status.replace(/_/g, " ")}
    </span>
  );
}
