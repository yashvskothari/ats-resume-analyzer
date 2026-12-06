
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
    <div className="rounded-xl border border-[#343B32] bg-[#1B201C] p-5 transition-colors hover:border-[#59634F]">
      <div className="flex items-start justify-between">
        <p className="text-sm font-medium text-[#A5ADA2]">{title}</p>
        <div className="rounded-lg bg-[#293128] p-2 text-[#C5F36A]">
          <Icon size={18} />
        </div>
      </div>

      <div className="mt-5 flex items-end justify-between">
        <h3 className="text-3xl font-semibold tracking-tight text-[#F0F1E9]">
          {value}
        </h3>

        {trend && (
          <span className="flex items-center gap-1 text-xs font-medium text-[#C5F36A]">
            <ArrowUpRight size={14} />
            {trend}
          </span>
        )}
      </div>

      <p className="mt-2 text-xs text-[#858D84]">{description}</p>
    </div>
  );
}
