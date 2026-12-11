"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Layers, Pencil, Trash2, Check, X, ArrowRight } from "lucide-react";
import { TowerManager } from "@/components/projects/TowerManager";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { EmptyState } from "@/components/ui/States";
import { useToast } from "@/components/ui/ToastProvider";
import type { DashboardData } from "@/components/dashboard/DashboardStats";
import { useRouter } from "next/navigation";

export function BuilderTowersClient({
  projects,
}: {
  projects: DashboardData["projects"];
}) {
  const router = useRouter();
  const { showToast } = useToast();

  const [selectedProjectId, setSelectedProjectId] = useState(
    projects[0]?.id ?? ""
  );
  const [selectedTowerId, setSelectedTowerId] = useState<string | null>(
    projects[0]?.towers[0]?.id ?? null
  );

  // Inline tower edit
  const [editingTowerId, setEditingTowerId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editFloors, setEditFloors] = useState(10);
  const [editUnitsPerFloor, setEditUnitsPerFloor] = useState(4);
  const [saving, setSaving] = useState(false);

  // Delete confirmation
  const [deleteTarget, setDeleteTarget] = useState<{
    id: string;
    name: string;
  } | null>(null);
  const [deleting, setDeleting] = useState(false);

  if (projects.length === 0) {
    return (
      <EmptyState
        title="No projects available"
        description="Create a project first before adding towers and generating units."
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

  const activeProject =
    projects.find((p) => p.id === selectedProjectId) ?? projects[0];

  const mappedTowers = activeProject.towers.map((t) => ({
    ...t,
    projectId: activeProject.id,
  }));

  function startEdit(tower: (typeof activeProject.towers)[number]) {
    setEditingTowerId(tower.id);
    setEditName(tower.name);
    setEditFloors(tower.numberOfFloors);
    setEditUnitsPerFloor(tower.unitsPerFloor);
  }

  async function saveEdit(towerId: string) {
    setSaving(true);
    try {
      const res = await fetch(`/api/towers/${towerId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: editName,
          numberOfFloors: Number(editFloors),
          unitsPerFloor: Number(editUnitsPerFloor),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error ?? "Failed to update tower.", "error");
        return;
      }
      showToast(`Tower "${data.tower.name}" updated.`, "success");
      setEditingTowerId(null);
      router.refresh();
    } catch {
      showToast("Network error updating tower.", "error");
    } finally {
      setSaving(false);
    }
  }

  async function confirmDeleteTower() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/towers/${deleteTarget.id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error ?? "Failed to delete tower.", "error");
        return;
      }
      showToast(`Tower "${deleteTarget.name}" deleted.`, "success");
      setDeleteTarget(null);
      router.refresh();
    } catch {
      showToast("Network error deleting tower.", "error");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Layers className="h-5 w-5 text-blue-600" />
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Select Project
              </h2>
              <p className="text-xs text-slate-500">
                Add towers, rename existing towers, or generate unit matrices
              </p>
            </div>
          </div>

          <select
            aria-label="Select project"
            value={activeProject.id}
            onChange={(e) => {
              const nextProj = projects.find((p) => p.id === e.target.value);
              setSelectedProjectId(e.target.value);
              setSelectedTowerId(nextProj?.towers[0]?.id ?? null);
            }}
            className="min-w-60 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-900"
          >
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} ({p.city}) — {p.towerCount} towers
              </option>
            ))}
          </select>
        </div>
      </section>

      <TowerManager
        projectId={activeProject.id}
        towers={mappedTowers}
        selectedTowerId={selectedTowerId}
        onSelectTower={setSelectedTowerId}
        onRefresh={() => router.refresh()}
      />

      <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 px-5 py-4">
          <h2 className="text-base font-semibold text-slate-900">
            Existing Towers in {activeProject.name}
          </h2>
        </div>

        {activeProject.towers.length === 0 ? (
          <p className="px-5 py-8 text-center text-sm text-slate-500">
            No towers created for this project yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3">Tower Name</th>
                  <th className="px-5 py-3">Floors</th>
                  <th className="px-5 py-3">Units / Floor</th>
                  <th className="px-5 py-3">Inventory Status</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {activeProject.towers.map((tower) => {
                  const isEditing = editingTowerId === tower.id;
                  return (
                    <tr key={tower.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3.5 font-semibold text-slate-900">
                        {isEditing ? (
                          <input
                            type="text"
                            value={editName}
                            onChange={(e) => setEditName(e.target.value)}
                            className="w-40 rounded border border-slate-300 px-2 py-1 text-sm"
                          />
                        ) : (
                          tower.name
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-slate-700">
                        {isEditing ? (
                          <input
                            type="number"
                            min={1}
                            max={100}
                            value={editFloors}
                            onChange={(e) => setEditFloors(Number(e.target.value))}
                            className="w-20 rounded border border-slate-300 px-2 py-1 text-sm"
                          />
                        ) : (
                          tower.numberOfFloors
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-slate-700">
                        {isEditing ? (
                          <input
                            type="number"
                            min={1}
                            max={26}
                            value={editUnitsPerFloor}
                            onChange={(e) =>
                              setEditUnitsPerFloor(Number(e.target.value))
                            }
                            className="w-20 rounded border border-slate-300 px-2 py-1 text-sm"
                          />
                        ) : (
                          tower.unitsPerFloor
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-xs">
                        <span className="font-semibold text-emerald-700">
                          {tower.availableUnits} Avail
                        </span>{" "}
                        ·{" "}
                        <span className="font-semibold text-amber-700">
                          {tower.onHoldUnits} Hold
                        </span>{" "}
                        ·{" "}
                        <span className="font-semibold text-rose-700">
                          {tower.bookedUnits} Booked
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex items-center gap-2">
                          {isEditing ? (
                            <>
                              <button
                                type="button"
                                disabled={saving}
                                onClick={() => saveEdit(tower.id)}
                                className="inline-flex items-center gap-1 rounded bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-700"
                              >
                                <Check className="h-3.5 w-3.5" />
                                Save
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingTowerId(null)}
                                className="inline-flex items-center gap-1 rounded border border-slate-300 px-2.5 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-100"
                              >
                                <X className="h-3.5 w-3.5" />
                                Cancel
                              </button>
                            </>
                          ) : (
                            <>
                              <button
                                type="button"
                                onClick={() => startEdit(tower)}
                                className="inline-flex items-center gap-1 rounded border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                              >
                                <Pencil className="h-3 w-3" />
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setDeleteTarget({ id: tower.id, name: tower.name })
                                }
                                className="inline-flex items-center gap-1 rounded border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                              >
                                <Trash2 className="h-3 w-3" />
                                Delete
                              </button>
                              <Link
                                href={`/builder/projects/${activeProject.id}?towerId=${tower.id}`}
                                className="inline-flex items-center gap-1 rounded bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700 hover:bg-blue-100"
                              >
                                Grid
                                <ArrowRight className="h-3 w-3" />
                              </Link>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={`Delete ${deleteTarget?.name ?? "tower"}?`}
        description="This removes the tower and its available units. Towers with On Hold or Booked units cannot be deleted."
        confirmLabel="Delete Tower"
        variant="danger"
        loading={deleting}
        onConfirm={confirmDeleteTower}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
