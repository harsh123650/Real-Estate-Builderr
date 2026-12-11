import React from "react";
import type { HoldStatus, UnitStatus } from "@/types";

interface StatusBadgeProps {
  status: UnitStatus | HoldStatus;
  size?: "sm" | "md";
}

const STATUS_CONFIG: Record<
  UnitStatus | HoldStatus,
  { label: string; classes: string; dot: string }
> = {
  AVAILABLE: {
    label: "Available",
    classes: "bg-emerald-50 text-emerald-800 border-emerald-200",
    dot: "bg-emerald-500",
  },
  ON_HOLD: {
    label: "On Hold",
    classes: "bg-amber-50 text-amber-800 border-amber-200",
    dot: "bg-amber-500",
  },
  BOOKED: {
    label: "Booked",
    classes: "bg-rose-50 text-rose-800 border-rose-200",
    dot: "bg-rose-600",
  },
  ACTIVE: {
    label: "Active Hold",
    classes: "bg-amber-50 text-amber-800 border-amber-200",
    dot: "bg-amber-500",
  },
  RELEASED: {
    label: "Released",
    classes: "bg-slate-100 text-slate-700 border-slate-200",
    dot: "bg-slate-400",
  },
};

export function StatusBadge({ status, size = "sm" }: StatusBadgeProps) {
  const cfg = STATUS_CONFIG[status];
  const padding = size === "md" ? "px-3 py-1 text-xs" : "px-2.5 py-0.5 text-xs";

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border font-semibold ${padding} ${cfg.classes}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${cfg.dot}`} />
      {cfg.label}
    </span>
  );
}
