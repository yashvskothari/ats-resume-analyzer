import type { LucideIcon } from "lucide-react";
import { ArrowUpRight } from "lucide-react";

interface StatsCardProps {
  title: string;
  value: string;
  description: string;
  icon: LucideIcon;
  trend?: string;
}

export default function StatsCard({
  title,
  value,
  description,
  icon: Icon,
  trend,
}: StatsCardProps) {
  return (
    <div className="rounded-xl border border-border bg-surface p-5 transition-colors hover:border-border-strong hover:bg-surface-2">
      <div className="flex items-start justify-between">
        <p className="text-sm font-medium text-text">{title}</p>
        <div className="rounded-lg bg-surface-2 p-2 text-fg">
          <Icon size={18} />
        </div>
      </div>

      <div className="mt-5 flex items-end justify-between">
        <h3 className="text-3xl font-semibold tracking-tight text-fg">
          {value}
        </h3>

        {trend && (
          <span className="flex items-center gap-1 rounded-md border border-border bg-bg px-2 py-0.5 text-xs font-medium text-fg">
            <ArrowUpRight size={14} />
            {trend}
          </span>
        )}
      </div>

      <p className="mt-2 text-xs text-muted">{description}</p>
    </div>
  );
}