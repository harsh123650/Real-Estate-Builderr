"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Building2,
  Calendar,
  MapPin,
  Pencil,
  Trash2,
} from "lucide-react";
import { TowerSelector } from "@/components/inventory/TowerSelector";
import { InventoryGrid } from "@/components/inventory/InventoryGrid";
import { UnitDetailModal } from "@/components/inventory/UnitDetailModal";
import { TowerManager } from "@/components/projects/TowerManager";
import { ProjectForm } from "@/components/projects/ProjectForm";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { EmptyState, ErrorBanner, LoadingSpinner } from "@/components/ui/States";
import { useToast } from "@/components/ui/ToastProvider";
import { formatDate, formatINR } from "@/lib/utils/format";
import type { TowerSummary, UnitItem, UserRole } from "@/types";

interface ProjectDetailData {
  id: string;
  name: string;
  city: string;
  area: string;
  description: string;
  possessionDate: string;
  coverImage: string | null;
  towerCount: number;
  totalUnits: number;
  availableUnits: number;
  onHoldUnits: number;
  bookedUnits: number;
  startingPrice: number | null;
  towers: TowerSummary[];
}

interface ProjectInventoryWorkspaceProps {
  initialProject: ProjectDetailData;
  initialTowerId?: string | null;
  role: UserRole;
}

