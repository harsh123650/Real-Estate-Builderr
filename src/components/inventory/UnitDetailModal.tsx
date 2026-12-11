"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import { X, BookmarkPlus, BookmarkMinus, Save, ShieldAlert } from "lucide-react";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { useToast } from "@/components/ui/ToastProvider";
import { calculatePricePerSqFt, formatDate, formatINR } from "@/lib/utils/format";
import type { UnitItem, UnitStatus, UserRole } from "@/types";

interface BuilderUnitEditFormProps {
  unit: UnitItem;
  onUpdated: () => Promise<void> | void;
}

function BuilderUnitEditForm({ unit, onUpdated }: BuilderUnitEditFormProps) {
  const { showToast } = useToast();
  const [configuration, setConfiguration] = useState(unit.configuration);
  const [carpetArea, setCarpetArea] = useState(unit.carpetArea);
  const [price, setPrice] = useState(unit.price);
  const [facing, setFacing] = useState(unit.facing ?? "");
  const [savingEdit, setSavingEdit] = useState(false);

  const previewPerSqFt = calculatePricePerSqFt(Number(price), Number(carpetArea));

  async function handleBuilderSaveSpecs(e: React.FormEvent) {
    e.preventDefault();
    setSavingEdit(true);
    try {
      const res = await fetch(`/api/units/${unit.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          configuration,
          carpetArea: Number(carpetArea),
          price: Number(price),
          facing: facing.trim() || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error ?? "Failed to update unit specifications.", "error");
        return;
      }
      showToast(`Updated unit ${unit.unitNumber} specifications.`, "success");
      await onUpdated();
    } catch {
      showToast("Network error while updating unit.", "error");
    } finally {
      setSavingEdit(false);
    }
  }

  return (
    <form onSubmit={handleBuilderSaveSpecs} className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-bold text-slate-900">
          Edit Unit Specifications &amp; Pricing
        </h2>
        <span className="text-xs font-medium text-slate-500">
          Preview: {formatINR(previewPerSqFt, 2)} / sq ft
        </span>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div>
          <label
            htmlFor="unit-config"
            className="mb-1 block text-xs font-semibold text-slate-700"
          >
            Configuration
          </label>
          <select
            id="unit-config"
            value={configuration}
            onChange={(e) => setConfiguration(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm"
          >
            <option value="1 BHK">1 BHK</option>
            <option value="2 BHK">2 BHK</option>
            <option value="3 BHK">3 BHK</option>
            <option value="4 BHK">4 BHK</option>
            <option value="Studio">Studio</option>
            <option value="Penthouse">Penthouse</option>
          </select>
        </div>
        <div>
          <label
            htmlFor="unit-area"
            className="mb-1 block text-xs font-semibold text-slate-700"
          >
            Carpet Area (sq ft)
          </label>
          <input
            id="unit-area"
            type="number"
            min={100}
            required
            value={carpetArea}
            onChange={(e) => setCarpetArea(Number(e.target.value))}
            className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm"
          />
        </div>
        <div>
          <label
            htmlFor="unit-price"
            className="mb-1 block text-xs font-semibold text-slate-700"
          >
            Price (INR)
          </label>
          <input
            id="unit-price"
            type="number"
            min={100000}
            step={50000}
            required
            value={price}
            onChange={(e) => setPrice(Number(e.target.value))}
            className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm"
          />
        </div>
        <div>
          <label
            htmlFor="unit-facing"
            className="mb-1 block text-xs font-semibold text-slate-700"
          >
            Facing
          </label>
          <input
            id="unit-facing"
            type="text"
            value={facing}
            onChange={(e) => setFacing(e.target.value)}
            placeholder="East"
            className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm"
          />
        </div>
      </div>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={savingEdit}
          className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
        >
          <Save className="h-4 w-4" />
          {savingEdit ? "Saving..." : "Save Unit Details"}
        </button>
      </div>
    </form>
  );
}

interface UnitDetailModalProps {
  unit: UnitItem | null;
  towerName: string;
  projectName?: string;
  role: UserRole;
  onClose: () => void;
  onUpdated: () => Promise<void> | void;
}

export function UnitDetailModal({
  unit,
  towerName,
  projectName,
  role,
  onClose,
  onUpdated,
}: UnitDetailModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const { showToast } = useToast();

  // Action state
  const [busyAction, setBusyAction] = useState(false);
  const [confirmReleaseOpen, setConfirmReleaseOpen] = useState(false);
  const [pendingStatusResolve, setPendingStatusResolve] = useState<{
    status: UnitStatus;
    message: string;
  } | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (unit && !dialog.open) {
      dialog.showModal();
    } else if (!unit && dialog.open) {
      dialog.close();
    }
  }, [unit]);

  if (!unit) {
    return (
      <dialog ref={dialogRef} aria-labelledby={titleId} className="hidden" />
    );
  }

  const livePricePerSqFt = unit.pricePerSqFt;

  async function handleBuyerHold() {
    if (!unit) return;
    setBusyAction(true);
    try {
      const res = await fetch(`/api/units/${unit.id}/hold`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error ?? "Unable to place hold on unit.", "error");
        await onUpdated();
        return;
      }

      showToast(data.message, "success");
      await onUpdated();
      onClose();
    } catch {
      showToast("Network error while placing hold.", "error");
    } finally {
      setBusyAction(false);
    }
  }

  async function handleBuyerRelease() {
    if (!unit) return;
    setBusyAction(true);
    try {
      const res = await fetch(`/api/units/${unit.id}/hold`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error ?? "Unable to release hold.", "error");
        return;
      }
      setConfirmReleaseOpen(false);
      showToast(data.message, "success");
      await onUpdated();
      onClose();
    } catch {
      showToast("Network error while releasing hold.", "error");
    } finally {
      setBusyAction(false);
    }
  }

  async function handleBuilderStatusChange(
    nextStatus: UnitStatus,
    resolveActiveHold = false
  ) {
    if (!unit) return;
    setBusyAction(true);
    try {
      const res = await fetch(`/api/units/${unit.id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus, resolveActiveHold }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (res.status === 409 && data.code === "ACTIVE_HOLD_EXISTS") {
          setPendingStatusResolve({
            status: nextStatus,
            message: data.error,
          });
          return;
        }
        showToast(data.error ?? "Failed to update status.", "error");
        return;
      }

      setPendingStatusResolve(null);
      showToast(data.message, "success");
      await onUpdated();
      onClose();
    } catch {
      showToast("Network error while changing unit status.", "error");
    } finally {
      setBusyAction(false);
    }
  }

  return (
    <>
      <dialog
        ref={dialogRef}
        aria-labelledby={titleId}
        onCancel={(e) => {
          e.preventDefault();
          onClose();
        }}
        className="m-auto w-[calc(100%-2rem)] max-w-2xl rounded-2xl border border-slate-200 bg-white p-0 shadow-2xl open:block"
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <div className="flex items-center gap-3">
              <h1 id={titleId} className="text-xl font-bold text-slate-900">
                Unit {unit.unitNumber}
              </h1>
              <StatusBadge status={unit.status} size="md" />
            </div>
            <p className="mt-0.5 text-xs text-slate-500">
              {projectName ? `${projectName} · ` : ""}
              {towerName} · Floor {unit.floorNumber}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close unit details"
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="max-h-[75vh] space-y-5 overflow-y-auto p-6">
          {/* Unit Key Metrics */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
              <span className="text-xs font-medium text-slate-500">Configuration</span>
              <p className="mt-1 text-base font-bold text-slate-900">
                {unit.configuration}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
              <span className="text-xs font-medium text-slate-500">Carpet Area</span>
              <p className="mt-1 text-base font-bold text-slate-900">
                {unit.carpetArea} sq ft
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
              <span className="text-xs font-medium text-slate-500">Facing</span>
              <p className="mt-1 text-base font-bold text-slate-900">
                {unit.facing || "Not specified"}
              </p>
            </div>
            <div className="rounded-xl border border-blue-100 bg-blue-50/70 p-3.5 sm:col-span-2">
              <span className="text-xs font-medium text-blue-800">Total Price</span>
              <p className="mt-1 text-xl font-bold text-slate-900">
                {formatINR(unit.price)}
              </p>
            </div>
            <div className="rounded-xl border border-blue-100 bg-blue-50/70 p-3.5">
              <span className="text-xs font-medium text-blue-800">Price / Sq Ft</span>
              <p className="mt-1 text-base font-bold text-slate-900">
                {formatINR(livePricePerSqFt, 2)}
              </p>
            </div>
          </div>

          {/* Active Hold Banner */}
          {unit.activeHold ? (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
              <p className="font-semibold">
                {unit.activeHold.isHeldByMe
                  ? "You currently hold this unit."
                  : "This unit currently has an active hold."}
              </p>
              <p className="mt-1 text-xs text-amber-800">
                Held on {formatDate(unit.activeHold.heldAt)}
                {unit.activeHold.expiresAt
                  ? ` · Expires ${formatDate(unit.activeHold.expiresAt)}`
                  : ""}
              </p>
              {role === "BUILDER" && unit.activeHold.buyerName ? (
                <p className="mt-1 text-xs font-medium text-amber-900">
                  Buyer: {unit.activeHold.buyerName} ({unit.activeHold.buyerEmail})
                </p>
              ) : null}
            </div>
          ) : null}

          {/* BUYER ACTIONS */}
          {role === "BUYER" ? (
            <div className="border-t border-slate-200 pt-4">
              {unit.status === "AVAILABLE" ? (
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-xs text-slate-600">
                    Placing a hold reserves this unit exclusively for you (max 2 active holds).
                  </p>
                  <button
                    type="button"
                    autoFocus
                    disabled={busyAction}
                    onClick={handleBuyerHold}
                    className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                  >
                    <BookmarkPlus className="h-4 w-4" />
                    {busyAction ? "Placing Hold..." : "Hold This Unit"}
                  </button>
                </div>
              ) : unit.status === "ON_HOLD" && unit.activeHold?.isHeldByMe ? (
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-xs text-slate-600">
                    Releasing this hold makes {unit.unitNumber} available to other buyers immediately.
                  </p>
                  <button
                    type="button"
                    disabled={busyAction}
                    onClick={() => setConfirmReleaseOpen(true)}
                    className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg border border-rose-300 bg-rose-50 px-4 py-2.5 text-sm font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50"
                  >
                    <BookmarkMinus className="h-4 w-4" />
                    Release Hold
                  </button>
                </div>
              ) : (
                <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-xs font-medium text-slate-600">
                  {unit.status === "BOOKED"
                    ? "This unit is permanently booked and cannot be held."
                    : "This unit is currently held by another buyer and is unavailable."}
                </div>
              )}
            </div>
          ) : null}

          {/* BUILDER EDIT & STATUS CONTROLS */}
          {role === "BUILDER" ? (
            <div className="space-y-5 border-t border-slate-200 pt-4">
              <BuilderUnitEditForm key={unit.id} unit={unit} onUpdated={onUpdated} />

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <div className="mb-2.5 flex items-center gap-2">
                  <ShieldAlert className="h-4 w-4 text-slate-700" />
                  <h2 className="text-sm font-bold text-slate-900">
                    Inventory Status Control
                  </h2>
                </div>
                <div className="flex flex-wrap gap-2">
                  {(["AVAILABLE", "ON_HOLD", "BOOKED"] as const).map((statusOption) => {
                    const isCurrent = unit.status === statusOption;
                    const label =
                      statusOption === "AVAILABLE"
                        ? "Mark Available"
                        : statusOption === "ON_HOLD"
                          ? "Mark On Hold"
                          : "Mark Booked";
                    const style = isCurrent
                      ? "bg-slate-900 text-white border-slate-900"
                      : statusOption === "AVAILABLE"
                        ? "bg-white text-emerald-700 border-emerald-300 hover:bg-emerald-50"
                        : statusOption === "ON_HOLD"
                          ? "bg-white text-amber-700 border-amber-300 hover:bg-amber-50"
                          : "bg-white text-rose-700 border-rose-300 hover:bg-rose-50";

                    return (
                      <button
                        key={statusOption}
                        type="button"
                        disabled={busyAction || isCurrent}
                        onClick={() => handleBuilderStatusChange(statusOption)}
                        className={`rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors disabled:opacity-50 ${style}`}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : null}
        </div>
      </dialog>

      <ConfirmDialog
        open={confirmReleaseOpen}
        title={`Release hold on ${unit.unitNumber}?`}
        description="This will release your active hold and return the unit to Available inventory."
        confirmLabel="Release Hold"
        variant="danger"
        loading={busyAction}
        onConfirm={handleBuyerRelease}
        onCancel={() => setConfirmReleaseOpen(false)}
      />

      <ConfirmDialog
        open={Boolean(pendingStatusResolve)}
        title="Active Buyer Hold Must Be Resolved"
        description={
          pendingStatusResolve
            ? `${pendingStatusResolve.message} Would you like to release the buyer's active hold and update the unit status now?`
            : ""
        }
        confirmLabel="Resolve Hold & Update"
        variant="danger"
        loading={busyAction}
        onConfirm={() => {
          if (pendingStatusResolve) {
            handleBuilderStatusChange(pendingStatusResolve.status, true);
          }
        }}
        onCancel={() => setPendingStatusResolve(null)}
      />
    </>
  );
}
