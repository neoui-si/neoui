import type { ReactNode } from "react";
import { IconChartBarOff as ChartOff } from "@tabler/icons-react";

import { cn } from "@/lib/utils";

/**
 * neo/ui: what a chart shows when it has no rows. Fills the chart's own box so the card keeps its
 * height, reads as a status to assistive technology, and uses EmptyState's visual language at chart size.
 */
export function ChartEmpty({
  title = "No data yet",
  description,
  action,
  icon,
  className,
}: {
  title?: string;
  description?: string;
  action?: ReactNode;
  icon?: ReactNode;
  className?: string;
}) {
  return (
    <div
      data-slot="chart-empty"
      role="status"
      className={cn(
        "flex h-full min-h-32 w-full flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-border px-4 py-6 text-center",
        className,
      )}
    >
      <span
        aria-hidden="true"
        className="mb-1 grid size-9 place-items-center rounded-lg border border-border/70 bg-card text-muted-foreground [&_svg]:size-4"
      >
        {icon ?? <ChartOff stroke={1.75} />}
      </span>
      <p className="m-0 text-sm font-medium text-card-foreground">{title}</p>
      {description ? (
        <p className="m-0 max-w-xs text-xs leading-5 text-pretty text-muted-foreground">{description}</p>
      ) : null}
      {action ? <div className="mt-2">{action}</div> : null}
    </div>
  );
}