export function ProjectInventoryWorkspace({
  initialProject,
  initialTowerId,
  role,
}: ProjectInventoryWorkspaceProps) {
  const router = useRouter();
  const { showToast } = useToast();

  const [project, setProject] = useState<ProjectDetailData>(initialProject);
  const [selectedTowerId, setSelectedTowerId] = useState<string | null>(
    initialTowerId && initialProject.towers.some((t) => t.id === initialTowerId)
      ? initialTowerId
      : initialProject.towers[0]?.id ?? null
  );
  const [units, setUnits] = useState<UnitItem[]>([]);
  const [loadingUnits, setLoadingUnits] = useState(false);
  const [unitsError, setUnitsError] = useState<string | null>(null);
  const [selectedUnit, setSelectedUnit] = useState<UnitItem | null>(null);

  // Builder management toggles
  const [editingProject, setEditingProject] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [deletingProject, setDeletingProject] = useState(false);

  const loadTowerUnits = useCallback(async (towerId: string) => {
    setLoadingUnits(true);
    setUnitsError(null);
    try {
      const res = await fetch(`/api/towers/${towerId}/units`, { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) {
        setUnitsError(data.error ?? "Failed to load tower inventory.");
        return;
      }
      setUnits(data.units);
      setSelectedUnit((prev) =>
        prev ? data.units.find((u: UnitItem) => u.id === prev.id) ?? null : null
      );
    } catch {
      setUnitsError("Network error while loading tower units.");
    } finally {
      setLoadingUnits(false);
    }
  }, []);

  const refreshProjectAndUnits = useCallback(async () => {
    try {
      const res = await fetch(`/api/projects/${project.id}`, { cache: "no-store" });
      const data = await res.json();
      if (res.ok && data.project) {
        setProject(data.project);
        const nextTowerId =
          selectedTowerId &&
          data.project.towers.some((t: TowerSummary) => t.id === selectedTowerId)
            ? selectedTowerId
            : data.project.towers[0]?.id ?? null;
        setSelectedTowerId(nextTowerId);
        if (nextTowerId) {
          await loadTowerUnits(nextTowerId);
        }
      }
    } catch {
      // Keep existing state if background refresh fails
    }
  }, [loadTowerUnits, project.id, selectedTowerId]);

  useEffect(() => {
    if (!selectedTowerId) return;
    let active = true;
    fetch(`/api/towers/${selectedTowerId}/units`, { cache: "no-store" })
      .then(async (res) => {
        const data = await res.json();
        if (!active) return;
        if (!res.ok) {
          setUnitsError(data.error ?? "Failed to load tower inventory.");
          return;
        }
        setUnitsError(null);
        setUnits(data.units);
        setSelectedUnit((prev) =>
          prev ? data.units.find((u: UnitItem) => u.id === prev.id) ?? null : null
        );
      })
      .catch(() => {
        if (active) setUnitsError("Network error while loading tower units.");
      })
      .finally(() => {
        if (active) setLoadingUnits(false);
      });
    return () => {
      active = false;
    };
  }, [selectedTowerId]);

  async function handleDeleteProject() {
    setDeletingProject(true);
    try {
      const res = await fetch(`/api/projects/${project.id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error ?? "Failed to delete project.", "error");
        setConfirmDeleteOpen(false);
        return;
      }
      showToast(`Project "${project.name}" deleted.`, "success");
      router.push("/builder/projects");
      router.refresh();
    } catch {
      showToast("Network error while deleting project.", "error");
    } finally {
      setDeletingProject(false);
    }
  }

  const activeTower = project.towers.find((t) => t.id === selectedTowerId) ?? null;

  return (
    <div className="space-y-6">
      {/* Project Header Card */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="grid md:grid-cols-3">
          <div className="relative h-56 bg-slate-100 md:h-auto">
            {project.coverImage ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={project.coverImage}
                alt={project.name}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-slate-400">
                <Building2 className="h-14 w-14" />
              </div>
            )}
          </div>

          <div className="flex flex-col justify-between p-6 md:col-span-2">
            <div>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-2xl font-bold tracking-tight text-slate-900">
                    {project.name}
                  </h2>
                  <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-600">
                    <MapPin className="h-4 w-4 text-slate-400" />
                    {project.area}, {project.city}
                  </p>
                </div>

                {role === "BUILDER" ? (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setEditingProject((v) => !v)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      {editingProject ? "Close Editor" : "Edit Project"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteOpen(true)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete
                    </button>
                  </div>
                ) : null}
              </div>

              <p className="mt-3 text-sm leading-relaxed text-slate-600">
                {project.description}
              </p>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-3 border-t border-slate-100 pt-4 sm:grid-cols-4">
              <div>
                <span className="text-xs text-slate-500">Possession Date</span>
                <p className="mt-0.5 flex items-center gap-1 text-sm font-semibold text-slate-900">
                  <Calendar className="h-3.5 w-3.5 text-slate-400" />
                  {formatDate(project.possessionDate)}
                </p>
              </div>
              <div>
                <span className="text-xs text-slate-500">Total Towers</span>
                <p className="mt-0.5 text-sm font-bold text-slate-900">
                  {project.towerCount}
                </p>
              </div>
              <div>
                <span className="text-xs text-slate-500">Available Units</span>
                <p className="mt-0.5 text-sm font-bold text-emerald-700">
                  {project.availableUnits} / {project.totalUnits}
                </p>
              </div>
              <div>
                <span className="text-xs text-slate-500">Starting Price</span>
                <p className="mt-0.5 text-sm font-bold text-slate-900">
                  {project.startingPrice !== null
                    ? formatINR(project.startingPrice)
                    : "Sold Out"}
                </p>
              </div>
            </div>
          </div>
        </div>

        {role === "BUILDER" && editingProject ? (
          <div className="border-t border-slate-200 bg-slate-50 p-6">
            <h3 className="mb-4 text-sm font-bold uppercase tracking-wide text-slate-800">
              Edit Project Information
            </h3>
            <ProjectForm
              mode="edit"
              initialData={project}
              onSuccess={async () => {
                setEditingProject(false);
                await refreshProjectAndUnits();
              }}
            />
          </div>
        ) : null}
      </section>

      {/* Builder Tower & Unit Generation Controls */}
      {role === "BUILDER" ? (
        <TowerManager
          projectId={project.id}
          towers={project.towers}
          selectedTowerId={selectedTowerId}
          onSelectTower={(id) => setSelectedTowerId(id)}
          onRefresh={refreshProjectAndUnits}
        />
      ) : null}

      {/* Tower Selector */}
      {project.towers.length > 0 ? (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-sm font-bold uppercase tracking-wide text-slate-700">
              Select Tower to View Inventory
            </h3>
            <TowerSelector
              towers={project.towers}
              selectedTowerId={selectedTowerId}
              onSelect={(id) => setSelectedTowerId(id)}
            />
          </div>

          {loadingUnits ? (
            <LoadingSpinner label="Loading tower inventory..." />
          ) : unitsError ? (
            <ErrorBanner
              message={unitsError}
              onRetry={() => selectedTowerId && loadTowerUnits(selectedTowerId)}
            />
          ) : activeTower ? (
            <InventoryGrid
              towerName={activeTower.name}
              units={units}
              onSelectUnit={(unit) => setSelectedUnit(unit)}
            />
          ) : null}
        </section>
      ) : (
        <EmptyState
          title="No towers added to this project yet"
          description={
            role === "BUILDER"
              ? "Use the Add New Tower form above to create Tower A and generate its units."
              : "The builder has not published towers for this project yet."
          }
        />
      )}

      {/* Unit Detail Modal */}
      <UnitDetailModal
        unit={selectedUnit}
        towerName={activeTower?.name ?? ""}
        projectName={project.name}
        role={role}
        onClose={() => setSelectedUnit(null)}
        onUpdated={refreshProjectAndUnits}
      />

      {/* Delete Project Confirmation */}
      <ConfirmDialog
        open={confirmDeleteOpen}
        title={`Delete ${project.name}?`}
        description="This permanently removes the project and its available units. Projects with On Hold or Booked units cannot be deleted."
        confirmLabel="Delete Project"
        variant="danger"
        loading={deletingProject}
        onConfirm={handleDeleteProject}
        onCancel={() => setConfirmDeleteOpen(false)}
      />
    </div>
  );
}
