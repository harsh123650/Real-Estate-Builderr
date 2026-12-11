"use client";

import React, { useState } from "react";
import { Layers, Plus, Sparkles, CheckCircle2 } from "lucide-react";
import { useToast } from "@/components/ui/ToastProvider";
import { formatUnitNumber } from "@/lib/utils/format";
import type { TowerSummary } from "@/types";

interface TowerManagerProps {
  projectId: string;
  towers: TowerSummary[];
  selectedTowerId: string | null;
  onSelectTower: (towerId: string) => void;
  onRefresh: () => Promise<void> | void;
}

interface GenerationSummary {
  towerName: string;
  totalFloors: number;
  unitsPerFloor: number;
  createdCount: number;
  skippedCount: number;
  totalUnits: number;
}

export function TowerManager({
  projectId,
  towers,
  selectedTowerId,
  onSelectTower,
  onRefresh,
}: TowerManagerProps) {
  const { showToast } = useToast();

  // Add tower form state
  const [towerName, setTowerName] = useState("");
  const [floors, setFloors] = useState(10);
  const [unitsPerFloor, setUnitsPerFloor] = useState(4);
  const [addingTower, setAddingTower] = useState(false);

  // Generate units form state
  const [genTowerId, setGenTowerId] = useState(selectedTowerId ?? towers[0]?.id ?? "");
  const [genFloors, setGenFloors] = useState(15);
  const [genUnitsPerFloor, setGenUnitsPerFloor] = useState(4);
  const [defaultConfig, setDefaultConfig] = useState("2 BHK");
  const [defaultArea, setDefaultArea] = useState(850);
  const [defaultPrice, setDefaultPrice] = useState(7500000);
  const [defaultFacing, setDefaultFacing] = useState("East");
  const [generating, setGenerating] = useState(false);
  const [genSummary, setGenSummary] = useState<GenerationSummary | null>(null);

  const activeGenTower =
    towers.find((t) => t.id === (genTowerId || selectedTowerId)) ?? towers[0];

  async function handleAddTower(e: React.FormEvent) {
    e.preventDefault();
    setAddingTower(true);
    try {
      const res = await fetch(`/api/projects/${projectId}/towers`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: towerName,
          numberOfFloors: Number(floors),
          unitsPerFloor: Number(unitsPerFloor),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error ?? "Failed to add tower", "error");
        return;
      }

      showToast(`Tower "${data.tower.name}" added.`, "success");
      setTowerName("");
      setGenTowerId(data.tower.id);
      onSelectTower(data.tower.id);
      await onRefresh();
    } catch {
      showToast("Network error while adding tower", "error");
    } finally {
      setAddingTower(false);
    }
  }

  async function handleGenerateUnits(e: React.FormEvent) {
    e.preventDefault();
    if (!activeGenTower) return;
    setGenerating(true);
    setGenSummary(null);

    try {
      const res = await fetch(`/api/towers/${activeGenTower.id}/generate-units`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          numberOfFloors: Number(genFloors),
          unitsPerFloor: Number(genUnitsPerFloor),
          defaultConfiguration: defaultConfig,
          defaultCarpetArea: Number(defaultArea),
          defaultPrice: Number(defaultPrice),
          defaultFacing,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        showToast(data.error ?? "Failed to generate units", "error");
        return;
      }

      setGenSummary(data.summary);
      showToast(data.message, "success");
      onSelectTower(activeGenTower.id);
      await onRefresh();
    } catch {
      showToast("Network error while generating units", "error");
    } finally {
      setGenerating(false);
    }
  }

  const previewSample = activeGenTower
    ? `${formatUnitNumber(activeGenTower.name, 1, 1)} ... ${formatUnitNumber(
        activeGenTower.name,
        genFloors,
        genUnitsPerFloor
      )}`
    : "A-101 ... A-1504";

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {/* Add Tower Card */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center gap-2">
          <Layers className="h-5 w-5 text-blue-600" />
          <h2 className="text-base font-semibold text-slate-900">Add New Tower</h2>
        </div>

        <form onSubmit={handleAddTower} className="space-y-4">
          <div>
            <label
              htmlFor="tower-name"
              className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-700"
            >
              Tower Name *
            </label>
            <input
              id="tower-name"
              type="text"
              required
              value={towerName}
              onChange={(e) => setTowerName(e.target.value)}
              placeholder="e.g. Tower C"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="tower-floors"
                className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-700"
              >
                Floors
              </label>
              <input
                id="tower-floors"
                type="number"
                min={1}
                max={100}
                required
                value={floors}
                onChange={(e) => setFloors(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>
            <div>
              <label
                htmlFor="tower-upf"
                className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-700"
              >
                Units / Floor
              </label>
              <input
                id="tower-upf"
                type="number"
                min={1}
                max={26}
                required
                value={unitsPerFloor}
                onChange={(e) => setUnitsPerFloor(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={addingTower}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />
            {addingTower ? "Adding Tower..." : "Add Tower"}
          </button>
        </form>
      </section>

      {/* Automatic Unit Generation Card */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-blue-600" />
          <h2 className="text-base font-semibold text-slate-900">
            Automatic Unit Generator
          </h2>
        </div>

        {towers.length === 0 ? (
          <p className="rounded-lg border border-dashed border-slate-300 bg-slate-50 p-4 text-sm text-slate-600">
            Add at least one tower first to automatically generate units.
          </p>
        ) : (
          <form onSubmit={handleGenerateUnits} className="space-y-3.5">
            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label
                  htmlFor="gen-tower"
                  className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-700"
                >
                  Target Tower
                </label>
                <select
                  id="gen-tower"
                  value={activeGenTower?.id ?? ""}
                  onChange={(e) => setGenTowerId(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                >
                  {towers.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} ({t.totalUnits} units)
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label
                  htmlFor="gen-floors"
                  className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-700"
                >
                  Floors (1–100)
                </label>
                <input
                  id="gen-floors"
                  type="number"
                  min={1}
                  max={100}
                  required
                  value={genFloors}
                  onChange={(e) => setGenFloors(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor="gen-upf"
                  className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-700"
                >
                  Units / Floor
                </label>
                <input
                  id="gen-upf"
                  type="number"
                  min={1}
                  max={26}
                  required
                  value={genUnitsPerFloor}
                  onChange={(e) => setGenUnitsPerFloor(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div>
                <label
                  htmlFor="gen-config"
                  className="mb-1 block text-xs font-medium text-slate-600"
                >
                  Default Config
                </label>
                <select
                  id="gen-config"
                  value={defaultConfig}
                  onChange={(e) => setDefaultConfig(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm"
                >
                  <option value="1 BHK">1 BHK</option>
                  <option value="2 BHK">2 BHK</option>
                  <option value="3 BHK">3 BHK</option>
                  <option value="4 BHK">4 BHK</option>
                </select>
              </div>
              <div>
                <label
                  htmlFor="gen-area"
                  className="mb-1 block text-xs font-medium text-slate-600"
                >
                  Carpet (sq ft)
                </label>
                <input
                  id="gen-area"
                  type="number"
                  min={100}
                  value={defaultArea}
                  onChange={(e) => setDefaultArea(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm"
                />
              </div>
              <div>
                <label
                  htmlFor="gen-price"
                  className="mb-1 block text-xs font-medium text-slate-600"
                >
                  Price (INR)
                </label>
                <input
                  id="gen-price"
                  type="number"
                  min={100000}
                  step={50000}
                  value={defaultPrice}
                  onChange={(e) => setDefaultPrice(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm"
                />
              </div>
              <div>
                <label
                  htmlFor="gen-facing"
                  className="mb-1 block text-xs font-medium text-slate-600"
                >
                  Facing
                </label>
                <input
                  id="gen-facing"
                  type="text"
                  value={defaultFacing}
                  onChange={(e) => setDefaultFacing(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm"
                />
              </div>
            </div>

            <div className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">
              Preview: <span className="font-mono font-semibold text-slate-900">{previewSample}</span>{" "}
              ({genFloors * genUnitsPerFloor} slots; existing unit numbers are preserved safely).
            </div>

            <button
              type="submit"
              disabled={generating}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
            >
              <Sparkles className="h-4 w-4" />
              {generating ? "Generating Units..." : "Generate Units"}
            </button>

            {genSummary ? (
              <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-950">
                <div className="flex items-center gap-1.5 font-semibold">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  Generation Summary — {genSummary.towerName}
                </div>
                <div className="mt-1.5 grid grid-cols-3 gap-2">
                  <div>Total Floors: {genSummary.totalFloors}</div>
                  <div>Units / Floor: {genSummary.unitsPerFloor}</div>
                  <div>Newly Created: {genSummary.createdCount}</div>
                </div>
                {genSummary.skippedCount > 0 ? (
                  <p className="mt-1 text-emerald-800">
                    Skipped {genSummary.skippedCount} existing unit(s) without overwriting.
                  </p>
                ) : null}
              </div>
            ) : null}
          </form>
        )}
      </section>
    </div>
  );
}
