"use client";

import React from "react";
import { Building } from "lucide-react";
import type { TowerSummary } from "@/types";

interface TowerSelectorProps {
  towers: TowerSummary[];
  selectedTowerId: string | null;
  onSelect: (towerId: string) => void;
}

export function TowerSelector({
  towers,
  selectedTowerId,
  onSelect,
}: TowerSelectorProps) {
  if (towers.length === 0) return null;

  return (
    <div
      role="tablist"
      aria-label="Select tower"
      className="flex flex-wrap items-center gap-2"
    >
      {towers.map((tower) => {
        const isSelected = tower.id === selectedTowerId;
        return (
          <button
            key={tower.id}
            type="button"
            role="tab"
            aria-selected={isSelected}
            onClick={() => onSelect(tower.id)}
            className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition-all ${
              isSelected
                ? "border-blue-600 bg-blue-600 text-white shadow-sm"
                : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50"
            }`}
          >
            <Building className="h-4 w-4" />
            <span>{tower.name}</span>
            <span
              className={`rounded-full px-2 py-0.5 text-xs ${
                isSelected
                  ? "bg-blue-500 text-white"
                  : "bg-slate-100 text-slate-600"
              }`}
            >
              {tower.availableUnits}/{tower.totalUnits} avail
            </span>
          </button>
        );
      })}
    </div>
  );
}
