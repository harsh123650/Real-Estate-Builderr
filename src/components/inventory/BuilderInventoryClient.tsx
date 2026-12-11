"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { TowerSelector } from "@/components/inventory/TowerSelector";
import { InventoryGrid } from "@/components/inventory/InventoryGrid";
import { UnitDetailModal } from "@/components/inventory/UnitDetailModal";
import { EmptyState, ErrorBanner, LoadingSpinner } from "@/components/ui/States";
import type { DashboardData } from "@/components/dashboard/DashboardStats";
import type { TowerSummary, UnitItem } from "@/types";

export function BuilderInventoryClient({
  projects,
}: {
  projects: DashboardData["projects"];
}) {
  const [selectedProjectId, setSelectedProjectId] = useState(
    projects[0]?.id ?? ""
  );
  const activeProject =
    projects.find((p) => p.id === selectedProjectId) ?? projects[0] ?? null;

  const [selectedTowerId, setSelectedTowerId] = useState<string | null>(
    activeProject?.towers[0]?.id ?? null
  );
  const [units, setUnits] = useState<UnitItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedUnit, setSelectedUnit] = useState<UnitItem | null>(null);

  const loadUnits = useCallback(async (towerId: string) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/towers/${towerId}/units`, { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to fetch units.");
        return;
      }
      setUnits(data.units);
      setSelectedUnit((prev) =>
        prev ? data.units.find((u: UnitItem) => u.id === prev.id) ?? null : null
      );
    } catch {
      setError("Network error while loading tower inventory.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!selectedTowerId) return;
    let active = true;
    fetch(`/api/towers/${selectedTowerId}/units`, { cache: "no-store" })
      .then(async (res) => {
        const data = await res.json();
        if (!active) return;
        if (!res.ok) {
          setError(data.error ?? "Failed to fetch units.");
          return;
        }
        setError(null);
        setUnits(data.units);
        setSelectedUnit((prev) =>
          prev ? data.units.find((u: UnitItem) => u.id === prev.id) ?? null : null
        );
      })
      .catch(() => {
        if (active) setError("Network error while loading tower inventory.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [selectedTowerId]);

  if (!activeProject) {
    return (
      <EmptyState
        title="No projects available"
        description="Create a project and generate tower units to inspect inventory here."
        action={
          <Link
            href="/builder/projects?new=1"
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
          >
            Create Project
          </Link>
        }
      />
    );
  }

  const mappedTowers: TowerSummary[] = activeProject.towers.map((t) => ({
    ...t,
    projectId: activeProject.id,
  }));

  const activeTower =
    mappedTowers.find((t) => t.id === selectedTowerId) ?? null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center">
        <div>
          <label
            htmlFor="inv-project-select"
            className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500"
          >
            Active Project
          </label>
          <select
            id="inv-project-select"
            value={activeProject.id}
            onChange={(e) => {
              const nextProj = projects.find((p) => p.id === e.target.value);
              setSelectedProjectId(e.target.value);
              setSelectedTowerId(nextProj?.towers[0]?.id ?? null);
            }}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-900"
          >
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} ({p.city})
              </option>
            ))}
          </select>
        </div>

        <TowerSelector
          towers={mappedTowers}
          selectedTowerId={selectedTowerId}
          onSelect={setSelectedTowerId}
        />
      </div>

      {!activeTower ? (
        <EmptyState
          title={`No towers in ${activeProject.name}`}
          description="Add a tower and generate units in Manage Towers first."
          action={
            <Link
              href="/builder/towers"
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
            >
              Go to Manage Towers
            </Link>
          }
        />
      ) : loading ? (
        <LoadingSpinner label="Loading inventory grid..." />
      ) : error ? (
        <ErrorBanner message={error} onRetry={() => loadUnits(activeTower.id)} />
      ) : (
        <InventoryGrid
          towerName={activeTower.name}
          units={units}
          onSelectUnit={setSelectedUnit}
        />
      )}

      <UnitDetailModal
        unit={selectedUnit}
        towerName={activeTower?.name ?? ""}
        projectName={activeProject.name}
        role="BUILDER"
        onClose={() => setSelectedUnit(null)}
        onUpdated={async () => {
          if (activeTower) await loadUnits(activeTower.id);
        }}
      />
    </div>
  );
}
