"use client";

import React, { useMemo, useState } from "react";
import { formatINR } from "@/lib/utils/format";
import type { UnitItem, UnitStatus } from "@/types";
import { EmptyState } from "@/components/ui/States";

interface InventoryGridProps {
  towerName: string;
  units: UnitItem[];
  onSelectUnit: (unit: UnitItem) => void;
}

const STATUS_TILE_STYLES: Record<UnitStatus, string> = {
  AVAILABLE:
    "border-emerald-300 bg-emerald-50 text-emerald-950 hover:border-emerald-500 hover:bg-emerald-100",
  ON_HOLD:
    "border-amber-300 bg-amber-50 text-amber-950 hover:border-amber-500 hover:bg-amber-100",
  BOOKED:
    "border-rose-300 bg-rose-50 text-rose-950 hover:border-rose-400 hover:bg-rose-100",
};

const STATUS_LABEL_BADGE: Record<UnitStatus, string> = {
  AVAILABLE: "bg-emerald-600 text-white",
  ON_HOLD: "bg-amber-500 text-white",
  BOOKED: "bg-rose-600 text-white",
};

export function InventoryGrid({
  towerName,
  units,
  onSelectUnit,
}: InventoryGridProps) {
  const [statusFilter, setStatusFilter] = useState<UnitStatus | "ALL">("ALL");

  const { floors, maxColumns, counts } = useMemo(() => {
    const floorMap = new Map<number, UnitItem[]>();
    let maxCols = 0;
    const tally = { AVAILABLE: 0, ON_HOLD: 0, BOOKED: 0 };

    for (const unit of units) {
      tally[unit.status] += 1;
      const row = floorMap.get(unit.floorNumber) ?? [];
      row.push(unit);
      floorMap.set(unit.floorNumber, row);
      if (unit.unitSequence > maxCols) maxCols = unit.unitSequence;
      if (row.length > maxCols) maxCols = row.length;
    }

    const sortedFloors = Array.from(floorMap.entries())
      .sort((a, b) => b[0] - a[0])
      .map(([floorNumber, rowUnits]) => ({
        floorNumber,
        units: rowUnits.sort((a, b) => a.unitSequence - b.unitSequence),
      }));

    return { floors: sortedFloors, maxColumns: maxCols, counts: tally };
  }, [units]);

  if (units.length === 0) {
    return (
      <EmptyState
        title={`No units in ${towerName} yet`}
        description="Units have not been generated for this tower yet."
      />
    );
  }

  const columnIndices = Array.from({ length: maxColumns }, (_, i) => i + 1);

  return (
    <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      {/* Header + Legend + Filter */}
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-4 md:flex-row md:items-center">
        <div>
          <h2 className="text-base font-bold uppercase tracking-wide text-slate-900">
            {towerName} — Unit Inventory
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Click any unit tile to view full specifications, pricing per sq ft, and actions.
          </p>
        </div>

        {/* Status Legend */}
        <div className="flex flex-wrap items-center gap-3 text-xs font-medium">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-emerald-900">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
            Available ({counts.AVAILABLE})
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-amber-900">
            <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
            On Hold ({counts.ON_HOLD})
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-2.5 py-1 text-rose-900">
            <span className="h-2.5 w-2.5 rounded-full bg-rose-600" />
            Booked ({counts.BOOKED})
          </span>
        </div>
      </div>

      {/* Quick Filter Pills */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
          Filter:
        </span>
        {(["ALL", "AVAILABLE", "ON_HOLD", "BOOKED"] as const).map((status) => (
          <button
            key={status}
            type="button"
            onClick={() => setStatusFilter(status)}
            className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
              statusFilter === status
                ? "bg-slate-900 text-white"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            {status === "ALL"
              ? `All (${units.length})`
              : status === "AVAILABLE"
                ? "Available"
                : status === "ON_HOLD"
                  ? "On Hold"
                  : "Booked"}
          </button>
        ))}
      </div>

      {/* Stacking Plan Grid (horizontal scroll on narrow viewports) */}
      <div className="overflow-x-auto pb-2">
        <table className="w-full min-w-[640px] border-separate border-spacing-2">
          <thead>
            <tr>
              <th className="w-20 rounded-lg bg-slate-100 px-3 py-2 text-center text-xs font-bold uppercase tracking-wider text-slate-600">
                Floor
              </th>
              {columnIndices.map((col) => (
                <th
                  key={col}
                  className="rounded-lg bg-slate-100 px-3 py-2 text-center text-xs font-bold uppercase tracking-wider text-slate-600"
                >
                  Unit {col}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {floors.map((floor) => (
              <tr key={floor.floorNumber}>
                <td className="rounded-lg bg-slate-50 px-3 py-2 text-center text-sm font-bold text-slate-700 border border-slate-200">
                  {floor.floorNumber}
                </td>
                {columnIndices.map((seq) => {
                  const unit = floor.units.find((u) => u.unitSequence === seq);
                  if (!unit) {
                    return (
                      <td
                        key={seq}
                        className="rounded-lg border border-dashed border-slate-200 bg-slate-50/40 p-2 text-center text-xs text-slate-400"
                      >
                        —
                      </td>
                    );
                  }

                  const dimmed =
                    statusFilter !== "ALL" && unit.status !== statusFilter;

                  return (
                    <td key={unit.id} className="p-0">
                      <button
                        type="button"
                        onClick={() => onSelectUnit(unit)}
                        className={`relative flex w-full flex-col items-start rounded-xl border p-2.5 text-left transition-all focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                          STATUS_TILE_STYLES[unit.status]
                        } ${dimmed ? "opacity-30" : "opacity-100"}`}
                      >
                        <div className="flex w-full items-center justify-between gap-1">
                          <span className="font-mono text-sm font-bold">
                            {unit.unitNumber}
                          </span>
                          <span
                            className={`rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                              STATUS_LABEL_BADGE[unit.status]
                            }`}
                          >
                            {unit.status === "AVAILABLE"
                              ? "Avail"
                              : unit.status === "ON_HOLD"
                                ? "Hold"
                                : "Booked"}
                          </span>
                        </div>

                        <div className="mt-1 flex w-full items-center justify-between text-[11px] font-medium opacity-85">
                          <span>{unit.configuration}</span>
                          <span>{unit.carpetArea} sq ft</span>
                        </div>

                        <div className="mt-1 text-xs font-bold">
                          {formatINR(unit.price)}
                        </div>

                        {unit.activeHold?.isHeldByMe ? (
                          <span className="mt-1.5 inline-block rounded bg-blue-600 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                            Your Hold
                          </span>
                        ) : null}
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
